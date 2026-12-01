(function prepararPainel(escopo) {
  "use strict";

  const horta = escopo.HortaInteligente;
  const { fases, validar, validadeMs } = horta.telemetriaV5;
  const horario = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const numero = new Intl.NumberFormat("pt-BR");
  const titulosConexao = {
    aguardando: "Aguardando Arduino", procurando: "Procurando Arduino",
    sincronizando: "Porta aberta · aguardando dados", conectado: "Telemetria recebida",
    desconectado: "Conexão interrompida", desatualizado: "Dados desatualizados",
    "sem-telemetria": "Sem telemetria V5", incompativel: "Protocolo anterior detectado",
    "acesso-porta": "Porta ocupada ou acesso negado", erro: "Erro de comunicação",
  };
  const tonsFase = {
    NORMAL: "normal", CONFIRMACAO: "atencao", REPOSICAO: "reposicao",
    REARME: "atencao", AGUARDA_NIVEL: "atencao", PROTECAO: "falha", REARME_PROTECAO: "atencao",
  };
  const elemento = id => document.getElementById(id);
  const aviso = elemento("aviso-sistema");
  const listaAtividades = elemento("lista-atividades");
  const detalhes = elemento("painel-detalhes");
  const instrumento = elemento("instrumento-automacao");
  const progresso = elemento("progresso-automacao");
  const botaoPausar = elemento("botao-pausar");
  const eventos = [];
  const abas = [...document.querySelectorAll(".abas-cartao [role=tab]")];

  function atualizarVisibilidadeInstrumento() {
    instrumento.dataset.oculto = String(Boolean(document.hidden));
  }
  document.addEventListener("visibilitychange", atualizarVisibilidadeInstrumento);
  atualizarVisibilidadeInstrumento();

  let demonstracao = false;
  let ultimo = null;
  let pausado = false;
  let observacaoPausada = null;
  let conexao = { estado: "aguardando" };
  let portaConfirmada = null;
  let ultimoDiagnostico = null;
  let quadro = null;
  let origemDetalhes = null;
  let ultimaRenderizacao = "";
  let atividadesMudaram = false;
  let totalLeituras = 0;
  let haviaTelemetria = false;

  function texto(id, valor) {
    const no = elemento(id);
    if (no.textContent !== String(valor)) no.textContent = valor;
  }

  function emitir(tipo, detalhesEvento = {}) {
    document.dispatchEvent(new CustomEvent("eventohorta", { detail: { tipo, ...detalhesEvento } }));
  }

  function duracao(s) {
    if (s == null) return "—";
    const horas = Math.floor(s / 3600);
    return [horas, Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, "0")).join(":");
  }

  function registrar(titulo, instante, tipo = "sistema", tom = "atencao") {
    eventos.unshift({ titulo, instante, tipo, tom });
    if (eventos.length > 5) eventos.pop();
    atividadesMudaram = true;
  }

  function renderizarAtividade() {
    if (pausado || !atividadesMudaram) return;
    const itens = eventos.map(evento => {
      const item = document.createElement("li");
      const descricao = document.createElement("span");
      const titulo = document.createElement("strong");
      const hora = document.createElement("time");
      item.dataset.tipo = evento.tipo;
      item.dataset.tom = evento.tom;
      descricao.className = "texto-atividade";
      titulo.textContent = evento.titulo;
      descricao.append(titulo);
      hora.dateTime = new Date(evento.instante).toISOString();
      hora.textContent = horario.format(evento.instante);
      item.append(descricao, hora);
      return item;
    });
    listaAtividades.replaceChildren(...itens);
    atividadesMudaram = false;
  }

  function resumo(atual, visto, estadoTransporte) {
    if (!visto) return { fase: titulosConexao[estadoTransporte], nivel: "—", bomba: "—", lcd: "—" };
    return {
      fase: atual ? fases[visto.fase].titulo : `Último estado observado às ${horario.format(visto.recebidoEm)} · ${fases[visto.fase].titulo}`,
      nivel: visto.nivel === "BAIXO" ? "Baixo" : "Normal",
      bomba: visto.bombaLigada ? "Ligada" : "Desligada",
      lcd: visto.lcd === "OK" ? "Disponível" : "Indisponível",
    };
  }

  function renderizar() {
    const agora = Date.now();
    const idade = ultimo ? Math.max(0, agora - ultimo.recebidoEm) : null;
    const desatualizado = conexao.estado === "conectado" && idade >= validadeMs;
    const estadoTransporte = desatualizado ? "desatualizado" : conexao.estado;
    const atual = !pausado && estadoTransporte === "conectado" && Boolean(ultimo);
    const visto = pausado ? observacaoPausada : ultimo;
    const origem = demonstracao ? "Demonstração" : "Arduino Serial · V5";
    const info = resumo(atual, visto, estadoTransporte);
    const estadoConexao = titulosConexao[estadoTransporte];
    const rotulo = pausado ? `Visualização pausada · ${estadoConexao}` : estadoConexao;
    const fase = visto && fases[visto.fase];
    const contagem = atual && visto.restanteS != null && (visto.restanteS === 0 || idade < visto.restanteS * 1000)
      ? `${visto.restanteS} s` : "";
    const idadeTexto = idade == null ? "Aguardando dados" : `${Math.floor(idade / 1000)} s atrás`;
    const avisoTransporte = pausado
      ? "Visualização pausada. O Arduino funciona de forma autônoma enquanto alimentado."
      : desatualizado ? "Nenhuma telemetria recente. Confira a conexão ou aguarde a próxima leitura."
        : estadoTransporte !== "conectado" ? conexao.mensagem
          : visto.estado === "ERRO" ? "Proteção da bomba ativa. O Arduino aguarda nível normal contínuo." : "";
    const atualizacao = JSON.stringify([totalLeituras, rotulo, contagem, idadeTexto, idade != null && idade < 300, avisoTransporte, ultimoDiagnostico, conexao.porta, portaConfirmada, pausado, detalhes.open]);
    if (atualizacao === ultimaRenderizacao) return;
    ultimaRenderizacao = atualizacao;

    document.body.dataset.origemTelemetria = demonstracao ? "simulador" : "arduino";
    document.body.classList.toggle("dados-pausados", pausado);
    document.body.classList.toggle("dados-desatualizados", estadoTransporte === "desatualizado");
    const estadoVisual = atual ? "conectado"
      : pausado ? "pausado" : estadoTransporte === "erro" ? "erro" : "desconectado";
    elemento("estado-cabecalho").dataset.estado = estadoVisual;
    elemento("cartao-arduino").dataset.conexao = estadoTransporte === "conectado" ? "conectado" : estadoVisual;
    elemento("fase-automacao").dataset.fase = atual ? visto.fase : "";
    elemento("fase-automacao").dataset.protecao = String(atual && visto.estado === "ERRO");
    texto("texto-estado-cabecalho", rotulo);
    texto("estado-arduino", estadoConexao);
    texto("nome-fonte-dados", demonstracao ? origem : "Arduino Serial");
    texto("sigla-fonte-dados", demonstracao ? "SIM" : "USB");
    texto("nome-fonte-fluxo", origem);
    texto("estado-fluxo", estadoConexao);
    texto("texto-fonte-rodape", origem);
    texto("tempo-relativo", ultimo ? `${horario.format(ultimo.recebidoEm)} · ${idadeTexto}` : "—");
    const carimbo = elemento("tempo-relativo").closest(".carimbo-atualizacao");
    if (carimbo) carimbo.dataset.atual = String(atual);
    carimbo?.classList.toggle("leitura-recebida", atual && idade < 300
      && document.documentElement.dataset.indicadorNovaLeituraAtivo !== "false"
      && document.documentElement.dataset.animacoesAtivas !== "false");
    const observacao = visto && !atual ? "Último estado observado às " + horario.format(visto.recebidoEm) : "";
    texto("fase-automacao", observacao ? fase.titulo : info.fase);
    texto("observacao-automacao", observacao);
    elemento("observacao-automacao").hidden = !observacao;
    texto("nivel-agua", info.nivel);
    texto("bomba-comando", info.bomba);
    texto("lcd-arduino", info.lcd);
    texto("valor-contagem-automacao", contagem);
    texto("rotulo-contagem-automacao", contagem ? fase.contagem : "");
    elemento("contagem-automacao").hidden = !contagem;
    instrumento.dataset.fase = atual ? visto.fase : "";
    instrumento.dataset.nivel = atual ? visto.nivel : "";
    if (contagem) {
      progresso.max = fase.limite;
      progresso.value = visto.restanteS;
    } else {
      progresso.value = 0;
    }
    texto("acionamentos-v5", visto ? numero.format(visto.acionamentos) : "—");
    texto("titulo-metricas-v5", visto && !atual ? "Última sessão observada" : "Sessão do Arduino");
    texto("uptime-v5", duracao(visto?.tempoLigadoS));
    texto("ultimo-acionamento-v5", duracao(visto?.desdeUltimoS));
    texto("porta-arduino", conexao.porta ?? portaConfirmada ?? "Busca automática");
    texto("resumo-painel", atual ? "" : "Sem dados atuais.");
    aviso.hidden = !avisoTransporte;
    texto("texto-aviso-sistema", avisoTransporte ?? "");
    renderizarAtividade();

    if (detalhes.open) {
      const porta = conexao.porta === "Busca automática" ? null : conexao.porta;
      const portaObservada = portaConfirmada && portaConfirmada !== porta
        ? `Última confirmada: ${portaConfirmada}` : "";
      const descricao = atual ? "" : desatualizado ? avisoTransporte : conexao.mensagem ?? "";
      detalhes.dataset.conexao = estadoVisual;
      texto("estado-painel-detalhes", rotulo);
      texto("valor-painel-detalhes", origem);
      texto("descricao-painel-detalhes", descricao);
      elemento("descricao-painel-detalhes").hidden = !descricao;
      texto("valor-metrica-um", [porta, portaObservada].filter(Boolean).join(" · "));
      elemento("linha-diagnostico-porta").hidden = !porta && !portaObservada;
      texto("valor-metrica-dois", ultimo ? `${horario.format(ultimo.recebidoEm)} · ${idadeTexto}` : "");
      elemento("linha-diagnostico-telemetria").hidden = !ultimo;
      texto("valor-metrica-tres", visto ? `${atual ? "" : "Última observação · "}${visto.fase} · LCD ${info.lcd.toLowerCase()}` : "");
      elemento("linha-diagnostico-fase").hidden = !visto;
      texto("diagnostico-v5", ultimoDiagnostico ?? "");
      elemento("linha-diagnostico-mensagem").hidden = !ultimoDiagnostico;
    }

    document.dispatchEvent(new CustomEvent("dadoshortaatualizados", { detail: {
      ...info, atual, origem, conexao: rotulo, tomFase: atual ? tonsFase[visto.fase] : "",
      ultimaAtualizacao: ultimo?.ultimaAtualizacao, totalLeituras,
      santuario: {
        titulo: fase?.titulo ?? info.fase, observacao, aviso: avisoTransporte ?? "",
        acionamentos: visto ? numero.format(visto.acionamentos) : "—",
        uptime: duracao(visto?.tempoLigadoS), ultimo: duracao(visto?.desdeUltimoS),
        fase: atual ? visto.fase : "",
        contagem: contagem ? { segundos: visto.restanteS, limite: fase.limite, rotulo: fase.contagem } : null,
      },
    } }));
  }

  function agendarRenderizacao() {
    if (quadro !== null) return;
    quadro = escopo.requestAnimationFrame(() => {
      quadro = null;
      renderizar();
    });
  }

  function receberLeitura(dados) {
    if (!validar(dados) || dados.fonteDados !== (demonstracao ? "simulador" : "arduino-serial")) return false;
    if (!dados.estadoArduino?.porta || typeof dados.estadoArduino.porta !== "string") return false;
    const instante = Date.parse(dados.ultimaAtualizacao);
    if (!Number.isFinite(instante)) return false;
    const recebidoEm = Math.min(instante, Date.now());
    const anterior = ultimo;
    const continua = haviaTelemetria && recebidoEm - anterior.recebidoEm < validadeMs
      && dados.estadoArduino.porta === anterior.estadoArduino.porta;
    const reinicio = anterior && dados.estadoArduino.porta === anterior.estadoArduino.porta
      && (dados.tempoLigadoS < anterior.tempoLigadoS || dados.acionamentos < anterior.acionamentos);
    ultimo = { ...dados, recebidoEm };
    totalLeituras++;
    portaConfirmada = dados.estadoArduino.porta;
    conexao = { estado: "conectado", porta: portaConfirmada, mensagem: "Telemetria V5 recebida." };

    if (reinicio) {
      registrar("Possível reinício do Arduino", recebidoEm);
    } else if (continua) {
      if (anterior.fase !== dados.fase) {
        registrar(fases[dados.fase].titulo, recebidoEm, dados.estado === "ERRO" ? "atencao" : "sistema", tonsFase[dados.fase]);
        if (!pausado) texto("anuncio-atividade", fases[dados.fase].titulo);
      }
      if (anterior.lcd !== dados.lcd) {
        registrar(dados.lcd === "OK" ? "LCD disponível" : "LCD indisponível", recebidoEm, "sistema", dados.lcd === "OK" ? "normal" : "falha");
      }
      if (anterior.bombaLigada !== dados.bombaLigada) {
        emitir("atuador", { alvo: "bomba", ligado: dados.bombaLigada });
      }
    }
    if (!continua) {
      horta.inicializacao?.confirmarPrimeiraLeitura();
      emitir("conexao", { estado: "conectado" });
    }
    haviaTelemetria = true;
    agendarRenderizacao();
    return true;
  }

  function informarEstado(dados) {
    if (!Object.hasOwn(titulosConexao, dados?.estado)) return;
    portaConfirmada = dados.portaConfirmada ?? portaConfirmada;
    // O anúncio do transporte antecede o pacote e não basta para confirmar este painel.
    if (dados.estado === "conectado") return;
    const anterior = haviaTelemetria;
    haviaTelemetria = false;
    conexao = dados;
    horta.inicializacao?.informarEstadoDaFonte(dados);
    if (["incompativel", "acesso-porta", "erro", "sem-telemetria"].includes(dados.estado)) {
      ultimoDiagnostico = dados.mensagem;
    }
    if (anterior) {
      registrar(titulosConexao[dados.estado], Date.now(), "atencao", dados.estado === "erro" ? "falha" : "atencao");
      emitir("conexao", { estado: dados.estado });
    }
    agendarRenderizacao();
  }

  function informarDiagnostico(dados) {
    if (!dados) return;
    const recebido = Date.parse(dados.horario);
    const quando = Number.isFinite(recebido) ? ` · ${horario.format(recebido)}` : "";
    ultimoDiagnostico = `${dados.mensagem} · ${dados.porta}${quando}`;
    agendarRenderizacao();
  }

  function ativarAba(botao, focar = false) {
    const mudou = botao.getAttribute("aria-selected") !== "true";
    abas.forEach(aba => {
      const ativa = aba === botao;
      aba.setAttribute("aria-selected", String(ativa));
      aba.tabIndex = ativa ? 0 : -1;
      elemento(aba.getAttribute("aria-controls")).hidden = !ativa;
    });
    if (mudou) emitir("aba", { acao: "ativou", alvo: botao.id });
    if (focar) botao.focus();
  }

  for (const [indice, aba] of abas.entries()) {
    aba.addEventListener("click", () => ativarAba(aba));
    aba.addEventListener("keydown", evento => {
      const destino = { Home: 0, End: abas.length - 1,
        ArrowLeft: (indice - 1 + abas.length) % abas.length, ArrowRight: (indice + 1) % abas.length }[evento.key];
      if (destino === undefined) return;
      evento.preventDefault();
      ativarAba(abas[destino], true);
    });
  }

  botaoPausar.addEventListener("click", () => {
    pausado = !pausado;
    observacaoPausada = pausado ? ultimo : null;
    botaoPausar.setAttribute("aria-pressed", String(pausado));
    botaoPausar.setAttribute("aria-label", pausado ? "Retomar visualização" : "Pausar visualização");
    texto("texto-botao-pausar", pausado ? "Retomar" : "Pausar");
    emitir("monitoramento", { acao: pausado ? "pausou" : "retomou" });
    renderizar();
  });

  function fecharDetalhes() {
    if (!detalhes.open) return;
    if (horta.interfaceSistema?.fecharDialogoComTransicao) horta.interfaceSistema.fecharDialogoComTransicao(detalhes);
    else detalhes.close();
  }

  function abrirDiagnostico(evento) {
    origemDetalhes = evento.currentTarget;
    document.documentElement.classList.add("detalhes-abertos");
    detalhes.showModal();
    renderizar();
    emitir("detalhes", { acao: "abriu", alvo: "arduino" });
  }
  document.querySelector("[data-abrir-detalhes=arduino]").addEventListener("click", abrirDiagnostico);
  elemento("diagnostico-configuracoes").addEventListener("click", async () => {
    const dialogo = elemento("central-configuracoes");
    const fechou = await horta.interfaceSistema.fecharDialogoComTransicao(dialogo);
    if (fechou && !detalhes.open) abrirDiagnostico({ currentTarget: elemento("experiencia-mais") });
  });
  elemento("san3d-diagnostico").addEventListener("click", abrirDiagnostico);
  elemento("botao-fechar-detalhes").addEventListener("click", fecharDetalhes);
  detalhes.addEventListener("click", evento => {
    if (evento.target === detalhes) fecharDetalhes();
  });
  detalhes.addEventListener("cancel", evento => { evento.preventDefault(); fecharDetalhes(); });
  detalhes.addEventListener("close", () => {
    document.documentElement.classList.remove("detalhes-abertos");
    origemDetalhes?.focus({ preventScroll: true });
    emitir("detalhes", { acao: "fechou", alvo: "arduino" });
  });

  document.addEventListener("visibilitychange", () => {
    document.documentElement.classList.toggle("pagina-oculta", document.hidden);
    if (!document.hidden) renderizar();
  });

  let fonte;
  const seletorFonte = elemento("seletor-fonte-dados");
  const ponteSerial = Boolean(escopo.ponteHorta?.serial);

  function iniciarFonte(criar, trocar = false) {
    try {
      if (trocar) {
        fonte?.parar?.();
        ultimo = observacaoPausada = portaConfirmada = ultimoDiagnostico = null;
        haviaTelemetria = false;
        totalLeituras = 0;
        eventos.length = 0;
        listaAtividades.replaceChildren();
        atividadesMudaram = false;
        ultimaRenderizacao = "";
      }
      fonte = criar();
      demonstracao = fonte.tipoFonte === "simulador";
      seletorFonte.value = demonstracao ? "simulador" : "arduino";
      conexao = { estado: "aguardando", mensagem: demonstracao ? "Aguardando dados da demonstração." : "Aguardando Arduino." };
      if (trocar) renderizar();
      else horta.inicializacao?.configurarFonte(fonte);
      fonte.iniciar(receberLeitura, informarEstado, informarDiagnostico);
    } catch {
      const mensagem = "Não foi possível iniciar a fonte de telemetria.";
      horta.inicializacao?.informarFalha(mensagem);
      informarEstado({ estado: "erro", mensagem });
    }
  }

  seletorFonte.hidden = !ponteSerial;
  seletorFonte.addEventListener("change", () => {
    const tipo = seletorFonte.value;
    if (!ponteSerial || fonte?.tipoFonte === tipo) return;
    if (tipo === "simulador") iniciarFonte(horta.criarFonteSimulada, true);
    if (tipo === "arduino") iniciarFonte(horta.criarFonteDados, true);
  });
  iniciarFonte(horta.criarFonteDados);
  // Os consumidores de Configurações e Ambiente já estão inscritos no DOMContentLoaded.
  document.addEventListener("DOMContentLoaded", () => {
    ultimaRenderizacao = "";
    renderizar();
  }, { once: true });
  const relogio = escopo.setInterval(renderizar, 250);
  escopo.addEventListener("pagehide", evento => {
    if (evento.persisted) return;
    escopo.clearInterval(relogio);
    if (quadro !== null) escopo.cancelAnimationFrame(quadro);
    fonte?.parar?.();
  });
})(window);
