"use strict";

const { SerialPort } = require("serialport");
const { validar, validadeMs } = require("./telemetria-v5");

const camposV5 = new Set([
  "NIVEL", "BOMBA", "ESTADO", "ACIONAMENTOS", "TEMPO_LIGADO_S",
  "DESDE_ULTIMO_S", "FASE", "RESTANTE_S", "LCD",
]);

function numero(texto) {
  return /^\d+$/.test(texto) ? Number(texto) : NaN;
}

function interpretarLinhaArduino(linha, porta) {
  const campos = new Map();
  for (const parte of linha.trim().split(";")) {
    const campo = /^\s*([A-Z_]+)\s*=\s*(\S+)\s*$/i.exec(parte);
    if (!campo) return null;
    const nome = campo[1].toUpperCase();
    if (!camposV5.has(nome) || campos.has(nome)) return null;
    campos.set(nome, campo[2].toUpperCase());
  }
  if (campos.size !== camposV5.size) return null;
  const opcional = nome => campos.get(nome) === "NA" ? null : numero(campos.get(nome));
  const bomba = campos.get("BOMBA");
  if (bomba !== "LIGADA" && bomba !== "DESLIGADA") return null;
  const dados = {
    nivel: campos.get("NIVEL"),
    bombaLigada: bomba === "LIGADA",
    estado: campos.get("ESTADO"),
    acionamentos: numero(campos.get("ACIONAMENTOS")),
    tempoLigadoS: numero(campos.get("TEMPO_LIGADO_S")),
    desdeUltimoS: opcional("DESDE_ULTIMO_S"),
    fase: campos.get("FASE"),
    restanteS: opcional("RESTANTE_S"),
    lcd: campos.get("LCD"),
  };
  return validar(dados) ? {
    ...dados, estadoArduino: { conexao: "conectado", porta },
    ultimaAtualizacao: new Date().toISOString(), fonteDados: "arduino-serial",
  } : null;
}

function selecionarPortasUsb(portas, ultimaPorta) {
  const prioridade = (porta) => {
    if (ultimaPorta && ((porta.serialNumber && porta.serialNumber === ultimaPorta.serialNumber)
      || porta.path === ultimaPorta.path)) return 0;
    return /arduino/i.test(porta.manufacturer ?? "") || /^(2341|2a03)$/i.test(porta.vendorId ?? "") ? 1 : 2;
  };
  return portas.filter((porta) => typeof porta.path === "string" && (
    porta.vendorId || /USB/i.test(porta.pnpId ?? "")
    || /arduino|usb|ch340|ch341|cp210|ftdi/i.test(`${porta.manufacturer ?? ""} ${porta.friendlyName ?? ""}`)
    || /(?:ttyUSB|ttyACM|usbserial|usbmodem)/i.test(porta.path)
  )).sort((a, b) => prioridade(a) - prioridade(b) || a.path.localeCompare(b.path, undefined, { numeric: true }));
}

function criarServicoSerial({
  publicar, caminhoPorta = process.env.HORTA_PORTA_SERIAL, ClassePorta = SerialPort,
  intervaloReconexao = 3000, tempoSemLeitura = 12000, tempoDesatualizado = validadeMs,
}) {
  const portaFixa = caminhoPorta?.trim() || null;
  let ativo = false;
  let tarefa = null;
  let cancelando = false;
  let cancelarTentativa = null;
  let cancelarEspera = null;
  let ultimaPorta = null;
  let estadoAtual = { estado: "aguardando", porta: portaFixa ?? "Busca automática" };

  function informar(estado, mensagem, porta = portaFixa ?? "Busca automática") {
    if (!ativo) return;
    estadoAtual = { estado, porta, mensagem, portaConfirmada: ultimaPorta?.path ?? null };
    publicar({ tipo: "estado", dados: estadoAtual });
  }

  function monitorar(candidata) {
    return new Promise((resolver) => {
      const caminho = candidata.path;
      informar("procurando", `Procurando Arduino em ${caminho} a 9600 baud.`, caminho);
      let atual;
      let aberturaPendente = true;
      let fechamentoSolicitado = false;
      let encerrando = false;
      let concluido = false;
      let confirmado = false;
      let recebendo = false;
      let legado = false;
      let limite = null;
      let validade = null;
      let linha = "";
      let descartando = false;

      function cancelarTemporizadores() {
        clearTimeout(limite);
        clearTimeout(validade);
      }

      function concluir() {
        if (concluido) return;
        concluido = true;
        cancelarTemporizadores();
        atual?.removeListener("data", receberBytes);
        atual?.removeListener("error", erroDeLeitura);
        atual?.removeListener("close", portaFechada);
        cancelarTentativa = null;
        resolver(confirmado);
      }

      function fechar() {
        if (concluido || encerrando) return;
        fechamentoSolicitado = true;
        cancelarTemporizadores();
        // A porta só pode ser fechada depois do callback de abertura.
        if (aberturaPendente || atual?.closing) return;
        encerrando = true;
        if (atual?.isOpen) atual.close(concluir);
        else concluir();
      }

      function armarLimites() {
        cancelarTemporizadores();
        if (recebendo && tempoDesatualizado < tempoSemLeitura) {
          validade = setTimeout(() => {
            recebendo = false;
            informar("desatualizado", `Sem telemetria recente em ${caminho}. A porta continua aberta.`, caminho);
          }, tempoDesatualizado);
        }
        limite = setTimeout(() => {
          if (!legado) informar("sem-telemetria", `Nenhuma telemetria V5 válida em ${caminho}. Retomando a busca.`, caminho);
          fechar();
        }, tempoSemLeitura);
      }

      function processarLinha(texto) {
        const diagnostico = texto.trim();
        if (diagnostico === "ERRO LCD" || diagnostico === "ERRO I2C") {
          publicar({ tipo: "diagnostico", dados: {
            mensagem: diagnostico, porta: caminho, horario: new Date().toISOString(),
          } });
          return;
        }

        const dados = interpretarLinhaArduino(texto, caminho);
        if (!dados) {
          // Reconhece a assinatura anterior sem aceitá-la como telemetria V5.
          if (!recebendo && !legado && /(?:^|;)\s*UMIDADE\s*=\s*\d+%\s*(?:;|$)/i.test(texto)
            && /(?:^|;)\s*BRUTO\s*=\s*\d+\s*(?:;|$)/i.test(texto)
            && /(?:^|;)\s*LEITURAS\s*=\s*-?\d+\s*(?:;|$)/i.test(texto)) {
            legado = true;
            recebendo = false;
            informar("incompativel", `Protocolo anterior detectado em ${caminho}. O painel aguarda o firmware V5.`, caminho);
          }
          return;
        }

        legado = false;
        if (!recebendo) {
          confirmado = true;
          recebendo = true;
          ultimaPorta = candidata;
          informar("conectado", `Telemetria V5 recebida em ${caminho}.`, caminho);
        }
        armarLimites();
        publicar({ tipo: "leitura", dados });
      }

      function receberBytes(trecho) {
        if (!ativo || concluido || fechamentoSolicitado) return;
        for (const caractere of trecho.toString("latin1")) {
          if (caractere === "\n") {
            if (!descartando) processarLinha(linha);
            linha = "";
            descartando = false;
          } else if (!descartando) {
            linha += caractere;
            if (linha.length > 256) {
              linha = "";
              descartando = true;
            }
          }
        }
      }

      function erroDeLeitura() {
        if (concluido || fechamentoSolicitado) return;
        informar("erro", `Falha na leitura de ${caminho}. Confira o cabo USB.`, caminho);
        fechar();
      }

      function portaFechada() {
        if (!encerrando && !concluido) {
          informar("desconectado", `Porta ${caminho} desconectada. Tentando reconectar.`, caminho);
        }
        if (aberturaPendente) fechar();
        else concluir();
      }

      cancelarTentativa = fechar;
      try {
        atual = new ClassePorta({ path: caminho, baudRate: 9600, autoOpen: false });
        atual.on("data", receberBytes);
        atual.on("error", erroDeLeitura);
        atual.on("close", portaFechada);
        atual.open((erro) => {
          aberturaPendente = false;
          if (concluido) return;
          if (erro) {
            const acesso = /^(?:EACCES|EBUSY|EPERM)$/i.test(erro.code)
              || /access denied|acesso negado|resource busy|cannot lock|port is busy/i.test(erro.message);
            const ausente = erro.code === "ENOENT" || /file not found|cannot find the file/i.test(erro.message);
            informar(acesso ? "acesso-porta" : ausente ? "aguardando" : "erro", acesso
              ? `Porta ${caminho} ocupada ou acesso negado. Feche o Monitor Serial e o Plotter Serial da IDE.`
              : ausente ? `Porta ${caminho} não encontrada. Confira a conexão USB e a porta selecionada.`
                : `Não foi possível abrir ${caminho}. Confira a conexão USB e a porta selecionada.`, caminho);
            concluir();
          } else if (!ativo || fechamentoSolicitado) fechar();
          else {
            informar("sincronizando", `Porta ${caminho} aberta. Aguardando telemetria V5.`, caminho);
            armarLimites();
          }
        });
      } catch {
        aberturaPendente = false;
        informar("erro", `Não foi possível acessar ${caminho}.`, caminho);
        fechar();
      }
    });
  }

  async function procurar() {
    while (ativo) {
      try {
        const candidatas = portaFixa ? [{ path: portaFixa }] : selecionarPortasUsb(await ClassePorta.list(), ultimaPorta);
        if (!ativo) return;
        if (!candidatas.length) informar("aguardando", "Nenhum Arduino USB encontrado. A busca continua automaticamente.");
        for (const candidata of candidatas) {
          if (!ativo) return;
          // Depois de perder um dispositivo confirmado, recalcule a lista de COMs.
          if (await monitorar(candidata)) break;
        }
      } catch {
        informar("erro", "Não foi possível listar as portas USB. Tentando novamente.");
      }
      if (!ativo) return;
      await new Promise((resolver) => {
        const temporizador = setTimeout(() => { cancelarEspera = null; resolver(); }, intervaloReconexao);
        cancelarEspera = () => { clearTimeout(temporizador); cancelarEspera = null; resolver(); };
      });
    }
  }

  return {
    iniciar() {
      if (!ativo && !cancelando) {
        ativo = true;
        informar("procurando", portaFixa ? `Procurando Arduino em ${portaFixa}.` : "Procurando Arduino nas portas USB a 9600 baud.");
        tarefa = procurar();
      }
      return estadoAtual;
    },
    async finalizar() {
      ativo = false;
      cancelando = true;
      cancelarEspera?.();
      cancelarTentativa?.();
      await tarefa;
      cancelando = false;
    },
  };
}

module.exports = { interpretarLinhaArduino, criarServicoSerial };
