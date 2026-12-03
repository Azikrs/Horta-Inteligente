(function prepararCrystalPlayer() {
  "use strict";

  const player = document.getElementById("mini-player");
  const mais = document.getElementById("mini-player-mais");
  const menu = document.getElementById("mini-player-menu");
  const cabecalho = document.querySelector(".cabecalho-aplicacao");
  const dock = document.querySelector(".dock-principal");
  const banner = document.getElementById("banner-horta");
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const chave = "horta-inteligente.crystal-player.canto";
  const cantos = ["superior-esquerdo", "superior-direito", "inferior-esquerdo", "inferior-direito"];
  let gesto, encaixe, esperaVidro;

  try {
    const canto = localStorage.getItem(chave);
    if (cantos.includes(canto)) player.dataset.canto = canto;
  } catch {
    // O canto padrão continua utilizável com o armazenamento desativado.
  }

  function podeMover() {
    const { movimentoReduzido, animacoesAtivas } = document.documentElement.dataset;
    return !reduzido.matches && movimentoReduzido !== "true" && animacoesAtivas !== "false";
  }

  function limitar(valor, minimo, maximo) {
    return Math.max(minimo, Math.min(valor, maximo));
  }

  function atualizarMenu() {
    const origem = mais.getBoundingClientRect();
    const topo = limitar(origem.top - 86, cabecalho.getBoundingClientRect().bottom + 8, innerHeight - 92);
    const esquerda = limitar(origem.right - 174, 8, innerWidth - 182);
    menu.style.setProperty("--crystal-menu-topo", `${topo}px`);
    menu.style.setProperty("--crystal-menu-esquerda", `${esquerda}px`);
  }

  menu.addEventListener("beforetoggle", evento => {
    if (evento.newState === "open") atualizarMenu();
  });
  menu.addEventListener("click", evento => {
    if (evento.target.closest("button")) menu.hidePopover();
  });
  player.addEventListener("contextmenu", evento => {
    evento.preventDefault();
    if (!menu.matches(":popover-open")) menu.showPopover({ source: mais });
  });

  player.addEventListener("pointerdown", evento => {
    if (evento.button !== 0 || gesto || evento.target.closest("button,input,label")) return;
    if (menu.matches(":popover-open")) menu.hidePopover();
    const origem = player.getBoundingClientRect();
    gesto = { id: evento.pointerId, x: evento.clientX, y: evento.clientY, origem, ativo: false };
  });

  function arrastar(evento) {
    if (gesto?.id !== evento.pointerId) return;
    const dx = evento.clientX - gesto.x;
    const dy = evento.clientY - gesto.y;
    if (!gesto.ativo) {
      if (Math.hypot(dx, dy) < 5) return;
      gesto.ativo = true;
      encaixe?.cancel();
      gesto.ancora = player.getBoundingClientRect();
      player.dataset.arrastando = "";
      player.setPointerCapture(evento.pointerId);
    }
    const { origem, ancora } = gesto;
    const x = limitar(origem.left + dx, 10, innerWidth - origem.width - 10);
    const emLargura = caixa => x < caixa.right + 8 && x + origem.width > caixa.left - 8;
    let minimo = cabecalho.getBoundingClientRect().bottom + 8;
    let maximo = innerHeight - origem.height - 10;
    const caixaDock = dock.getBoundingClientRect();
    if (caixaDock.width && emLargura(caixaDock)) maximo = Math.min(maximo, caixaDock.top - origem.height - 10);
    if (banner.matches(":popover-open")) {
      const caixaBanner = banner.getBoundingClientRect();
      if (emLargura(caixaBanner)) minimo = Math.max(minimo, caixaBanner.bottom + 10);
    }
    const y = limitar(origem.top + dy, Math.min(minimo, maximo), maximo);
    player.style.translate = `${x - ancora.left}px ${y - ancora.top}px`;
  }

  function soltar(evento) {
    if (gesto?.id !== evento.pointerId) return;
    const ativo = gesto.ativo;
    gesto = null;
    if (!ativo) return;
    const antes = player.getBoundingClientRect();
    delete player.dataset.arrastando;
    player.style.removeProperty("translate");
    if (evento.type === "pointerup") {
      const lado = antes.left + antes.width / 2 < innerWidth / 2 ? "esquerdo" : "direito";
      const faixa = antes.top + antes.height / 2 < innerHeight / 2 ? "superior" : "inferior";
      const canto = `${faixa}-${lado}`;
      player.dataset.canto = canto;
      try { localStorage.setItem(chave, canto); } catch {}
    }
    if (!podeMover()) return;
    const depois = player.getBoundingClientRect();
    encaixe = player.animate([
      { translate: `${antes.left - depois.left}px ${antes.top - depois.top}px` },
      { translate: "none" },
    ], { duration: 360, easing: "linear(0, .19 18%, .68 43%, 1.014 78%, 1)" });
  }

  window.addEventListener("pointermove", arrastar, { passive: true });
  window.addEventListener("pointerup", soltar);
  window.addEventListener("pointercancel", soltar);
  window.addEventListener("resize", () => {
    if (menu.matches(":popover-open")) atualizarMenu();
    if (gesto) soltar({ pointerId: gesto.id, type: "pointercancel" });
  });
  for (const nome of ["mudancapaginaaplicacao", "mudancamodoambiente"]) {
    document.addEventListener(nome, () => {
      if (menu.matches(":popover-open")) menu.hidePopover();
      if (gesto) soltar({ pointerId: gesto.id, type: "pointercancel" });
    });
  }

  // Recalcule a refração ao assentar, com a borda ótica acompanhando a geometria por CSS durante a mola.
  new ResizeObserver(() => {
    clearTimeout(esperaVidro);
    if (!player.offsetWidth) return;
    esperaVidro = setTimeout(() => {
      if (!player.offsetWidth) return;
      document.dispatchEvent(new CustomEvent("geometriacrystalplayer", { detail: {
        largura: player.offsetWidth, altura: player.offsetHeight,
        raio: parseFloat(getComputedStyle(player).borderTopLeftRadius),
      } }));
    }, 90);
  }).observe(player, { box: "border-box" });
})();
