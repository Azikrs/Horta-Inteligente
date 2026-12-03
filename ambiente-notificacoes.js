(function prepararCentralDoAmbiente() {
  "use strict";

  const horta = window.HortaInteligente;
  const motor = horta.notificacoes;
  const { criarConteudo, irParaPainel, animacoes, horario } = horta.notificacoesInterface;
  const porId = id => document.getElementById(id);
  const ambiente = porId("modo-ambiente");
  const centro = ambiente.querySelector(".centro-modo-ambiente");
  const player = porId("ambiente-player");
  const central = porId("central-notificacoes");
  const lista = porId("central-lista");
  const limpar = porId("central-limpar");
  const rolagem = porId("central-cartoes");
  const cartoes = new Map();
  const deslocamentos = new WeakMap();
  const movimentos = new Set();
  const comMascara = new Set();
  const curva = "cubic-bezier(.22,.76,.24,1)";
  let gesto, bloquearCliqueAte = 0, quadroMascara = 0;

  const emAmbiente = () => document.body.classList.contains("modo-ambiente-ativo");
  const ativos = () => motor.listar().filter(item => !item.dismissedAt).reverse();
  const podeAnimar = () => animacoes() && !document.hidden;

  function proximoFoco() {
    if (!emAmbiente()) return;
    const alvo = central.hidden ? ambiente : lista.querySelector("li:not([inert]) .notificacao-abrir") ?? ambiente;
    alvo.focus({ preventScroll: true });
  }

  function criarCartao(item) {
    const cartao = document.createElement("li");
    cartao.dataset.notificacaoId = item.id;
    cartao.className = "notificacao-vidro notificacao-conteudo";
    cartao.append(...criarConteudo(item));
    return cartao;
  }

  function capturarPosicoes() {
    const posicoes = new Map([[centro, centro.getBoundingClientRect()], [player, player.getBoundingClientRect()]]);
    const limite = rolagem.getBoundingClientRect();
    for (const cartao of lista.children) {
      const caixa = cartao.getBoundingClientRect();
      if (caixa.bottom >= limite.top && caixa.top < limite.bottom) posicoes.set(cartao, caixa);
      if (caixa.top >= limite.bottom) break;
    }
    return posicoes;
  }

  function animar(elemento, quadros, opcoes) {
    const efeito = elemento.animate(quadros, opcoes);
    movimentos.add(efeito);
    agendarMascara();
    void efeito.finished.catch(() => {}).finally(() => {
      movimentos.delete(efeito);
      agendarMascara();
    });
    return efeito;
  }

  function animarMudanca(posicoes, novos) {
    for (const elemento of posicoes.keys()) deslocamentos.get(elemento)?.cancel();
    for (const [elemento, inicio] of posicoes) {
      if (elemento.hidden || !elemento.isConnected) continue;
      const fim = elemento.getBoundingClientRect();
      if (!inicio.height || !fim.height) continue;
      const delta = inicio.top - fim.top;
      if (Math.abs(delta) > .7) {
        const curso = Math.min(2.5, Math.abs(delta) * .035) * Math.sign(delta);
        deslocamentos.set(elemento, animar(elemento, [
          { translate: `0 ${delta}px`, easing: "cubic-bezier(.22,.7,.29,1)" },
          { translate: `0 ${-curso}px`, offset: .79, easing: "ease-out" },
          { translate: "0" },
        ], { duration: 335 }));
      }
    }
    const limite = rolagem.getBoundingClientRect();
    for (const [indice, cartao] of novos.entries()) {
      if (cartao.getBoundingClientRect().top >= limite.bottom) continue;
      animar(cartao, [
        { transform: "translateY(17px) scale(.982)", opacity: 0, filter: "blur(3.5px)", easing: curva },
        { transform: "translateY(-2px) scale(1.004)", opacity: 1, filter: "blur(.35px)", offset: .72, easing: "ease-out" },
        { transform: "none", opacity: 1, filter: "none" },
      ], { duration: 390, delay: Math.min(indice, 3) * 36, fill: "backwards" });
    }
  }

  function atualizarMascara() {
    quadroMascara = 0;
    if (!emAmbiente() || central.hidden) return;
    const janela = rolagem.getBoundingClientRect();
    const { scrollTop, scrollHeight, clientHeight } = rolagem;
    const opacidadeDaBorda = distancia => Math.min(1, Math.max(0, distancia / 32)).toFixed(3);
    rolagem.style.setProperty("--central-fade-topo", opacidadeDaBorda(scrollTop));
    rolagem.style.setProperty("--central-fade-fim", opacidadeDaBorda(scrollHeight - clientHeight - scrollTop));
    const novos = new Map();
    for (const cartao of lista.children) {
      const caixa = cartao.getBoundingClientRect();
      if (caixa.top >= janela.bottom) break;
      if (caixa.bottom <= janela.top) continue;
      const topo = caixa.top < janela.top + 46;
      const fim = caixa.bottom > janela.bottom - 46;
      if (topo || fim) novos.set(cartao, {
        topo: topo ? `${janela.top - caixa.top}px` : "-46px",
        fim: fim ? `${janela.bottom - caixa.top}px` : "calc(100% + 46px)",
      });
    }
    for (const cartao of comMascara) {
      if (!novos.has(cartao)) {
        cartao.style.removeProperty("--central-fim-visivel");
        cartao.style.removeProperty("--central-topo-visivel");
        comMascara.delete(cartao);
      }
    }
    for (const [cartao, { topo, fim }] of novos) {
      if (cartao.style.getPropertyValue("--central-topo-visivel") !== topo) cartao.style.setProperty("--central-topo-visivel", topo);
      if (cartao.style.getPropertyValue("--central-fim-visivel") !== fim) cartao.style.setProperty("--central-fim-visivel", fim);
      comMascara.add(cartao);
    }
    if (movimentos.size) agendarMascara();
  }

  function agendarMascara() {
    if (!quadroMascara && emAmbiente() && !central.hidden) quadroMascara = requestAnimationFrame(atualizarMascara);
  }

  function renderizar() {
    if (!emAmbiente()) return;
    const itens = ativos();
    const mudouLista = cartoes.size !== itens.length ||
      itens.some((item, indice) => lista.children[indice]?.dataset.notificacaoId !== item.id);
    const posicoes = mudouLista && podeAnimar() ? capturarPosicoes() : null;
    const novos = [];
    const visiveis = new Set(itens.map(item => item.id));
    let restaurar = false;
    for (const [id, cartao] of cartoes) {
      if (visiveis.has(id)) continue;
      restaurar ||= cartao.contains(document.activeElement);
      cartao.remove();
      cartoes.delete(id);
      comMascara.delete(cartao);
    }
    central.hidden = !itens.length;
    for (const [indice, item] of itens.entries()) {
      let cartao = cartoes.get(item.id);
      if (!cartao) {
        cartao = criarCartao(item);
        cartoes.set(item.id, cartao);
        novos.push(cartao);
      }
      const anteriores = lista.children[indice];
      if (anteriores !== cartao) lista.insertBefore(cartao, anteriores ?? null);
      cartao.dataset.lida = String(Boolean(item.readAt));
    }
    if (posicoes) animarMudanca(posicoes, novos);
    agendarMascara();
    if (restaurar) proximoFoco();
  }

  limpar.addEventListener("click", async () => {
    const ids = ativos().map(item => item.id);
    if (!ids.length || limpar.disabled) return;
    const janela = rolagem.getBoundingClientRect();
    const visiveis = [];
    for (const id of ids) {
      const cartao = cartoes.get(id);
      const caixa = cartao?.getBoundingClientRect();
      if (caixa && !cartao.inert && caixa.bottom > janela.top && caixa.top < janela.bottom) visiveis.push(cartao);
    }
    limpar.disabled = true;
    ambiente.focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent("eventohorta", { detail: { tipo: "notificacao", acao: "limpou" } }));
    try {
      await Promise.all(visiveis.map((cartao, ordem) => retirar(cartao, 0, Math.min(ordem, 4) * 24)));
      await motor.atualizar(ids, "dismissedAt");
    } finally {
      limpar.disabled = false;
    }
  });

  function retirar(cartao, direcao, atrasoLimpeza) {
    const estilo = getComputedStyle(cartao);
    const inicio = { transform: estilo.transform, opacity: estilo.opacity, filter: estilo.filter };
    const tinhaFoco = cartao.contains(document.activeElement);
    cartao.inert = true;
    if (tinhaFoco) proximoFoco();
    if (!podeAnimar()) return Promise.resolve();
    if (atrasoLimpeza !== undefined) {
      const saida = animar(cartao, [inicio,
        { opacity: Number(inicio.opacity) * .56, filter: "blur(1px)", offset: .47 },
        { transform: inicio.transform, opacity: 0, filter: "blur(2.6px)" },
      ], { duration: 255, delay: atrasoLimpeza, easing: "cubic-bezier(.28,.1,.38,1)", fill: "both" });
      return saida.finished.catch(() => {});
    }
    const fim = direcao ? `translateX(${direcao * (cartao.offsetWidth + 16)}px)` : "translateY(-8px) scale(.983)";
    const saida = animar(cartao, [inicio, { transform: fim, opacity: 0, filter: "blur(2.2px)" }],
      { duration: direcao ? 210 : 225, easing: "cubic-bezier(.27,.15,.48,1)", fill: "both" });
    return saida.finished.catch(() => {});
  }

  async function dispensar(cartao, direcao = 0) {
    if (cartao.inert) return;
    await retirar(cartao, direcao);
    await motor.atualizar([cartao.dataset.notificacaoId], "dismissedAt");
  }

  lista.addEventListener("click", evento => {
    if (performance.now() < bloquearCliqueAte) {
      evento.preventDefault();
      return;
    }
    const cartao = evento.target.closest("[data-notificacao-id]");
    if (!cartao || cartao.inert) return;
    if (evento.target.closest("[data-dispensar-notificacao]")) dispensar(cartao);
    else if (evento.target.closest("[data-abrir-notificacao]")) irParaPainel(cartao.dataset.notificacaoId);
  });

  lista.addEventListener("pointerdown", evento => {
    if (gesto || evento.button !== 0 || evento.target.closest(".notificacao-dispensar")) return;
    const cartao = evento.target.closest("[data-notificacao-id]");
    if (!cartao || cartao.inert) return;
    gesto = { id: evento.pointerId, cartao, x: evento.clientX, y: evento.clientY, delta: 0, ativo: false };
  });
  window.addEventListener("pointermove", evento => {
    if (!gesto || gesto.id !== evento.pointerId) return;
    const dx = evento.clientX - gesto.x;
    const dy = evento.clientY - gesto.y;
    if (!gesto.ativo) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        gesto = null;
        return;
      }
      if (Math.abs(dx) < 9) return;
      gesto.ativo = true;
      gesto.cartao.setPointerCapture(gesto.id);
    }
    gesto.delta = dx;
    gesto.cartao.style.transform = `translateX(${dx}px)`;
    gesto.cartao.style.opacity = String(Math.max(.35, 1 - Math.abs(dx) / gesto.cartao.offsetWidth));
  }, { passive: true });
  function soltar(evento) {
    if (!gesto || gesto.id !== evento.pointerId) return;
    const { cartao, delta, ativo } = gesto;
    gesto = null;
    if (!ativo) return;
    bloquearCliqueAte = performance.now() + 210;
    const largura = cartao.offsetWidth;
    const descartar = evento.type === "pointerup" && Math.abs(delta) >= largura * .35;
    if (descartar) void dispensar(cartao, Math.sign(delta));
    else if (podeAnimar()) {
      animar(cartao, [
        { transform: cartao.style.transform, opacity: Number(cartao.style.opacity) },
        { transform: "none", opacity: 1 },
      ], { duration: 255, easing: curva });
    }
    cartao.style.removeProperty("transform");
    cartao.style.removeProperty("opacity");
  }
  window.addEventListener("pointerup", soltar, true);
  window.addEventListener("pointercancel", soltar, true);

  document.addEventListener("mudancamodoambiente", evento => {
    if (evento.detail.ativo) renderizar();
  });
  horta.configuracoes.assinar("notificacoes.historico", renderizar);
  rolagem.addEventListener("scroll", agendarMascara, { passive: true });
  new ResizeObserver(agendarMascara).observe(rolagem);
  const data = centro.querySelector("time");
  new MutationObserver(() => {
    if (!emAmbiente()) return;
    for (const tempo of lista.querySelectorAll("time")) {
      tempo.textContent = horario(Date.parse(tempo.dateTime));
    }
  }).observe(data, { childList: true });
})();
