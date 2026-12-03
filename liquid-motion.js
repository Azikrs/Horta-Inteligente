(function prepararVidro() {
  "use strict";

  const dock = document.querySelector(".dock-principal");
  const abas = document.querySelector(".abas-cartao");
  const mais = document.querySelector("#experiencia-mais");
  const menu = document.querySelector("#experiencia-utilidades");
  const entrada = document.querySelector("#experiencia-entrar");
  const superficies = new Set([dock, mais, entrada, ...document.querySelectorAll(
    ".pagina-dashboard .grade-painel > .cartao, #central-configuracoes, .palco-estacao .acoes-reproducao-estacao, #san-gaveta-musica",
  )]);

  function alinharLente() {
    const lente = abas.querySelector(".lm-lente");
    const ativo = abas.querySelector('button[aria-selected="true"]');
    if (!ativo?.offsetWidth) return;
    lente.style.setProperty("--lm-lente-x", `${ativo.offsetLeft - lente.offsetLeft}px`);
    lente.style.setProperty("--lm-lente-largura", `${ativo.offsetWidth}px`);
  }

  const redimensionar = new ResizeObserver(alteracoes => {
    alinharLente();
    for (const { target } of alteracoes) {
      if (!superficies.has(target)) continue;
      if (target.id === "san-gaveta-musica" && target.dataset.visualUnity !== "true") continue;
      if (target.matches(".pagina-estacao[data-imersiva='true'] .acoes-reproducao-estacao")) continue;
      if (target === mais) {
        menu.style.setProperty("--lm-origem-largura", `${mais.offsetWidth}px`);
        menu.style.setProperty("--lm-origem-altura", `${mais.offsetHeight}px`);
      }
      if (criarFiltro) criarFiltro(target);
    }
  });
  for (const elemento of [...superficies, ...abas.querySelectorAll("button")]) {
    redimensionar.observe(elemento, { box: "border-box" });
  }
  const observarSelecao = new MutationObserver(alinharLente);
  observarSelecao.observe(abas, {
    attributes: true, subtree: true, attributeFilter: ["aria-selected"],
  });

  const controles = "button.lm-vidro, #experiencia-utilidades button";
  let ultimo, ponto, quadro;
  function iluminar() {
    quadro = 0;
    if (!ultimo || !ponto) return;
    const caixa = ultimo.getBoundingClientRect();
    if (!caixa.width || !caixa.height) return;
    const x = (ponto.clientX - caixa.left) / caixa.width;
    const y = (ponto.clientY - caixa.top) / caixa.height;
    ultimo.style.setProperty("--lm-luz-x", `${Math.round(x * 100)}%`);
    ultimo.style.setProperty("--lm-luz-y", `${Math.round(y * 100)}%`);
  }

  document.addEventListener("pointermove", evento => {
    ultimo = evento.target.closest(controles);
    if (!ultimo || ultimo.matches(":disabled, [aria-disabled=true]")) return;
    ponto = evento;
    if (!quadro) quadro = requestAnimationFrame(iluminar);
  }, { passive: true });

  function som(acao) {
    document.dispatchEvent(new CustomEvent("eventohorta", { detail: { tipo: "vidro", acao } }));
  }

  menu.addEventListener("toggle", evento => {
    if (evento.newState === "closed" && document.querySelector("#central-configuracoes").open) return;
    som(evento.newState === "open" ? "abrir" : "fechar");
  });
  document.addEventListener("change", ({ target }) => {
    if (target.matches(".central-configuracoes .interruptor:enabled")) {
      som(target.checked ? "ligar" : "desligar");
    }
  });
  document.addEventListener("click", evento => {
    if (evento.defaultPrevented) return;
    const alvo = evento.target.closest("#botao-modo-imersivo, .lm-vidro button[data-acao-player]");
    if (alvo && !alvo.matches(":disabled, [aria-disabled=true]")) som("toque");
  });

  // O mapa guarda a normal do bisel. Só o fundo se desloca, e a face plana conserva a leitura.
  const criarFiltro = CSS.supports("backdrop-filter", "url(#lm-refrao)") ? prepararFiltros() : null;
  const contextoDock = document.getElementById("dock-contexto");
  const bannerHorta = document.getElementById("banner-horta");
  if (criarFiltro) {
    const observarLegendas = new ResizeObserver(alteracoes => {
      for (const { target } of alteracoes) criarFiltro(target, { raio: 10, escala: 4, faixa: 4 });
    });
    document.addEventListener("criacaolegendadock", ({ detail }) => observarLegendas.observe(detail));
  }
  document.addEventListener("geometriadockcontexto", ({ detail }) => criarFiltro?.(contextoDock, detail));
  document.addEventListener("geometriabannerhorta", ({ detail }) => criarFiltro?.(bannerHorta, detail));
  document.addEventListener("geometriacristalambiente", ({ detail }) => criarFiltro?.(detail.alvo, detail));
  document.addEventListener("geometriacrystalplayer", ({ detail }) => criarFiltro?.(detail.alvo, detail));
  function prepararFiltros() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.style.position = "absolute";
    document.body.prepend(svg);
    const defs = document.createElementNS(ns, "defs");
    svg.append(defs);
    const canvas = document.createElement("canvas");
    const contexto = canvas.getContext("2d");
    if (!contexto) return null;
    const filtros = new Map();

    return (alvo, tamanho) => {
      const w = tamanho?.largura ?? alvo.offsetWidth;
      const h = tamanho?.altura ?? alvo.offsetHeight;
      if (!w || !h) return;
      const anterior = filtros.get(alvo);
      if (anterior?.largura === w && anterior.altura === h) return;
      const raio = Math.min(w / 2, h / 2, tamanho?.raio ?? parseFloat(getComputedStyle(alvo).borderTopLeftRadius));
      const amplo = h >= 100;
      const familiaDock = alvo === dock || tamanho?.familiaDock;
      const escala = tamanho?.escala ?? (tamanho?.familiaDock ? (h > 92 ? 11 : 13) : amplo ? 9 : alvo === dock ? 13 : 10);
      const faixa = tamanho?.faixa ?? (amplo || familiaDock ? 9 : 6);
      canvas.width = amplo ? Math.ceil(w / 2) : w;
      canvas.height = amplo ? Math.ceil(h / 2) : h;
      const mapa = contexto.createImageData(canvas.width, canvas.height);
      for (let y = 0; y < mapa.height; y++) {
        for (let x = 0; x < mapa.width; x++) {
          const px = (x + .5) * w / mapa.width;
          const py = (y + .5) * h / mapa.height;
          const dx = px - Math.max(raio, Math.min(w - raio, px));
          const dy = py - Math.max(raio, Math.min(h - raio, py));
          const distancia = Math.hypot(dx, dy);
          const borda = raio - distancia;
          const forca = borda >= 0 && borda < faixa ? (1 - borda / faixa) ** 1.7 : 0;
          const indice = (y * mapa.width + x) * 4;
          const deslocamento = distancia ? 127.5 * forca / distancia : 0;
          mapa.data[indice] = 127.5 - dx * deslocamento;
          mapa.data[indice + 1] = 127.5 - dy * deslocamento;
          mapa.data[indice + 2] = 128;
          mapa.data[indice + 3] = 255;
        }
      }
      contexto.putImageData(mapa, 0, 0);
      const id = anterior?.filtro.id ?? `lm-refrao-${filtros.size}`;
      const filtro = document.createElementNS(ns, "filter");
      filtro.id = id;
      filtro.setAttribute("color-interpolation-filters", "sRGB");
      const imagem = document.createElementNS(ns, "feImage");
      for (const [nome, valor] of Object.entries({
        x: "0%", y: "0%", width: "100%", height: "100%", preserveAspectRatio: "none",
        href: canvas.toDataURL(), result: "bisel",
      })) imagem.setAttribute(nome, valor);
      const refracao = document.createElementNS(ns, "feDisplacementMap");
      for (const [nome, valor] of Object.entries({
        in: "SourceGraphic", in2: "bisel", xChannelSelector: "R", yChannelSelector: "G", scale: escala,
      })) refracao.setAttribute(nome, valor);
      filtro.append(imagem, refracao);
      if (anterior) anterior.filtro.replaceWith(filtro);
      else defs.append(filtro);
      filtros.set(alvo, { filtro, largura: w, altura: h });
      alvo.style.setProperty("--lm-refracao", `url("#${id}")`);
    };
  }
})();
