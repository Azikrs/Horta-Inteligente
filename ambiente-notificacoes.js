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
  const contagem = porId("central-contagem");
  const recolher = porId("central-recolher");
  const marcar = porId("central-ler");
  const limpar = porId("central-limpar");
  const rolagem = porId("central-cartoes");
  const cartoes = new Map();
  let modoTemporario, gesto, bloquearCliqueAte = 0, transicaoCentral;

  const emAmbiente = () => document.body.classList.contains("modo-ambiente-ativo");
  const preferenciaModo = () => horta.configuracoes.obter("notificacoes.exibicao");
  const modo = () => modoTemporario ?? preferenciaModo();
  const ativos = () => motor.listar().filter(item => !item.dismissedAt).reverse();

  function proximoFoco() {
    if (!emAmbiente()) return;
    const alvo = central.hidden ? ambiente : modo() === "contagem"
      ? contagem : lista.querySelector('[data-profundidade="0"] .notificacao-abrir') ?? recolher;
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
    const posicoes = new Map([[central, central.getBoundingClientRect()], [centro, centro.getBoundingClientRect()],
      [player, player.getBoundingClientRect()]]);
    const limite = rolagem.getBoundingClientRect();
    for (const cartao of lista.children) {
      if (cartao.inert) continue;
      const caixa = cartao.getBoundingClientRect();
      if (caixa.bottom >= limite.top && caixa.top < limite.bottom) posicoes.set(cartao, caixa);
      if (caixa.top >= limite.bottom) break;
    }
    return posicoes;
  }

  function animarMudanca(posicoes, novos, mudouModo) {
    const curva = "cubic-bezier(.2,.76,.28,1)";
    const opcoes = { duration: mudouModo ? 335 : 300, easing: curva };
    for (const [elemento, inicio] of posicoes) {
      if (elemento.hidden || elemento.inert || !elemento.isConnected) continue;
      const fim = elemento.getBoundingClientRect();
      if (!inicio.height || !fim.height) continue;
      const delta = inicio.top - fim.top;
      if (elemento === central) {
        transicaoCentral?.cancel();
        if (mudouModo && Math.abs(inicio.height - fim.height) > 2) {
          const corte = Math.max(0, fim.height - inicio.height);
          transicaoCentral = central.animate([
            { clipPath: `inset(0 0 ${corte}px 0 round 24px)` },
            { clipPath: "inset(-16px -18px -18px -18px round 25px)" },
          ], opcoes);
        }
      } else if (Math.abs(delta) > 1) {
        elemento.animate([{ translate: `0 ${delta}px` }, { translate: "0" }], opcoes);
      }
    }
    for (const cartao of novos) {
      if (cartao.inert) continue;
      cartao.animate([
        { translate: "0 19px", opacity: 0, clipPath: "inset(22% 0 0 round 23px)" },
        { translate: "0", opacity: 1, clipPath: "inset(0 round 23px)" },
      ], opcoes);
    }
  }

  function renderizar() {
    if (!emAmbiente()) return;
    const itens = ativos();
    const exibicao = modo();
    const mudouModo = central.dataset.exibicao !== exibicao;
    const podeAnimar = animacoes() && !document.hidden;
    const posicoes = podeAnimar ? capturarPosicoes() : null;
    const novos = [];
    const visiveis = new Set(itens.map(item => item.id));
    let restaurar = false;
    for (const [id, cartao] of cartoes) {
      if (visiveis.has(id)) continue;
      restaurar ||= cartao.contains(document.activeElement);
      cartao.remove();
      cartoes.delete(id);
    }
    central.hidden = !itens.length;
    central.dataset.exibicao = exibicao;
    central.dataset.cartas = String(Math.min(itens.length, 3));
    contagem.textContent = `${itens.length} ${itens.length === 1 ? "notificação" : "notificações"}`;
    marcar.disabled = !itens.some(item => !item.readAt);
    const agrupar = horta.configuracoes.obter("notificacoes.agrupar");
    limpar.textContent = agrupar ? "Limpar Painel" : "Limpar lista";
    lista.setAttribute("aria-label", agrupar ? "Notificações do Painel" : "Notificações em ordem cronológica");
    for (const [indice, item] of itens.entries()) {
      let cartao = cartoes.get(item.id);
      if (!cartao) {
        cartao = criarCartao(item);
        cartoes.set(item.id, cartao);
        novos.push(cartao);
      }
      const anteriores = lista.children[indice];
      if (anteriores !== cartao) lista.insertBefore(cartao, anteriores ?? null);
      cartao.dataset.profundidade = String(Math.min(indice, 3));
      cartao.dataset.lida = String(Boolean(item.readAt));
      const bloqueado = exibicao === "contagem" || exibicao === "pilha" && indice > 0;
      restaurar ||= bloqueado && cartao.contains(document.activeElement);
      cartao.inert = bloqueado;
      const botao = cartao.querySelector(".notificacao-abrir");
      if (exibicao === "pilha" && !indice) {
        botao.setAttribute("aria-label", `${item.title}. ${item.body} Abrir ${itens.length} notificações.`);
        botao.setAttribute("aria-expanded", "false");
        botao.setAttribute("aria-controls", rolagem.id);
      } else {
        botao.removeAttribute("aria-label");
        botao.removeAttribute("aria-expanded");
        botao.removeAttribute("aria-controls");
      }
    }
    if (mudouModo) rolagem.scrollTop = 0;
    if (podeAnimar) animarMudanca(posicoes, novos, mudouModo);
    if (restaurar) proximoFoco();
  }

  function trocarModo(exibicao) {
    modoTemporario = exibicao;
    renderizar();
    proximoFoco();
  }

  contagem.addEventListener("click", () => trocarModo("lista"));
  recolher.addEventListener("click", () => trocarModo(preferenciaModo() === "contagem" ? "contagem" : "pilha"));
  marcar.addEventListener("click", () => {
    void motor.atualizar(ativos().map(item => item.id), "readAt");
    recolher.focus({ preventScroll: true });
  });
  limpar.addEventListener("click", () => {
    void motor.atualizar(ativos().map(item => item.id), "dismissedAt");
    ambiente.focus({ preventScroll: true });
  });

  function dispensar(cartao) {
    if (cartao.dataset.dispensando) return;
    cartao.dataset.dispensando = "true";
    void motor.atualizar([cartao.dataset.notificacaoId], "dismissedAt");
  }

  lista.addEventListener("click", evento => {
    if (performance.now() < bloquearCliqueAte) {
      evento.preventDefault();
      return;
    }
    const cartao = evento.target.closest("[data-notificacao-id]");
    if (!cartao || cartao.inert) return;
    if (evento.target.closest("[data-dispensar-notificacao]")) dispensar(cartao);
    else if (evento.target.closest("[data-abrir-notificacao]")) {
      if (modo() === "pilha") trocarModo("lista");
      else irParaPainel(cartao.dataset.notificacaoId);
    }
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
    if (animacoes()) {
      const saida = cartao.animate([
        { transform: cartao.style.transform, opacity: Number(cartao.style.opacity) },
        { transform: descartar ? `translateX(${largura * Math.sign(delta)}px)` : "none", opacity: descartar ? 0 : 1 },
      ], { duration: 190, easing: "cubic-bezier(.22,.78,.36,1)", fill: "forwards" });
      void saida.finished.then(() => {
        if (descartar) dispensar(cartao);
        saida.cancel();
      }, () => {});
    } else if (descartar) dispensar(cartao);
    cartao.style.removeProperty("transform");
    cartao.style.removeProperty("opacity");
  }
  window.addEventListener("pointerup", soltar, true);
  window.addEventListener("pointercancel", soltar, true);

  document.addEventListener("mudancamodoambiente", evento => {
    modoTemporario = null;
    if (evento.detail.ativo) renderizar();
  });
  horta.configuracoes.assinar("notificacoes", (_, { caminhos }) => {
    if (caminhos.includes("notificacoes.exibicao")) modoTemporario = null;
    renderizar();
  });
  const data = centro.querySelector("time");
  new MutationObserver(() => {
    if (!emAmbiente()) return;
    for (const tempo of lista.querySelectorAll("time")) {
      tempo.textContent = horario(Date.parse(tempo.dateTime));
    }
  }).observe(data, { childList: true });
})();
