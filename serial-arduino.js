"use strict";

const { SerialPort } = require("serialport");
const { validar, validadeMs } = require("./telemetria-v5");
const { interpretarV6 } = require("./parser-v6");
const limiteLinha = 383;

const camposV5 = new Set([
  "NIVEL", "BOMBA", "ESTADO", "ACIONAMENTOS", "TEMPO_LIGADO_S",
  "DESDE_ULTIMO_S", "FASE", "RESTANTE_S", "LCD",
]);

function numero(texto) {
  return /^\d+$/.test(texto) ? Number(texto) : NaN;
}

function adicionarOrigem(dados, porta) {
  return {
    ...dados, estadoArduino: { conexao: "conectado", porta },
    ultimaAtualizacao: new Date().toISOString(), fonteDados: "arduino-serial",
  };
}

function interpretarLinhaArduino(linha, porta) {
  if (linha.startsWith("HORTA_V6;")) {
    const { dados } = interpretarV6(linha);
    return dados ? adicionarOrigem(dados, porta) : null;
  }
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
  return validar(dados) ? adicionarOrigem(dados, porta) : null;
}

function selecionarPortasUsb(portas, ultimaPorta) {
  const prioridade = (porta) => {
    if (ultimaPorta && porta.serialNumber && porta.serialNumber === ultimaPorta.serialNumber
      && porta.vendorId === ultimaPorta.vendorId && porta.productId === ultimaPorta.productId) return 0;
    if (porta.path === ultimaPorta?.path) return 1;
    return /arduino/i.test(porta.manufacturer ?? "") || /^(2341|2a03)$/i.test(porta.vendorId ?? "") ? 2 : 3;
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
  let portaFixa = caminhoPorta?.trim() || null;
  let ativo = false;
  let tarefa = null;
  let cancelando = false;
  let cancelarTentativa = null;
  let cancelarEspera = null;
  let ultimaPorta = null;
  let ultimaLista = [];
  let mudancaPorta = Promise.resolve();
  let geracaoPorta = 0;
  let medicao = null;
  let estadoAtual = { estado: "aguardando", porta: portaFixa ?? "Busca automática" };

  function informar(estado, mensagem, porta = portaFixa ?? "Busca automática") {
    if (!ativo) return;
    estadoAtual = { estado, porta, mensagem, portaConfirmada: ultimaPorta?.path ?? null };
    publicar({ tipo: "estado", dados: estadoAtual });
  }

  function monitorar(candidata) {
    return new Promise((resolver) => {
      const caminho = candidata.path;
      medicao = { porta: caminho, baud: 9600, bytes: 0, linhas: 0, validos: 0, rejeitados: 0, motivos: {} };
      informar("detectado", `Porta ${caminho} detectada.`, caminho);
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
          if (!legado) informar("sem-telemetria", `Nenhuma telemetria válida em ${caminho}. Retomando a busca.`, caminho);
          fechar();
        }, tempoSemLeitura);
      }

      function processarLinha(texto) {
        medicao.ultimoBruto = texto.replace(/\r$/, "").replace(/[^ -~]/g, "�");
        const diagnostico = texto.trim();
        if (diagnostico === "ERRO LCD" || diagnostico === "ERRO I2C") {
          publicar({ tipo: "diagnostico", dados: {
            mensagem: diagnostico, porta: caminho, horario: new Date().toISOString(),
          } });
          return;
        }

        const v6 = texto.startsWith("HORTA_V6;") ? interpretarV6(texto) : null;
        const dados = v6 ? (v6.dados && adicionarOrigem(v6.dados, caminho)) : interpretarLinhaArduino(texto, caminho);
        if (!dados) {
          rejeitar(v6?.erro ?? "linha não reconhecida");
          // Reconhece a assinatura anterior sem aceitá-la como telemetria V5.
          if (!recebendo && !legado && /(?:^|;)\s*UMIDADE\s*=\s*\d+%\s*(?:;|$)/i.test(texto)
            && /(?:^|;)\s*BRUTO\s*=\s*\d+\s*(?:;|$)/i.test(texto)
            && /(?:^|;)\s*LEITURAS\s*=\s*-?\d+\s*(?:;|$)/i.test(texto)) {
            legado = true;
            recebendo = false;
            informar("incompativel", `Protocolo anterior detectado em ${caminho}. Esperado V6 ou V5.`, caminho);
          } else if (!recebendo && !legado && /^HORTA_V\d+;/.test(texto) && !texto.startsWith("HORTA_V6;")) {
            legado = true;
            informar("incompativel", `Versão de protocolo incompatível em ${caminho}.`, caminho);
          }
          return;
        }

        legado = false;
        medicao.validos++;
        medicao.ultimoValido = dados.ultimaAtualizacao;
        medicao.versao = dados.versao ?? "V5";
        if (!recebendo) {
          confirmado = true;
          recebendo = true;
          ultimaPorta = candidata;
          informar("conectado", `Telemetria ${medicao.versao} recebida em ${caminho}.`, caminho);
        }
        armarLimites();
        publicar({ tipo: "leitura", dados });
      }

      function rejeitar(motivo) {
        medicao.rejeitados++;
        medicao.ultimaRejeicao = motivo;
        medicao.motivos[motivo] = (medicao.motivos[motivo] ?? 0) + 1;
      }

      function receberBytes(trecho) {
        if (!ativo || concluido || fechamentoSolicitado) return;
        medicao.bytes += trecho.length;
        medicao.ultimosBytes = new Date().toISOString();
        for (const caractere of trecho.toString("latin1")) {
          if (caractere === "\n") {
            medicao.linhas++;
            if (!descartando) processarLinha(linha);
            else rejeitar("linha acima do limite");
            linha = "";
            descartando = false;
          } else if (!descartando) {
            linha += caractere;
            if (linha.length > limiteLinha + 1 || (linha.length > limiteLinha && caractere !== "\r")) {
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
        informar("abrindo", `Abrindo ${caminho} a 9600 baud.`, caminho);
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
          else if (!recebendo) {
            informar("sincronizando", `Porta ${caminho} aberta. Aguardando o Arduino iniciar e enviar telemetria.`, caminho);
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
        if (!portaFixa) ultimaLista = await ClassePorta.list();
        const candidatas = portaFixa ? [{ path: portaFixa }] : selecionarPortasUsb(ultimaLista, ultimaPorta);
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

  let encerramento = null;
  function pararSessao() {
    if (encerramento) return encerramento;
    ativo = false;
    cancelando = true;
    cancelarEspera?.();
    cancelarTentativa?.();
    encerramento = Promise.resolve(tarefa).finally(() => {
      cancelando = false;
      encerramento = null;
    });
    return encerramento;
  }

  const servico = {
    diagnostico() {
      return { ...medicao, modoManual: portaFixa ?? "", portas: ultimaLista.map(p => p.path) };
    },
    selecionarPorta(porta) {
      const geracao = geracaoPorta;
      const operacao = mudancaPorta.then(async () => {
        if (geracao !== geracaoPorta || (porta || null) === portaFixa) return;
        await pararSessao();
        if (geracao !== geracaoPorta) return;
        portaFixa = porta || null;
        medicao = null;
        servico.iniciar();
      });
      mudancaPorta = operacao.catch(() => {});
      return operacao;
    },
    iniciar() {
      if (!ativo && !cancelando) {
        ativo = true;
        informar("procurando", portaFixa ? `Procurando Arduino em ${portaFixa}.` : "Procurando Arduino nas portas USB a 9600 baud.");
        tarefa = procurar();
      }
      return estadoAtual;
    },
    finalizar() {
      geracaoPorta++;
      return pararSessao();
    },
  };
  return servico;
}

module.exports = { interpretarLinhaArduino, criarServicoSerial };
