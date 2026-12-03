(function prepararNotificacoes() {
  "use strict";

  const horta = window.HortaInteligente;
  const motor = horta.notificacoes;
  const ajustes = horta.configuracoes;
  const banner = document.getElementById("banner-horta");
  const conteudo = document.getElementById("banner-horta-conteudo");
  const anuncio = document.getElementById("anuncio-notificacao-horta");
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const relativo = new Intl.RelativeTimeFormat("pt-BR", { numeric: "always", style: "short" });
  const caminhos = {
    normal: "m5 12 4 4L19 6",
    alerta: "M12 8v5m0 4h.01M10.3 4.6 2.8 18A2 2 0 0 0 4.5 21h15a2 2 0 0 0 1.7-3L13.7 4.6a2 2 0 0 0-3.4 0Z",
    agua: "M12 2.7c3.7 4.7 7 8.2 7 12a7 7 0 0 1-14 0c0-3.8 3.3-7.3 7-12Z",
    sair: "m6 6 12 12M18 6 6 18",
  };
  const fila = [];
  const gruposSonoros = new Set();
  let ativo, movimento, movimentoTexto, relogio, agendamento, antesDoFoco;

  const preferencia = chave => ajustes.obter(`notificacoes.${chave}`);
  function animacoes() {
    const raiz = document.documentElement.dataset;
    return !reduzido.matches && raiz.movimentoReduzido !== "true" && raiz.animacoesAtivas !== "false";
  }

  function texto(tag, classe, valor) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    elemento.textContent = valor;
    return elemento;
  }

  function icone(tipo, classe) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    if (classe) svg.setAttribute("class", classe);
    const forma = document.createElementNS(ns, "path");
    forma.setAttribute("d", caminhos[tipo]);
    svg.append(forma);
    return svg;
  }

  function horario(momento) {
    const decorrido = Math.max(0, Date.now() - momento);
    if (decorrido < 60000) return "agora";
    if (decorrido < 3600000) return relativo.format(-Math.floor(decorrido / 60000), "minute");
    if (decorrido < 86400000) return relativo.format(-Math.floor(decorrido / 3600000), "hour");
    return relativo.format(-Math.floor(decorrido / 86400000), "day");
  }

  function criarConteudo(item) {
    const abrir = document.createElement("button");
    abrir.type = "button";
    abrir.className = "notificacao-abrir";
    abrir.dataset.abrirNotificacao = item.id;
    const marca = texto("span", "notificacao-icone", "");
    marca.dataset.severidade = item.severity;
    marca.append(icone(item.severity !== "informacao" ? "alerta" : item.type === "inicio" ? "agua" : "normal"));
    const descricao = texto("span", "notificacao-texto", "");
    const meta = texto("span", "notificacao-meta", "");
    const origem = item.meta?.demonstracao ? "Painel · Demonstração" : "Painel";
    const tempo = texto("time", "", horario(item.occurredAt));
    tempo.dateTime = new Date(item.occurredAt).toISOString();
    meta.append(texto("span", "", origem), tempo);
    descricao.append(meta, texto("strong", "notificacao-titulo", item.title), texto("span", "notificacao-corpo", item.body));
    abrir.append(marca, descricao);
    const dispensar = document.createElement("button");
    dispensar.type = "button";
    dispensar.className = "notificacao-dispensar";
    dispensar.dataset.dispensarNotificacao = item.id;
    dispensar.setAttribute("aria-label", `Dispensar ${item.title}`);
    dispensar.append(icone("sair"));
    return [abrir, dispensar];
  }

  function irParaPainel(id) {
    void motor.atualizar([id], "readAt");
    horta.interfaceSistema.navegar("dashboard", { focar: true });
  }

  function permitido(item) {
    return !preferencia("naoPerturbe") || item.severity === "critica" && preferencia("permitirCriticas");
  }

  function bannerPermitido(item) {
    return preferencia("banners") && permitido(item) &&
      (!document.body.classList.contains("modo-ambiente-ativo") || item.severity === "critica");
  }

  function tocar(item, chaves) {
    if (preferencia("naoPerturbe") || !preferencia("som") || preferencia("volume") <= 0 ||
        chaves.some(chave => gruposSonoros.has(chave))) return;
    for (const chave of chaves) gruposSonoros.add(chave);
    while (gruposSonoros.size > 300) gruposSonoros.delete(gruposSonoros.values().next().value);
    const valido = () => !preferencia("naoPerturbe") && preferencia("som");
    horta.sons?.tocarNotificacao(item.severity !== "informacao", preferencia("volume"), valido);
  }

  function receber(evento) {
    const agora = performance.now();
    for (const item of evento.detail) {
      if (!permitido(item)) continue;
      const grupo = preferencia("agrupar") ? fila.find(candidato =>
        candidato.item.meta.demonstracao === item.meta.demonstracao &&
        (candidato.chaves.has(item.groupId) || candidato.limite > agora &&
          candidato.item.severity !== "critica" && item.severity !== "critica")) : null;
      if (grupo) {
        grupo.chaves.add(item.groupId);
        if (motor.prioridades[item.severity] >= motor.prioridades[grupo.item.severity]) grupo.item = item;
        if (item.type === "protecao") grupo.limite = agora;
      } else {
        fila.push({
          item, chaves: new Set([item.groupId]),
          limite: agora + (preferencia("agrupar") && item.severity === "informacao" ? 2200 : 0),
        });
      }
    }
    if (ativo && ativo.item.severity !== "critica" && fila.some(grupo => grupo.item.severity === "critica") &&
        !banner.matches(":hover") && !banner.contains(document.activeElement)) {
      void fechar();
    }
    apresentarProxima();
  }

  function apresentarProxima() {
    clearTimeout(agendamento);
    if (ativo || !fila.length || document.hidden || !document.body.classList.contains("painel-visivel")) return;
    fila.sort((a, b) => motor.prioridades[b.item.severity] - motor.prioridades[a.item.severity] || a.limite - b.limite);
    const agora = performance.now();
    const indice = fila.findIndex(grupo => grupo.limite <= agora);
    if (indice < 0) {
      agendamento = setTimeout(apresentarProxima, Math.max(1, Math.min(...fila.map(grupo => grupo.limite)) - agora));
      return;
    }
    const { item, chaves } = fila.splice(indice, 1)[0];
    if (!permitido(item)) return apresentarProxima();
    if (bannerPermitido(item)) void abrirBanner(item, [...chaves]);
    else {
      tocar(item, [...chaves]);
      apresentarProxima();
    }
  }

  function animarForma(entrada) {
    const { largura, altura } = ativo;
    const moldura = (w, h, queda, raio, opacity, offset, easing) => ({
      width: `${w}px`, height: `${h}px`, borderRadius: `${raio}px`,
      transform: `translateY(${queda}px)`, opacity, offset, easing,
    });
    if (!animacoes()) return banner.animate([{ opacity: entrada ? 0 : 1 }, { opacity: entrada ? 1 : 0 }], 100);
    const expandida = moldura(largura, altura, 0, 25, 1);
    const quadros = entrada ? [
      moldura(20, 22, -31, 13, 0, 0, "cubic-bezier(.18,.65,.34,1)"),
      moldura(23, 24, -28, 14, 1, .14, "cubic-bezier(.48,.08,.87,.53)"),
      moldura(29, 24, -10, 15, 1, .32, "cubic-bezier(.22,.57,.32,1)"),
      moldura(largura * .78, altura * .77, 0, 23, 1, .55, "cubic-bezier(.15,.63,.4,1)"),
      moldura(largura * 1.055, altura * 1.045, 3, 26, 1, .70, "cubic-bezier(.21,.54,.37,1)"),
      { ...expandida, offset: 1 },
    ] : [
      { ...expandida, offset: 0, easing: "cubic-bezier(.6,.04,.73,.82)" },
      moldura(largura * .51, altura * .66, -4, 24, .97, .43, "cubic-bezier(.21,.65,.43,1)"),
      moldura(22, 23, -13, 13, .93, .78, "ease-in"),
      moldura(18, 22, -36, 12, 0, 1),
    ];
    return banner.animate(quadros, { duration: entrada ? 480 : 220, fill: "forwards" });
  }

  async function abrirBanner(item, chaves) {
    ativo = { item, restante: item.severity === "informacao" ? 4500 : 6800 };
    antesDoFoco = document.activeElement;
    conteudo.replaceChildren(...criarConteudo(item));
    conteudo.inert = true;
    banner.style.setProperty("--banner-largura", `${Math.min(404, window.innerWidth - 40)}px`);
    banner.style.removeProperty("--banner-altura");
    banner.showPopover();
    ativo.largura = conteudo.offsetWidth;
    ativo.altura = conteudo.offsetHeight;
    banner.style.setProperty("--banner-altura", `${ativo.altura}px`);
    document.dispatchEvent(new CustomEvent("geometriabannerhorta", { detail: { largura: ativo.largura, altura: ativo.altura } }));
    const atual = ativo;
    movimento = animarForma(true);
    const entrada = movimento;
    anuncio.textContent = `${item.meta?.demonstracao ? "Demonstração. " : ""}${item.title}. ${item.body}`;
    tocar(item, chaves);
    const entradaTexto = movimentoTexto = conteudo.animate(animacoes() ? [
      { opacity: 0, clipPath: "inset(12% 15%)", offset: 0 },
      { opacity: 0, clipPath: "inset(5% 6%)", offset: .53 },
      { opacity: .96, clipPath: "inset(0)", offset: .83 },
      { opacity: 1, clipPath: "inset(0)", offset: 1 },
    ] : [{ opacity: 0 }, { opacity: 1 }], animacoes() ? 480 : 100);
    await entrada.finished.catch(() => {});
    if (ativo !== atual || atual.saindo) return;
    entradaTexto.cancel();
    entrada.cancel();
    conteudo.inert = false;
    retomar();
  }

  async function fechar() {
    if (!ativo || ativo.saindo) return;
    ativo.saindo = true;
    const { width, height, borderRadius, transform, opacity } = getComputedStyle(banner);
    const opacidadeTexto = getComputedStyle(conteudo).opacity;
    clearTimeout(relogio);
    movimento?.cancel();
    movimentoTexto?.cancel();
    if (banner.contains(document.activeElement) && antesDoFoco?.isConnected) antesDoFoco.focus({ preventScroll: true });
    conteudo.inert = true;
    movimento = animarForma(false);
    if (animacoes()) {
      const efeito = movimento.effect;
      const [, ...restantes] = efeito.getKeyframes();
      efeito.setKeyframes([{ width, height, borderRadius, transform, opacity, offset: 0 }, ...restantes]);
    }
    const saidaTexto = movimentoTexto = conteudo.animate([{ opacity: opacidadeTexto }, { opacity: 0 }],
      { duration: animacoes() ? 86 : 90, fill: "forwards" });
    await movimento.finished.catch(() => {});
    banner.hidePopover();
    movimento.cancel();
    saidaTexto.cancel();
    ativo = null;
    apresentarProxima();
  }

  function pausar() {
    if (!ativo?.vence) return;
    clearTimeout(relogio);
    ativo.restante = Math.max(0, ativo.vence - performance.now());
    ativo.vence = null;
  }

  function retomar() {
    if (!ativo || ativo.saindo || ativo.vence || conteudo.inert || banner.matches(":hover") ||
        banner.contains(document.activeElement)) return;
    ativo.vence = performance.now() + ativo.restante;
    relogio = setTimeout(fechar, ativo.restante);
  }

  banner.addEventListener("pointerenter", pausar);
  banner.addEventListener("pointerleave", retomar);
  banner.addEventListener("focusin", pausar);
  banner.addEventListener("focusout", () => queueMicrotask(retomar));
  banner.addEventListener("click", evento => {
    const id = evento.target.closest("[data-abrir-notificacao]")?.dataset.abrirNotificacao;
    const dispensado = evento.target.closest("[data-dispensar-notificacao]")?.dataset.dispensarNotificacao;
    if (id) {
      void fechar();
      irParaPainel(id);
    } else if (dispensado) {
      void motor.atualizar([dispensado], "dismissedAt");
      void fechar();
    }
  });
  banner.addEventListener("keydown", evento => {
    if (evento.key !== "Escape") return;
    evento.preventDefault();
    evento.stopPropagation();
    void fechar();
  });
  document.addEventListener("notificacoesnovas", receber);
  document.addEventListener("visibilitychange", apresentarProxima);
  document.addEventListener("mudancamodoambiente", () => {
    if (ativo && !bannerPermitido(ativo.item)) void fechar();
  });
  ajustes.assinar("notificacoes", (_, { caminhos }) => {
    if (caminhos.length === 1 && caminhos[0] === "notificacoes.historico") return;
    for (let i = fila.length - 1; i >= 0; i--) if (!permitido(fila[i].item)) fila.splice(i, 1);
    if (ativo && !bannerPermitido(ativo.item)) void fechar();
    apresentarProxima();
  });
  new MutationObserver(apresentarProxima).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  horta.notificacoesInterface = Object.freeze({ criarConteudo, irParaPainel, animacoes, horario });
})();
