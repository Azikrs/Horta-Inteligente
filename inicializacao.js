(function prepararInicializacao(escopo) {
  "use strict";

  const tela = document.querySelector("#tela-inicializacao");
  const painel = document.querySelector("#painel-aplicacao");
  if (!tela || !painel) return;

  const audio = typeof escopo.Audio === "function"
    ? new escopo.Audio("recursos/origin/entrada-texto.wav") : null;
  if (audio) {
    audio.id = "origin-audio";
    audio.hidden = true;
    tela.append(audio);
  }
  const opcoes = document.querySelector(".origin-opcoes");
  const continuar = document.querySelector("#pular-abertura");
  const estado = document.querySelector("#estado-inicializacao");
  const descricao = document.querySelector("#descricao-inicializacao");
  const configuracoes = escopo.HortaInteligente?.configuracoes;
  const preferenciaMovimento = escopo.matchMedia("(prefers-reduced-motion: reduce)");
  let essencialPronto = false;
  let telemetriaValida = false;
  let demonstracao = false;
  let saindo = false;
  let introducaoTerminou = false;
  let comecou = false;
  let pediuEntrada = false;

  function movimentoReduzido() {
    const { movimentoReduzido, animacoesAtivas } = document.documentElement.dataset;
    return preferenciaMovimento.matches || movimentoReduzido === "true" || animacoesAtivas === "false";
  }

  function atualizarOpcoes() {
    if (!saindo) {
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
    const { sons, estacao } = escopo.HortaInteligente ?? {};
    sons?.prepararSalaDaOrigin();
    void estacao?.iniciarMusicaAposOrigin().catch(() => {});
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
    if (telemetriaValida || pediuEntrada) entrar();
  }

  function iniciarMarca() {
    if (comecou) return;
    comecou = true;
    tela.classList.add("origin-reproduzindo");
    escopo.setTimeout(tocarEntradaDoTexto, 180);
    escopo.setTimeout(concluirIntroducao, 2920);
  }

  function tocarEntradaDoTexto() {
    const volume = configuracoes?.obter("audio.efeitos.volume", .32) ?? .32;
    const permitido = volume > 0
      && configuracoes?.obter("audio.somGeralAtivo", true) !== false
      && configuracoes?.obter("audio.efeitos.ativo", true) !== false
      && !configuracoes?.obter("acessibilidade.silenciarTudo", false);
    if (!permitido || !audio) return;

    audio.volume = volume;
    void audio.play().catch(() => {});
  }

  function prepararSantuario() {
    painel.hidden = false;
    const cena = document.querySelector("#santuario .santuario-cena img");
    const liberar = () => {
      essencialPronto = true;
      tela.setAttribute("aria-busy", "false");
      tentarEntradaAutomatica();
    };
    if (cena?.decode) cena.decode().then(liberar, liberar);
    else liberar();

    function comJanelaVisivel() {
      if (document.visibilityState === "hidden") return;
      document.removeEventListener?.("visibilitychange", comJanelaVisivel);
      const limite = escopo.setTimeout(iniciarMarca, 700);
      Promise.resolve(configuracoes?.pronto).then(() => {
        if (comecou) return;
        escopo.clearTimeout(limite);
        iniciarMarca();
      }, () => iniciarMarca());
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
  horta.inicializacao = Object.freeze({
    configurarFonte(fonte) {
      demonstracao = (fonte?.tipoFonte ?? fonte?.tipo) === "simulador";
      if (demonstracao) {
        estado.textContent = "Preparando demonstração";
        descricao.textContent = "Aguardando os dados simulados.";
        continuar.textContent = "Continuar para o Santuário";
      }
    },
    confirmarPrimeiraLeitura() {
      telemetriaValida = true;
      estado.textContent = demonstracao ? "Demonstração ativa" : "Arduino conectado";
      descricao.textContent = demonstracao ? "Dados simulados recebidos." : "Telemetria recebida.";
      tentarEntradaAutomatica();
    },
    informarEstadoDaFonte(dados) {
      telemetriaValida = false;
      const titulos = {
        sincronizando: "Aguardando telemetria",
        "sem-telemetria": "Sem telemetria válida",
        "acesso-porta": "Porta ocupada ou acesso negado",
        incompativel: "Protocolo incompatível",
        erro: "Falha de comunicação",
      };
      estado.textContent = demonstracao ? "Demonstração" : titulos[dados?.estado] ?? "Procurando Arduino";
      descricao.textContent = dados?.mensagem || "A busca continuará no Santuário.";
      atualizarOpcoes();
    },
    informarFalha(mensagem) {
      telemetriaValida = false;
      estado.textContent = "Falha de comunicação";
      descricao.textContent = mensagem;
      atualizarOpcoes();
    },
    estaConcluida: () => saindo,
  });
  escopo.HortaInteligente = horta;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", prepararSantuario, { once: true });
  } else prepararSantuario();
})(window);
