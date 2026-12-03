(function prepararCrystalPlayer() {
  "use strict";

  const porId = id => document.getElementById(id);
  const player = porId("mini-player");
  const vidro = player.querySelector(".crystal-player-vidro");
  const layout = player.querySelector(".crystal-player-layout");
  const arte = porId("mini-player-capa");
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
  const partes = [...layout.querySelectorAll("[data-crystal-mover], .crystal-detalhe")];
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const chave = "horta-inteligente.crystal-player.canto";
  const cantos = ["inferior-esquerdo", "inferior-direito"];
  const curvaAbrir = "linear(0, .052 14%, .22 28%, .63 46%, .955 68%, 1.009 84%, 1)";
  const curvaRecolher = "linear(0, .09 14%, .38 33%, .8 58%, .98 81%, 1)";
  const efeitos = new Map();
  let canto = "inferior-direito", quadro = 0, esperaVidro, arraste;

  try {
    const salvo = localStorage.getItem(chave);
    if (cantos.includes(salvo)) canto = salvo;
    else if (salvo?.endsWith("-esquerdo")) canto = "inferior-esquerdo";
  } catch {}

  function podeMover() {
    const { movimentoReduzido, animacoesAtivas } = document.documentElement.dataset;
    return !reduzido.matches && movimentoReduzido !== "true" && animacoesAtivas !== "false";
  }

  const animacoesAtivas = () => document.documentElement.dataset.animacoesAtivas !== "false";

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
    const margem = 24;
    const esquerda = canto.endsWith("esquerdo");
    const d = dock.getBoundingClientRect();
    const borda = esquerda ? d.left - margem : d.right + margem;
    const larguraMaxima = Math.floor(Math.min(310, esquerda ? borda - margem : larguraJanela - margem - borda));
    const faixaX = esquerda ? borda - larguraMaxima : borda;
    const baseDock = innerHeight - parseFloat(getComputedStyle(dock).bottom);
    const alturaDock = dock.offsetHeight;
    const area = limites(faixaX, larguraMaxima);
    const disponivel = baseDock - area.topo;
    const cabe = larguraMaxima >= 250 && alturaDock > 0 && disponivel >= alturaDock &&
      area.base >= baseDock - 1;
    player.toggleAttribute("data-sem-espaco", !cabe);
    if (!cabe) return false;
    player.style.setProperty("--crystal-altura-dock", `${alturaDock}px`);
    player.style.setProperty("--crystal-limite", `${larguraMaxima}px`);
    player.style.setProperty("--crystal-altura", `${Math.max(86, disponivel)}px`);
    player.toggleAttribute("data-rolavel", layout.scrollHeight > layout.clientHeight + 1);
    const x = esquerda ? borda - player.offsetWidth : borda;
    const y = baseDock - layout.getBoundingClientRect().height;
    player.style.setProperty("--crystal-x", `${x}px`);
    player.style.setProperty("--crystal-y", `${y}px`);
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
      document.dispatchEvent(new CustomEvent("geometriacrystalplayer", { detail: {
        alvo: vidro, largura: vidro.offsetWidth, altura: vidro.offsetHeight,
        raio: parseFloat(getComputedStyle(vidro).borderTopLeftRadius), familiaDock: true,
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

  function transformar(origem, { duracao = 520, curva = curvaAbrir } = {}) {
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
        const p = antes.caixa, q = depois.caixa;
        const escalar = no.dataset.crystalMover === "escala";
        const rx = escalar ? p.width / q.width : 1;
        const ry = escalar ? p.height / q.height : 1;
        const raioInicial = no === arte ? parseFloat(antes.raio) * p.width / antes.larguraLayout : 0;
        const raioFinal = no === arte ? parseFloat(depois.raio) : 0;
        const cruzamento = no === metadados && !reduzida;
        const passos = no === arte ? [0, .3, .65, 1] : cruzamento ? [0, .22, .5, .76, 1] : [0, 1];
        animar(no, passos.map(t => {
          const restante = 1 - t;
          const escalaX = 1 + (rx - 1) * restante;
          const quadro = {
            offset: t,
            transform: `translate(${(p.x - q.x) * restante}px, ${(p.y - q.y) * restante}px) scale(${escalaX}, ${1 + (ry - 1) * restante})`,
            opacity: (antes.opacidade * restante + t) * (cruzamento && t > 0 && t < 1
              ? 1 - .86 * Math.sin(Math.PI * t) ** 2 : 1),
          };
          if (no === arte) quadro.borderRadius = px((raioInicial * restante + raioFinal * t) / escalaX);
          return quadro;
        }), { duration: duracao, easing: curva });
      } else if (depois) {
        const atraso = reduzida ? 0 : Math.round(duracao * .64);
        animar(no, [
          { opacity: 0, translate: reduzida ? "none" : "0 6px", visibility: "hidden" },
          { opacity: 0, translate: reduzida ? "none" : "0 6px", visibility: "visible", offset: .025 },
          { opacity: 1, translate: "none", visibility: "visible" },
        ], { duration: duracao - atraso, delay: atraso, easing: "ease-out", fill: "backwards" });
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
    const origem = peloUsuario && animacoesAtivas() ? capturar() : new Map();
    const focoNosDetalhes = extras.contains(document.activeElement);
    cancelar();
    player.dataset.expandido = String(ativo);
    layout.scrollTop = 0;
    extras.inert = progresso.inert = !ativo;
    progresso.tabIndex = ativo ? 0 : -1;
    for (const botao of [arte, metadados]) {
      botao.setAttribute("aria-expanded", String(ativo));
      botao.setAttribute("aria-label", ativo ? "Recolher player" : "Expandir player");
    }
    if (posicionar()) transformar(origem, ativo ? undefined : { duracao: 405, curva: curvaRecolher });
    if (!ativo && focoNosDetalhes && player.offsetWidth) arte.focus({ preventScroll: true });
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
    const { topo, base } = limites(x, 166);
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
      canto = caixa.x + caixa.width / 2 < innerWidth / 2 ? "inferior-esquerdo" : "inferior-direito";
      try { localStorage.setItem(chave, canto); } catch {}
    }
    if (posicionar()) transformar(origem, { duracao: 340, curva: curvaRecolher });
  }
  window.addEventListener("pointerup", soltar);
  window.addEventListener("pointercancel", soltar);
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
    if (arraste) soltar({ pointerId: arraste.id, type: "pointercancel" });
    if (menu.matches(":popover-open")) menu.hidePopover();
    cancelar();
    posicionar();
  });

  for (const popover of [avisos, banner, utilidades]) popover.addEventListener("toggle", agendarPosicao);
  new MutationObserver(agendarPosicao).observe(previa, { attributes: true, attributeFilter: ["data-aberto", "data-area", "data-tipo"] });
  new ResizeObserver(agendarPosicao).observe(layout, { box: "border-box" });
  new ResizeObserver(agendarPosicao).observe(dock, { box: "border-box" });
  new MutationObserver(agendarPosicao).observe(document.body, { attributes: true, attributeFilter: ["data-horario-estufa"] });
  new MutationObserver(agendarPosicao).observe(document.documentElement, {
    attributes: true, attributeFilter: ["data-modo-cor", "data-alto-contraste", "data-transparencias-ativas", "data-efeitos-fundo-ativos"],
  });
  for (const nome of ["mudancapaginaaplicacao", "mudancamodoambiente"]) {
    document.addEventListener(nome, () => {
      if (arraste) soltar({ pointerId: arraste.id, type: "pointercancel" });
      if (menu.matches(":popover-open")) menu.hidePopover();
      agendarPosicao();
    });
  }
  agendarPosicao();
})();
