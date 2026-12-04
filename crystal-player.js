(function prepararCrystalPlayer() {
  "use strict";

  const porId = id => document.getElementById(id);
  const player = porId("mini-player");
  const vidro = player.querySelector(".crystal-player-vidro");
  const layout = player.querySelector(".crystal-player-layout");
  const arte = porId("mini-player-capa");
  const reproduzir = layout.querySelector(".mini-player-reproduzir");
  const metadados = porId("crystal-player-metadados");
  const expandir = porId("mini-player-expandir");
  const extras = porId("mini-player-extras");
  const progresso = porId("mini-player-posicao");
  const menu = porId("crystal-player-menu");
  const mais = porId("crystal-player-mais");
  const dock = document.querySelector(".dock-principal");
  const cabecalho = document.querySelector(".cabecalho-aplicacao");
  const previa = porId("dock-contexto");
  const banner = porId("banner-horta");
  const conteudoBanner = porId("banner-horta-conteudo");
  const utilidades = porId("experiencia-utilidades");
  const avisos = porId("regiao-notificacoes");
  const telemetria = [...document.querySelectorAll("#aviso-sistema, #cartao-arduino, .cartao-automacao, .cartao-metricas-v5")];
  const partes = [...layout.querySelectorAll("[data-crystal-mover], .crystal-detalhe")];
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const curvaAbrir = "cubic-bezier(.30,.02,.24,1)";
  const curvaRecolher = "cubic-bezier(.32,.05,.25,1)";
  const efeitos = new Map();
  let quadro = 0, esperaVidro, faixaAtual;

  function podeMover() {
    const { movimentoReduzido, animacoesAtivas } = document.documentElement.dataset;
    return !reduzido.matches && movimentoReduzido !== "true" && animacoesAtivas !== "false";
  }

  const animacoesAtivas = () => document.documentElement.dataset.animacoesAtivas !== "false";

  function limitar(valor, minimo, maximo) {
    return Math.max(minimo, Math.min(valor, maximo));
  }

  function topoLivre(x, largura, base, protegerTelemetria) {
    const cruza = (inicio, fim) => x < fim + 8 && x + largura > inicio - 8;
    let topo = Math.max(12, cabecalho.getBoundingClientRect().bottom + 10);
    if (banner.matches(":popover-open")) {
      const centro = document.documentElement.clientWidth / 2;
      const metade = conteudoBanner.offsetWidth / 2;
      if (cruza(centro - metade, centro + metade)) {
        topo = Math.max(topo, parseFloat(getComputedStyle(banner).top) + conteudoBanner.offsetHeight + 16);
      }
    }
    if (previa.hasAttribute("data-aberto")) {
      const estilo = getComputedStyle(previa);
      const inicio = parseFloat(estilo.getPropertyValue("--dock-contexto-x"));
      const larguraPrevia = parseFloat(estilo.getPropertyValue("--dock-contexto-largura"));
      if (cruza(inicio, inicio + larguraPrevia)) {
        topo = Math.max(topo, innerHeight - parseFloat(estilo.bottom) + 6);
      }
    }
    for (const sobreposto of [avisos, utilidades]) {
      if (!sobreposto.matches(":popover-open")) continue;
      const caixa = sobreposto.getBoundingClientRect();
      if (caixa.top < base && cruza(caixa.left, caixa.right)) topo = Math.max(topo, caixa.bottom + 10);
    }
    if (protegerTelemetria && document.body.dataset.paginaAtiva === "dashboard") {
      for (const elemento of telemetria) {
        const caixa = elemento.getBoundingClientRect();
        if (caixa.width && caixa.height && caixa.top < base && cruza(caixa.left, caixa.right)) {
          topo = Math.max(topo, caixa.bottom + 10);
        }
      }
    }
    return topo;
  }

  function encaixarADireita(geometria) {
    const { nav, base, altura, larguraJanela } = geometria;
    const bordaDireita = larguraJanela - 24;
    for (const largura of [380, 350, 310, 250, 108]) {
      const x = bordaDireita - largura;
      if (x < nav.right + 24) continue;
      const espaco = base - topoLivre(x, largura, base, true);
      if (espaco >= altura) {
        return { x, base, altura, largura, espaco, expande: largura >= 250 };
      }
    }
    return null;
  }

  function caixaDoDock() {
    return {
      nav: dock.getBoundingClientRect(),
      base: innerHeight - parseFloat(getComputedStyle(dock).bottom),
      altura: dock.offsetHeight,
      larguraJanela: document.documentElement.clientWidth,
    };
  }

  function posicionar() {
    const geometria = caixaDoDock();
    if (!player.offsetWidth || !geometria.altura) return false;
    faixaAtual = encaixarADireita(geometria);
    player.toggleAttribute("data-sem-espaco", !faixaAtual);
    if (!faixaAtual) {
      cancelar();
      aplicarModo(false);
      if (menu.matches(":popover-open")) menu.hidePopover();
      return false;
    }
    const { x, base, altura, largura, espaco, expande } = faixaAtual;
    player.dataset.crystalModo = largura === 108 ? "reduzido" : "normal";
    player.style.setProperty("--crystal-altura-dock", `${altura}px`);
    player.style.setProperty("--crystal-limite", `${largura}px`);
    player.style.setProperty("--crystal-altura", `${espaco}px`);
    // Mede o layout expandido real, incluindo as preferências de escala do texto.
    if (player.dataset.expandido === "true" && (!expande || layout.getBoundingClientRect().height > espaco)) {
      cancelar();
      aplicarModo(false);
    }
    atualizarRotulos();
    player.style.setProperty("--crystal-x", `${x}px`);
    player.style.setProperty("--crystal-y", `${base - layout.getBoundingClientRect().height}px`);
    player.dataset.posicionado = "";
    sincronizarMaterial();
    agendarRefracao();
    return true;
  }

  function sincronizarMaterial() {
    const estilo = getComputedStyle(dock);
    vidro.style.background = estilo.background;
    vidro.style.setProperty("--crystal-sombra-dock", estilo.boxShadow);
    for (const nome of ["--lm-backdrop", "--lm-bisel", "--lm-cima"]) {
      vidro.style.setProperty(nome, estilo.getPropertyValue(nome));
    }
  }

  function agendarRefracao() {
    clearTimeout(esperaVidro);
    esperaVidro = setTimeout(() => {
      if (!vidro.offsetWidth || efeitos.has(vidro) || player.hasAttribute("data-sem-espaco")) return;
      prepararRefracao();
    }, 100);
  }

  function prepararRefracao() {
    document.dispatchEvent(new CustomEvent("geometriacrystalplayer", { detail: {
      alvo: vidro, largura: vidro.offsetWidth, altura: vidro.offsetHeight,
      raio: parseFloat(getComputedStyle(vidro).borderTopLeftRadius), familiaDock: true,
    } }));
  }

  function agendarPosicao() {
    if (quadro) return;
    quadro = requestAnimationFrame(() => {
      quadro = 0;
      if (!player.offsetWidth) return;
      const expandido = player.dataset.expandido;
      const estavaAnimando = efeitos.has(vidro);
      const antes = estavaAnimando ? player.getBoundingClientRect() : null;
      const origem = antes ? capturar() : null;
      if (!posicionar() || !antes || expandido !== player.dataset.expandido) return;
      const depois = player.getBoundingClientRect();
      if (Math.abs(antes.x - depois.x) + Math.abs(antes.y - depois.y) +
          Math.abs(antes.width - depois.width) + Math.abs(antes.height - depois.height) < 1) return;
      cancelar();
      transformar(origem, { duracao: 280, curva: curvaRecolher });
    });
  }

  function capturar() {
    const resultado = new Map();
    for (const parte of [vidro, ...partes]) {
      const caixa = parte.getBoundingClientRect();
      if (caixa.width && caixa.height) {
        const estilo = getComputedStyle(parte);
        resultado.set(parte, {
          caixa, opacidade: Number(estilo.opacity), raio: estilo.borderRadius,
          larguraLayout: parte.offsetWidth, sombra: estilo.boxShadow,
          fundo: estilo.backgroundColor, cor: estilo.color,
        });
      }
    }
    return resultado;
  }

  function limparSaida(no) {
    if (!no.hasAttribute("data-saindo")) return;
    no.removeAttribute("data-saindo");
    for (const prop of ["left", "top", "width", "height"]) no.style.removeProperty(prop);
  }

  function cancelar() {
    for (const animacao of efeitos.values()) animacao.cancel();
    efeitos.clear();
    for (const parte of partes) limparSaida(parte);
  }

  function animar(no, quadros, opcoes) {
    const animacao = no.animate(quadros, opcoes);
    efeitos.set(no, animacao);
    const limpar = () => {
      if (efeitos.get(no) !== animacao) return;
      efeitos.delete(no);
      limparSaida(no);
      if (no === vidro) agendarRefracao();
    };
    void animacao.finished.then(limpar, limpar);
  }

  function transformar(origem, { duracao = 580, curva = curvaAbrir, revelarMetadados = false } = {}) {
    if (!origem.has(vidro) || !animacoesAtivas()) return;
    const reduzida = !podeMover();
    if (reduzida) { duracao = 120; curva = "ease-out"; }
    const destino = capturar();
    const base = destino.get(vidro);
    if (!base) return;
    const b = base.caixa;
    const inicio = origem.get(vidro);
    const a = inicio.caixa;
    const px = valor => `${valor}px`;
    animar(vidro, [
      { left: px(a.x - b.x), top: px(a.y - b.y), width: px(a.width), height: px(a.height), borderRadius: inicio.raio, boxShadow: inicio.sombra },
      { left: "0px", top: "0px", width: px(b.width), height: px(b.height), borderRadius: base.raio, boxShadow: base.sombra },
    ], { duration: duracao, easing: curva });

    const l = layout.getBoundingClientRect();
    const quadros = partes.map(no => [no, origem.get(no), destino.get(no)]);
    for (const [no, antes, depois] of quadros) {
      if (antes && depois) {
        if (no === metadados && revelarMetadados && !reduzida) {
          // O novo layout tipográfico só entra quando a capa já abriu espaço.
          animar(no, [
            { opacity: 0, translate: "0 4px" },
            { opacity: 0, translate: "0 4px", offset: .84 },
            { opacity: .6, translate: "0 1px", offset: .95 },
            { opacity: 1, translate: "none" },
          ], { duration: duracao, easing: curva, fill: "backwards" });
          continue;
        }
        const p = antes.caixa, q = depois.caixa;
        const escalar = no.dataset.crystalMover === "escala";
        const rx = escalar ? p.width / q.width : 1;
        const ry = escalar ? p.height / q.height : 1;
        const temCurva = no === arte || no === reproduzir;
        const raioInicial = temCurva ? parseFloat(antes.raio) * p.width / antes.larguraLayout : 0;
        const raioFinal = temCurva ? parseFloat(depois.raio) : 0;
        const passos = temCurva ? [0, .3, .65, 1] : [0, 1];
        animar(no, passos.map(t => {
          const restante = 1 - t;
          const escalaX = 1 + (rx - 1) * restante;
          const quadro = {
            offset: t,
            transform: `translate(${(p.x - q.x) * restante}px, ${(p.y - q.y) * restante}px) scale(${escalaX}, ${1 + (ry - 1) * restante})`,
            opacity: antes.opacidade * restante + t,
          };
          if (temCurva) quadro.borderRadius = px((raioInicial * restante + raioFinal * t) / escalaX);
          if (no === reproduzir && (t === 0 || t === 1)) {
            const estilo = t === 0 ? antes : depois;
            quadro.backgroundColor = estilo.fundo;
            quadro.color = estilo.cor;
            quadro.boxShadow = estilo.sombra;
          }
          return quadro;
        }), { duration: duracao, easing: curva });
      } else if (depois) {
        const atraso = reduzida ? 0 : Math.round(duracao * .58);
        animar(no, [
          { opacity: 0, translate: reduzida ? "none" : "0 6px", visibility: "hidden" },
          { opacity: 0, translate: reduzida ? "none" : "0 6px", visibility: "visible", offset: .025 },
          { opacity: 1, translate: "none", visibility: "visible" },
        ], { duration: duracao - atraso, delay: atraso, easing: "cubic-bezier(.2,.75,.25,1)", fill: "backwards" });
      } else if (antes?.opacidade > .02) {
        const p = antes.caixa;
        no.dataset.saindo = "";
        Object.assign(no.style, { left: px(p.x - l.x), top: px(p.y - l.y), width: px(p.width), height: px(p.height) });
        animar(no, [{ opacity: antes.opacidade }, { opacity: 0, translate: reduzida ? "none" : "0 4px" }],
          { duration: 135, easing: "cubic-bezier(.4,0,.3,1)" });
      }
    }
  }

  function atualizarRotulos() {
    const ativo = player.dataset.expandido === "true";
    const nome = ativo ? "Recolher player" : faixaAtual?.expande ? "Expandir player" : "Abrir Estação";
    for (const botao of [arte, metadados]) {
      botao.setAttribute("aria-expanded", String(ativo));
      botao.setAttribute("aria-label", nome);
    }
  }

  function aplicarModo(ativo) {
    const focoNosDetalhes = extras.contains(document.activeElement);
    player.dataset.expandido = String(ativo);
    layout.scrollTop = 0;
    extras.inert = progresso.inert = !ativo;
    progresso.tabIndex = ativo ? 0 : -1;
    atualizarRotulos();
    if (!ativo && focoNosDetalhes && player.offsetWidth) arte.focus({ preventScroll: true });
  }

  function definirExpandido(ativo, peloUsuario = false, aquecendo = false) {
    if (ativo === (player.dataset.expandido === "true")) return;
    if (ativo && !faixaAtual?.expande) {
      if (peloUsuario) window.HortaInteligente.interfaceSistema.navegar("estacao", { focar: true });
      return;
    }
    const origem = (peloUsuario || aquecendo) && animacoesAtivas() ? capturar() : new Map();
    cancelar();
    aplicarModo(ativo);
    const encaixado = posicionar();
    if (ativo !== (player.dataset.expandido === "true")) {
      if (peloUsuario) window.HortaInteligente.interfaceSistema.navegar("estacao", { focar: true });
      return;
    }
    if (encaixado) transformar(origem, ativo
      ? { revelarMetadados: true }
      : { duracao: 480, curva: curvaRecolher, revelarMetadados: true });
    if (peloUsuario) document.dispatchEvent(new CustomEvent("eventohorta", { detail: {
      tipo: "mini-player", acao: ativo ? "expandiu" : "recolheu",
    } }));
  }

  for (const botao of [arte, metadados, expandir]) {
    botao.addEventListener("click", () => definirExpandido(player.dataset.expandido !== "true", true));
  }
  player.addEventListener("keydown", evento => {
    if (evento.key !== "Escape" || player.dataset.expandido !== "true") return;
    evento.preventDefault();
    evento.stopPropagation();
    definirExpandido(false, true);
  });
  document.addEventListener("recolhercrystalplayer", () => definirExpandido(false));

  menu.addEventListener("beforetoggle", evento => {
    if (evento.newState !== "open") return;
    const origem = (player.dataset.expandido === "true" ? mais : arte).getBoundingClientRect();
    const x = limitar(origem.right - 166, 8, innerWidth - 174);
    const base = faixaAtual?.base ?? innerHeight - 14;
    const topo = topoLivre(x, 166, base, false);
    const y = limitar(origem.top - 142, Math.min(topo, base - 142), base - 142);
    menu.style.setProperty("--crystal-menu-x", `${x}px`);
    menu.style.setProperty("--crystal-menu-y", `${y}px`);
  });
  menu.addEventListener("click", evento => {
    if (evento.target.closest("button:not([data-acao-player])")) menu.hidePopover();
  });
  player.addEventListener("contextmenu", evento => {
    evento.preventDefault();
    if (!menu.matches(":popover-open")) menu.showPopover();
  });

  player.addEventListener("transicaofaixacrystal", ({ target: area }) => {
    if (!podeMover() || !player.offsetWidth || player.hasAttribute("data-sem-espaco")) return;
    const nova = area.querySelector(area === arte ? "img" : ".crystal-player-ficha");
    const anterior = area.querySelector(".crystal-fantasma");
    anterior?.remove();
    if (!nova || nova.hidden || area === arte && !nova.naturalWidth) return;
    const opacidade = Number(getComputedStyle(nova).opacity);
    const copia = nova.cloneNode(true);
    copia.classList.add("crystal-fantasma");
    for (const no of [copia, ...copia.querySelectorAll("[id], [aria-live]")]) {
      no.removeAttribute("id");
      no.removeAttribute("aria-live");
    }
    copia.setAttribute("aria-hidden", "true");
    copia.inert = true;
    area.append(copia);
    nova.getAnimations().forEach(efeito => efeito.cancel());
    nova.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 230, easing: "ease-out" });
    const saida = copia.animate([{ opacity: opacidade }, { opacity: 0 }], { duration: 230, easing: "ease-out" });
    void saida.finished.then(() => copia.remove(), () => copia.remove());
  });
  window.addEventListener("resize", () => {
    if (menu.matches(":popover-open")) menu.hidePopover();
    cancelar();
    posicionar();
  });

  for (const popover of [avisos, banner, utilidades]) popover.addEventListener("toggle", agendarPosicao);
  window.addEventListener("scroll", agendarPosicao, { capture: true, passive: true });
  new MutationObserver(agendarPosicao).observe(previa, { attributes: true, attributeFilter: ["data-aberto", "data-area", "data-tipo"] });
  new ResizeObserver(agendarPosicao).observe(layout, { box: "border-box" });
  new ResizeObserver(agendarPosicao).observe(dock, { box: "border-box" });
  const observarTelemetria = new ResizeObserver(agendarPosicao);
  for (const item of telemetria) observarTelemetria.observe(item, { box: "border-box" });
  new MutationObserver(agendarPosicao).observe(document.body, { attributes: true, attributeFilter: ["data-horario-estufa"] });
  new MutationObserver(agendarPosicao).observe(document.documentElement, {
    attributes: true, attributeFilter: ["data-modo-cor", "data-alto-contraste", "data-transparencias-ativas", "data-efeitos-fundo-ativos"],
  });
  for (const nome of ["mudancapaginaaplicacao", "mudancamodoambiente"]) {
    document.addEventListener(nome, () => {
      if (menu.matches(":popover-open")) menu.hidePopover();
      agendarPosicao();
    });
  }
  agendarPosicao();

  window.HortaInteligente.aquecerCrystalDaOrigin = async (proximoQuadro, sinal) => {
    if (sinal.aborted || player.hidden || !posicionar() || !faixaAtual?.expande || !animacoesAtivas()) return;
    prepararRefracao();
    try {
      definirExpandido(true, false, true);
      await proximoQuadro();
      await proximoQuadro();
      cancelar();
      prepararRefracao();
    } finally {
      definirExpandido(false);
      cancelar();
      if (!player.hidden && player.offsetWidth) prepararRefracao();
    }
  };
})();
