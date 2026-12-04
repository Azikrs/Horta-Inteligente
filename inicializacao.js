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
  let introducaoTerminou = false;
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

  function atravessarSimbolo() {
    const simbolo = tela.querySelector?.(".origin-simbolo");
    const recorte = document.querySelector("#origin-travessia");
    const folha = document.querySelector("#origin-peca-1");
    if (!simbolo || !recorte?.animate || !folha?.isPointInFill
        || !escopo.CSS?.supports("mask-image", "url(#origin-recorte)")) return false;

    const area = tela.getBoundingClientRect();
    const marca = simbolo.getBoundingClientRect();
    const escala = marca.height / 580;
    if (!escala) return false;
    const foco = { x: 340, y: 245 };
    // O quadrado ao redor do foco fica inteiro no corpo da folha superior.
    // Seu raio inscrito garante a cobertura mesmo nos cantos da janela.
    const raio = 26;
    for (const dx of [-raio, raio]) {
      for (const dy of [-raio, raio]) {
        if (!folha.isPointInFill(new escopo.DOMPoint(foco.x + dx, foco.y + dy))) return false;
      }
    }
    const x = marca.left - area.left + (foco.x - 126) * escala;
    const y = marca.top - area.top + (foco.y - 117) * escala;
    const destinoX = area.width / 2;
    const destinoY = area.height / 2;
    const final = Math.max(escala, Math.hypot(destinoX, destinoY) / raio) * 1.04;
    const transformar = (px, py, tamanho) =>
      `translate(${px}px, ${py}px) scale(${tamanho}) translate(${-foco.x}px, ${-foco.y}px)`;
    recorte.animate([
      { transform: transformar(x, y, escala), offset: 0 },
      { transform: transformar(x, y, escala), offset: 300 / 1050,
        easing: "cubic-bezier(.64, 0, .90, .48)" },
      { transform: transformar(destinoX, destinoY, final), offset: 1 },
    ], { duration: 1050, fill: "both" });
    return true;
  }

  function entrar() {
    if (!essencialPronto || saindo) return;
    saindo = true;
    continuar.disabled = true;
    tela.setAttribute("aria-busy", "false");
    tela.dispatchEvent(new CustomEvent("encerramentoinicializacao"));
    if (movimentoReduzido()) {
      concluir();
      return;
    }

    if (!atravessarSimbolo()) document.body.classList.add("origin-fallback");
    document.body.classList.add("origin-saindo");
    escopo.setTimeout(concluir, 1300);
  }

  function tentarEntradaAutomatica() {
    atualizarOpcoes();
    if (introducaoTerminou && telemetriaValida) entrar();
  }

  function iniciarMarca(comAudio = false) {
    if (comecou) return;
    comecou = true;
    tela.classList.add("origin-reproduzindo");
    if (comAudio) {
      audio.addEventListener("ended", concluirIntroducao, { once: true });
      audio.addEventListener("error", concluirIntroducao, { once: true });
      if (audio.ended) concluirIntroducao();
    } else escopo.setTimeout(concluirIntroducao, 6350);
  }

  function iniciarAssinatura() {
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
    audio.play().then(() => iniciarMarca(true), () => iniciarMarca())
      .finally(() => escopo.clearTimeout(limite));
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
        iniciarAssinatura();
      }, () => iniciarMarca());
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
