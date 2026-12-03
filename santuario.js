(function prepararSantuario() {
  "use strict";

  const obter = id => document.getElementById(id);
  const painel = obter("santuario");
  const cena = painel.querySelector(".santuario-cena");
  const imagem = cena.querySelector("img");
  const aplicarCenario = () => document.documentElement.style.setProperty("--san-cena", `url("${imagem.src}")`);
  function recuperarCenario() {
    imagem.src = "recursos/santuario-cycles.jpg";
    aplicarCenario();
  }
  imagem.addEventListener("error", recuperarCenario, { once: true });
  imagem.addEventListener("load", aplicarCenario);
  if (imagem.complete && !imagem.naturalWidth) recuperarCenario();
  else aplicarCenario();
  const agua = cena.querySelector(".santuario-agua");
  const marcadores = obter("santuario-marcadores");
  const contexto = obter("santuario-contexto");
  const lista = obter("santuario-lista");
  const gavetaMusica = obter("san-gaveta-musica");
  const estacao = obter("pagina-estacao");
  const abasGaveta = gavetaMusica.querySelector(".gaveta-musica-abas");
  const vistasGaveta = {
    biblioteca: { secao: estacao.querySelector(".biblioteca-estacao"), titulo: "Biblioteca da Estação" },
    fila: { secao: estacao.querySelector(".fila-estacao"), titulo: "Fila da Estação" },
  };
  let origemContexto;
  let visiveis = true;
  let restaurarGavetaMusica;
  let origemGaveta;

  // Posições projetadas pela câmera em anchors.json. O deslocamento das placas
  // deixa as peças livres e é aplicado depois de calcular o recorte do render.
  const componentes = [
    ["aquario", "Aquário · boia", 50.85, 46.48, -49, -62, "A boia informa nível baixo ou normal. A altura da água ilustrada é parte do cenário."],
    ["arduino", "Arduino Uno", 66.57, 59.79, -125, -26, "O Arduino monitora a boia e gerencia a reposição de forma autônoma."],
    ["lcd", "LCD", 71.26, 54.04, -3, -64, "O visor local exibe o estado da horta. A falha do LCD não indica perda da comunicação serial."],
    ["reservatorio", "Reservatório", 87.16, 52.86, -19, -50, "O reservatório de reposição é separado do aquário. Seu nível não é medido."],
    ["bomba", "Bomba · relé", 82.17, 61.6, 8, 27, "O aplicativo exibe o comando de reposição reportado pelo Arduino, sem medir vazão."],
  ];

  function botaoComponente(nome, acao) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = nome;
    botao.addEventListener("click", acao);
    return botao;
  }

  function atualizarContexto(chave) {
    const componente = componentes.find(item => item[0] === chave);
    obter("santuario-contexto-descricao").textContent = componente?.[6] ?? "";
    const irPara3d = obter("santuario-inspecionar-3d");
    irPara3d.dataset.componente = componente?.[0] ?? "";
    irPara3d.hidden = !componente;
    irPara3d.textContent = chave === "arduino" ? "Inspecionar Arduino" : "Inspecionar em 3D";
    for (const botao of lista.querySelectorAll("button")) {
      botao.setAttribute("aria-pressed", String(botao.dataset.componente === chave));
    }
    for (const { marcador } of etiquetas) {
      marcador.dataset.selecionado = String(marcador.dataset.componente === chave);
    }
  }

  const etiquetas = componentes.map(([chave, nome, x, y, dx, dy]) => {
    const item = document.createElement("li");
    const seletor = botaoComponente(nome, () => atualizarContexto(chave));
    seletor.dataset.componente = chave;
    seletor.setAttribute("aria-pressed", "false");
    item.append(seletor);
    lista.append(item);

    const marcador = botaoComponente(nome, evento => abrirContexto(evento.currentTarget, chave));
    marcador.className = "santuario-marcador";
    marcador.dataset.componente = chave;
    marcador.setAttribute("aria-haspopup", "dialog");
    marcador.setAttribute("aria-controls", contexto.id);
    marcadores.append(marcador);
    return { marcador, x, y, dx, dy };
  });

  function abrirContexto(origem, chave) {
    origemContexto = origem;
    atualizarContexto(chave);
    contexto.showModal();
    if (chave) lista.querySelector('[aria-pressed="true"]')?.focus();
  }

  obter("santuario-inspecionar-3d").addEventListener("click", evento => {
    const id = evento.currentTarget.dataset.componente;
    const retorno = origemContexto;
    contexto.close();
    if (id === "arduino") {
      document.dispatchEvent(new CustomEvent("abririnspectionstudio", {
        detail: { origem:"santuario", focar:retorno },
      }));
      return;
    }
    document.dispatchEvent(new CustomEvent("inspecionarsantuario", {
      detail: id,
    }));
  });
  obter("santuario-alternar-marcadores").addEventListener("click", evento => {
    visiveis = !visiveis;
    marcadores.hidden = !visiveis;
    evento.currentTarget.setAttribute("aria-pressed", String(visiveis));
    if (visiveis) posicionarComponentes();
  });
  contexto.addEventListener("close", () => {
    if (origemContexto?.checkVisibility()) origemContexto.focus();
    else obter("experiencia-entrar").focus();
  });

  contexto.querySelector("[data-fechar-santuario]").addEventListener("click", () => contexto.close());

  const rolagensGaveta = new Map();
  let vistaGaveta;

  function mostrarVistaMusica(vista) {
    if (gavetaMusica.open && vistaGaveta) {
      rolagensGaveta.set(vistaGaveta, vistasGaveta[vistaGaveta].secao.scrollTop);
    }
    vistaGaveta = vista;
    for (const aba of abasGaveta.querySelectorAll("button")) {
      const selecionada = aba.dataset.gavetaVista === vista;
      aba.setAttribute("aria-selected", String(selecionada));
      aba.tabIndex = selecionada ? 0 : -1;
    }
    for (const [chave, { secao }] of Object.entries(vistasGaveta)) {
      secao.hidden = chave !== vista;
    }
    if (gavetaMusica.open) vistasGaveta[vista].secao.scrollTop = rolagensGaveta.get(vista) ?? 0;
  }

  function abrirGavetaMusica(vista, origem) {
    if (gavetaMusica.open) {
      if (gavetaMusica.dataset.visualUnity === "true") mostrarVistaMusica(vista);
      return;
    }
    restaurarSecaoMusica();
    const galeria = estacao.contains(origem) && estacao.dataset.imersiva !== "true";
    const controles = Object.values(vistasGaveta);
    const escolhida = vistasGaveta[vista];
    const secoes = galeria ? controles : [escolhida];
    const locais = secoes.map(({ secao, titulo }) => {
      const local = document.createComment(titulo);
      secao.before(local);
      obter("san-conteudo-gaveta-musica").append(secao);
      return { local, secao };
    });
    gavetaMusica.dataset.visualUnity = String(galeria);
    abasGaveta.hidden = !galeria;
    gavetaMusica.setAttribute("aria-label", galeria ? "Coleção da Estação" : escolhida.titulo);
    if (galeria) {
      for (const [chave, { secao }] of Object.entries(vistasGaveta)) {
        secao.id = `gaveta-vista-${chave}`;
        secao.setAttribute("role", "tabpanel");
        secao.setAttribute("aria-labelledby", `gaveta-aba-${chave}`);
      }
      vistasGaveta.biblioteca.secao.dataset.rolagemGaleria = "";
      mostrarVistaMusica(vista);
    }
    restaurarGavetaMusica = () => {
      for (const { local, secao } of locais) {
        if (galeria) {
          secao.hidden = false;
          secao.removeAttribute("id");
          secao.removeAttribute("role");
          secao.removeAttribute("data-rolagem-galeria");
          secao.setAttribute("aria-labelledby", secao.querySelector("h3").id);
        }
        local.replaceWith(secao);
      }
    };
    gavetaMusica.showModal();
    if (galeria) escolhida.secao.scrollTop = rolagensGaveta.get(vista) ?? 0;
    origemGaveta = origem;
    document.dispatchEvent(new CustomEvent("eventohorta", { detail: { tipo: "gaveta-musical", acao: "abriu" } }));
    const foco = galeria ? abasGaveta.querySelector('[aria-selected="true"]') : escolhida.secao.querySelector("input");
    (foco ?? obter("san-fechar-gaveta-musica")).focus({ preventScroll: true });
  }
  function restaurarSecaoMusica() {
    const restaurar = restaurarGavetaMusica;
    restaurarGavetaMusica = null;
    restaurar?.();
  }
  function fecharGavetaMusica() {
    if (gavetaMusica.open && gavetaMusica.dataset.visualUnity === "true") {
      rolagensGaveta.set(vistaGaveta, vistasGaveta[vistaGaveta].secao.scrollTop);
    }
    gavetaMusica.close();
  }
  document.addEventListener("abrirbibliotecaestacao", evento => {
    if (document.body.dataset.painelSantuario !== "true") return;
    evento.preventDefault();
    abrirGavetaMusica("biblioteca", evento.detail.origem);
  });
  for (const acionador of [obter("san-abrir-fila"), obter("mini-player-fila")]) {
    acionador.addEventListener("click", evento => {
      abrirGavetaMusica("fila", evento.currentTarget);
    });
  }
  obter("san-fechar-gaveta-musica").addEventListener("click", fecharGavetaMusica);
  for (const aba of abasGaveta.querySelectorAll("button")) {
    aba.id = `gaveta-aba-${aba.dataset.gavetaVista}`;
    aba.addEventListener("click", () => mostrarVistaMusica(aba.dataset.gavetaVista));
    aba.addEventListener("keydown", evento => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(evento.key)) return;
      evento.preventDefault();
      const outra = evento.key === "Home" ? abasGaveta.firstElementChild
        : evento.key === "End" ? abasGaveta.lastElementChild
        : aba.nextElementSibling ?? aba.previousElementSibling;
      outra.click();
      outra.focus();
    });
  }
  let pressionouFora = false;
  gavetaMusica.addEventListener("click", evento => {
    const botao = evento.target.closest(`button:is(
      [data-gaveta-vista], [data-filtro-biblioteca], [data-tocar-faixa], [data-tocar-fila],
      [data-grupo-musical], [data-favoritar-faixa], [data-adicionar-fila], [data-tocar-a-seguir], [data-remover-fila]
    )`);
    if (!botao || botao.disabled || botao.getAttribute("aria-selected") === "true") return;
    const editarLista = botao.matches("[data-favoritar-faixa], [data-adicionar-fila], [data-tocar-a-seguir], [data-remover-fila]");
    document.dispatchEvent(new CustomEvent("eventohorta", {
      detail: { tipo: "gaveta-musical", acao: editarLista ? "editou" : "selecionou" },
    }));
  }, true);
  gavetaMusica.addEventListener("pointerdown", evento => {
    pressionouFora = evento.target === gavetaMusica;
  });
  gavetaMusica.addEventListener("click", evento => {
    if (gavetaMusica.dataset.visualUnity === "true" && pressionouFora && evento.target === gavetaMusica) {
      const caixa = gavetaMusica.getBoundingClientRect();
      if (evento.clientX < caixa.left || evento.clientX > caixa.right ||
          evento.clientY < caixa.top || evento.clientY > caixa.bottom) fecharGavetaMusica();
    }
    pressionouFora = false;
  });
  gavetaMusica.addEventListener("close", async () => {
    if (gavetaMusica.open) return;
    if (origemGaveta?.checkVisibility()) origemGaveta.focus({ preventScroll: true });
    origemGaveta = null;
    document.dispatchEvent(new CustomEvent("eventohorta", { detail: { tipo: "gaveta-musical", acao: "fechou" } }));
    const restaurar = restaurarGavetaMusica;
    if (gavetaMusica.dataset.visualUnity === "true") {
      await Promise.allSettled(gavetaMusica.getAnimations().map(animacao => animacao.finished));
    }
    if (!gavetaMusica.open && restaurarGavetaMusica === restaurar) restaurarSecaoMusica();
  });
  gavetaMusica.addEventListener("keydown", evento => {
    if (evento.key !== "Escape") return;
    evento.preventDefault();
    evento.stopPropagation();
    const menuAberto = gavetaMusica.querySelector(":popover-open");
    if (menuAberto) menuAberto.hidePopover();
    else fecharGavetaMusica();
  });
  document.addEventListener("mudancapaginaaplicacao", evento => {
    if (evento.detail.pagina !== "estacao" && gavetaMusica.open) fecharGavetaMusica();
  });

  function posicionarComponentes() {
    const { clientWidth: largura, clientHeight: altura } = imagem;
    if (!largura || !altura) return;
    const escala = Math.max(largura / 1600, altura / 1000);
    const renderL = 1600 * escala;
    const renderA = 1000 * escala;
    const esquerda = (largura - renderL) / 2;
    const topo = (altura - renderA) / 2;
    const xEm = percentual => esquerda + renderL * percentual / 100;
    const yEm = percentual => topo + renderA * percentual / 100;
    for (const { marcador, x, y, dx, dy } of etiquetas) {
      const px = xEm(x), py = yEm(y);
      const w = marcador.offsetWidth, h = marcador.offsetHeight;
      const lx = Math.max(8, Math.min(largura - w - 8, px + dx));
      const ly = Math.max(83, Math.min(altura - h - 8, py + dy));
      const hx = Math.max(12, Math.min(w - 12, px - lx));
      const hy = py > ly ? h : 0;
      const ax = px - lx - hx, ay = py - ly - hy;
      Object.assign(marcador.style, { left: lx + "px", top: ly + "px" });
      marcador.style.setProperty("--san-haste", Math.hypot(ax, ay) + "px");
      marcador.style.setProperty("--san-haste-x", hx + "px");
      marcador.style.setProperty("--san-haste-y", hy + "px");
      marcador.style.setProperty("--san-angulo", Math.atan2(ay, ax) + "rad");
    }
    Object.assign(agua.style, {
      left: xEm(43.1) + "px", top: yEm(49.3) + "px",
      width: renderL * .201 + "px", height: renderA * .047 + "px",
    });
    agua.style.setProperty("--san-optica-tamanho", renderL + "px " + renderA + "px");
    agua.style.setProperty("--san-optica-origem", (esquerda - xEm(43.1)) + "px " + (topo - yEm(49.3)) + "px");
  }
  new ResizeObserver(posicionarComponentes).observe(imagem);

  function posicionarFolhagem(palco) {
    const folha = palco.querySelector(".san-folhagem");
    const { clientWidth: w, clientHeight: h } = palco;
    if (!w || !h) return;
    const escala = Math.max(w / 1600, h / 1000);
    const recorte = { x: 783, y: 273, w: 164, h: 94 };
    folha.style.left = (w - 1600*escala)/2 + recorte.x*escala + "px";
    folha.style.top = (h - 1000*escala)/2 + recorte.y*escala + "px";
    folha.style.width = recorte.w*escala + "px";
    folha.style.height = recorte.h*escala + "px";
    folha.style.setProperty("--san-folhas-tamanho", 1600*escala + "px " + 1000*escala + "px");
    folha.style.setProperty("--san-folhas-origem", -recorte.x*escala + "px " + -recorte.y*escala + "px");
  }
  const redimensionarFolhas = new ResizeObserver(itens => {
    for (const item of itens) posicionarFolhagem(item.target);
  });
  redimensionarFolhas.observe(cena);

  function contemplar(sim) {
    painel.dataset.contemplando = String(sim);
    obter("santuario-contemplar").setAttribute("aria-pressed", String(sim));
    obter("santuario-voltar-hud").hidden = !sim;
    (sim ? obter("santuario-voltar-hud") : obter("experiencia-mais")).focus({ preventScroll: true });
  }
  obter("santuario-contemplar").addEventListener("click", () => contemplar(true));
  obter("santuario-voltar-hud").addEventListener("click", () => contemplar(false));
  document.addEventListener("keydown", evento => {
    if (evento.key === "Escape" && painel.dataset.contemplando === "true" && painel.checkVisibility()
      && !document.querySelector("dialog[open]") && !document.body.classList.contains("modo-ambiente-ativo")) contemplar(false);
  });

  document.addEventListener("dadoshortaatualizados", ({ detail }) => {
    const fase = detail.atual ? detail.santuario?.fase : "";
    painel.dataset.fase = fase ?? "";
    for (const { marcador } of etiquetas) {
      const chave = marcador.dataset.componente;
      const destaque = (chave === "aquario" && ["CONFIRMACAO", "AGUARDA_NIVEL"].includes(fase))
        || (chave === "bomba" && ["REPOSICAO", "PROTECAO", "REARME_PROTECAO"].includes(fase));
      marcador.dataset.destaque = String(destaque);
    }
  });
})();
