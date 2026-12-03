(function prepararAmbiente() {
  "use strict";

  const ambiente = document.getElementById("modo-ambiente");
  const corpo = document.body;
  const cenario = ambiente.querySelector(".ambiente-cena img");
  const composicao = ambiente.querySelector(".ambiente-composicao");
  const centro = ambiente.querySelector(".centro-modo-ambiente");
  const relogio = centro.querySelector(".ambiente-relogio");
  const player = document.getElementById("ambiente-player");
  const central = document.getElementById("central-notificacoes");
  const lista = document.getElementById("central-lista");
  const barra = document.getElementById("ambiente-progresso");
  const inatividade = 5_000;
  const pressionados = new Set();
  const controlesEmUso = [
    "dialog[open]", ":popover-open:not(#banner-horta)", "#dock-contexto[data-aberto]:not([inert])",
    ".dock-principal:hover", ".cabecalho-aplicacao button:hover", "#ambiente-player :is(button,input):hover",
    "#central-notificacoes:hover", "#banner-horta:hover",
    ":is(#modo-ambiente,.dock-principal,.cabecalho-aplicacao,#banner-horta) :focus-visible",
  ].join(",");
  let quadro, espera;

  const ativo = () => corpo.classList.contains("modo-ambiente-ativo");

  function posicionarRelogio() {
    const estilo = getComputedStyle(ambiente);
    const topo = parseFloat(estilo.paddingTop);
    const rodape = parseFloat(estilo.getPropertyValue("--ambiente-rodape-livre"));
    const estiloComposicao = getComputedStyle(composicao);
    const intervalo = parseFloat(estiloComposicao.rowGap);
    const bloco = centro.getBoundingClientRect();
    const hora = relogio.getBoundingClientRect();
    const meioDaHora = hora.top - bloco.top + hora.height / 2;
    const altura = ambiente.clientHeight;
    const fimDoPlayer = bloco.height + parseFloat(getComputedStyle(centro).marginBottom) + intervalo + player.offsetHeight;
    // Em telas baixas, deixe pelo menos o botão Limpar e o início da lista visíveis.
    const espacoDaLista = central.hidden ? 0 : intervalo + 96;
    const alvo = Math.min(altura / 2, altura - rodape - fimDoPlayer + meioDaHora - espacoDaLista);
    let recuo = alvo - topo - meioDaHora;
    if (central.hidden) {
      // Sem cartões, o flex já divide o espaço livre acima e abaixo dos widgets.
      const folga = altura - topo - rodape - parseFloat(estiloComposicao.paddingBottom) - fimDoPlayer;
      recuo = Math.min(recuo, 2 * recuo - folga);
    }
    ambiente.style.setProperty("--ambiente-recuo-relogio", `${Math.max(0, recuo)}px`);
  }

  function agendarContemplacao() {
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (!ativo()) return;
      if (pressionados.size || document.querySelector(controlesEmUso)) {
        agendarContemplacao();
        return;
      }
      posicionarRelogio();
      corpo.dataset.ambienteContemplativo = "";
    }, inatividade);
  }

  function retomarInteracao(evento) {
    if (!ativo() || !evento.isTrusted) return;
    delete corpo.dataset.ambienteContemplativo;
    if (evento.type === "pointerdown") pressionados.add(evento.pointerId);
    agendarContemplacao();
  }

  for (const nome of ["pointermove", "pointerdown", "wheel", "keydown"]) {
    window.addEventListener(nome, retomarInteracao, { capture: true, passive: true });
  }
  for (const nome of ["pointerup", "pointercancel"]) {
    window.addEventListener(nome, evento => {
      if (pressionados.delete(evento.pointerId)) retomarInteracao(evento);
    }, true);
  }
  window.addEventListener("blur", () => pressionados.clear());

  function intensidadeDeFundo(caixa, foto) {
    const amostrador = document.createElement("canvas");
    amostrador.width = amostrador.height = 12;
    const ctx = amostrador.getContext("2d", { willReadFrequently: true });
    const fator = cenario.naturalWidth / foto.width;
    ctx.drawImage(cenario, (caixa.left - foto.left) * fator, (caixa.top - foto.top) * fator,
      caixa.width * fator, caixa.height * fator, 0, 0, 12, 12);
    const cores = ctx.getImageData(0, 0, 12, 12).data;
    let claridade = 0;
    for (let i = 0; i < cores.length; i += 4) {
      const luma = (cores[i] * .22 + cores[i + 1] * .71 + cores[i + 2] * .07) / 255;
      claridade += luma ** 2;
    }
    return Math.sqrt(claridade / 144);
  }

  function atualizarMaterial(alvo, amostrado, foto, raio) {
    if (!amostrado?.offsetWidth || !amostrado.offsetHeight) return;
    const nivel = intensidadeDeFundo(amostrado.getBoundingClientRect(), foto);
    alvo.style.setProperty("--cristal-contraste", (.19 + nivel * .42).toFixed(2));
    document.dispatchEvent(new CustomEvent("geometriacristalambiente", { detail: {
      alvo, raio, largura: amostrado.offsetWidth, altura: amostrado.offsetHeight,
    } }));
  }

  function redesenhar() {
    quadro = null;
    if (ambiente.hidden || ambiente.inert || !cenario.complete || !cenario.naturalWidth) return;
    const { altoContraste, transparenciasAtivas, efeitosFundoAtivos } = document.documentElement.dataset;
    if (altoContraste === "true" || transparenciasAtivas === "false" || efeitosFundoAtivos === "false") return;
    const foto = cenario.getBoundingClientRect();
    atualizarMaterial(player, player, foto, 25);
    atualizarMaterial(central, lista.firstElementChild, foto, 24);
  }

  function agendar() {
    if (!quadro && !ambiente.hidden && !ambiente.inert) quadro = requestAnimationFrame(redesenhar);
  }

  function atualizarBarra() {
    const minimo = Number(barra.min);
    const total = Number(barra.max) - minimo;
    barra.style.setProperty("--ambiente-avanco", `${total > 0 ? (Number(barra.value) - minimo) / total * 100 : 0}%`);
  }

  document.addEventListener("estadomusicaatualizado", atualizarBarra);
  barra.addEventListener("input", atualizarBarra);
  document.addEventListener("mudancamodoambiente", evento => {
    clearTimeout(espera);
    pressionados.clear();
    delete corpo.dataset.ambienteContemplativo;
    if (evento.detail.ativo) agendarContemplacao();
    atualizarBarra();
    agendar();
  });
  const observarTamanho = new ResizeObserver(agendar);
  for (const alvo of [cenario, player, central]) observarTamanho.observe(alvo);
  const recalcularPosicao = () => {
    if (corpo.hasAttribute("data-ambiente-contemplativo")) posicionarRelogio();
  };
  const observarComposicao = new ResizeObserver(recalcularPosicao);
  for (const alvo of [ambiente, centro, player]) observarComposicao.observe(alvo, { box: "border-box" });
  new MutationObserver(recalcularPosicao).observe(central, { attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(agendar).observe(lista, { childList: true });
  new MutationObserver(agendar).observe(document.documentElement, {
    attributes: true, attributeFilter: ["data-transparencias-ativas", "data-alto-contraste", "data-efeitos-fundo-ativos"],
  });
  cenario.addEventListener("load", agendar);
  ambiente.addEventListener("scroll", agendar, { passive: true });
})();
