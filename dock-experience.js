(function prepararDock() {
  "use strict";

  const porId = id => document.getElementById(id);
  const dock = document.querySelector(".dock-principal");
  const lente = dock.querySelector(".lm-lente");
  const itens = [...dock.querySelectorAll(":scope > button")];
  const contexto = porId("dock-contexto");
  const conteudoContexto = contexto.querySelector(".dock-contexto-conteudo");
  const dadosContexto = porId("dock-contexto-dados");
  const acoesContexto = porId("dock-contexto-acoes");
  const borda = porId("dock-borda");
  const mini = porId("mini-player");
  const ajustes = [...document.querySelectorAll("[data-ajuste-dock]")];
  const preferenciasPadrao = { tamanho: "padrao", ampliacao: "suave", previas: true, ocultar: false };
  const tamanhos = { compacto: 490, padrao: 588, grande: 613 };
  const ganhos = { desligada: 0, suave: .065, intensa: .08 };
  const chaveAjustes = "horta-inteligente.dock";
  const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const horarios = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const nomesPeriodo = { dia: "Dia", entardecer: "Entardecer", noite: "Noite" };
  const icones = {
    abrir: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    explorar: '<path d="m12 3 8 4.5v9L12 21 4 16.5v-9L12 3Zm-8 4.5 8 5 8-5m-8 5V21"/>',
    tocar: '<path d="m8 5 12 7-12 7Z"/>',
    pausar: '<path d="M9 5v14m6-14v14"/>',
    anterior: '<path d="M6 5v14m12-14L7 12l11 7Z"/>',
    proxima: '<path d="M18 5v14M6 5l11 7-11 7Z"/>',
    biblioteca: '<path d="M3 7h7l2 2h9v10H3z"/>',
    fila: '<path d="M4 6h16M4 12h13M4 18h9"/>',
    diagnostico: '<path d="m12 22 5-5m-3-3 5-5M2 22l5-5m0 0 10-10m0 0V3m0 4h4M7 17H3m4 0v4"/>',
    ajustes: '<path d="M4 7h16M4 17h16M8 4v6m8 4v6"/>',
    conexao: '<path d="M9 15 15 9m-7 8-1 1a4 4 0 0 1-5-5l4-4a4 4 0 0 1 6 0m4-2 1-1a4 4 0 0 1 5 5l-4 4a4 4 0 0 1-6 0"/>',
    semConexao: '<path d="m3 3 18 18m-7-14 2-2a4 4 0 0 1 6 6l-3 3m-5 5-2 2a4 4 0 0 1-6-6l3-3"/>',
  };

  let preferencias = lerAjustes();
  let medidas, ponteiro, perto = false, quadro = 0, ultimoQuadro = 0;
  let indiceAtivo = 0, posicaoLente = 0;
  let influencia = itens.map(() => 0);
  let aberto = null, indiceSobPonteiro = -1, esperaRecolher, esperaRelogio, trocaConteudo;
  let pressao, esperaToque, cliqueCancelado, arrastando = false;
  let musica = {}, leitura = {};
  let enderecoPrevia = "";

  function lerAjustes() {
    try {
      const salvo = JSON.parse(localStorage.getItem(chaveAjustes)) ?? {};
      return {
        tamanho: Object.hasOwn(tamanhos, salvo.tamanho) ? salvo.tamanho : preferenciasPadrao.tamanho,
        ampliacao: Object.hasOwn(ganhos, salvo.ampliacao) ? salvo.ampliacao : preferenciasPadrao.ampliacao,
        previas: typeof salvo.previas === "boolean" ? salvo.previas : preferenciasPadrao.previas,
        ocultar: typeof salvo.ocultar === "boolean" ? salvo.ocultar : preferenciasPadrao.ocultar,
      };
    } catch {
      return { ...preferenciasPadrao };
    }
  }

  function salvarAjustes() {
    try { localStorage.setItem(chaveAjustes, JSON.stringify(preferencias)); }
    catch { /* Preferências continuam disponíveis durante a sessão. */ }
  }

  function aplicarAjustes() {
    dock.dataset.tamanho = preferencias.tamanho;
    for (const controle of ajustes) {
      const valor = preferencias[controle.dataset.ajusteDock];
      if (controle.type === "checkbox") controle.checked = valor;
      else controle.value = valor;
    }
    if (!preferencias.previas) {
      if (aberto?.tipo === "previa") fecharContexto();
    }
    if (!preferencias.ocultar) revelar();
    medir();
    agendarRecolhimento();
  }

  function podeMover() {
    const raiz = document.documentElement.dataset;
    return !movimentoReduzido.matches && raiz.movimentoReduzido !== "true" && raiz.animacoesAtivas !== "false";
  }

  function medir() {
    const larguraTela = document.documentElement.clientWidth;
    const centro = larguraTela / 2;
    const caixaMini = mini.getBoundingClientRect();
    const altura = dock.offsetHeight;
    const base = window.innerHeight - parseFloat(getComputedStyle(dock).bottom);
    const aoLadoDoMini = caixaMini.width && caixaMini.left > centro &&
      caixaMini.bottom > base - altura && caixaMini.top < base;
    const larguraLivre = aoLadoDoMini ? (caixaMini.left - centro - 12) * 2 : larguraTela - 28;
    const limite = Math.max(0, Math.min(larguraLivre, larguraTela - 28));
    const novoLimite = `${limite}px`;
    if (dock.style.getPropertyValue("--dock-limite") !== novoLimite) {
      dock.style.setProperty("--dock-limite", novoLimite);
    }
    const largura = dock.offsetWidth;
    if (!largura || !altura) {
      medidas = null;
      perto = false;
      revelar();
      fecharContexto();
      return;
    }
    const tamanhosItens = itens.map(item => ({ x: item.offsetLeft, largura: item.offsetWidth }));
    const meio = tamanhosItens.map(item => item.x + item.largura / 2);
    medidas = {
      largura, centro, topo: base - altura, base, altura, meio, tamanhosItens,
      inicioLente: lente.offsetLeft, larguraLente: lente.offsetWidth,
      sigma: (meio[1] - meio[0]) * .65,
    };
    desenhar();
    if (aberto) posicionarContexto();
  }

  function interpolar(valor, alvo, fator) {
    return Math.abs(valor - alvo) < .001 ? alvo : valor + (alvo - valor) * fator;
  }

  function desenhar() {
    if (!medidas) return;
    const { largura, centro, tamanhosItens, inicioLente, larguraLente } = medidas;
    const inicio = centro - largura / 2;
    for (const [i, item] of itens.entries()) {
      item.style.setProperty("--dock-magnetismo", (1 + influencia[i]).toFixed(4));
      item.style.setProperty("--dock-elevacao", `${(-influencia[i] * 12).toFixed(2)}px`);
      if (ponteiro && perto && !pressao) {
        const caixa = tamanhosItens[i];
        item.style.setProperty("--lm-luz-x", `${Math.round(Math.max(0, Math.min(1, (ponteiro.x - inicio - caixa.x) / caixa.largura)) * 100)}%`);
        item.style.setProperty("--lm-luz-y", `${Math.round(Math.max(0, Math.min(1, (ponteiro.y - medidas.topo) / medidas.altura)) * 100)}%`);
      }
    }

    const esquerda = Math.floor(posicaoLente);
    const origem = tamanhosItens[esquerda];
    const destino = tamanhosItens[Math.min(esquerda + 1, tamanhosItens.length - 1)];
    const mistura = posicaoLente - esquerda;
    const x = origem.x + (destino.x - origem.x) * mistura;
    const larguraAtiva = origem.largura + (destino.largura - origem.largura) * mistura;
    lente.style.setProperty("--dock-lente-x", `${(x - inicioLente).toFixed(3)}px`);
    lente.style.setProperty("--dock-lente-largura", (larguraAtiva / larguraLente).toFixed(5));
  }

  function alvosDeProximidade() {
    if (!medidas || !ponteiro || !perto || !podeMover() || aberto?.tipo === "menu" || dock.hasAttribute("data-recolhido")) {
      return influencia.map(() => 0);
    }
    const ganho = ganhos[preferencias.ampliacao];
    const distanciaVertical = Math.max(0, medidas.topo - ponteiro.y, ponteiro.y - medidas.base);
    const intensidade = ganho * (1 - Math.min(1, distanciaVertical / 34)) ** 1.5;
    return medidas.meio.map(centro => {
      const distancia = ponteiro.x - (medidas.centro - medidas.largura / 2 + centro);
      return intensidade * Math.exp(-.5 * (distancia / medidas.sigma) ** 2);
    });
  }

  function animar(agora) {
    quadro = 0;
    if (!medidas || document.hidden) return;
    const dt = ultimoQuadro ? Math.min(40, agora - ultimoQuadro) : 16;
    ultimoQuadro = agora;
    const move = podeMover();
    const alvos = pressao && move ? influencia : alvosDeProximidade();
    influencia = influencia.map((valor, i) => interpolar(valor, alvos[i], move ? 1 - Math.exp(-dt / 32) : 1));
    posicaoLente = interpolar(posicaoLente, indiceAtivo, move ? 1 - Math.exp(-dt / 47) : 1);
    desenhar();
    if (posicaoLente !== indiceAtivo || influencia.some((valor, i) => valor !== alvos[i])) solicitarQuadro();
    else ultimoQuadro = 0;
  }

  function solicitarQuadro() {
    if (!quadro && medidas && !document.hidden) quadro = requestAnimationFrame(animar);
  }

  function atualizarSelecao() {
    const ativo = itens.findIndex(item => item.getAttribute("aria-current") === "page");
    if (ativo < 0) return;
    indiceAtivo = ativo;
    solicitarQuadro();
  }

  function lerPeriodo() {
    return nomesPeriodo[document.body.dataset.horarioEstufa] ?? "Perfil de luz indisponível";
  }

  function alertaDaHorta() {
    if (leitura.atual && ["PROTECAO", "REARME_PROTECAO"].includes(leitura.santuario?.fase)) return "protecao";
    if (!leitura.atual && (leitura.ultimaAtualizacao || /interrompida|erro|ocupada|sem telemetria|incompatível|protocolo anterior/i.test(leitura.conexao ?? "")) &&
        !document.body.classList.contains("dados-pausados")) return "atencao";
    return "";
  }

  function atualizarSinais() {
    const sinais = [null, musica.tocando ? "musica" : "", alertaDaHorta(), document.body.dataset.horarioEstufa ?? ""];
    sinais.forEach((sinal, i) => {
      if (sinal && itens[i].dataset.sinal !== sinal) itens[i].dataset.sinal = sinal;
      else if (!sinal) itens[i].removeAttribute("data-sinal");
    });
    const estadoPainel = sinais[2] === "protecao" ? "Proteção da bomba" : leitura.conexao ?? "Aguardando Arduino";
    const descricoes = [
      ["dock-estado-estacao", musica.tocando ? "Faixa em reprodução" : "Nenhuma faixa em reprodução"],
      ["dock-estado-dashboard", estadoPainel],
      ["dock-estado-ambiente", lerPeriodo()],
    ];
    for (const [id, texto] of descricoes) {
      const rotulo = porId(id);
      if (rotulo.textContent !== texto) rotulo.textContent = texto;
    }
  }

  function ativarDestino(indice) {
    itens[indice].click();
  }

  function naPagina(pagina, acao) {
    const { interfaceSistema } = window.HortaInteligente;
    if (document.body.dataset.paginaAtiva === pagina) {
      if (document.body.classList.contains("modo-ambiente-ativo")) interfaceSistema.navegar(pagina);
      acao();
      return;
    }
    document.addEventListener("mudancapaginaaplicacao", ({ detail }) => {
      if (detail.pagina === pagina) acao();
    }, { once: true });
    interfaceSistema.navegar(pagina);
  }

  function clicarDialogo(acionador, id, origem) {
    const dialogo = porId(id);
    acionador.click();
    if (dialogo.open) dialogo.addEventListener("close", () => origem.focus({ preventScroll: true }), { once: true });
  }

  function acoes(indice, tipo) {
    const origem = itens[indice];
    const player = window.HortaInteligente.estacao;
    if (indice === 1) {
      const toca = musica.tocando;
      const indisponivel = !player.obterEstado().quantidade;
      const controles = [
        ["anterior", "Faixa anterior", () => player.anterior(), indisponivel],
        [toca ? "pausar" : "tocar", toca ? "Pausar" : "Reproduzir", () => player.alternarReproducao(), indisponivel],
        ["proxima", "Próxima faixa", () => player.proxima(), indisponivel],
      ];
      if (tipo === "previa") return controles;
      return [
        controles[1], controles[0], controles[2],
        ["biblioteca", "Abrir biblioteca", () => {
          if (document.body.dataset.paginaAtiva === "estacao" || !player.obterEstado().quantidade) {
            porId("botao-biblioteca-estacao").click();
          } else {
            document.dispatchEvent(new CustomEvent("abrirbibliotecaestacao", { cancelable: true, detail: { origem } }));
          }
        }],
        ["fila", "Abrir fila", () => {
          const acionador = document.body.dataset.paginaAtiva === "estacao" &&
            !document.body.classList.contains("modo-ambiente-ativo") ? "san-abrir-fila" : "mini-player-fila";
          clicarDialogo(porId(acionador), "san-gaveta-musica", origem);
        }],
      ];
    }
    if (tipo === "previa") return [];
    const nome = origem.querySelector(".dock-destino span").textContent;
    const sairDoAmbiente = indice === 3 && document.body.classList.contains("modo-ambiente-ativo");
    const principal = ["abrir", sairDoAmbiente ? "Sair do Ambiente" : `Abrir ${nome}`, () => ativarDestino(indice)];
    if (indice === 0) return [principal, ["explorar", "Explorar montagem", () => naPagina("santuario", () => porId("experiencia-entrar").click())]];
    if (indice === 2) return [
      principal,
      ["diagnostico", "Diagnóstico do Arduino", () => clicarDialogo(document.querySelector('[data-abrir-detalhes="arduino"]'), "painel-detalhes", origem)],
      ["fila", "Atividade recente", () => naPagina("dashboard", () => {
        porId("aba-atividades").click();
        porId("aba-atividades").focus({ preventScroll: true });
        porId("aba-atividades").scrollIntoView({ block: "nearest" });
      })],
    ];
    return [principal, ["ajustes", "Opções do dock", () => {
      window.HortaInteligente.interfaceSistema.abrirConfiguracoes("experiencia", origem);
      porId("titulo-ajustes-dock").scrollIntoView({ block: "nearest" });
    }]];
  }

  function exibirDadosContexto(indice, tipo) {
    const escrever = (tag, texto, pai = dadosContexto) => {
      const elemento = document.createElement(tag);
      elemento.textContent = texto;
      pai.append(elemento);
      return elemento;
    };
    const simbolo = (pai, icone) => {
      const marca = escrever("span", "", pai);
      marca.className = "dock-previa-simbolo";
      marca.innerHTML = icone;
    };
    if (tipo === "menu") return;
    if (indice === 0) {
      const linha = escrever("div", "");
      linha.className = "dock-previa-destaque";
      simbolo(linha, itens[0].querySelector("svg").outerHTML);
      const resumo = escrever("div", "", linha);
      escrever("strong", leitura.atual ? leitura.santuario.titulo : "Santuário", resumo);
      escrever("p", leitura.atual ? leitura.origem : "Aquário e reposição automática.", resumo);
    } else if (indice === 1) {
      if (!musica.duracao && !musica.capa && !musica.tocando && (!musica.titulo || musica.titulo === "Estação em repouso")) {
        escrever("p", "Nenhuma faixa selecionada.");
        return;
      }
      const faixa = escrever("div", "");
      faixa.className = "dock-faixa-previa";
      const capa = escrever("span", "", faixa);
      capa.className = "dock-capa-previa";
      capa.setAttribute("aria-hidden", "true");
      const icone = itens[1].querySelector("svg").cloneNode(true);
      capa.append(icone);
      if (musica.capa) {
        const imagem = new Image();
        imagem.alt = "";
        imagem.addEventListener("load", () => capa.replaceChildren(imagem), { once: true });
        imagem.src = musica.capa;
      }
      const identificacao = escrever("div", "", faixa);
      escrever("strong", musica.titulo, identificacao).title = musica.titulo;
      escrever("small", musica.artista, identificacao).title = musica.artista;
      const estado = escrever("small", "", identificacao);
      estado.className = "dock-faixa-estado";
      if (musica.tocando && !musica.carregando) {
        const indicador = escrever("span", "", estado);
        indicador.className = "dock-reproducao-sinal";
        indicador.setAttribute("aria-hidden", "true");
        for (let barra = 0; barra < 3; barra++) escrever("i", "", indicador);
      }
      estado.append(document.createTextNode(musica.carregando ? "Carregando" : musica.tocando ? "Reproduzindo" : "Pausada"));
      const progresso = escrever("progress", "");
      progresso.id = "dock-progresso-musica";
      progresso.setAttribute("aria-label", "Progresso da faixa");
      atualizarProgressoMusica();
    } else if (indice === 2) {
      const linha = escrever("div", "");
      linha.className = "dock-previa-destaque";
      linha.dataset.conexao = leitura.atual ? "atual" : "ausente";
      const icone = leitura.atual ? icones.conexao : icones.semConexao;
      simbolo(linha, svg(icone));
      const resumo = escrever("div", "", linha);
      escrever("strong", leitura.conexao ?? "Aguardando Arduino", resumo);
      if (!leitura.atual) {
        escrever("p", "Sem telemetria atual", resumo);
        if (leitura.santuario?.observacao) escrever("p", leitura.fase).className = "dock-leitura-anterior";
      } else {
        const { fase, titulo, contagem } = leitura.santuario;
        if (fase !== "NORMAL") escrever("p", `${titulo}${contagem ? ` · ${contagem.segundos} s` : ""}`, resumo);
        const lista = escrever("dl", "");
        for (const [rotulo, valor] of [["Nível da água", leitura.nivel], ["Bomba (comando)", leitura.bomba]]) {
          const linha = escrever("div", "", lista);
          escrever("dt", rotulo, linha);
          escrever("dd", valor, linha);
        }
      }
      if (leitura.origem && (leitura.atual || document.body.dataset.origemTelemetria === "simulador")) {
        escrever("p", leitura.origem).className = "dock-previa-origem";
      }
    } else {
      const linha = escrever("div", "");
      linha.className = "dock-previa-destaque";
      linha.dataset.periodo = document.body.dataset.horarioEstufa;
      simbolo(linha, itens[3].querySelector("svg").outerHTML);
      const resumo = escrever("div", "", linha);
      escrever("time", horarios.format(new Date()), resumo).className = "dock-hora-previa";
      escrever("p", lerPeriodo(), resumo);
      atualizarHoraPrevia();
    }
  }

  function svg(caminho) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${caminho}</svg>`;
  }

  function atualizarProgressoMusica() {
    const progresso = porId("dock-progresso-musica");
    if (!progresso) return;
    const duracao = musica.duracao;
    progresso.hidden = !Number.isFinite(duracao) || duracao <= 0;
    if (progresso.hidden) return;
    progresso.max = duracao;
    progresso.value = Math.min(duracao, Math.max(0, musica.tempoAtual || 0));
  }

  function atualizarHoraPrevia() {
    clearTimeout(esperaRelogio);
    const relogio = dadosContexto.querySelector("time");
    if (!relogio) return;
    relogio.textContent = horarios.format(new Date());
    esperaRelogio = setTimeout(atualizarHoraPrevia, 60030 - Date.now() % 60000);
  }

  function atualizarContexto(construir = false) {
    if (!aberto) return;
    const { indice, tipo } = aberto;
    const assinatura = tipo === "menu" ? ""
      : indice === 1 ? JSON.stringify([musica.titulo, musica.artista, musica.capa, musica.carregando, musica.tocando])
        : indice === 3 ? lerPeriodo()
          : JSON.stringify([leitura.fase, leitura.atual, leitura.conexao, leitura.nivel, leitura.bomba, leitura.origem, leitura.santuario?.contagem?.segundos]);
    if (construir || assinatura !== enderecoPrevia) {
      enderecoPrevia = assinatura;
      dadosContexto.replaceChildren();
      exibirDadosContexto(indice, tipo);
    }
    const disponibilidades = acoes(indice, tipo);
    if (construir) acoesContexto.replaceChildren();
    disponibilidades.forEach(([icone, rotulo, acao, desativado], posicao) => {
      const botao = acoesContexto.children[posicao] ?? document.createElement("button");
      if (construir) {
        botao.type = "button";
        if (tipo === "menu") botao.setAttribute("role", "menuitem");
        botao.addEventListener("click", () => {
          if (!aberto) return;
          const atual = acoes(aberto.indice, aberto.tipo)[posicao];
          if (!atual || atual[3]) return;
          if (aberto.tipo === "menu") fecharContexto(true);
          atual[2]();
        });
        acoesContexto.append(botao);
      }
      if (botao.dataset.icone !== icone) {
        botao.dataset.icone = icone;
        botao.innerHTML = svg(icones[icone]);
        if (tipo === "menu") botao.append(document.createTextNode(rotulo));
        botao.setAttribute("aria-label", rotulo);
        if (tipo === "previa") botao.title = rotulo;
      }
      botao.disabled = Boolean(desativado);
    });
  }

  function posicionarContexto() {
    if (!aberto || !medidas) return;
    const { indice, tipo } = aberto;
    const item = itens[indice].getBoundingClientRect();
    const centro = item.left + item.width / 2;
    const larguraTela = document.documentElement.clientWidth;
    const larguraPrevia = [244, 304, leitura.atual ? 292 : 248, 222];
    const largura = Math.min(tipo === "menu" ? 272 : larguraPrevia[indice], larguraTela - 24);
    const inicio = Math.max(12, Math.min(centro - largura / 2, larguraTela - largura - 12));
    const base = medidas.topo - 9;
    contexto.style.setProperty("--dock-contexto-base", `${window.innerHeight - base}px`);
    contexto.style.setProperty("--dock-contexto-x", `${inicio}px`);
    contexto.style.setProperty("--dock-contexto-largura", `${largura}px`);
    contexto.style.setProperty("--dock-contexto-origem", `${centro - inicio}px`);
    const altura = conteudoContexto.offsetHeight;
    contexto.style.setProperty("--dock-contexto-altura", `${altura}px`);
    aberto.area = { inicio, fim: inicio + largura, topo: base - altura, base };
    document.dispatchEvent(new CustomEvent("geometriadockcontexto", { detail: { largura, altura } }));
  }

  function abrirContexto(indice, tipo, peloTeclado = false) {
    if (!medidas || dock.hasAttribute("data-recolhido")) return;
    if (aberto?.indice === indice && aberto.tipo === tipo) {
      if (peloTeclado) focarContexto();
      return;
    }
    const anterior = aberto;
    const focoAnterior = focoDeTecladoNaPrevia() || anterior?.tipo === "menu" && contexto.contains(document.activeElement);
    if (anterior) {
      itens[anterior.indice].setAttribute("aria-expanded", "false");
      itens[anterior.indice].setAttribute("aria-controls", "dock-contexto-acoes");
    }
    clearTimeout(esperaRelogio);
    aberto = { indice, tipo };
    const origem = itens[indice];
    porId("dock-contexto-titulo").textContent = origem.querySelector(".dock-destino span").textContent;
    contexto.dataset.tipo = tipo;
    contexto.dataset.area = indice;
    origem.setAttribute("aria-expanded", "true");
    origem.setAttribute("aria-controls", tipo === "menu" ? "dock-contexto-acoes" : contexto.id);
    contexto.setAttribute("role", tipo === "menu" ? "region" : "group");
    if (tipo === "menu") {
      acoesContexto.setAttribute("role", "menu");
      acoesContexto.setAttribute("aria-labelledby", "dock-contexto-titulo");
    } else acoesContexto.removeAttribute("role");
    atualizarContexto(true);
    if (!anterior && !contexto.getAnimations().length) {
      contexto.style.setProperty("--dock-contexto-posicao-tempo", "0ms");
    }
    posicionarContexto();
    contexto.inert = false;
    // A primeira face nasce na âncora nova. Trocas abertas interpolam da geometria visível.
    if (!anterior) {
      contexto.getBoundingClientRect();
      contexto.style.removeProperty("--dock-contexto-posicao-tempo");
    }
    contexto.dataset.aberto = "";
    revelar();
    if (anterior && podeMover()) {
      trocaConteudo?.cancel();
      trocaConteudo = conteudoContexto.animate([{ opacity: .68 }, { opacity: 1 }], {
        duration: 105, easing: "ease-out",
      });
    }
    if (tipo === "menu" || peloTeclado || focoAnterior) focarContexto();
  }

  function focarContexto() {
    (acoesContexto.querySelector("button:enabled") ?? contexto).focus({ preventScroll: true });
  }

  function focoDeTecladoNaPrevia() {
    const foco = document.activeElement;
    return foco?.matches(":focus-visible") && contexto.contains(foco);
  }

  function fecharContexto(restaurarFoco = false) {
    if (!aberto) return;
    const origem = itens[aberto.indice];
    const possuiaFoco = contexto.contains(document.activeElement);
    aberto = null;
    clearTimeout(esperaRelogio);
    contexto.inert = true;
    contexto.removeAttribute("data-aberto");
    origem.setAttribute("aria-expanded", "false");
    origem.setAttribute("aria-controls", "dock-contexto-acoes");
    if (restaurarFoco || possuiaFoco) origem.focus({ preventScroll: true });
    solicitarQuadro();
    agendarRecolhimento();
  }

  function sobrePrevia(evento) {
    if (aberto?.tipo !== "previa" || !aberto.area) return false;
    const { x, y } = ponteiro;
    const { inicio, fim, topo } = aberto.area;
    return contexto.contains(evento.target) ||
      (x >= inicio - 5 && x <= fim + 5 && y >= topo && y <= medidas.topo + 4);
  }

  function revelar() {
    clearTimeout(esperaRecolher);
    esperaRecolher = null;
    dock.removeAttribute("data-recolhido");
  }

  function podeRecolher() {
    return preferencias.ocultar && medidas && !perto && !aberto && !pressao && !arrastando &&
      !dock.querySelector(":focus-visible") && !document.hidden;
  }

  function agendarRecolhimento() {
    if (!podeRecolher() || esperaRecolher || dock.hasAttribute("data-recolhido")) return;
    esperaRecolher = setTimeout(() => {
      esperaRecolher = null;
      if (podeRecolher()) {
        dock.dataset.recolhido = "";
        solicitarQuadro();
      }
    }, 1200);
  }

  function atualizarPonteiro(evento) {
    if (!medidas || !["mouse", "pen"].includes(evento.pointerType)) return;
    const estavaPerto = perto;
    ponteiro = { x: evento.clientX, y: evento.clientY };
    const { centro, largura, topo, base } = medidas;
    const tolerancia = estavaPerto ? 9 : 0;
    const distanciaX = Math.abs(ponteiro.x - centro);
    const sobreBorda = preferencias.ocultar && ponteiro.y >= window.innerHeight - 12 && distanciaX <= Math.min(245, centro);
    const juntoAoDock = distanciaX <= largura / 2 + 8 + tolerancia &&
      ponteiro.y >= topo - 31 - tolerancia && ponteiro.y <= base + 8 + tolerancia;
    perto = !dock.hasAttribute("data-recolhido") && (sobreBorda || juntoAoDock);
    const indice = itens.indexOf(evento.target.closest(".dock-principal > button"));
    const mudouItem = indice !== indiceSobPonteiro;
    indiceSobPonteiro = indice;
    const areaDoContexto = sobrePrevia(evento);
    if (preferencias.previas && indice >= 0 && mudouItem && !pressao && !arrastando && aberto?.tipo !== "menu") {
      abrirContexto(indice, "previa");
    } else if (aberto?.tipo === "previa" && indice !== aberto.indice && !areaDoContexto &&
               !focoDeTecladoNaPrevia()) {
      fecharContexto();
    }
    if (perto || areaDoContexto || pressao) revelar();
    else agendarRecolhimento();
    if (perto || estavaPerto) solicitarQuadro();
  }

  function terminarPressao(evento) {
    if (!pressao || evento.pointerId !== pressao.id) return;
    const { id, item, toqueLongo } = pressao;
    clearTimeout(esperaToque);
    item.removeAttribute("data-pressionado");
    const liberadoEm = document.elementFromPoint(evento.clientX, evento.clientY);
    if (toqueLongo || !item.contains(liberadoEm) || evento.type !== "pointerup") {
      cliqueCancelado = { id, instante: performance.now() };
    }
    pressao = null;
    solicitarQuadro();
    agendarRecolhimento();
  }

  itens.forEach((item, indice) => {
    item.setAttribute("aria-haspopup", "menu");
    item.setAttribute("aria-controls", "dock-contexto-acoes");
    item.setAttribute("aria-expanded", "false");
    item.setAttribute("aria-keyshortcuts", "ArrowUp Shift+F10");
    item.addEventListener("contextmenu", evento => {
      evento.preventDefault();
      if (pressao?.toqueLongo) return;
      if (pressao?.tipo === "touch") {
        pressao.toqueLongo = true;
        clearTimeout(esperaToque);
      }
      abrirContexto(indice, "menu");
    });
    item.addEventListener("keydown", evento => {
      if (evento.key === "ArrowUp" && preferencias.previas) {
        evento.preventDefault();
        abrirContexto(indice, "previa", true);
        return;
      }
      if (evento.key !== "ContextMenu" && !(evento.shiftKey && evento.key === "F10")) return;
      evento.preventDefault();
      abrirContexto(indice, "menu");
    });
    item.addEventListener("pointerdown", evento => {
      if (evento.button !== 0 || pressao) return;
      cliqueCancelado = null;
      pressao = { id: evento.pointerId, tipo: evento.pointerType, item, x: evento.clientX, y: evento.clientY, toqueLongo: false };
      item.dataset.pressionado = "";
      if (evento.pointerType === "touch") esperaToque = setTimeout(() => {
        if (pressao?.item !== item) return;
        pressao.toqueLongo = true;
        abrirContexto(indice, "menu");
      }, 600);
    });
    item.addEventListener("click", evento => {
      if (evento.detail && cliqueCancelado?.id === evento.pointerId && performance.now() - cliqueCancelado.instante < 450) {
        evento.preventDefault();
        evento.stopImmediatePropagation();
        return;
      }
      fecharContexto();
    }, true);
  });

  dock.addEventListener("focusin", revelar);
  dock.addEventListener("focusout", () => queueMicrotask(agendarRecolhimento));
  borda.addEventListener("pointerenter", () => {
    if (!medidas) return;
    perto = true;
    revelar();
  });
  contexto.addEventListener("focusout", () => {
    queueMicrotask(() => {
      if (aberto && !contexto.contains(document.activeElement) && !itens[aberto.indice].matches(":hover")) fecharContexto();
    });
  });
  contexto.addEventListener("keydown", evento => {
    if (aberto?.tipo !== "menu") return;
    const opcoes = [...acoesContexto.querySelectorAll("button:enabled")];
    const i = opcoes.indexOf(document.activeElement);
    const destinos = {
      ArrowDown: (i + 1) % opcoes.length,
      ArrowUp: (i + opcoes.length - 1) % opcoes.length,
      Home: 0,
      End: opcoes.length - 1,
    };
    if (Object.hasOwn(destinos, evento.key)) {
      evento.preventDefault();
      opcoes[destinos[evento.key]]?.focus();
    }
  });

  window.addEventListener("keydown", evento => {
    if (evento.key !== "Escape" || !aberto) return;
    evento.preventDefault();
    evento.stopPropagation();
    fecharContexto(true);
  }, true);
  document.addEventListener("pointermove", evento => {
    if (pressao && Math.hypot(evento.clientX - pressao.x, evento.clientY - pressao.y) > 9) clearTimeout(esperaToque);
    atualizarPonteiro(evento);
  }, { passive: true });
  document.addEventListener("pointerdown", evento => {
    if (aberto && !contexto.contains(evento.target) && !dock.contains(evento.target)) fecharContexto();
  }, true);
  window.addEventListener("pointerup", terminarPressao, true);
  window.addEventListener("pointercancel", terminarPressao, true);

  function perderPonteiro() {
    perto = false;
    ponteiro = null;
    indiceSobPonteiro = -1;
    if (aberto?.tipo === "previa" && !focoDeTecladoNaPrevia()) fecharContexto();
    solicitarQuadro();
    agendarRecolhimento();
  }
  document.addEventListener("pointerout", evento => {
    if (!evento.relatedTarget) perderPonteiro();
  }, { passive: true });
  window.addEventListener("blur", () => {
    if (pressao) {
      pressao.item.removeAttribute("data-pressionado");
      clearTimeout(esperaToque);
      pressao = null;
    }
    arrastando = false;
    perderPonteiro();
  });
  document.addEventListener("dragenter", () => {
    arrastando = true;
  });
  for (const nome of ["dragend", "drop", "dragleave"]) {
    document.addEventListener(nome, evento => {
      if (nome === "dragleave" && evento.relatedTarget) return;
      arrastando = false;
      agendarRecolhimento();
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      perderPonteiro();
      fecharContexto();
    } else {
      medir();
      solicitarQuadro();
    }
  });
  for (const nome of ["mudancapaginaaplicacao", "mudancamodoambiente"]) {
    document.addEventListener(nome, () => {
      fecharContexto();
      medir();
    });
  }

  document.addEventListener("dadoshortaatualizados", ({ detail }) => {
    const mudouDisponibilidade = leitura.atual !== detail.atual;
    leitura = detail;
    atualizarSinais();
    if (aberto?.indice === 0 || aberto?.indice === 2) atualizarContexto();
    if (mudouDisponibilidade && aberto?.indice === 2 && aberto.tipo === "previa") posicionarContexto();
  });
  document.addEventListener("estadomusicaatualizado", ({ detail }) => {
    const anterior = musica;
    musica = detail;
    if (musica.tocando !== anterior.tocando) atualizarSinais();
    if (aberto?.indice === 1 && aberto.tipo === "previa") atualizarProgressoMusica();
    if (aberto?.indice === 1 &&
        ["tocando", "capa", "titulo", "artista", "carregando", "duracao"].some(chave => musica[chave] !== anterior[chave])) {
      atualizarContexto();
    }
  });
  document.addEventListener("horariodaestufa", () => {
    atualizarSinais();
    if (aberto?.indice === 3) atualizarContexto();
  });

  for (const controle of ajustes) controle.addEventListener("change", () => {
    preferencias[controle.dataset.ajusteDock] = controle.type === "checkbox" ? controle.checked : controle.value;
    salvarAjustes();
    aplicarAjustes();
  });
  document.addEventListener("configuracoesalteradas", solicitarQuadro);
  document.addEventListener("click", evento => {
    if (!evento.target.closest("[data-confirmar-redefinicao]")) return;
    preferencias = { ...preferenciasPadrao };
    salvarAjustes();
    aplicarAjustes();
  });
  movimentoReduzido.addEventListener("change", solicitarQuadro);
  new MutationObserver(atualizarSelecao).observe(dock, {
    subtree: true, attributes: true, attributeFilter: ["aria-current"],
  });
  const redimensionar = new ResizeObserver(() => {
    medir();
    agendarRecolhimento();
  });
  for (const elemento of [dock, mini, ...itens]) redimensionar.observe(elemento);
  new ResizeObserver(posicionarContexto).observe(conteudoContexto);
  window.addEventListener("resize", medir);
  document.fonts.ready.then(medir);
  atualizarSinais();
  aplicarAjustes();
  atualizarSelecao();
})();
