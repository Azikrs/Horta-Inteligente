(function prepararCrystalPlayer() {
  "use strict";

  const porId = id => document.getElementById(id);
  const player = porId("mini-player");
  const vidro = player.querySelector(".crystal-player-vidro");
  const layout = player.querySelector(".crystal-player-layout");
  const arte = porId("mini-player-capa");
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
  const partes = [...layout.querySelectorAll("[data-crystal-mover], .crystal-detalhe")];
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const chave = "horta-inteligente.crystal-player.canto";
  const cantos = ["superior-esquerdo", "superior-direito", "inferior-esquerdo", "inferior-direito"];
  const curva = "linear(0, .09 13%, .47 35%, .88 61%, 1.004 82%, 1)";
  const efeitos = new Map();
  let canto = "inferior-direito", quadro = 0, esperaVidro, arraste;

  try {
    const salvo = localStorage.getItem(chave);
    if (cantos.includes(salvo)) canto = salvo;
  } catch {}

  function podeMover() {
    const { movimentoReduzido, animacoesAtivas } = document.documentElement.dataset;
    return !reduzido.matches && movimentoReduzido !== "true" && animacoesAtivas !== "false";
  }

  function limitar(valor, minimo, maximo) {
    return Math.max(minimo, Math.min(valor, maximo));
  }

  function limites(x, largura) {
    const cruza = (inicio, fim) => x < fim + 8 && x + largura > inicio - 8;
    let topo = Math.max(12, cabecalho.getBoundingClientRect().bottom + 10);
    let base = innerHeight - 14;
    if (dock.offsetWidth) {
      const caixa = dock.getBoundingClientRect();
      const centro = document.documentElement.clientWidth / 2;
      if (cruza(caixa.left, caixa.right)) {
        base = Math.min(base, innerHeight - parseFloat(getComputedStyle(dock).bottom) - dock.offsetHeight - 11);
      }
      if (banner.matches(":popover-open")) {
        const metade = conteudoBanner.offsetWidth / 2;
        if (cruza(centro - metade, centro + metade)) {
          topo = Math.max(topo, parseFloat(getComputedStyle(banner).top) + conteudoBanner.offsetHeight + 16);
        }
      }
    }
    if (previa.hasAttribute("data-aberto")) {
      const estilo = getComputedStyle(previa);
      const inicio = parseFloat(estilo.getPropertyValue("--dock-contexto-x"));
      const larguraPrevia = parseFloat(estilo.getPropertyValue("--dock-contexto-largura"));
      const altura = parseFloat(estilo.getPropertyValue("--dock-contexto-altura"));
      if (cruza(inicio, inicio + larguraPrevia)) base = Math.min(base, innerHeight - parseFloat(estilo.bottom) - altura - 10);
    }
    for (const sobreposto of [avisos, utilidades]) {
      if (!sobreposto.matches(":popover-open")) continue;
      const caixa = sobreposto.getBoundingClientRect();
      if (cruza(caixa.left, caixa.right)) topo = Math.max(topo, caixa.bottom + 10);
    }
    return { topo, base };
  }

  function posicionar() {
    if (!player.offsetWidth) return false;
    const larguraJanela = document.documentElement.clientWidth;
    const margem = 14;
    const esquerda = canto.endsWith("esquerdo");
    const superior = canto.startsWith("superior");
    const larguraMaxima = Math.min(310, larguraJanela - margem * 2);
    const faixaX = esquerda ? margem : larguraJanela - margem - larguraMaxima;
    const { topo, base } = limites(faixaX, larguraMaxima);
    const disponivel = base - topo;
    player.toggleAttribute("data-sem-espaco", disponivel < 86);
    player.style.setProperty("--crystal-limite", `${larguraMaxima}px`);
    player.style.setProperty("--crystal-altura", `${Math.max(86, disponivel)}px`);
    player.toggleAttribute("data-rolavel", layout.scrollHeight > layout.clientHeight + 1);
    const x = esquerda ? margem : larguraJanela - margem - player.offsetWidth;
    const y = superior ? topo : Math.max(topo, base - layout.offsetHeight);
    player.style.setProperty("--crystal-x", `${x}px`);
    player.style.setProperty("--crystal-y", `${y}px`);
    player.dataset.posicionado = "";
    agendarRefracao();
    return disponivel >= 86;
  }

  function agendarRefracao() {
    clearTimeout(esperaVidro);
    esperaVidro = setTimeout(() => {
      if (!vidro.offsetWidth || efeitos.has(vidro) || player.hasAttribute("data-sem-espaco")) return;
      document.dispatchEvent(new CustomEvent("geometriacrystalplayer", { detail: {
        alvo: vidro, largura: vidro.offsetWidth, altura: vidro.offsetHeight,
        raio: parseFloat(getComputedStyle(vidro).borderTopLeftRadius),
      } }));
    }, 100);
  }

  function agendarPosicao() {
    if (quadro) return;
    quadro = requestAnimationFrame(() => {
      quadro = 0;
      if (arraste || !player.offsetWidth) return;
      const estavaAnimando = efeitos.has(vidro);
      const antes = estavaAnimando ? player.getBoundingClientRect() : null;
      const origem = antes ? capturar() : null;
      if (!posicionar() || !antes) return;
      const depois = player.getBoundingClientRect();
      if (Math.abs(antes.x - depois.x) + Math.abs(antes.y - depois.y) +
          Math.abs(antes.width - depois.width) + Math.abs(antes.height - depois.height) < 1) return;
      cancelar();
      transformar(origem, 280);
    });
  }

  function capturar() {
    const resultado = new Map();
    for (const parte of [vidro, ...partes]) {
      const caixa = parte.getBoundingClientRect();
      if (caixa.width && caixa.height) {
        const estilo = getComputedStyle(parte);
        resultado.set(parte, { caixa, opacidade: Number(estilo.opacity), raio: estilo.borderRadius });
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

  function transformar(origem, duracao = 420) {
    if (!origem.has(vidro) || !podeMover()) return;
    const destino = capturar();
    const base = destino.get(vidro);
    if (!base) return;
    const b = base.caixa;
    const inicio = origem.get(vidro);
    const a = inicio.caixa;
    const px = valor => `${valor}px`;
    animar(vidro, [
      { left: px(a.x - b.x), top: px(a.y - b.y), width: px(a.width), height: px(a.height), borderRadius: inicio.raio },
      { left: "0px", top: "0px", width: px(b.width), height: px(b.height), borderRadius: base.raio },
    ], { duration: duracao, easing: curva });

    const l = layout.getBoundingClientRect();
    const quadros = partes.map(no => [no, origem.get(no), destino.get(no)]);
    for (const [no, antes, depois] of quadros) {
      if (antes && depois) {
        const p = antes.caixa, q = depois.caixa;
        const escala = no.dataset.crystalMover === "escala" ? ` scale(${p.width / q.width}, ${p.height / q.height})` : "";
        animar(no, [
          { transform: `translate(${p.x - q.x}px, ${p.y - q.y}px)${escala}`, borderRadius: antes.raio, opacity: antes.opacidade },
          { transform: "none", borderRadius: depois.raio, opacity: 1 },
        ], { duration: duracao, easing: curva });
      } else if (depois) {
        animar(no, [{ opacity: 0 }, { opacity: 1 }], { duration: duracao - 90, delay: 90, easing: "ease-out", fill: "backwards" });
      } else if (antes?.opacidade > .02) {
        const p = antes.caixa;
        no.dataset.saindo = "";
        Object.assign(no.style, { left: px(p.x - l.x), top: px(p.y - l.y), width: px(p.width), height: px(p.height) });
        animar(no, [{ opacity: antes.opacidade }, { opacity: 0 }], { duration: 105, easing: "ease-out" });
      }
    }
  }

  function definirExpandido(ativo, peloUsuario = false) {
    if (ativo === (player.dataset.expandido === "true")) return;
    const origem = peloUsuario && podeMover() ? capturar() : new Map();
    const focoNosDetalhes = extras.contains(document.activeElement);
    cancelar();
    player.dataset.expandido = String(ativo);
    layout.scrollTop = 0;
    extras.inert = progresso.inert = !ativo;
    progresso.tabIndex = ativo ? 0 : -1;
    for (const botao of [arte, expandir]) {
      botao.setAttribute("aria-expanded", String(ativo));
      botao.setAttribute("aria-label", ativo ? "Recolher player" : "Expandir player");
    }
    if (posicionar()) transformar(origem);
    if (!ativo && focoNosDetalhes && player.offsetWidth) expandir.focus({ preventScroll: true });
    if (peloUsuario) document.dispatchEvent(new CustomEvent("eventohorta", { detail: {
      tipo: "mini-player", acao: ativo ? "expandiu" : "recolheu",
    } }));
  }

  for (const botao of [arte, expandir]) {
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
    const origem = (player.dataset.expandido === "true" ? mais : expandir).getBoundingClientRect();
    const x = limitar(origem.right - 166, 8, innerWidth - 174);
    const { topo, base } = limites(x, 166);
    const y = limitar(origem.top - 81, Math.min(topo, base - 81), base - 81);
    menu.style.setProperty("--crystal-menu-x", `${x}px`);
    menu.style.setProperty("--crystal-menu-y", `${y}px`);
  });
  menu.addEventListener("click", evento => {
    if (evento.target.closest("button")) menu.hidePopover();
  });
  player.addEventListener("contextmenu", evento => {
    evento.preventDefault();
    if (!menu.matches(":popover-open")) menu.showPopover();
  });

  player.addEventListener("pointerdown", evento => {
    if (arraste || evento.button !== 0 || evento.target.closest("button,input,label,[tabindex='0']")) return;
    if (efeitos.size) return;
    arraste = { id: evento.pointerId, x: evento.clientX, y: evento.clientY, base: player.getBoundingClientRect() };
  });
  window.addEventListener("pointermove", evento => {
    if (arraste?.id !== evento.pointerId) return;
    const dx = evento.clientX - arraste.x, dy = evento.clientY - arraste.y;
    if (!arraste.ativo) {
      if (Math.hypot(dx, dy) < 6) return;
      arraste.ativo = true;
      player.dataset.arrastando = "";
      player.setPointerCapture(evento.pointerId);
    }
    const b = arraste.base;
    const x = limitar(b.x + dx, 12, document.documentElement.clientWidth - b.width - 12);
    const { topo, base } = limites(x, b.width);
    if (base - topo < b.height) return;
    const y = limitar(b.y + dy, topo, base - b.height);
    player.style.translate = `${x - b.x}px ${y - b.y}px`;
  }, { passive: true });

  function soltar(evento) {
    if (arraste?.id !== evento.pointerId) return;
    const ativo = arraste.ativo;
    arraste = null;
    if (!ativo) return;
    const origem = capturar();
    const caixa = origem.get(vidro)?.caixa;
    player.style.removeProperty("translate");
    delete player.dataset.arrastando;
    if (evento.type === "pointerup" && caixa) {
      canto = `${caixa.y + caixa.height / 2 < innerHeight / 2 ? "superior" : "inferior"}-${caixa.x + caixa.width / 2 < innerWidth / 2 ? "esquerdo" : "direito"}`;
      try { localStorage.setItem(chave, canto); } catch {}
    }
    if (posicionar()) transformar(origem, 340);
  }
  window.addEventListener("pointerup", soltar);
  window.addEventListener("pointercancel", soltar);
  window.addEventListener("resize", () => {
    if (arraste) soltar({ pointerId: arraste.id, type: "pointercancel" });
    if (menu.matches(":popover-open")) menu.hidePopover();
    cancelar();
    posicionar();
  });

  for (const popover of [avisos, banner, utilidades]) popover.addEventListener("toggle", agendarPosicao);
  new MutationObserver(agendarPosicao).observe(previa, { attributes: true, attributeFilter: ["data-aberto", "data-area", "data-tipo"] });
  new ResizeObserver(agendarPosicao).observe(layout, { box: "border-box" });
  for (const nome of ["mudancapaginaaplicacao", "mudancamodoambiente"]) {
    document.addEventListener(nome, () => {
      if (arraste) soltar({ pointerId: arraste.id, type: "pointercancel" });
      if (menu.matches(":popover-open")) menu.hidePopover();
      agendarPosicao();
    });
  }
  agendarPosicao();
})();
