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
    tela.classList.add("origin-reproduzindo");
    Promise.resolve(configuracoes?.pronto).catch(() => {}).then(() => {
      if (!saindo) escopo.HortaInteligente?.sons?.iniciarAmbienteDaOrigin();
    });
    escopo.setTimeout(concluirIntroducao, 4800);
  }

  function prepararSantuario() {
    painel.hidden = false;
    const cena = document.querySelector("#santuario .santuario-cena img");
    const liberar = () => {
      essencialPronto = true;
      tela.setAttribute("aria-busy", "false");
      tentarEntradaAutomatica();
    };
    if (cena?.decode || configuracoes?.pronto) {
      Promise.allSettled([cena?.decode?.(), configuracoes?.pronto]).then(liberar);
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
