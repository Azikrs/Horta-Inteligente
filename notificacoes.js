(function publicarNotificacoes(escopo) {
  "use strict";

  const preferencias = Object.freeze({
    banners: true, som: true, volume: .55, exibicao: "pilha", agrupar: true,
    naoPerturbe: false, permitirCriticas: false,
  });
  const titulos = {
    conexao: "Arduino conectado",
    nivel: "Nível da água baixo",
    inicio: "Reabastecimento iniciado",
    conclusao: "Reabastecimento concluído",
    protecao: "Proteção ativada",
    perda: "Conexão interrompida",
    indisponivel: "Dados indisponíveis",
    retorno: "Sistema restabelecido",
  };
  const prioridades = { informacao: 0, atencao: 1, critica: 2 };
  const retencaoMs = 30 * 86400000;
  const limpar = (valor, limite) => typeof valor === "string" ? valor.trim().slice(0, limite) : "";
  const dataValida = (valor, agora) => Number.isSafeInteger(valor) && valor > 0 && valor <= agora;

  function normalizarHistorico(itens, agora = Date.now()) {
    if (!Array.isArray(itens)) return [];
    const vistos = new Set();
    return itens.slice(-600).flatMap(item => {
      if (item?.source !== "painel" || !Object.hasOwn(titulos, item.type) ||
          !Object.hasOwn(prioridades, item.severity) || !dataValida(item.occurredAt, agora) ||
          item.occurredAt <= agora - retencaoMs) return [];
      const id = limpar(item.id, 80);
      const dedupeKey = limpar(item.dedupeKey, 180);
      const groupId = limpar(item.groupId, 80);
      const body = limpar(item.body, 220);
      if (!id || !dedupeKey || !groupId || !body || vistos.has(id)) return [];
      vistos.add(id);
      return [{
        id, source: "painel", type: item.type, severity: item.severity,
        title: titulos[item.type], body, occurredAt: item.occurredAt,
        readAt: dataValida(item.readAt, agora) && item.readAt >= item.occurredAt ? item.readAt : null,
        dismissedAt: dataValida(item.dismissedAt, agora) && item.dismissedAt >= item.occurredAt ? item.dismissedAt : null,
        dedupeKey, groupId, meta: { demonstracao: item.meta?.demonstracao === true },
      }];
    }).sort((a, b) => a.occurredAt - b.occurredAt).slice(-300);
  }

  function resumoPorOrigem(historico) {
    const resumo = { painel: { naoLidas: 0, prioridade: null } };
    for (const item of historico) {
      if (item.readAt || item.dismissedAt) continue;
      const origem = resumo[item.source];
      origem.naoLidas++;
      if (origem.prioridade === null || prioridades[item.severity] > prioridades[origem.prioridade]) {
        origem.prioridade = item.severity;
      }
    }
    return resumo;
  }

  function observarHorta({ publicar, id, agendar = setTimeout, cancelar = clearTimeout }) {
    let anterior, grupo, houveConexao, perda, prazo, houveBomba, normalDesde;
    let demonstracao;
    const emProtecao = leitura => ["PROTECAO", "REARME_PROTECAO"].includes(leitura?.fase);
    const nivelBaixoConfirmado = leitura => leitura.nivel === "BAIXO" && (leitura.versao === "V6"
      ? ["REPONDO", "PAUSA"].includes(leitura.fase)
      : ["REPOSICAO", "AGUARDA_NIVEL"].includes(leitura.fase));

    function registrar(eventos, type, severity, body, occurredAt, groupId = id()) {
      eventos.push({
        id: id(), source: "painel", type, severity, title: titulos[type], body, occurredAt,
        readAt: null, dismissedAt: null, dedupeKey: `${groupId}:${type}`, groupId, meta: { demonstracao },
      });
    }

    function reiniciarCiclo() {
      grupo = null;
      houveBomba = false;
      normalDesde = null;
    }

    function mudarFonte(simulada) {
      cancelar(prazo);
      perda = prazo = anterior = null;
      houveConexao = false;
      demonstracao = simulada;
      reiniciarCiclo();
    }

    function indisponivel(estado) {
      if (!houveConexao || perda) return;
      const horario = Date.now();
      const interrompida = estado === "desconectado" || estado === "erro";
      perda = { horario, interrompida, confirmada: false };
      const episodio = perda;
      prazo = agendar(() => {
        if (perda !== episodio) return;
        episodio.confirmada = true;
        const eventos = [];
        registrar(eventos, episodio.interrompida ? "perda" : "indisponivel", "atencao",
          episodio.interrompida ? "A comunicação com o Arduino foi interrompida." : "A última leitura válida já não representa o estado atual.",
          episodio.horario);
        publicar(eventos);
      }, 2500);
    }

    function receber(leitura, continua, reinicio) {
      const eventos = [];
      const agora = leitura.recebidoEm;
      const protegido = emProtecao(leitura);
      if (!houveConexao) {
        registrar(eventos, "conexao", "informacao",
          demonstracao ? "Telemetria de demonstração disponível." : "O aplicativo recebeu telemetria válida do Arduino.", agora);
        houveConexao = true;
      }
      if (perda) {
        cancelar(prazo);
        if (perda.confirmada) registrar(eventos, "retorno", "informacao", "A telemetria válida voltou a ser recebida.", agora);
        perda = prazo = null;
      }

      if (!anterior || !continua || reinicio) {
        reiniciarCiclo();
        if (protegido && (!anterior || !emProtecao(anterior) || reinicio)) avisarProtecao(eventos, leitura);
      } else if (protegido) {
        if (!emProtecao(anterior)) avisarProtecao(eventos, leitura);
        reiniciarCiclo();
      } else {
        if (emProtecao(anterior)) {
          registrar(eventos, "retorno", "informacao", "O Arduino saiu do modo de proteção.", agora);
        }
        if (leitura.nivel === "BAIXO") {
          normalDesde = null;
          if (nivelBaixoConfirmado(leitura) && !nivelBaixoConfirmado(anterior) && !grupo) {
            grupo = id();
            registrar(eventos, "nivel", "atencao", "A boia confirmou nível baixo no aquário.", agora, grupo);
          }
          if (leitura.bombaLigada && !houveBomba && !anterior.bombaLigada) {
            grupo ??= id();
            houveBomba = true;
            registrar(eventos, "inicio", "informacao", "O Arduino comandou o acionamento da bomba.", agora, grupo);
          }
        } else {
          normalDesde ??= agora;
          const normalConfirmado = leitura.fase === "NORMAL" && (leitura.versao !== "V6" || agora - normalDesde >= 2000);
          if (normalConfirmado) {
            if (houveBomba) registrar(eventos, "conclusao", "informacao", "A boia confirmou que a água voltou ao nível normal.", agora, grupo);
            reiniciarCiclo();
          }
        }
      }
      anterior = leitura;
      if (eventos.length) publicar(eventos);
    }

    function avisarProtecao(eventos, leitura) {
      const critica = !demonstracao && leitura.nivel === "BAIXO" && !leitura.bombaLigada;
      registrar(eventos, "protecao", critica ? "critica" : "atencao",
        "O Arduino mantém a bomba desligada durante a proteção.", leitura.recebidoEm, grupo ?? id());
    }

    return { receber, indisponivel, mudarFonte };
  }

  const api = { preferencias, prioridades, normalizarHistorico, resumoPorOrigem, observarHorta };
  if (typeof module === "object") {
    module.exports = api;
    return;
  }
  const horta = escopo.HortaInteligente ??= {};
  function mudarHistorico(atualizar, novos = []) {
    const ajustes = horta.configuracoes;
    return ajustes.pronto.then(() => {
      const historico = normalizarHistorico(ajustes.obter("notificacoes.historico"));
      const registros = normalizarHistorico(atualizar(historico));
      ajustes.alterar("notificacoes.historico", registros);
      if (novos.length) {
        const aceitos = new Set(registros.map(registro => registro.id));
        document.dispatchEvent(new CustomEvent("notificacoesnovas", {
          detail: novos.filter(item => aceitos.has(item.id)),
        }));
      }
    });
  }
  const fluxo = observarHorta({
    id: () => escopo.crypto.randomUUID(),
    publicar: novos => void mudarHistorico(historico => {
      const existentes = new Set(historico.map(item => item.dedupeKey));
      return [...historico, ...novos.filter(item => !existentes.has(item.dedupeKey))];
    }, novos),
  });
  horta.notificacoes = Object.freeze({
    ...fluxo, preferencias, normalizarHistorico, prioridades,
    listar: () => normalizarHistorico(horta.configuracoes.obter("notificacoes.historico")),
    resumo: () => resumoPorOrigem(horta.notificacoes.listar()),
    atualizar: (ids, campo) => {
      if (!["readAt", "dismissedAt"].includes(campo)) return;
      const alvo = new Set(ids);
      return mudarHistorico(historico => historico.map(item =>
        alvo.has(item.id) && !item[campo] ? { ...item, [campo]: Date.now() } : item));
    },
  });
})(globalThis);
