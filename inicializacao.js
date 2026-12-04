(function prepararInicializacao(escopo) {
  "use strict";

  const tela = document.querySelector("#tela-inicializacao");
  const painel = document.querySelector("#painel-aplicacao");
  if (!tela || !painel) return;

  const audio = typeof escopo.Audio === "function"
    ? new escopo.Audio("recursos/origin/nature-logo.mp3") : null;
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
  let podeEntrarAutomaticamente = false;
  let comecou = false;

  function movimentoReduzido() {
    const { movimentoReduzido, animacoesAtivas } = document.documentElement.dataset;
    return preferenciaMovimento.matches || movimentoReduzido === "true" || animacoesAtivas === "false";
  }

  function atualizarOpcoes() {
    if (!saindo) {
      opcoes.hidden = !essencialPronto;
      continuar.disabled = telemetriaValida;
      opcoes.dataset.conectado = String(telemetriaValida);
    }
  }

  function concluir() {
    tela.hidden = true;
    tela.setAttribute("aria-hidden", "true");
    painel.removeAttribute("inert");
    painel.setAttribute("aria-hidden", "false");
    document.body.classList.remove("inicializacao-ativa", "origin-saindo");
    document.body.classList.add("painel-visivel");
    const titulo = document.querySelector("#santuario-titulo");
    titulo?.focus({ preventScroll: true });
  }

  async function acompanharChegada() {
    const tocando = await escopo.HortaInteligente?.estacao?.iniciarMusicaDaChegada?.().catch(() => false);
    if (!tocando || !audio || audio.paused) return;
    const volume = audio.volume;
    const inicio = escopo.performance.now();
    function reduzir(agora) {
      const parte = Math.min(1, (agora - inicio) / 1200);
      audio.volume = volume * (1 - parte);
      if (parte < 1 && !audio.ended) escopo.requestAnimationFrame(reduzir);
      else audio.pause();
    }
    escopo.requestAnimationFrame(reduzir);
  }

  function entrar() {
    if (!essencialPronto || saindo) return;
    saindo = true;
    continuar.disabled = true;
    tela.setAttribute("aria-busy", "false");
    tela.dispatchEvent(new CustomEvent("encerramentoinicializacao"));
    void acompanharChegada();
    if (movimentoReduzido()) {
      concluir();
      return;
    }

    document.body.classList.add("origin-saindo");
    escopo.setTimeout(concluir, 1400);
  }

  function tentarEntradaAutomatica() {
    atualizarOpcoes();
    if (podeEntrarAutomaticamente && telemetriaValida) entrar();
  }

  function iniciarMarca() {
    if (comecou || saindo) return;
    comecou = true;
    tela.classList.add("origin-reproduzindo");
    // A cauda de 1,2 s da assinatura acompanha a chegada.
    escopo.setTimeout(() => {
      podeEntrarAutomaticamente = true;
      tentarEntradaAutomatica();
    }, 5150);
  }

  function iniciarAssinatura() {
    if (saindo) return;
    const volume = configuracoes?.obter("audio.efeitos.volume", .32) ?? .32;
    const permitido = volume > 0
      && configuracoes?.obter("audio.somGeralAtivo", true) !== false
      && configuracoes?.obter("audio.efeitos.ativo", true) !== false
      && !configuracoes?.obter("acessibilidade.silenciarTudo", false);
    if (!permitido || !audio?.play) {
      iniciarMarca();
      return;
    }

    audio.volume = volume;
    const limite = escopo.setTimeout(() => {
      audio.pause();
      iniciarMarca();
    }, 350);
    audio.play().then(iniciarMarca, iniciarMarca).finally(() => escopo.clearTimeout(limite));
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
        if (comecou || saindo) return;
        escopo.clearTimeout(limite);
        iniciarAssinatura();
      }, iniciarMarca);
    }
    if (document.visibilityState === "hidden") {
      document.addEventListener("visibilitychange", comJanelaVisivel);
    } else comJanelaVisivel();
  }

  continuar.addEventListener("click", entrar);
  escopo.addEventListener("keydown", evento => {
    if (!essencialPronto || saindo || evento.key !== "Escape" || evento.defaultPrevented
        || document.querySelector("dialog[open]")?.open) return;
    evento.preventDefault();
    entrar();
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
