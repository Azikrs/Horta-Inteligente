(function prepararInicializacao(escopo) {
  "use strict";

  const tela = document.querySelector("#tela-inicializacao");
  const painel = document.querySelector("#painel-aplicacao");
  if (!tela || !painel) return;

  const opcoes = document.querySelector(".origin-opcoes");
  const continuar = document.querySelector("#pular-abertura");
  const estado = document.querySelector("#estado-inicializacao");
  const descricao = document.querySelector("#descricao-inicializacao");
  const configuracoes = escopo.HortaInteligente?.configuracoes;
  const validadeMs = escopo.HortaInteligente.telemetriaV5.validadeMs;
  const preferenciaMovimento = escopo.matchMedia("(prefers-reduced-motion: reduce)");
  let essencialPronto = false;
  let ultimaLeituraEm = null;
  let demonstracao = false;
  let saindo = false;
  let introducaoTerminou = false;
  let comecou = false;
  let pediuEntrada = false;
  const duracaoIntro = 4800;
  let inicioMarca, terminoMarca, quadrosPausados = [], tempoRestante;

  function temTelemetriaRecente() {
    return ultimaLeituraEm !== null && Date.now() - ultimaLeituraEm < validadeMs;
  }

  function movimentoReduzido() {
    const { movimentoReduzido, animacoesAtivas } = document.documentElement.dataset;
    return preferenciaMovimento.matches || movimentoReduzido === "true" || animacoesAtivas === "false";
  }

  function atualizarOpcoes() {
    if (!saindo) {
      const telemetriaValida = temTelemetriaRecente();
      if (!telemetriaValida && ultimaLeituraEm !== null) {
        informarIndisponibilidade("Dados desatualizados", "A busca continua automaticamente.");
      }
      opcoes.hidden = !essencialPronto;
      continuar.disabled = telemetriaValida || pediuEntrada;
      opcoes.dataset.conectado = String(telemetriaValida);
    }
  }

  function concluir() {
    tela.hidden = true;
    tela.setAttribute("aria-hidden", "true");
    painel.removeAttribute("inert");
    painel.setAttribute("aria-hidden", "false");
    document.body.classList.remove("inicializacao-ativa", "origin-saindo", "origin-fallback");
    delete document.body.dataset.originDockMedido;
    document.body.classList.add("painel-visivel");
    const titulo = document.querySelector("#santuario-titulo");
    titulo?.focus({ preventScroll: true });
  }

  function concluirIntroducao() {
    if (introducaoTerminou) return;
    introducaoTerminou = true;
    const horta = escopo.HortaInteligente;
    horta.sons?.prepararSalaMusicalDaOrigin();
    void horta.estacao?.retomarMusicaAposOrigin().catch(() => {});
    tentarEntradaAutomatica();
  }

  function abrirCirculo() {
    const circulo = document.querySelector("#origin-circulo");
    if (!circulo?.animate || !escopo.CSS?.supports("r", "1px")) return false;
    const { width, height } = tela.getBoundingClientRect();
    const raio = Math.hypot(width / 2, height * 0.57) + 2;
    circulo.animate([{ r: "0px" }, { r: `${raio}px` }], {
      delay: 120, duration: 880, easing: "cubic-bezier(.65, 0, .2, 1)", fill: "both",
    });
    return true;
  }

  function entrar() {
    if (!essencialPronto || !introducaoTerminou || saindo) return;
    saindo = true;
    continuar.disabled = true;
    tela.setAttribute("aria-busy", "false");
    tela.dispatchEvent(new CustomEvent("encerramentoinicializacao"));
    const dissolver = movimentoReduzido() || !abrirCirculo();
    if (dissolver) document.body.classList.add("origin-fallback");
    document.body.classList.add("origin-saindo");
    escopo.setTimeout(concluir, dissolver ? 500 : 1250);
  }

  function tentarEntradaAutomatica() {
    atualizarOpcoes();
    if (temTelemetriaRecente() || pediuEntrada) entrar();
  }

  function iniciarMarca() {
    if (comecou) return;
    comecou = true;
    inicioMarca = Date.now();
    tela.classList.add("origin-reproduzindo");
    Promise.resolve(configuracoes?.pronto).catch(() => {}).then(() => {
      if (!saindo) escopo.HortaInteligente?.sons?.iniciarAmbienteDaOrigin();
    });
    terminoMarca = escopo.setTimeout(concluirIntroducao, duracaoIntro);
    escopo.setTimeout(() => {
      if (essencialPronto || movimentoReduzido()) return;
      quadrosPausados = (tela.getAnimations?.({ subtree: true }) ?? []).filter(animacao =>
        ["origin-texto-sair", "origin-entrada"].includes(animacao.animationName));
      if (!quadrosPausados.length) return;
      tempoRestante = Math.max(0, duracaoIntro - (Date.now() - inicioMarca));
      escopo.clearTimeout(terminoMarca);
      for (const animacao of quadrosPausados) animacao.pause();
    }, 3150);
  }

  async function aquecerInterface() {
    const horta = escopo.HortaInteligente;
    if ((!horta.aquecerDockDaOrigin && !horta.aquecerCrystalDaOrigin) || movimentoReduzido()) return;
    const controlador = new AbortController();
    const sinal = controlador.signal;
    const limite = escopo.setTimeout(() => controlador.abort(), Math.max(0, 3100 - (Date.now() - (inicioMarca ?? Date.now()))));
    const proximoQuadro = () => new Promise(resolve => {
      if (sinal.aborted) return resolve();
      const id = escopo.requestAnimationFrame(() => {
        sinal.removeEventListener("abort", aoCancelar);
        resolve();
      });
      function aoCancelar() {
        escopo.cancelAnimationFrame(id);
        resolve();
      }
      sinal.addEventListener("abort", aoCancelar, { once: true });
    });
    document.body.dataset.originAquecendo = "";
    document.body.dataset.originDockMedido = "";
    try {
      await proximoQuadro();
      await new Promise(resolve => {
        if (sinal.aborted) return resolve();
        const terminar = () => {
          sinal.removeEventListener("abort", terminar);
          resolve();
        };
        sinal.addEventListener("abort", terminar, { once: true });
        Promise.resolve(horta.estacao?.pronto).then(terminar, terminar);
      });
      await horta.aquecerDockDaOrigin?.(proximoQuadro, sinal);
      await proximoQuadro();
      await horta.aquecerCrystalDaOrigin?.(proximoQuadro, sinal);
    } finally {
      escopo.clearTimeout(limite);
      delete document.body.dataset.originAquecendo;
    }
  }

  function prepararSantuario() {
    painel.hidden = false;
    const cena = document.querySelector("#santuario .santuario-cena img");
    const liberar = () => {
      essencialPronto = true;
      tela.setAttribute("aria-busy", "false");
      if (comecou) {
        const restante = quadroRestante();
        opcoes.style?.setProperty("--origin-opcoes-atraso", `${restante}ms`);
        if (quadrosPausados.length) {
          for (const animacao of quadrosPausados) animacao.play();
          quadrosPausados = [];
          terminoMarca = escopo.setTimeout(concluirIntroducao, restante);
        }
      }
      tentarEntradaAutomatica();
    };
    function quadroRestante() {
      return tempoRestante ?? Math.max(0, duracaoIntro - (Date.now() - inicioMarca));
    }
    if (cena?.decode || configuracoes?.pronto || document.fonts?.ready) {
      const recursos = [cena?.decode?.(), configuracoes?.pronto, document.fonts?.ready];
      const pronto = Promise.allSettled(recursos);
      if (escopo.HortaInteligente.aquecerDockDaOrigin || escopo.HortaInteligente.aquecerCrystalDaOrigin) {
        pronto.then(aquecerInterface).then(liberar, liberar);
      } else pronto.then(liberar);
    } else liberar();

    function comJanelaVisivel() {
      if (document.visibilityState === "hidden") return;
      document.removeEventListener?.("visibilitychange", comJanelaVisivel);
      iniciarMarca();
    }
    if (document.visibilityState === "hidden") {
      document.addEventListener("visibilitychange", comJanelaVisivel);
    } else comJanelaVisivel();
  }

  function pedirEntrada() {
    if (!essencialPronto || saindo) return;
    pediuEntrada = true;
    continuar.disabled = true;
    tentarEntradaAutomatica();
  }

  continuar.addEventListener("click", pedirEntrada);
  escopo.addEventListener("keydown", evento => {
    if (!essencialPronto || saindo || evento.key !== "Escape" || evento.defaultPrevented
        || document.querySelector("dialog[open]")?.open) return;
    evento.preventDefault();
    pedirEntrada();
  });

  const horta = escopo.HortaInteligente ?? {};
  function informarIndisponibilidade(titulo, mensagem) {
    ultimaLeituraEm = null;
    estado.textContent = titulo;
    descricao.textContent = mensagem;
  }

  horta.inicializacao = Object.freeze({
    configurarFonte(fonte) {
      demonstracao = (fonte?.tipoFonte ?? fonte?.tipo) === "simulador";
      if (demonstracao) {
        estado.textContent = "Preparando demonstração";
        descricao.textContent = "Aguardando os dados simulados.";
        continuar.textContent = "Continuar para o Santuário";
      }
    },
    informarLeituraValida(versao, recebidoEm) {
      if (saindo || Date.now() - recebidoEm >= validadeMs) return;
      if (!demonstracao && versao !== "V6") {
        informarIndisponibilidade("Telemetria V5 recebida", "A entrada automática requer o Arduino com firmware V6.");
        atualizarOpcoes();
        return;
      }
      ultimaLeituraEm = recebidoEm;
      estado.textContent = demonstracao ? "Demonstração ativa" : "Arduino conectado";
      descricao.textContent = demonstracao ? "Dados simulados recebidos." : "Telemetria recebida.";
      tentarEntradaAutomatica();
    },
    informarEstadoDaFonte(dados) {
      if (saindo) return;
      const titulos = {
        sincronizando: "Aguardando telemetria",
        "sem-telemetria": "Sem telemetria válida",
        "acesso-porta": "Porta ocupada ou acesso negado",
        incompativel: "Protocolo incompatível",
        erro: "Falha de comunicação",
        desatualizado: "Dados desatualizados",
        desconectado: "Conexão interrompida",
      };
      informarIndisponibilidade(demonstracao ? "Demonstração" : titulos[dados?.estado] ?? "Procurando Arduino",
        dados?.mensagem || "A busca continuará no Santuário.");
      atualizarOpcoes();
    },
    informarFalha(mensagem) {
      if (saindo) return;
      informarIndisponibilidade("Falha de comunicação", mensagem);
      atualizarOpcoes();
    },
    estaConcluida: () => saindo,
  });
  escopo.HortaInteligente = horta;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", prepararSantuario, { once: true });
  } else prepararSantuario();
})(window);
