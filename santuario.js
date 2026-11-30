(function prepararSantuario() {
  "use strict";

  const obter = id => document.getElementById(id);
  const painel = obter("santuario");
  const secoes = window.HortaInteligente.interfaceSistema;
  const cena = painel.querySelector(".santuario-cena");
  const imagem = cena.querySelector("img");
  const aplicarCenario = () => document.documentElement.style.setProperty("--san-cena", `url("${imagem.src}")`);
  function recuperarCenario() {
    imagem.src = "recursos/santuario-cycles.jpg";
    aplicarCenario();
  }
  imagem.addEventListener("error", recuperarCenario, { once: true });
  if (imagem.complete && !imagem.naturalWidth) recuperarCenario();
  else aplicarCenario();
  const agua = cena.querySelector(".santuario-agua");
  const ambiente = obter("modo-ambiente");
  const marcadores = obter("santuario-marcadores");
  const contexto = obter("santuario-contexto");
  const lista = obter("santuario-lista");
  const gaveta = obter("santuario-gaveta");
  const gavetaMusica = obter("san-gaveta-musica");
  const estacao = obter("pagina-estacao");
  const atividade = document.querySelector(".cartao-fluxo");
  const origemAtividade = atividade.parentElement;
  const nav = obter("nav-santuario");
  const navClassico = document.querySelector('.navegacao-principal [data-abrir-pagina="dashboard"]');
  const doca = nav.closest("nav");
  const navAmbiente = obter("nav-santuario-ambiente");
  const indicadorDoca = document.createElement("span");
  indicadorDoca.className = "san-dock-selecao";
  indicadorDoca.setAttribute("aria-hidden", "true");
  indicadorDoca.hidden = true;
  doca.prepend(indicadorDoca);
  let origemContexto;
  let visiveis = true;
  let restaurarGavetaMusica;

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

  obter("santuario-componentes").addEventListener("click", evento => abrirContexto(evento.currentTarget));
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
    else obter("santuario-componentes").focus();
  });

  obter("santuario-atividade").addEventListener("click", () => {
    obter("santuario-gaveta-conteudo").append(atividade);
    gaveta.showModal();
  });
  gaveta.addEventListener("close", () => {
    origemAtividade.append(atividade);
    obter("santuario-atividade").focus();
  });
  for (const dialogo of [contexto, gaveta]) {
    dialogo.querySelector("[data-fechar-santuario]").addEventListener("click", () => dialogo.close());
    dialogo.addEventListener("keydown", evento => {
      if (evento.key !== "Escape") return;
      evento.preventDefault();
      dialogo.close();
    });
  }

  function abrirGavetaMusica(seletor, titulo, origem) {
    if (gavetaMusica.open) return;
    restaurarSecaoMusica();
    const secao = estacao.querySelector(seletor);
    if (!secao) return;
    const local = document.createComment(titulo);
    secao.before(local);
    obter("san-conteudo-gaveta-musica").append(secao);
    gavetaMusica.setAttribute("aria-label", titulo);
    restaurarGavetaMusica = () => {
      local.replaceWith(secao);
      if (origem.checkVisibility()) origem.focus();
    };
    gavetaMusica.showModal();
    (secao.querySelector("input") ?? obter("san-fechar-gaveta-musica")).focus();
  }
  function restaurarSecaoMusica() {
    const restaurar = restaurarGavetaMusica;
    restaurarGavetaMusica = null;
    restaurar?.();
  }
  function fecharGavetaMusica() {
    gavetaMusica.close();
    restaurarSecaoMusica();
  }
  document.addEventListener("abrirbibliotecaestacao", evento => {
    if (document.body.dataset.painelSantuario !== "true") return;
    evento.preventDefault();
    abrirGavetaMusica(".biblioteca-estacao", "Biblioteca da Estação", evento.detail.origem);
  });
  obter("san-abrir-fila").addEventListener("click", evento => {
    abrirGavetaMusica(".fila-estacao", "Fila da Estação", evento.currentTarget);
  });
  obter("san-fechar-gaveta-musica").addEventListener("click", fecharGavetaMusica);
  gavetaMusica.addEventListener("close", () => {
    if (!gavetaMusica.open) restaurarSecaoMusica();
  });
  gavetaMusica.addEventListener("keydown", evento => {
    if (evento.key !== "Escape") return;
    evento.preventDefault();
    evento.stopPropagation();
    fecharGavetaMusica();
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
  redimensionarFolhas.observe(ambiente);

  function contemplar(sim) {
    painel.dataset.contemplando = String(sim);
    obter("santuario-contemplar").setAttribute("aria-pressed", String(sim));
    obter("santuario-voltar-hud").hidden = !sim;
    (sim ? obter("santuario-voltar-hud") : obter("santuario-contemplar")).focus();
  }
  obter("santuario-contemplar").addEventListener("click", () => contemplar(true));
  obter("santuario-voltar-hud").addEventListener("click", () => contemplar(false));
  document.addEventListener("keydown", evento => {
    if (evento.key === "Escape" && painel.dataset.contemplando === "true" && painel.checkVisibility()
      && !document.querySelector("dialog[open]") && !document.body.classList.contains("modo-ambiente-ativo")) contemplar(false);
  });

  function marcarNavegacao() {
    const imerso = document.body.dataset.painelSantuario === "true";
    const ambiente = imerso && document.body.classList.contains("modo-ambiente-ativo");
    const estacao = document.body.dataset.paginaAtiva === "estacao";
    const botaoEstacao = doca.querySelector('[data-abrir-pagina="estacao"]');
    if (imerso && !estacao && !ambiente) {
      nav.setAttribute("aria-current", "page");
      navClassico.removeAttribute("aria-current");
      navClassico.setAttribute("aria-pressed", "false");
    } else {
      nav.removeAttribute("aria-current");
    }
    if (ambiente) {
      navAmbiente.setAttribute("aria-current", "page");
      botaoEstacao.removeAttribute("aria-current");
    } else {
      navAmbiente.removeAttribute("aria-current");
      if (estacao) botaoEstacao.setAttribute("aria-current", "page");
    }
    const ativo = ambiente ? navAmbiente : estacao ? botaoEstacao : nav;
    indicadorDoca.hidden = !imerso || !ativo.offsetWidth;
    indicadorDoca.style.setProperty("--san-dock-largura", ativo.offsetWidth + "px");
    indicadorDoca.style.setProperty("--san-dock-x", ativo.offsetLeft + "px");
  }
  nav.addEventListener("click", () => {
    document.body.dataset.painelSantuario = "true";
    secoes.navegar("dashboard");
    marcarNavegacao();
    requestAnimationFrame(() => obter("santuario-titulo").focus({ preventScroll: true }));
  });
  navClassico.addEventListener("click", () => {
    document.body.dataset.painelSantuario = "false";
    marcarNavegacao();
  });
  navAmbiente.addEventListener("click", () => secoes.entrarModoAmbiente());
  document.addEventListener("mudancapaginaaplicacao", marcarNavegacao);
  document.addEventListener("mudancamodoambiente", marcarNavegacao);
  new ResizeObserver(marcarNavegacao).observe(doca);
  marcarNavegacao();

  function escrever(id, conteudo) {
    const alvo = obter(id);
    if (alvo.textContent !== conteudo) alvo.textContent = conteudo;
  }

  document.addEventListener("dadoshortaatualizados", ({ detail }) => {
    const { santuario: dados, nivel, bomba, lcd } = detail;
    if (!dados) return;
    const { contagem, fase } = dados;
    const avisoAmbiente = obter("san-aviso-ambiente");
    const alerta = !detail.atual ? "Sem dados atuais" : fase === "REARME_PROTECAO" ? "Proteção ainda ativa" : "";
    avisoAmbiente.hidden = !alerta;
    escrever("san-aviso-ambiente", alerta);
    escrever("santuario-estado", dados.titulo);
    escrever("santuario-kicker", detail.atual ? "Estado atual" : "Sem dados atuais");
    escrever("santuario-observacao", dados.observacao || (fase === "PROTECAO" ? "Aguardando nível normal contínuo." : !detail.atual ? dados.aviso : ""));
    escrever("santuario-contagem", contagem ? `${contagem.rotulo}: ${contagem.segundos} s` : "");
    escrever("santuario-segundos", contagem ? `${contagem.segundos}s` : "");
    obter("santuario-segundos").hidden = !contagem;
    obter("santuario-demonstracao").hidden = document.body.dataset.origemTelemetria !== "simulador";
    escrever("santuario-nivel", nivel);
    escrever("santuario-bomba", bomba);
    escrever("santuario-lcd", lcd);
    escrever("santuario-acionamentos", dados.acionamentos);
    escrever("santuario-uptime", dados.uptime);
    escrever("santuario-ultimo", dados.ultimo);
    obter("santuario-metricas-estado").hidden = detail.atual || !dados.observacao;
    painel.dataset.tom = detail.tomFase || "";
    painel.dataset.fase = fase;
    painel.dataset.sanContagem = String(Boolean(contagem));
    painel.style.setProperty("--san-fracao", contagem ? contagem.segundos / contagem.limite : 0);
    for (const { marcador } of etiquetas) {
      const chave = marcador.dataset.componente;
      const destaque = (chave === "aquario" && ["CONFIRMACAO", "AGUARDA_NIVEL"].includes(fase))
        || (chave === "bomba" && ["REPOSICAO", "PROTECAO", "REARME_PROTECAO"].includes(fase));
      marcador.dataset.destaque = String(destaque);
    }
  });
})();
