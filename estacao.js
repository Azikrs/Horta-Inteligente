"use strict";

(() => {
  const raiz = (window.HortaInteligente ??= {});
  const configuracoes = raiz.configuracoes;
  const ponte = window.ponteHorta?.biblioteca;
  const consultaMovimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");

  const elementos = {
    pagina: document.querySelector("#pagina-estacao"),
    vazio: document.querySelector("#estado-vazio-estacao"),
    conteudo: document.querySelector("#conteudo-estacao"),
    audio: document.querySelector("#audio-estacao"),
    escolherPasta: document.querySelector("#botao-escolher-pasta-vazio"),
    abrirBiblioteca: document.querySelector("#botao-biblioteca-estacao"),
    progressoBiblioteca: document.querySelector("#progresso-biblioteca"),
    barraBiblioteca: document.querySelector("#barra-progresso-biblioteca"),
    textoBiblioteca: document.querySelector("#texto-progresso-biblioteca"),
    tituloVazio: document.querySelector("#titulo-estado-vazio"),
    descricaoVazio: document.querySelector("#descricao-estado-vazio"),
    listaBiblioteca: document.querySelector("#lista-biblioteca"),
    cabecalhoGrupo: document.querySelector("#cabecalho-grupo-biblioteca"),
    tituloGrupo: document.querySelector("#titulo-grupo-biblioteca"),
    voltarGrupos: document.querySelector("#biblioteca-voltar-grupos"),
    resumoBiblioteca: document.querySelector("#resumo-biblioteca-estacao"),
    busca: document.querySelector("#busca-biblioteca-estacao"),
    semResultados: document.querySelector("#sem-resultados-biblioteca"),
    titulo: document.querySelector("#titulo-musica-estacao"),
    artista: document.querySelector("#artista-musica-estacao"),
    album: document.querySelector("#album-musica-estacao"),
    estadoReproducao: document.querySelector("#estado-reproducao-estacao"),
    tempoTocando: document.querySelector("#tempo-tocando-estacao"),
    progressoMusica: document.querySelector("#controle-progresso-musica"),
    tempoAtual: document.querySelector("#tempo-atual-musica"),
    duracaoMusica: document.querySelector("#duracao-musica-estacao"),
    volume: document.querySelector("#controle-volume-musica"),
    valorVolume: document.querySelector("#valor-volume-musica"),
    mute: document.querySelector("#botao-mute-musica"),
    favorito: document.querySelector("#botao-favorito-estacao"),
    capa: document.querySelector("#capa-estacao"),
    imagemCapa: document.querySelector("#imagem-capa-estacao"),
    miniPlayer: document.querySelector("#mini-player"),
    miniTitulo: document.querySelector("#mini-player-titulo"),
    miniArtista: document.querySelector("#mini-player-artista"),
    miniCapa: document.querySelector("#mini-player-capa"),
    miniImagem: document.querySelector("#mini-player-imagem"),
    miniBarra: document.querySelector("#mini-player-barra"),
    miniExpandir: document.querySelector("#mini-player-expandir"),
    miniExtras: document.querySelector("#mini-player-extras"),
    miniFavorito: document.querySelector("#mini-player-favorito"),
    miniPosicao: document.querySelector("#mini-player-posicao"),
    miniTempo: document.querySelector("#mini-player-tempo"),
    miniDuracao: document.querySelector("#mini-player-duracao"),
    miniVolume: document.querySelector("#mini-player-volume"),
    ambiente: document.querySelector("#ambiente-player"),
    ambienteProgresso: document.querySelector("#ambiente-progresso"),
    ambienteTempo: document.querySelector("#ambiente-tempo"),
    ambienteDuracao: document.querySelector("#ambiente-duracao"),
    listaFila: document.querySelector("#lista-fila-estacao"),
    faixaAtualFila: document.querySelector("#fila-faixa-atual"),
    filaVazia: document.querySelector("#fila-vazia-estacao"),
    quantidadeFila: document.querySelector("#quantidade-fila-estacao"),
    imersivo: document.querySelector("#botao-modo-imersivo"),
    visualizador: document.querySelector("#visualizador-estacao"),
    nivelEsquerdo: document.querySelector("#nivel-estereo-esquerdo"),
    nivelDireito: document.querySelector("#nivel-estereo-direito"),
    telaInicializacao: document.querySelector("#tela-inicializacao"),
  };

  if (!elementos.pagina || !elementos.audio) {
    return;
  }

  const estado = {
    biblioteca: [],
    faixasPorId: new Map(),
    musicaAtualId: null,
    fila: [],
    favoritas: new Set(),
    recentes: [],
    filtro: "todas",
    busca: "",
    grupoBiblioteca: null,
    aleatorio: false,
    repeticao: "biblioteca",
    iniciouFaixaAtual: false,
    segundoPersistido: -1,
    quadroVisualizador: 0,
    analisador: null,
    dadosFrequencia: null,
    ultimoQuadro: 0,
    arrasteFilaId: null,
    imersivo: false,
    historicoReproducao: [],
    tokenTroca: 0,
    versaoIntencaoReproducao: 0,
    duracaoAtual: 0,
    posicaoAtual: 0,
    ajustandoProgresso: false,
    proporcaoProgressoPendente: null,
    posicaoRestauracaoPendente: null,
    temporizadorErroAudio: 0,
    tokenModoImersivo: 0,
    carregandoAudio: false,
    ultimoErroAudioId: null,
    idsComErro: new Set(),
    paginaVisivel: false,
    removerProgressoBiblioteca: null,
    musicaInicializacao: {
      avaliada: false,
      ativa: false,
      candidatos: [],
      idTentativa: null,
      token: 0,
      tokenTrocaTentativa: 0,
      iniciouReproducao: false,
      reproducaoSolicitada: false,
      aguardandoGesto: false,
      tentativaPorGestoUsada: false,
      sessaoAnterior: null,
    },
  };

  const extensaoTexto = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
  let temporizadorBusca = 0;

  function obterConfiguracao(caminho, padrao) {
    return configuracoes?.obter?.(caminho, padrao) ?? padrao;
  }

  function alterarConfiguracao(caminho, valor) {
    return configuracoes?.alterar?.(caminho, valor);
  }

  function notificar(titulo, descricao = "", tipo = "sucesso") {
    raiz.interfaceSistema?.notificar?.({ titulo, mensagem: descricao, tipo });
  }

  function normalizarTexto(valor) {
    return String(valor ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR");
  }

  function formatarTempo(segundos) {
    if (!Number.isFinite(segundos) || segundos < 0) return "0:00";
    const total = Math.floor(segundos);
    const minutos = Math.floor(total / 60);
    return `${minutos}:${String(total % 60).padStart(2, "0")}`;
  }

  function obterDuracaoNativa() {
    const duracao = elementos.audio.duration;
    return Number.isFinite(duracao) && duracao > 0 ? duracao : 0;
  }

  // A duracao lida pelo elemento de audio e a fonte principal. Enquanto os
  // metadados ainda carregam, a duracao indexada da musica mantem a interface util.
  function obterDuracaoEfetiva() {
    const duracaoNativa = obterDuracaoNativa();
    if (duracaoNativa) return duracaoNativa;
    if (Number.isFinite(estado.duracaoAtual) && estado.duracaoAtual > 0) return estado.duracaoAtual;
    const duracaoIndexada = Number(estado.faixasPorId.get(estado.musicaAtualId)?.duracao);
    return Number.isFinite(duracaoIndexada) && duracaoIndexada > 0 ? duracaoIndexada : 0;
  }

  function obterUrlAudio(faixa) {
    return faixa?.urlAudio ?? faixa?.url ?? faixa?.enderecoAudio ?? "";
  }

  function obterUrlCapa(faixa) {
    return faixa?.urlCapa ?? faixa?.capa ?? faixa?.enderecoCapa ?? "";
  }

  function adaptarFaixa(faixa, indice) {
    const tituloFallback = faixa?.nomeArquivo?.replace(/\.[^.]+$/, "") || `Faixa ${indice + 1}`;
    return {
      ...faixa,
      id: String(faixa?.id ?? `faixa-${indice}`),
      titulo: String(faixa?.titulo || tituloFallback),
      artista: String(faixa?.artista || "Artista desconhecido"),
      album: String(faixa?.album || "Sem álbum"),
      duracao: Number(faixa?.duracao) || 0,
      numeroFaixa: Number(faixa?.numeroFaixa ?? faixa?.faixa) || null,
      urlAudio: obterUrlAudio(faixa),
      urlCapa: obterUrlCapa(faixa),
      termosDeBusca: normalizarTexto([faixa?.titulo || tituloFallback, faixa?.artista, faixa?.album].join(" ")),
    };
  }

  function extrairBiblioteca(resposta) {
    const faixas = Array.isArray(resposta) ? resposta : resposta?.faixas ?? resposta?.biblioteca ?? [];
    if (!Array.isArray(faixas)) return [];
    const idsEncontrados = new Set();
    return faixas
      .map(adaptarFaixa)
      .filter((faixa) => {
        if (!faixa.urlAudio || idsEncontrados.has(faixa.id)) return false;
        idsEncontrados.add(faixa.id);
        return true;
      });
  }

  function atualizarEstadoBiblioteca(resposta = {}, { publicarResumo = true } = {}) {
    const musicaAnteriorId = estado.musicaAtualId;
    const faixas = extrairBiblioteca(resposta);
    estado.grupoBiblioteca = null;
    estado.biblioteca = faixas;
    estado.faixasPorId = new Map(faixas.map((faixa) => [faixa.id, faixa]));
    estado.favoritas = new Set(
      (obterConfiguracao("estacao.favoritas", []) ?? []).filter((id) => estado.faixasPorId.has(id)),
    );
    estado.recentes = (obterConfiguracao("estacao.recentes", []) ?? []).filter((id) => estado.faixasPorId.has(id));
    estado.fila = [...new Set((obterConfiguracao("estacao.fila", []) ?? []))]
      .filter((id) => estado.faixasPorId.has(id) && id !== estado.musicaAtualId);

    if (musicaAnteriorId && !estado.faixasPorId.has(musicaAnteriorId)) {
      limparMusicaAtual("A música atual não pertence mais à pasta selecionada.");
    } else if (musicaAnteriorId) {
      atualizarIdentificacao(estado.faixasPorId.get(musicaAnteriorId));
    }

    const possuiMusicas = faixas.length > 0;
    elementos.pagina.dataset.estadoBiblioteca = possuiMusicas ? "pronta" : "vazia";
    elementos.vazio.hidden = possuiMusicas;
    elementos.conteudo.hidden = !possuiMusicas;
    elementos.resumoBiblioteca.textContent = `${faixas.length} ${faixas.length === 1 ? "música encontrada" : "músicas encontradas"}`;

    if (publicarResumo) {
      raiz.interfaceSistema?.atualizarResumoBiblioteca?.({
        ...resposta,
        quantidade: faixas.length,
        faixas,
      });
    }

    renderizarBiblioteca();
    atualizarFila();
    atualizarDisponibilidadeControles();
    restaurarSessao();
  }

  async function carregarBiblioteca() {
    if (!ponte?.obter) {
      atualizarEstadoBiblioteca({ faixas: [] });
      elementos.descricaoVazio.textContent =
        "A seleção de pastas está disponível no aplicativo Electron. Execute npm start para usar a Estação local.";
      return;
    }

    try {
      const resposta = await ponte.obter();
      atualizarEstadoBiblioteca(resposta ?? {});
    } catch (erro) {
      console.error("Não foi possível carregar o índice musical.", erro);
      elementos.tituloVazio.textContent = "A biblioteca não pôde ser aberta.";
      elementos.descricaoVazio.textContent = "Tente selecionar a pasta novamente nas configurações da Estação.";
    }
  }

  async function escolherPasta() {
    if (!ponte?.escolherPasta) {
      notificar("Seleção indisponível", "Abra o projeto pelo Electron para escolher uma pasta.", "informacao");
      return;
    }

    definirLeituraBiblioteca(true, "Aguardando a escolha da pasta...");
    try {
      const resposta = await ponte.escolherPasta();
      if (resposta?.cancelado || resposta?.canceled) return;
      atualizarEstadoBiblioteca(resposta ?? {});
      if (estado.biblioteca.length) {
        notificar("Biblioteca conectada", `${estado.biblioteca.length} músicas prontas para a Estação.`);
        document.dispatchEvent(new CustomEvent("eventohorta", { detail: { tipo: "biblioteca", acao: "importou" } }));
      }
    } catch (erro) {
      console.error("Falha ao selecionar a biblioteca.", erro);
      notificar("Não foi possível ler a pasta", "Confira se os arquivos continuam acessíveis.", "erro");
      document.dispatchEvent(new CustomEvent("eventohorta", { detail: { tipo: "biblioteca", acao: "falhou" } }));
    } finally {
      definirLeituraBiblioteca(false);
    }
  }

  function definirLeituraBiblioteca(ativo, texto = "Preparando a biblioteca...") {
    elementos.progressoBiblioteca.hidden = !ativo;
    elementos.textoBiblioteca.textContent = texto;
    elementos.pagina.dataset.estadoBiblioteca = ativo ? "lendo" : estado.biblioteca.length ? "pronta" : "vazia";
  }

  function receberProgressoBiblioteca(progresso = {}) {
    const total = Math.max(Number(progresso.total) || 0, 1);
    const atual = Math.min(Number(progresso.atual ?? progresso.processados) || 0, total);
    const porcentagem = Math.round((atual / total) * 100);
    const mensagensPorFase = {
      procurando: "Procurando arquivos de áudio...",
      lendo: `Indexando músicas — ${atual} de ${total}`,
      salvando: "Salvando o índice local...",
      concluido: "Biblioteca pronta.",
      erro: "Não foi possível concluir a leitura.",
    };
    definirLeituraBiblioteca(
      true,
      progresso.mensagem || mensagensPorFase[progresso.fase] || `Indexando músicas — ${atual} de ${total}`,
    );
    elementos.barraBiblioteca.style.width = `${porcentagem}%`;
    if (["concluido", "erro"].includes(progresso.fase) || progresso.concluido) {
      definirLeituraBiblioteca(false);
    }
  }

  const coresDeCapa = new Map();
  const imagemAmbiente = elementos.ambiente.querySelector("img");
  let arteAtual = null;

  function aplicarPaleta(paleta) {
    for (const vista of [elementos.pagina, elementos.ambiente, elementos.miniPlayer]) {
      const nomes = ["--musica-capa", "--musica-apoio", "--musica-acento-fonte"];
      for (const [indice, nome] of nomes.entries()) {
        if (paleta) vista.style.setProperty(nome, `rgb(${paleta[indice].join(" ")})`);
        else vista.style.removeProperty(nome);
      }
    }
  }

  function exibirArte(url) {
    const anterior = elementos.imagemCapa;
    const galeriaVisivel = document.body.dataset.paginaAtiva === "estacao" &&
      elementos.pagina.dataset.imersiva !== "true" && !anterior.hidden && anterior.naturalWidth;
    elementos.capa.querySelector(".capa-estacao-anterior")?.remove();
    if (galeriaVisivel && anterior.src !== url && !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
        document.documentElement.dataset.animacoesAtivas !== "false" &&
        document.documentElement.dataset.movimentoReduzido !== "true") {
      const transicao = anterior.cloneNode();
      transicao.removeAttribute("id");
      transicao.classList.add("capa-estacao-anterior");
      elementos.capa.append(transicao);
      const animacao = transicao.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 340, easing: "cubic-bezier(.3,0,.2,1)",
      });
      animacao.onfinish = () => transicao.remove();
    }
    const mini = elementos.miniImagem;
    elementos.miniCapa.querySelector(".mini-arte-anterior")?.remove();
    if (mini.src !== url && !mini.hidden && mini.naturalWidth && podeAnimarMini()) {
      const copia = mini.cloneNode();
      copia.removeAttribute("id");
      copia.classList.add("mini-arte-anterior");
      elementos.miniCapa.append(copia);
      const saida = copia.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 320, easing: "cubic-bezier(.24,.52,.29,1)",
      });
      void saida.finished.then(() => copia.remove(), () => copia.remove());
    }
    elementos.capa.dataset.temCapa = String(Boolean(url));
    elementos.miniCapa.dataset.temCapa = String(Boolean(url));
    for (const img of [elementos.imagemCapa, elementos.miniImagem, imagemAmbiente]) {
      img.hidden = !url;
      if (url) img.src = url;
      else img.removeAttribute("src");
    }
  }

  async function aplicarCapa(faixa) {
    const url = obterUrlCapa(faixa);
    if (arteAtual?.url === url) return;
    const pedido = { url };
    arteAtual = pedido;
    if (!url || coresDeCapa.get(url) === false) {
      exibirArte("");
      aplicarPaleta(null);
      return;
    }

    const imagem = new Image();
    imagem.src = url;
    try {
      await imagem.decode();
    } catch {
      guardarPaleta(url, false);
      if (arteAtual === pedido) {
        exibirArte("");
        aplicarPaleta(null);
      }
      return;
    }
    if (arteAtual !== pedido) return;

    let paleta = coresDeCapa.get(url);
    if (paleta === undefined) {
      try { paleta = extrairPaleta(imagem); }
      catch { paleta = null; }
    }
    guardarPaleta(url, paleta);
    exibirArte(url);
    aplicarPaleta(paleta);
  }

  function guardarPaleta(url, paleta) {
    coresDeCapa.delete(url);
    coresDeCapa.set(url, paleta);
    if (coresDeCapa.size > 32) coresDeCapa.delete(coresDeCapa.keys().next().value);
  }

  function extrairPaleta(imagem) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 24;
    const contexto = canvas.getContext("2d");
    if (!contexto) return null;
    contexto.drawImage(imagem, 0, 0, 24, 24);
    const pixels = contexto.getImageData(0, 0, 24, 24).data;
    const grupos = new Map();
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 180) continue;
      const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
      const chave = rgb.map(canal => canal >> 5).join(",");
      const grupo = grupos.get(chave) ?? { total: 0, rgb: [0, 0, 0] };
      grupo.total += 1;
      rgb.forEach((canal, indice) => { grupo.rgb[indice] += canal; });
      grupos.set(chave, grupo);
    }
    const tons = [...grupos.values()].sort((a, b) => b.total - a.total)
      .map(({ total, rgb }) => rgb.map(canal => Math.round(canal / total)));
    const dominante = tons[0];
    if (!dominante) return null;
    const apoio = tons.find(tom => tom.some((canal, i) => Math.abs(canal - dominante[i]) >= 51)) ?? dominante;
    const croma = tom => Math.max(...tom) - Math.min(...tom);
    const acento = croma(apoio) > croma(dominante) ? apoio : dominante;
    return [dominante, apoio, acento];
  }

  function criarBotaoIcone(rotulo, caminho, classe = "") {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = classe;
    botao.setAttribute("aria-label", rotulo);
    botao.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${caminho}"></path></svg>`;
    return botao;
  }

  function faixasFiltradas() {
    let faixas = [...estado.biblioteca];
    if (estado.filtro === "favoritas") {
      faixas = faixas.filter((faixa) => estado.favoritas.has(faixa.id));
    } else if (estado.filtro === "recentes") {
      faixas = estado.recentes.map((id) => estado.faixasPorId.get(id)).filter(Boolean);
    } else if (estado.filtro === "artistas") {
      faixas.sort((a, b) => extensaoTexto.compare(a.artista, b.artista) || extensaoTexto.compare(a.titulo, b.titulo));
    } else if (estado.filtro === "albuns") {
      faixas.sort((a, b) => extensaoTexto.compare(a.album, b.album) || (a.numeroFaixa ?? 999) - (b.numeroFaixa ?? 999));
    }

    if (estado.busca) {
      faixas = faixas.filter((faixa) => faixa.termosDeBusca.includes(estado.busca));
    }
    return faixas;
  }

  function miniaturaBiblioteca(faixa) {
    const capa = document.createElement("span");
    capa.className = "miniatura-faixa-biblioteca";
    capa.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="18" r="4" /><path d="M12 18V2l7 4" /></svg>';
    if (faixa?.urlCapa) {
      const img = new Image();
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", () => img.remove(), { once: true });
      img.src = faixa.urlCapa;
      capa.append(img);
    }
    return capa;
  }

  function agruparBiblioteca(faixas) {
    const porAlbum = estado.filtro === "albuns";
    const grupos = new Map();
    for (const faixa of faixas) {
      const nome = porAlbum ? faixa.album : faixa.artista;
      const subtitulo = porAlbum ? faixa.artista : "";
      const chave = JSON.stringify([nome, subtitulo]);
      if (!grupos.has(chave)) grupos.set(chave, { nome, subtitulo, faixas: [] });
      grupos.get(chave).faixas.push(faixa);
    }
    return grupos;
  }

  function renderizarBiblioteca() {
    const faixas = faixasFiltradas();
    const fragmento = document.createDocumentFragment();
    const agrupada = ["artistas", "albuns"].includes(estado.filtro);
    const grupos = agrupada ? agruparBiblioteca(faixas) : new Map();
    const atual = grupos.get(estado.grupoBiblioteca);
    const indexada = agrupada && !atual;
    const lista = atual?.faixas ?? faixas;
    elementos.listaBiblioteca.classList.toggle("biblioteca-grupos", indexada);
    elementos.cabecalhoGrupo.hidden = !atual;
    elementos.tituloGrupo.textContent = atual?.nome ?? "";
    elementos.cabecalhoGrupo.querySelector(".miniatura-faixa-biblioteca")?.remove();
    if (atual) {
      const capa = miniaturaBiblioteca(atual.faixas.find(faixa => faixa.urlCapa));
      capa.dataset.detalheGaleria = "";
      elementos.tituloGrupo.before(capa);
    }
    const resumo = `${lista.length} ${lista.length === 1 ? "faixa" : "faixas"}`;
    document.querySelector("#detalhe-grupo-biblioteca").textContent = [atual?.subtitulo, resumo].filter(Boolean).join(" · ");
    const tocarGrupo = elementos.cabecalhoGrupo.querySelector(".tocar-grupo-biblioteca");
    tocarGrupo.hidden = !atual;
    tocarGrupo.dataset.tocarFaixa = atual?.faixas[0].id ?? "";
    if (elementos.resumoBiblioteca.textContent !== resumo) elementos.resumoBiblioteca.textContent = resumo;

    if (indexada) {
      for (const [chave, grupo] of grupos) {
        const item = document.createElement("div");
        item.setAttribute("role", "listitem");
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "biblioteca-grupo";
        botao.dataset.grupoMusical = chave;
        const nome = document.createElement("strong");
        nome.textContent = botao.title = grupo.nome;
        const detalhe = document.createElement("small");
        const contagem = `${grupo.faixas.length} ${grupo.faixas.length === 1 ? "faixa" : "faixas"}`;
        detalhe.textContent = [grupo.subtitulo, contagem].filter(Boolean).join(" · ");
        botao.append(miniaturaBiblioteca(grupo.faixas.find(faixa => faixa.urlCapa)), nome, detalhe);
        item.append(botao);
        fragmento.append(item);
      }
    } else lista.forEach((faixa, indice) => {
      const item = document.createElement("article");
      item.className = "faixa-biblioteca";
      item.dataset.idFaixa = faixa.id;
      item.dataset.atual = String(faixa.id === estado.musicaAtualId);
      item.setAttribute("role", "listitem");

      const numero = document.createElement("span");
      numero.className = "numero-faixa-biblioteca";
      numero.textContent = String(indice + 1).padStart(2, "0");

      const identificacao = document.createElement("button");
      identificacao.type = "button";
      identificacao.className = "identificacao-faixa-biblioteca";
      identificacao.dataset.tocarFaixa = faixa.id;
      const titulo = document.createElement("strong");
      titulo.textContent = titulo.title = faixa.titulo;
      const artista = document.createElement("small");
      artista.textContent = faixa.artista;
      const album = document.createElement("small");
      album.textContent = faixa.album;
      artista.className = "artista-faixa-biblioteca";
      album.className = "album-faixa-biblioteca";
      identificacao.title = [faixa.titulo, faixa.artista, faixa.album].filter(Boolean).join(" · ");
      identificacao.append(titulo, artista, album);

      const duracao = document.createElement("span");
      duracao.className = "duracao-faixa-biblioteca";
      duracao.textContent = faixa.duracao > 0 ? formatarTempo(faixa.duracao) : "—";

      const favorito = criarBotaoIcone(
        estado.favoritas.has(faixa.id) ? "Remover das favoritas" : "Adicionar às favoritas",
        "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z",
        "acao-faixa-biblioteca acao-favoritar-biblioteca",
      );
      favorito.dataset.favoritarFaixa = faixa.id;
      favorito.setAttribute("aria-pressed", String(estado.favoritas.has(faixa.id)));

      const aSeguir = criarBotaoIcone("Tocar a seguir", "M4 6h16M4 12h10M4 18h7m5-5 5 4-5 4z", "acao-faixa-biblioteca");
      aSeguir.dataset.tocarASeguir = faixa.id;
      aSeguir.disabled = faixa.id === estado.musicaAtualId;
      aSeguir.title = "Tocar a seguir";
      const adicionar = criarBotaoIcone("Adicionar ao fim da fila", "M5 6h14M5 12h9M5 18h9M18 15v6M15 18h6", "acao-faixa-biblioteca");
      adicionar.dataset.adicionarFila = faixa.id;
      adicionar.disabled = aSeguir.disabled;
      adicionar.title = "Adicionar ao fim da fila";
      const acoes = document.createElement("div");
      acoes.className = "acoes-faixa-biblioteca";
      const mais = criarBotaoIcone("Mais ações", "M5 12h.01M12 12h.01M19 12h.01", "acao-faixa-biblioteca mais-faixa-biblioteca");
      mais.dataset.detalheGaleria = "";
      mais.disabled = aSeguir.disabled;
      const menu = document.createElement("div");
      menu.id = `acoes-faixa-${indice}`;
      menu.className = "menu-faixa-biblioteca";
      menu.popover = "auto";
      mais.popoverTargetElement = menu;
      const priorizar = document.createElement("button");
      priorizar.type = "button";
      priorizar.dataset.tocarASeguir = faixa.id;
      priorizar.textContent = "Tocar a seguir";
      menu.append(priorizar);
      acoes.append(favorito, aSeguir, adicionar, mais, menu);
      item.append(numero, miniaturaBiblioteca(faixa), identificacao, duracao, acoes);
      fragmento.append(item);
    });

    elementos.listaBiblioteca.replaceChildren(fragmento);
    elementos.semResultados.hidden = lista.length > 0;
  }

  function atualizarFila(animarOrdem = false) {
    estado.fila = [...new Set(estado.fila)]
      .filter((id) => estado.faixasPorId.has(id) && id !== estado.musicaAtualId);
    const posicoes = new Map();
    if (animarOrdem && elementos.listaFila.closest('#san-gaveta-musica[data-visual-unity="true"][open]') &&
        document.documentElement.dataset.movimentoReduzido !== "true" &&
        document.documentElement.dataset.animacoesAtivas !== "false" &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const item of elementos.listaFila.children) posicoes.set(item.dataset.idFila, item.offsetTop);
    }
    elementos.listaFila.replaceChildren();
    const proximas = estado.fila.slice(0, 30);
    const atual = estado.faixasPorId.get(estado.musicaAtualId);
    elementos.faixaAtualFila.hidden = !atual;
    elementos.faixaAtualFila.querySelector("strong").textContent = atual?.titulo ?? "";
    elementos.faixaAtualFila.querySelector("small").textContent = atual?.artista ?? "";
    elementos.faixaAtualFila.querySelector(".miniatura-faixa-biblioteca")?.remove();
    if (atual) {
      const capa = miniaturaBiblioteca(atual);
      capa.dataset.detalheGaleria = "";
      elementos.faixaAtualFila.prepend(capa);
    }
    const total = estado.fila.length;
    elementos.quantidadeFila.textContent = total > proximas.length ? `${proximas.length} de ${total} faixas`
      : `${total} ${total === 1 ? "faixa" : "faixas"}`;
    elementos.filaVazia.hidden = proximas.length > 0;

    proximas.forEach((id, indice) => {
      const faixa = estado.faixasPorId.get(id);
      if (!faixa) return;
      const item = document.createElement("li");
      item.dataset.idFila = id;
      item.draggable = true;
      const alca = document.createElement("span");
      alca.className = "alca-fila-estacao";
      alca.setAttribute("aria-hidden", "true");
      alca.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="1" /><circle cx="9" cy="5" r="1" /><circle cx="9" cy="19" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="15" cy="5" r="1" /><circle cx="15" cy="19" r="1" /></svg>';
      const tocar = document.createElement("button");
      tocar.type = "button";
      tocar.dataset.tocarFila = id;
      tocar.title = faixa.titulo;
      tocar.setAttribute("aria-keyshortcuts", "Alt+ArrowUp Alt+ArrowDown");
      const titulo = document.createElement("strong");
      titulo.textContent = faixa.titulo;
      const artista = document.createElement("small");
      artista.textContent = faixa.artista;
      const capa = miniaturaBiblioteca(faixa);
      const duracao = document.createElement("span");
      duracao.className = "duracao-faixa-fila";
      duracao.textContent = faixa.duracao > 0 ? formatarTempo(faixa.duracao) : "—";
      capa.dataset.detalheGaleria = duracao.dataset.detalheGaleria = "";
      tocar.append(capa, titulo, artista, duracao);
      const remover = criarBotaoIcone("Remover da fila", "M6 6l12 12M18 6 6 18", "remover-fila");
      remover.dataset.removerFila = String(indice);
      item.append(alca, tocar, remover);
      elementos.listaFila.append(item);
    });

    if (posicoes.size) {
      for (const item of elementos.listaFila.children) {
        const anterior = posicoes.get(item.dataset.idFila);
        const delta = anterior === undefined ? 0 : anterior - item.offsetTop;
        if (delta) item.animate([{ transform: `translateY(${delta}px)` }, { transform: "none" }], {
          duration: 200, easing: "cubic-bezier(.16,1,.3,1)",
        });
      }
    }
    alterarConfiguracao("estacao.fila", [...estado.fila]);
  }

  function adicionarAListaDeEspera(id, priorizar = false) {
    const faixa = estado.faixasPorId.get(id);
    if (!faixa || id === estado.musicaAtualId) return false;
    if (priorizar) {
      estado.fila = [id, ...estado.fila.filter(item => item !== id)];
    } else if (estado.fila.includes(id)) {
      notificar("A faixa já está na fila", faixa.titulo, "informacao");
      return false;
    } else {
      estado.fila.push(id);
    }
    atualizarFila();
    notificar(priorizar ? "Vai tocar a seguir" : "Adicionada ao fim da fila", faixa.titulo);
    return true;
  }

  function criarFilaAPartirDaFaixa(idAtual) {
    let ids = estado.biblioteca.map((faixa) => faixa.id).filter((id) => id !== idAtual);
    if (estado.aleatorio) {
      for (let indice = ids.length - 1; indice > 0; indice -= 1) {
        const destino = Math.floor(Math.random() * (indice + 1));
        [ids[indice], ids[destino]] = [ids[destino], ids[indice]];
      }
    } else {
      const indiceAtual = estado.biblioteca.findIndex((faixa) => faixa.id === idAtual);
      ids = [...estado.biblioteca.slice(indiceAtual + 1), ...estado.biblioteca.slice(0, indiceAtual)]
        .map((faixa) => faixa.id);
    }
    estado.fila = ids;
    atualizarFila();
  }

  function registrarRecente(id) {
    estado.recentes = [id, ...estado.recentes.filter((item) => item !== id)].slice(0, 40);
    alterarConfiguracao("estacao.recentes", [...estado.recentes]);
    document.dispatchEvent(new CustomEvent("faixatocada", { detail: { id } }));
  }

  function atualizarIdentificacao(faixa) {
    elementos.titulo.textContent = faixa?.titulo ?? "Escolha uma música";
    elementos.artista.textContent = faixa?.artista ?? "Sua biblioteca aparecerá abaixo";
    elementos.album.textContent = faixa?.album ?? "";
    const tituloMini = faixa?.titulo ?? "Nenhuma música";
    const artistaMini = faixa?.artista ?? "Estação";
    if ((elementos.miniTitulo.textContent !== tituloMini || elementos.miniArtista.textContent !== artistaMini) && podeAnimarMini()) {
      const ficha = elementos.miniTitulo.parentElement;
      ficha.getAnimations().forEach(animacao => animacao.cancel());
      ficha.animate([
        { filter: "blur(2px)", translate: "0 3px" },
        { filter: "none", translate: "none" },
      ], { duration: 320, easing: "cubic-bezier(.24,.52,.29,1)" });
    }
    elementos.miniTitulo.textContent = tituloMini;
    elementos.miniArtista.textContent = artistaMini;
    elementos.miniTitulo.title = elementos.miniTitulo.textContent;
    elementos.miniArtista.title = elementos.miniArtista.textContent;
    elementos.titulo.title = elementos.titulo.textContent;
    void aplicarCapa(faixa);
    const widget = elementos.ambiente;
    widget.querySelector("h2").textContent = faixa?.titulo ?? "Música na estufa";
    widget.querySelector("#ambiente-musica-artista").textContent = faixa?.artista ?? "Escolha uma faixa da sua coleção local.";
    widget.querySelector(".ambiente-reproducao").hidden = !faixa;
    widget.querySelector(".ambiente-abrir").hidden = Boolean(faixa);
    atualizarFavorito();
    renderizarBiblioteca();
  }

  function limparVisualizador() {
    if (estado.quadroVisualizador) cancelAnimationFrame(estado.quadroVisualizador);
    estado.quadroVisualizador = 0;
    estado.ultimoQuadro = 0;
    const contexto = elementos.visualizador?.getContext?.("2d");
    contexto?.clearRect(0, 0, elementos.visualizador.width, elementos.visualizador.height);
    elementos.nivelEsquerdo.style.width = "0%";
    elementos.nivelDireito.style.width = "0%";
  }

  function limparMusicaAtual(mensagem = "Escolha uma música para começar.") {
    window.clearTimeout(estado.temporizadorErroAudio);
    estado.temporizadorErroAudio = 0;
    elementos.audio.pause();
    elementos.audio.removeAttribute("src");
    elementos.audio.load();
    estado.musicaAtualId = null;
    estado.iniciouFaixaAtual = false;
    estado.segundoPersistido = -1;
    estado.historicoReproducao = [];
    estado.duracaoAtual = 0;
    estado.posicaoAtual = 0;
    estado.ajustandoProgresso = false;
    estado.proporcaoProgressoPendente = null;
    estado.posicaoRestauracaoPendente = null;
    atualizarIdentificacao(null);
    elementos.estadoReproducao.textContent = mensagem;
    elementos.progressoMusica.value = "0";
    elementos.progressoMusica.style.setProperty("--progresso", "0%");
    elementos.tempoAtual.textContent = "0:00";
    elementos.duracaoMusica.textContent = "—";
    elementos.miniBarra.style.width = "0%";
    limparVisualizador();
    atualizarMiniPlayer();
    atualizarDisponibilidadeControles();
    configuracoes?.alterarLote?.({
      "estacao.ultimaFaixaId": null,
      "estacao.posicao": 0,
      "estacao.fila": [...estado.fila],
    });
    emitirEstadoMusica();
  }

  function atualizarFavorito() {
    const ativo = Boolean(estado.musicaAtualId && estado.favoritas.has(estado.musicaAtualId));
    for (const botao of [elementos.favorito, elementos.miniFavorito]) {
      botao.setAttribute("aria-pressed", String(ativo));
      botao.setAttribute("aria-label", ativo ? "Remover música das favoritas" : "Adicionar música às favoritas");
      botao.disabled = !estado.musicaAtualId;
    }
  }

  function atualizarBotoesReproducao() {
    const tocando = !elementos.audio.paused && !elementos.audio.ended;
    elementos.pagina.dataset.reproduzindo = String(tocando);
    elementos.miniPlayer.dataset.reproduzindo = String(tocando);
    elementos.ambiente.dataset.reproduzindo = String(tocando);
    document.querySelectorAll('[data-acao-player="alternar"]').forEach((botao) => {
      botao.setAttribute("aria-label", tocando ? "Pausar" : "Reproduzir");
    });
    elementos.estadoReproducao.textContent = tocando ? "Reproduzindo agora" : estado.musicaAtualId ? "Reprodução pausada" : "Pronta para reproduzir";
    elementos.faixaAtualFila.querySelector(".estado-faixa-fila").textContent = elementos.estadoReproducao.textContent;
    raiz.sons?.informarEstadoMusica?.({ tocando, pausado: !tocando, id: estado.musicaAtualId });
    emitirEstadoMusica();
    if (tocando) iniciarVisualizador();
    else limparVisualizador();
  }

  function atualizarDisponibilidadeControles() {
    const possuiBiblioteca = estado.biblioteca.length > 0;
    document.querySelectorAll("[data-acao-player]").forEach((botao) => {
      botao.disabled = !possuiBiblioteca;
    });
    elementos.favorito.disabled = !estado.musicaAtualId;
    elementos.progressoMusica.disabled = !estado.musicaAtualId;
  }

  function emitirEstadoMusica() {
    const faixa = estado.faixasPorId.get(estado.musicaAtualId);
    document.dispatchEvent(new CustomEvent("estadomusicaatualizado", {
      detail: {
        tocando: !elementos.audio.paused && !elementos.audio.ended,
        titulo: faixa?.titulo ?? "Estação em repouso",
        artista: faixa?.artista ?? "Nenhuma música tocando",
        capa: faixa ? obterUrlCapa(faixa) : "",
        tempoAtual: elementos.audio.currentTime || 0,
        duracao: obterDuracaoEfetiva(),
        carregando: estado.carregandoAudio,
      },
    }));
  }

  function prepararFaixa(id, {
    reconstruirFila = false,
    registrarHistorico = true,
    posicaoInicial = null,
  } = {}) {
    const faixa = estado.faixasPorId.get(id);
    if (!faixa) return false;
    if (
      registrarHistorico
      && estado.musicaAtualId
      && estado.musicaAtualId !== id
      && estado.faixasPorId.has(estado.musicaAtualId)
    ) {
      estado.historicoReproducao.push(estado.musicaAtualId);
      estado.historicoReproducao = estado.historicoReproducao.slice(-100);
    }
    estado.musicaAtualId = id;
    estado.iniciouFaixaAtual = false;
    estado.segundoPersistido = -1;
    estado.ultimoErroAudioId = null;
    estado.duracaoAtual = Number.isFinite(faixa.duracao) && faixa.duracao > 0 ? faixa.duracao : 0;
    estado.posicaoAtual = 0;
    estado.ajustandoProgresso = false;
    estado.proporcaoProgressoPendente = null;
    estado.posicaoRestauracaoPendente = Number.isFinite(posicaoInicial) && posicaoInicial > 0
      ? posicaoInicial
      : null;
    window.clearTimeout(estado.temporizadorErroAudio);
    estado.temporizadorErroAudio = 0;
    elementos.audio.src = faixa.urlAudio;
    elementos.audio.load();
    atualizarIdentificacao(faixa);
    alterarConfiguracao("estacao.ultimaFaixaId", id);
    if (reconstruirFila || !estado.fila.length) criarFilaAPartirDaFaixa(id);
    atualizarFila();
    atualizarMiniPlayer();
    atualizarDisponibilidadeControles();
    atualizarProgresso();
    return true;
  }

  async function reproduzir(
    registrarIntencao = true,
    tokenEsperado = null,
    { silencioso = false, propagarErro = false } = {},
  ) {
    if (registrarIntencao) {
      estado.versaoIntencaoReproducao += 1;
      if (estado.musicaInicializacao.ativa) {
        finalizarMusicaInicializacao({ normalizarAudio: true });
      }
    }
    if (!estado.musicaAtualId) {
      const primeira = estado.aleatorio
        ? estado.biblioteca[Math.floor(Math.random() * estado.biblioteca.length)]
        : estado.biblioteca[0];
      if (!primeira) return false;
      prepararFaixa(primeira.id, { reconstruirFila: true });
    }
    if (!obterConfiguracao("audio.musica.ativo", true) || obterConfiguracao("acessibilidade.silenciarTudo", false)) {
      if (!silencioso) {
        notificar("Música está desativada", "Ative a música na Central de Configurações.", "informacao");
      }
      return false;
    }
    const idEsperado = estado.musicaAtualId;
    try {
      await raiz.sons?.conectarElementoMusica?.(elementos.audio);
      if (
        estado.musicaAtualId !== idEsperado
        || (tokenEsperado !== null && tokenEsperado !== estado.tokenTroca)
      ) return false;
      await elementos.audio.play();
      return true;
    } catch (erro) {
      const trocaFicouObsoleta = estado.musicaAtualId !== idEsperado
        || (tokenEsperado !== null && tokenEsperado !== estado.tokenTroca);
      if (trocaFicouObsoleta || erro?.name === "AbortError") return false;
      if (propagarErro) throw erro;
      if (!silencioso) {
        console.error("A faixa não pôde ser reproduzida.", erro);
        notificar("Não foi possível reproduzir", "O arquivo pode ter sido movido ou não ser compatível.", "erro");
      }
      return false;
    }
  }

  function pausar(registrarIntencao = true) {
    if (registrarIntencao) {
      estado.versaoIntencaoReproducao += 1;
      if (estado.musicaInicializacao.ativa) {
        finalizarMusicaInicializacao({ normalizarAudio: true });
      }
    }
    elementos.audio.pause();
    persistirSessao();
  }

  function alternarReproducao() {
    if (elementos.audio.paused) reproduzir();
    else pausar();
  }

  async function trocarComTransicao(id, opcoes = {}) {
    if (!id || !estado.faixasPorId.has(id)) return false;

    // Cada clique invalida imediatamente a troca anterior. Nenhuma operação fica
    // presa esperando carregamento, play() ou animação de volume da faixa antiga.
    const tokenTroca = ++estado.tokenTroca;
    const estavaTocando = !elementos.audio.paused;
    const deveReproduzir = opcoes.reproduzir ?? estavaTocando;
    if (opcoes.reproduzir === true && !estavaTocando) {
      estado.versaoIntencaoReproducao += 1;
    }
    const versaoIntencao = estado.versaoIntencaoReproducao;
    elementos.pagina.dataset.transicaoFaixa = "saindo";

    try {
      if (!consultaMovimentoReduzido.matches && document.visibilityState === "visible") {
        await new Promise((resolver) => window.setTimeout(resolver, 90));
      }
      if (tokenTroca !== estado.tokenTroca) return false;
      prepararFaixa(id, opcoes);
      elementos.pagina.dataset.transicaoFaixa = "entrando";

      // A reprodução ocorre em paralelo ao acabamento visual. Mesmo que o arquivo
      // demore a abrir, o usuário continua livre para escolher outra música.
      if (deveReproduzir && versaoIntencao === estado.versaoIntencaoReproducao) {
        void reproduzir(false, tokenTroca);
      }
      window.setTimeout(() => {
        if (tokenTroca === estado.tokenTroca) delete elementos.pagina.dataset.transicaoFaixa;
      }, consultaMovimentoReduzido.matches ? 0 : 360);
      return true;
    } catch (erro) {
      console.error("A troca de música não pôde ser concluída.", erro);
      if (tokenTroca === estado.tokenTroca) delete elementos.pagina.dataset.transicaoFaixa;
      return false;
    }
  }

  function proxima(forcarReproducao = false, fimNatural = false) {
    const deveReproduzir = forcarReproducao || !elementos.audio.paused;
    if (estado.repeticao === "faixa" && fimNatural) {
      elementos.audio.currentTime = 0;
      // A repetição natural não é uma nova intenção do usuário e, durante a
      // abertura, deve continuar atravessando o mesmo tratamento temporário.
      if (deveReproduzir) reproduzir(!estado.musicaInicializacao.ativa);
      return;
    }
    let proximoId = estado.fila.shift();
    while (proximoId && estado.idsComErro.has(proximoId)) {
      proximoId = estado.fila.shift();
    }
    if (!proximoId && !fimNatural && estado.biblioteca.length > 1) {
      // O botão Próxima sempre representa uma intenção explícita. Mesmo em
      // “repetir faixa”, ele avança; a repetição vale somente para o fim natural.
      criarFilaAPartirDaFaixa(estado.musicaAtualId);
      proximoId = estado.fila.shift();
      while (proximoId && estado.idsComErro.has(proximoId)) {
        proximoId = estado.fila.shift();
      }
    }
    if (!proximoId && estado.repeticao === "biblioteca") {
      criarFilaAPartirDaFaixa(estado.musicaAtualId);
      proximoId = estado.fila.shift();
      while (proximoId && estado.idsComErro.has(proximoId)) {
        proximoId = estado.fila.shift();
      }
      if (!proximoId && estado.biblioteca.length === 1) {
        proximoId = estado.musicaAtualId;
      }
    }
    atualizarFila();
    if (proximoId) trocarComTransicao(proximoId, {
      reproduzir: deveReproduzir,
      registrarHistorico: proximoId !== estado.musicaAtualId,
    });
    else pausar();
  }

  function anterior() {
    if (elementos.audio.currentTime > 4) {
      elementos.audio.currentTime = 0;
      return;
    }
    let idAnterior = estado.historicoReproducao.pop();
    if (!idAnterior || !estado.faixasPorId.has(idAnterior)) {
      const indice = estado.biblioteca.findIndex((faixa) => faixa.id === estado.musicaAtualId);
      const destino = indice > 0 ? indice - 1 : estado.biblioteca.length - 1;
      idAnterior = estado.biblioteca[destino]?.id;
    }
    if (idAnterior) trocarComTransicao(idAnterior, {
      reconstruirFila: true,
      registrarHistorico: false,
      reproduzir: !elementos.audio.paused,
    });
  }

  function alternarFavorito(id = estado.musicaAtualId) {
    if (!id) return;
    if (estado.favoritas.has(id)) estado.favoritas.delete(id);
    else estado.favoritas.add(id);
    alterarConfiguracao("estacao.favoritas", [...estado.favoritas]);
    atualizarFavorito();
    renderizarBiblioteca();
  }

  function renderizarProgresso({ proporcaoForcada = null } = {}) {
    const duracao = obterDuracaoEfetiva();
    const atual = Math.max(Number(estado.posicaoAtual) || 0, 0);
    const proporcaoCalculada = duracao ? Math.min(atual / duracao, 1) : 0;
    const proporcao = Math.max(0, Math.min(
      Number.isFinite(proporcaoForcada) ? proporcaoForcada : proporcaoCalculada,
      1,
    ));
    const progresso = proporcao * 1000;

    elementos.progressoMusica.value = String(Math.round(progresso));
    elementos.progressoMusica.style.setProperty("--progresso", `${progresso / 10}%`);
    elementos.tempoAtual.textContent = formatarTempo(
      Number.isFinite(proporcaoForcada) && duracao ? proporcao * duracao : atual,
    );
    elementos.duracaoMusica.textContent = duracao ? formatarTempo(duracao) : "—";
    elementos.miniBarra.style.width = `${progresso / 10}%`;
    elementos.miniPosicao.value = elementos.progressoMusica.value;
    elementos.miniPosicao.disabled = !duracao;
    elementos.miniTempo.textContent = elementos.tempoAtual.textContent;
    elementos.miniDuracao.textContent = elementos.duracaoMusica.textContent;
    if (document.body.classList.contains("modo-ambiente-ativo")) {
      elementos.ambienteProgresso.value = elementos.progressoMusica.value;
      elementos.ambienteProgresso.disabled = !duracao;
      elementos.ambienteTempo.textContent = elementos.tempoAtual.textContent;
      elementos.ambienteDuracao.textContent = elementos.duracaoMusica.textContent;
    }
  }

  function atualizarProgresso() {
    const duracaoNativa = obterDuracaoNativa();
    if (duracaoNativa) estado.duracaoAtual = duracaoNativa;

    // Durante o arraste, ou enquanto a duração nativa ainda não chegou, o valor
    // escolhido pelo usuário não pode ser sobrescrito por um timeupdate atrasado.
    if (estado.ajustandoProgresso || (estado.proporcaoProgressoPendente !== null && !duracaoNativa)) {
      renderizarProgresso({ proporcaoForcada: estado.proporcaoProgressoPendente });
      return;
    }

    estado.posicaoAtual = Number.isFinite(elementos.audio.currentTime)
      ? elementos.audio.currentTime
      : estado.posicaoAtual;
    renderizarProgresso();
    const atual = estado.posicaoAtual;
    if (!elementos.audio.paused) {
      elementos.tempoTocando.textContent = `Tocando há ${formatarTempo(atual)}`;
      if (!estado.iniciouFaixaAtual && atual > 0.25) {
        estado.iniciouFaixaAtual = true;
        registrarRecente(estado.musicaAtualId);
      }
    }
    const segundo = Math.floor(atual);
    if (segundo > 0 && segundo % 12 === 0 && segundo !== estado.segundoPersistido) {
      estado.segundoPersistido = segundo;
      persistirSessao();
    }
    emitirEstadoMusica();
  }

  function previsualizarProgresso(evento) {
    const proporcao = Math.max(0, Math.min(Number(evento.currentTarget.value) / 1000, 1));
    estado.ajustandoProgresso = true;
    estado.proporcaoProgressoPendente = proporcao;
    elementos.pagina.dataset.ajustandoProgresso = "true";
    renderizarProgresso({ proporcaoForcada: proporcao });
  }

  function confirmarProgresso() {
    if (estado.proporcaoProgressoPendente === null) {
      estado.ajustandoProgresso = false;
      delete elementos.pagina.dataset.ajustandoProgresso;
      return;
    }

    const proporcao = estado.proporcaoProgressoPendente;
    const duracaoNativa = obterDuracaoNativa();
    const duracaoVisual = obterDuracaoEfetiva();
    estado.ajustandoProgresso = false;
    delete elementos.pagina.dataset.ajustandoProgresso;

    if (duracaoNativa) {
      const destino = Math.min(proporcao * duracaoNativa, Math.max(duracaoNativa - 0.05, 0));
      try {
        elementos.audio.currentTime = destino;
        estado.posicaoAtual = destino;
        estado.proporcaoProgressoPendente = null;
      } catch {
        // O Chromium pode ainda estar montando as faixas buscáveis. O mesmo destino
        // será aplicado assim que loadedmetadata/durationchange confirmar a duração.
      }
    } else if (duracaoVisual) {
      estado.posicaoAtual = proporcao * duracaoVisual;
    }

    renderizarProgresso({
      proporcaoForcada: estado.proporcaoProgressoPendente === null ? null : proporcao,
    });
  }

  function aplicarPosicoesPendentes() {
    const duracaoNativa = obterDuracaoNativa();
    if (!duracaoNativa) {
      atualizarProgresso();
      return;
    }
    estado.duracaoAtual = duracaoNativa;

    if (estado.posicaoRestauracaoPendente !== null) {
      const destino = Math.min(estado.posicaoRestauracaoPendente, Math.max(duracaoNativa - 0.05, 0));
      try {
        elementos.audio.currentTime = destino;
        estado.posicaoRestauracaoPendente = null;
        estado.posicaoAtual = destino;
      } catch {
        atualizarProgresso();
        return;
      }
    }

    if (estado.proporcaoProgressoPendente !== null && !estado.ajustandoProgresso) {
      confirmarProgresso();
      return;
    }
    atualizarProgresso();
  }

  function atualizarMiniPlayer() {
    const mostrar = Boolean(estado.musicaAtualId && obterConfiguracao("estacao.mostrarMiniPlayer", true));
    elementos.miniPlayer.hidden = !mostrar;
    if (!mostrar) expandirMini(false);
    document.body.classList.toggle("tem-mini-player", mostrar);
  }

  function podeAnimarMini() {
    return elementos.miniPlayer.offsetWidth && !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      document.documentElement.dataset.animacoesAtivas !== "false" &&
      document.documentElement.dataset.movimentoReduzido !== "true";
  }

  function expandirMini(visivel) {
    elementos.miniPlayer.dataset.expandido = String(visivel);
    elementos.miniExtras.inert = !visivel;
    const rotulo = visivel ? "Recolher player" : "Expandir player";
    for (const botao of [elementos.miniExpandir, elementos.miniCapa]) {
      botao.setAttribute("aria-expanded", String(visivel));
      botao.setAttribute("aria-label", rotulo);
      botao.title = rotulo;
    }
  }

  function persistirSessao() {
    if (!obterConfiguracao("estacao.retomarSessao", true)) return Promise.resolve();
    return configuracoes?.alterarLote?.({
      "estacao.ultimaFaixaId": estado.musicaAtualId,
      "estacao.posicao": Math.round((elementos.audio.currentTime || 0) * 10) / 10,
      "estacao.fila": [...estado.fila],
      "estacao.aleatorio": estado.aleatorio,
      "estacao.repeticao": estado.repeticao,
      "estacao.musicaSilenciada": elementos.audio.muted,
      "estacao.modoImersivo": estado.imersivo,
    }) ?? Promise.resolve();
  }

  function restaurarSessao() {
    if (!estado.biblioteca.length || estado.musicaAtualId) return;
    estado.aleatorio = Boolean(obterConfiguracao("estacao.aleatorio", false));
    estado.repeticao = obterConfiguracao("estacao.repeticao", "biblioteca");
    atualizarBotoesModos();
    if (!obterConfiguracao("estacao.retomarSessao", true)) return;
    const id = obterConfiguracao("estacao.ultimaFaixaId", null);
    if (!id || !estado.faixasPorId.has(id)) return;
    const deveRetomarPosicao = obterConfiguracao("estacao.retomarPosicao", true);
    const posicao = deveRetomarPosicao
      ? Number(obterConfiguracao("estacao.posicao", 0)) || 0
      : 0;
    prepararFaixa(id, { posicaoInicial: posicao });
    queueMicrotask(() => {
      if (estado.musicaAtualId === id) aplicarPosicoesPendentes();
    });
  }

  function introducaoPermiteMusica({ exigirVisibilidade = true } = {}) {
    const introducaoAtiva = document.body.classList.contains("inicializacao-ativa")
      && !raiz.inicializacao?.estaConcluida?.();
    const musicaSilenciada = elementos.audio.muted
      || obterConfiguracao("estacao.musicaSilenciada", false);
    const configuracaoPermite = Boolean(
      obterConfiguracao("estacao.autoplayInicializacao", false)
      && obterConfiguracao("audio.somGeralAtivo", true)
      && obterConfiguracao("audio.musica.ativo", true)
      && (!musicaSilenciada || estado.musicaInicializacao.ativa)
      && !obterConfiguracao("acessibilidade.silenciarTudo", false),
    );
    return introducaoAtiva
      && configuracaoPermite
      && (!exigirVisibilidade || document.visibilityState === "visible");
  }

  function embaralharIds(ids) {
    const resultado = [...ids];
    for (let indice = resultado.length - 1; indice > 0; indice -= 1) {
      const destino = Math.floor(Math.random() * (indice + 1));
      [resultado[indice], resultado[destino]] = [resultado[destino], resultado[indice]];
    }
    return resultado;
  }

  function aguardarVisibilidadeDaInicializacao(token) {
    if (document.visibilityState === "visible") {
      return Promise.resolve(introducaoPermiteMusica());
    }

    return new Promise((resolver) => {
      let concluido = false;
      const concluir = (resultado) => {
        if (concluido) return;
        concluido = true;
        document.removeEventListener("visibilitychange", verificar);
        elementos.telaInicializacao?.removeEventListener(
          "encerramentoinicializacao",
          encerrar,
        );
        window.removeEventListener("pagehide", encerrar);
        resolver(resultado);
      };
      const verificar = () => {
        if (token !== estado.musicaInicializacao.token) concluir(false);
        else if (document.visibilityState === "visible") {
          concluir(introducaoPermiteMusica());
        }
      };
      const encerrar = () => concluir(false);
      document.addEventListener("visibilitychange", verificar);
      elementos.telaInicializacao?.addEventListener(
        "encerramentoinicializacao",
        encerrar,
        { once: true },
      );
      window.addEventListener("pagehide", encerrar, { once: true });
    });
  }

  function cancelarEsperaGestoMusicaInicializacao() {
    if (!estado.musicaInicializacao.aguardandoGesto) return;
    estado.musicaInicializacao.aguardandoGesto = false;
    window.removeEventListener("pointerdown", aoGestoMusicaInicializacao, true);
    window.removeEventListener("keydown", aoGestoMusicaInicializacao, true);
  }

  function capturarSessaoAntesDaMusicaInicializacao() {
    return {
      musicaAtualId: estado.musicaAtualId,
      ultimaFaixaId: obterConfiguracao("estacao.ultimaFaixaId", null),
      posicao: Number(obterConfiguracao("estacao.posicao", 0)) || 0,
      fila: [...(obterConfiguracao("estacao.fila", []) ?? [])],
      historicoReproducao: [...estado.historicoReproducao],
    };
  }

  function restaurarSessaoAntesDaMusicaInicializacao(sessao) {
    if (!sessao) return;
    elementos.audio.pause();

    if (sessao.musicaAtualId && estado.faixasPorId.has(sessao.musicaAtualId)) {
      prepararFaixa(sessao.musicaAtualId, {
        registrarHistorico: false,
        posicaoInicial: sessao.posicao,
      });
      estado.historicoReproducao = [...sessao.historicoReproducao];
      queueMicrotask(() => {
        if (estado.musicaAtualId === sessao.musicaAtualId) aplicarPosicoesPendentes();
      });
    } else {
      limparMusicaAtual("Escolha uma música para começar.");
    }

    // `prepararFaixa` organiza uma fila nova para o player normal. Em caso de
    // falha durante o boot, devolvemos exatamente a sessão que existia antes.
    estado.fila = [...new Set(sessao.fila)]
      .filter((id) => estado.faixasPorId.has(id) && id !== estado.musicaAtualId);
    atualizarFila();
    configuracoes?.alterarLote?.({
      "estacao.ultimaFaixaId": sessao.ultimaFaixaId,
      "estacao.posicao": sessao.posicao,
      "estacao.fila": [...sessao.fila],
    });
  }

  function finalizarMusicaInicializacao({
    pausarSePendente = false,
    normalizarAudio = false,
    restaurarSessaoAnterior = false,
  } = {}) {
    const estavaAtiva = estado.musicaInicializacao.ativa;
    const sessaoAnterior = estado.musicaInicializacao.sessaoAnterior;
    if (pausarSePendente || restaurarSessaoAnterior) {
      // Invalida também qualquer `await` antigo da troca. Sem isso, uma faixa
      // restaurada com o mesmo ID poderia iniciar atrasada já no dashboard.
      estado.tokenTroca += 1;
    }
    estado.musicaInicializacao.token += 1;
    estado.musicaInicializacao.ativa = false;
    estado.musicaInicializacao.candidatos = [];
    estado.musicaInicializacao.idTentativa = null;
    estado.musicaInicializacao.tokenTrocaTentativa = 0;
    estado.musicaInicializacao.reproducaoSolicitada = false;
    estado.musicaInicializacao.sessaoAnterior = null;
    cancelarEsperaGestoMusicaInicializacao();
    if (pausarSePendente) elementos.audio.pause();
    if (restaurarSessaoAnterior) {
      restaurarSessaoAntesDaMusicaInicializacao(sessaoAnterior);
    }
    if (normalizarAudio) {
      raiz.sons?.removerTratamentoMusicaInicializacao?.({ imediato: true });
    }
    return estavaAtiva;
  }

  function concluirTentativasMusicaInicializacao() {
    finalizarMusicaInicializacao({
      pausarSePendente: true,
      normalizarAudio: true,
      restaurarSessaoAnterior: true,
    });
    raiz.sons?.informarEstadoMusica?.(false);
    atualizarBotoesReproducao();
    return false;
  }

  function agendarRepeticaoMusicaInicializacao(token, id) {
    if (
      estado.musicaInicializacao.tentativaPorGestoUsada
      || estado.musicaInicializacao.aguardandoGesto
    ) return concluirTentativasMusicaInicializacao();
    estado.musicaInicializacao.aguardandoGesto = true;
    window.addEventListener("pointerdown", aoGestoMusicaInicializacao, true);
    window.addEventListener("keydown", aoGestoMusicaInicializacao, true);
    estado.musicaInicializacao.token = token;
    estado.musicaInicializacao.idTentativa = id;
    return false;
  }

  function aoGestoMusicaInicializacao(evento) {
    const alvo = evento.target instanceof Element ? evento.target : null;
    if (alvo?.closest("[data-controle-som]")) return;
    const token = estado.musicaInicializacao.token;
    const id = estado.musicaInicializacao.idTentativa;
    cancelarEsperaGestoMusicaInicializacao();
    estado.musicaInicializacao.tentativaPorGestoUsada = true;
    queueMicrotask(() => {
      if (
        !estado.musicaInicializacao.ativa
        || token !== estado.musicaInicializacao.token
        || id !== estado.musicaInicializacao.idTentativa
        || !introducaoPermiteMusica()
      ) return;
      void tentarReproduzirCandidatoInicializacao(token, id);
    });
  }

  function tratarFalhaMusicaInicializacao(token, id) {
    if (
      !estado.musicaInicializacao.ativa
      || token !== estado.musicaInicializacao.token
      || id !== estado.musicaInicializacao.idTentativa
    ) return false;
    estado.idsComErro.add(id);
    estado.musicaInicializacao.idTentativa = null;
    estado.musicaInicializacao.iniciouReproducao = false;
    estado.musicaInicializacao.reproducaoSolicitada = false;
    void tentarProximaMusicaInicializacao(token);
    return true;
  }

  async function tentarReproduzirCandidatoInicializacao(token, id) {
    if (
      !estado.musicaInicializacao.ativa
      || token !== estado.musicaInicializacao.token
      || id !== estado.musicaInicializacao.idTentativa
      || !introducaoPermiteMusica()
    ) return false;

    try {
      const reproduziu = await reproduzir(
        false,
        estado.musicaInicializacao.tokenTrocaTentativa,
        { silencioso: true, propagarErro: true },
      );
      if (
        token !== estado.musicaInicializacao.token
        || id !== estado.musicaInicializacao.idTentativa
      ) return false;
      if (!reproduziu) return concluirTentativasMusicaInicializacao();
      return true;
    } catch (erro) {
      if (
        token !== estado.musicaInicializacao.token
        || id !== estado.musicaInicializacao.idTentativa
      ) return false;
      if (erro?.name === "NotAllowedError") {
        return agendarRepeticaoMusicaInicializacao(token, id);
      }
      return tratarFalhaMusicaInicializacao(token, id);
    }
  }

  async function tentarProximaMusicaInicializacao(token) {
    if (
      !estado.musicaInicializacao.ativa
      || token !== estado.musicaInicializacao.token
      || !introducaoPermiteMusica()
    ) return false;

    let id = estado.musicaInicializacao.candidatos.shift();
    while (id && (!estado.faixasPorId.has(id) || estado.idsComErro.has(id))) {
      id = estado.musicaInicializacao.candidatos.shift();
    }
    if (!id) return concluirTentativasMusicaInicializacao();

    estado.musicaInicializacao.idTentativa = id;
    estado.musicaInicializacao.iniciouReproducao = false;
    estado.musicaInicializacao.reproducaoSolicitada = false;
    estado.musicaInicializacao.tokenTrocaTentativa = ++estado.tokenTroca;
    prepararFaixa(id, {
      reconstruirFila: true,
      registrarHistorico: false,
      posicaoInicial: 0,
    });
    if (!raiz.sons?.aplicarTratamentoMusicaInicializacao?.({ entrada: true })) {
      return concluirTentativasMusicaInicializacao();
    }
    return tentarReproduzirCandidatoInicializacao(token, id);
  }

  /**
   * Executada uma única vez por abertura, depois que configurações, biblioteca
   * e o grafo central estão prontos. A origem musical nunca conhece a tela: ela
   * apenas prepara uma faixa no mesmo objeto de dados usado pela Estação.
   */
  async function iniciarMusicaDaInicializacao() {
    if (estado.musicaInicializacao.avaliada) return false;
    estado.musicaInicializacao.avaliada = true;
    if (!introducaoPermiteMusica({ exigirVisibilidade: false })) return false;

    const selecionadas = obterConfiguracao("estacao.musicasInicializacao", []);
    const idsElegiveis = [...new Set(Array.isArray(selecionadas) ? selecionadas : [])]
      .map((id) => String(id ?? ""))
      .filter((id) => estado.faixasPorId.has(id));
    if (!idsElegiveis.length) return false;

    const token = ++estado.musicaInicializacao.token;
    const janelaVisivel = await aguardarVisibilidadeDaInicializacao(token);
    if (!janelaVisivel || token !== estado.musicaInicializacao.token) return false;

    const analisador = await raiz.sons?.conectarElementoMusica?.(elementos.audio);
    if (
      !analisador
      || token !== estado.musicaInicializacao.token
      || !introducaoPermiteMusica()
    ) return false;

    estado.musicaInicializacao.ativa = true;
    estado.musicaInicializacao.sessaoAnterior = capturarSessaoAntesDaMusicaInicializacao();
    estado.musicaInicializacao.candidatos = embaralharIds(idsElegiveis);
    estado.musicaInicializacao.tentativaPorGestoUsada = false;
    return tentarProximaMusicaInicializacao(token);
  }

  function atualizarBotoesModos() {
    document.querySelectorAll('[data-acao-player="aleatorio"]').forEach((botao) => botao.setAttribute("aria-pressed", String(estado.aleatorio)));
    document.querySelectorAll('[data-acao-player="repeticao"]').forEach((botao) => {
      botao.dataset.modo = estado.repeticao;
      botao.setAttribute("aria-label", estado.repeticao === "faixa" ? "Repetir uma música" : estado.repeticao === "biblioteca" ? "Repetir biblioteca" : "Repetição desativada");
      botao.setAttribute("aria-pressed", String(estado.repeticao !== "desativada"));
    });
  }

  function alternarAleatorio() {
    estado.aleatorio = !estado.aleatorio;
    alterarConfiguracao("estacao.aleatorio", estado.aleatorio);
    criarFilaAPartirDaFaixa(estado.musicaAtualId);
    atualizarBotoesModos();
  }

  function alternarRepeticao() {
    const modos = ["desativada", "biblioteca", "faixa"];
    estado.repeticao = modos[(modos.indexOf(estado.repeticao) + 1) % modos.length];
    alterarConfiguracao("estacao.repeticao", estado.repeticao);
    atualizarBotoesModos();
  }

  function atualizarVolume(valor = obterConfiguracao("audio.musica.volume", 0.62)) {
    const volume = Math.max(0, Math.min(Number(valor) || 0, 1));
    elementos.volume.value = String(Math.round(volume * 100));
    elementos.miniVolume.value = elementos.volume.value;
    elementos.miniVolume.style.setProperty("--mini-volume", `${volume * 100}%`);
    elementos.valorVolume.textContent = `${Math.round(volume * 100)}%`;
    elementos.volume.style.setProperty("--progresso", `${volume * 100}%`);
    raiz.sons?.definirVolumeMusica?.(volume);
  }

  function alternarMute() {
    elementos.audio.muted = !elementos.audio.muted;
    elementos.mute.setAttribute("aria-pressed", String(elementos.audio.muted));
    alterarConfiguracao("estacao.musicaSilenciada", elementos.audio.muted);
    atualizarBotoesReproducao();
  }

  function alternarImersivo(forcar, { imediato = false } = {}) {
    const destino = typeof forcar === "boolean" ? forcar : !estado.imersivo;
    const token = ++estado.tokenModoImersivo;
    estado.imersivo = destino;
    elementos.imersivo.setAttribute("aria-pressed", String(destino));
    document.dispatchEvent(new Event("mudancaimersivoestacao"));
    elementos.imersivo.lastChild.textContent = destino ? " Sair do imersivo" : " Modo imersivo";
    alterarConfiguracao("estacao.modoImersivo", destino);

    if (destino) {
      document.body.classList.remove("estacao-imersiva-saindo");
      document.body.classList.add("estacao-imersiva");
      elementos.pagina.dataset.imersiva = "true";
      elementos.imersivo.focus();
      return;
    }

    const finalizarSaida = () => {
      if (token !== estado.tokenModoImersivo) return;
      document.body.classList.remove("estacao-imersiva", "estacao-imersiva-saindo");
      elementos.pagina.dataset.imersiva = "false";
    };
    const estaRenderizado = document.body.classList.contains("estacao-imersiva");
    if (imediato || !estaRenderizado || consultaMovimentoReduzido.matches) {
      finalizarSaida();
      return;
    }

    // A classe principal permanece durante alguns milissegundos para que a saída
    // tenha imagem final; somente depois a página volta ao fluxo normal do painel.
    document.body.classList.add("estacao-imersiva-saindo");
    window.setTimeout(finalizarSaida, 270);
  }

  function obterAnalisador() {
    if (estado.analisador) return estado.analisador;
    estado.analisador = raiz.sons?.obterAnalisadorMusica?.() ?? raiz.sons?.obterDadosVisualizador?.()?.analisador ?? null;
    if (estado.analisador) estado.dadosFrequencia = new Uint8Array(estado.analisador.frequencyBinCount);
    return estado.analisador;
  }

  function visualizadorPodeRodar() {
    return estado.paginaVisivel
      && document.visibilityState === "visible"
      && !document.body.classList.contains("modo-ambiente-ativo")
      && document.documentElement.dataset.movimentoReduzido !== "true"
      && !consultaMovimentoReduzido.matches
      && obterConfiguracao("estacao.mostrarVisualizador", true)
      && obterConfiguracao("interface.visualizadorMusicaAtivo", true)
      && !obterConfiguracao("acessibilidade.semVisualizador", false);
  }

  function iniciarVisualizador() {
    if (estado.quadroVisualizador || elementos.audio.paused) return;
    if (!visualizadorPodeRodar()) {
      limparVisualizador();
      return;
    }
    estado.quadroVisualizador = requestAnimationFrame(desenharVisualizador);
  }

  function desenharVisualizador(agora) {
    estado.quadroVisualizador = 0;
    if (!visualizadorPodeRodar() || elementos.audio.paused) {
      limparVisualizador();
      return;
    }
    if (agora - estado.ultimoQuadro < 33) {
      estado.quadroVisualizador = requestAnimationFrame(desenharVisualizador);
      return;
    }
    estado.ultimoQuadro = agora;
    const canvas = elementos.visualizador;
    const largura = Math.max(canvas.clientWidth, 1);
    const altura = Math.max(canvas.clientHeight, 1);
    const escala = Math.min(window.devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.floor(largura * escala) || canvas.height !== Math.floor(altura * escala)) {
      canvas.width = Math.floor(largura * escala);
      canvas.height = Math.floor(altura * escala);
    }
    const contexto = canvas.getContext("2d");
    contexto.setTransform(escala, 0, 0, escala, 0, 0);
    contexto.clearRect(0, 0, largura, altura);

    const analisador = obterAnalisador();
    if (analisador && estado.dadosFrequencia) analisador.getByteFrequencyData(estado.dadosFrequencia);
    const dados = estado.dadosFrequencia;
    const pontos = 54;
    const passo = largura / pontos;
    const estilo = getComputedStyle(elementos.pagina);
    contexto.fillStyle = estilo.getPropertyValue("--neutro-11").trim();
    let somaEsquerda = 0;
    let somaDireita = 0;
    for (let indice = 0; indice < pontos; indice += 1) {
      const amostra = dados?.[Math.min(Math.floor((indice / pontos) * Math.min(dados.length * 0.35, 180)), (dados?.length ?? 1) - 1)] ?? 0;
      const energia = amostra / 255;
      const alturaBarra = Math.max(2, energia * altura);
      contexto.fillRect(indice * passo, altura - alturaBarra, Math.max(1, passo / 2), alturaBarra);
      if (indice < pontos / 2) somaEsquerda += energia;
      else somaDireita += energia;
    }
    const mediaEsquerda = Math.min((somaEsquerda / (pontos / 2)) * 180, 100);
    const mediaDireita = Math.min((somaDireita / (pontos / 2)) * 180, 100);
    elementos.nivelEsquerdo.style.width = `${mediaEsquerda}%`;
    elementos.nivelDireito.style.width = `${mediaDireita}%`;
    estado.quadroVisualizador = requestAnimationFrame(desenharVisualizador);
  }

  function tratarAcaoPlayer(acao) {
    if (acao === "alternar") alternarReproducao();
    if (acao === "anterior") anterior();
    if (acao === "proxima") proxima();
    if (acao === "aleatorio") alternarAleatorio();
    if (acao === "repeticao") alternarRepeticao();
  }

  function configurarEventos() {
    elementos.escolherPasta?.addEventListener("click", escolherPasta);
    elementos.abrirBiblioteca?.addEventListener("click", () => {
      if (!estado.biblioteca.length) {
        escolherPasta();
        return;
      }
      const abrir = new CustomEvent("abrirbibliotecaestacao", {
        cancelable: true, detail: { origem: elementos.abrirBiblioteca },
      });
      if (!document.dispatchEvent(abrir)) return;
      elementos.pagina.querySelector(".biblioteca-estacao")?.scrollIntoView({
        behavior: document.documentElement.dataset.movimentoReduzido === "true" ? "auto" : "smooth",
        block: "start",
      });
    });
    elementos.imersivo?.addEventListener("click", () => alternarImersivo());
    elementos.favorito?.addEventListener("click", () => alternarFavorito());
    elementos.mute?.addEventListener("click", alternarMute);
    elementos.miniFavorito.addEventListener("click", () => alternarFavorito());
    const alternarMini = () => {
      const abrir = elementos.miniExtras.inert;
      expandirMini(abrir);
      document.dispatchEvent(new CustomEvent("eventohorta", {
        detail: { tipo: "mini-player", acao: abrir ? "expandiu" : "recolheu" },
      }));
    };
    elementos.miniExpandir.addEventListener("click", alternarMini);
    elementos.miniCapa.addEventListener("click", alternarMini);
    elementos.miniPlayer.addEventListener("keydown", evento => {
      if (evento.key !== "Escape" || elementos.miniExtras.inert) return;
      evento.preventDefault();
      evento.stopPropagation();
      expandirMini(false);
      elementos.miniExpandir.focus({ preventScroll: true });
      document.dispatchEvent(new CustomEvent("eventohorta", { detail: { tipo: "mini-player", acao: "recolheu" } }));
    });

    document.addEventListener("click", (evento) => {
      const alvo = evento.target.closest("button");
      if (!alvo) return;
      if (alvo.hasAttribute("data-ocultar-mini-player")) {
        alterarConfiguracao("estacao.mostrarMiniPlayer", false);
        atualizarMiniPlayer();
        notificar(
          "Mini-player ocultado",
          "Você pode reativá-lo nas Configurações da Estação.",
          "informacao",
        );
        return;
      }
      const acao = alvo.dataset.acaoPlayer;
      if (acao) tratarAcaoPlayer(acao);
      if (alvo.hasAttribute("data-abrir-estacao")) {
        const mostrarBiblioteca = () => {
          if (estado.biblioteca.length) elementos.abrirBiblioteca.click();
          else elementos.escolherPasta.focus({ preventScroll: true });
        };
        const abrirBiblioteca = alvo.hasAttribute("data-abrir-biblioteca-ambiente");
        const aguardandoEstacao = document.body.dataset.paginaAtiva !== "estacao";
        if (abrirBiblioteca && aguardandoEstacao) {
          document.addEventListener("mudancapaginaaplicacao", ({ detail }) => {
            if (detail.pagina === "estacao") mostrarBiblioteca();
          }, { once: true });
        }
        raiz.interfaceSistema?.navegar?.("estacao");
        if (abrirBiblioteca && !aguardandoEstacao) mostrarBiblioteca();
      }
    });

    let rolagemGrupos = 0;
    const obterRolagemBiblioteca = () => elementos.listaBiblioteca.closest(".biblioteca-estacao[data-rolagem-galeria]") ??
      elementos.listaBiblioteca;
    elementos.listaBiblioteca.closest(".biblioteca-estacao").addEventListener("click", (evento) => {
      const grupo = evento.target.closest("[data-grupo-musical]");
      if (grupo) {
        const regiao = obterRolagemBiblioteca();
        rolagemGrupos = regiao.scrollTop;
        estado.grupoBiblioteca = grupo.dataset.grupoMusical;
        renderizarBiblioteca();
        regiao.scrollTop = 0;
        elementos.tituloGrupo.focus({ preventScroll: true });
        return;
      }
      const tocar = evento.target.closest("[data-tocar-faixa]");
      const favoritar = evento.target.closest("[data-favoritar-faixa]");
      const fila = evento.target.closest("[data-adicionar-fila]");
      const aSeguir = evento.target.closest("[data-tocar-a-seguir]");
      if (favoritar) {
        const id = favoritar.dataset.favoritarFaixa;
        alternarFavorito(id);
        (elementos.listaBiblioteca.querySelector(`[data-favoritar-faixa="${CSS.escape(id)}"]`) ?? elementos.busca).focus();
        return;
      }
      if (aSeguir || fila) {
        adicionarAListaDeEspera(aSeguir?.dataset.tocarASeguir ?? fila.dataset.adicionarFila, Boolean(aSeguir));
        aSeguir?.closest("[popover]")?.hidePopover();
        return;
      }
      const id = tocar?.dataset.tocarFaixa;
      if (id && id !== estado.musicaAtualId) trocarComTransicao(id, { reconstruirFila: true, reproduzir: true });
      else if (id && elementos.audio.paused) tratarAcaoPlayer("alternar");
    });
    elementos.voltarGrupos.addEventListener("click", () => {
      const chave = estado.grupoBiblioteca;
      estado.grupoBiblioteca = null;
      renderizarBiblioteca();
      const origem = elementos.listaBiblioteca.querySelector(`[data-grupo-musical="${CSS.escape(chave)}"]`);
      obterRolagemBiblioteca().scrollTop = rolagemGrupos;
      (origem ?? elementos.busca).focus({ preventScroll: true });
    });

    elementos.listaFila.addEventListener("click", (evento) => {
      const tocar = evento.target.closest("[data-tocar-fila]");
      const remover = evento.target.closest("[data-remover-fila]");
      if (tocar) {
        trocarComTransicao(tocar.dataset.tocarFila, { reproduzir: true });
      }
      if (remover) {
        const indice = Number(remover.dataset.removerFila);
        estado.fila.splice(indice, 1);
        atualizarFila();
        const botoes = elementos.listaFila.querySelectorAll("[data-remover-fila]");
        (botoes[Math.min(indice, botoes.length - 1)] ?? document.querySelector("#san-fechar-gaveta-musica")).focus();
      }
    });

    elementos.listaFila.addEventListener("keydown", evento => {
      if (!evento.altKey || !["ArrowUp", "ArrowDown"].includes(evento.key)) return;
      const id = evento.target.closest("[data-id-fila]")?.dataset.idFila;
      const origem = estado.fila.indexOf(id);
      const destino = origem + (evento.key === "ArrowUp" ? -1 : 1);
      if (origem < 0 || destino < 0 || destino >= estado.fila.length) return;
      evento.preventDefault();
      estado.fila.splice(origem, 1);
      estado.fila.splice(destino, 0, id);
      atualizarFila(true);
      elementos.listaFila.querySelector(`[data-tocar-fila="${CSS.escape(id)}"]`)?.focus();
    });

    elementos.listaFila.addEventListener("dragstart", (evento) => {
      estado.arrasteFilaId = evento.target.closest("[data-id-fila]")?.dataset.idFila ?? null;
    });
    let destinoVisualFila;
    const indicarDestinoFila = item => {
      if (item === destinoVisualFila) return;
      destinoVisualFila?.removeAttribute("data-destino-fila");
      destinoVisualFila = item;
      if (item) item.dataset.destinoFila = "";
    };
    elementos.listaFila.addEventListener("dragover", (evento) => {
      if (!estado.arrasteFilaId) return;
      evento.preventDefault();
      const item = evento.target.closest("[data-id-fila]");
      indicarDestinoFila(item?.dataset.idFila !== estado.arrasteFilaId ? item : null);
    });
    elementos.listaFila.addEventListener("dragleave", (evento) => {
      if (!elementos.listaFila.contains(evento.relatedTarget)) indicarDestinoFila(null);
    });
    elementos.listaFila.addEventListener("dragend", () => {
      estado.arrasteFilaId = null;
      indicarDestinoFila(null);
    });
    elementos.listaFila.addEventListener("drop", (evento) => {
      evento.preventDefault();
      const destinoId = evento.target.closest("[data-id-fila]")?.dataset.idFila;
      const origem = estado.fila.indexOf(estado.arrasteFilaId);
      const destino = estado.fila.indexOf(destinoId);
      estado.arrasteFilaId = null;
      indicarDestinoFila(null);
      if (origem < 0 || destino < 0 || origem === destino) return;
      const [movida] = estado.fila.splice(origem, 1);
      estado.fila.splice(destino, 0, movida);
      atualizarFila(true);
    });

    function atualizarBusca() {
      window.clearTimeout(temporizadorBusca);
      estado.busca = normalizarTexto(elementos.busca.value.trim());
      estado.grupoBiblioteca = null;
      renderizarBiblioteca();
    }
    elementos.busca.addEventListener("input", () => {
      window.clearTimeout(temporizadorBusca);
      temporizadorBusca = window.setTimeout(atualizarBusca, 120);
    });
    const abasBiblioteca = [...document.querySelectorAll("[data-filtro-biblioteca]")];
    abasBiblioteca.forEach((botao, indice) => {
      botao.addEventListener("click", () => {
        estado.filtro = botao.dataset.filtroBiblioteca;
        for (const item of abasBiblioteca) {
          item.setAttribute("aria-selected", String(item === botao));
          item.tabIndex = item === botao ? 0 : -1;
        }
        atualizarBusca();
      });
      botao.addEventListener("keydown", evento => {
        const n = abasBiblioteca.length;
        const destinos = { Home: 0, End: n - 1, ArrowLeft: (indice + n - 1) % n, ArrowRight: (indice + 1) % n };
        if (!Object.hasOwn(destinos, evento.key)) return;
        evento.preventDefault();
        const destino = abasBiblioteca[destinos[evento.key]];
        destino.focus();
        destino.click();
      });
    });

    elementos.progressoMusica.addEventListener("pointerdown", () => {
      estado.ajustandoProgresso = true;
      elementos.pagina.dataset.ajustandoProgresso = "true";
    });
    elementos.progressoMusica.addEventListener("input", previsualizarProgresso);
    elementos.progressoMusica.addEventListener("change", confirmarProgresso);
    elementos.progressoMusica.addEventListener("pointerup", confirmarProgresso);
    elementos.progressoMusica.addEventListener("pointercancel", confirmarProgresso);
    for (const controle of [elementos.ambienteProgresso, elementos.miniPosicao]) {
      controle.addEventListener("input", previsualizarProgresso);
      for (const evento of ["change", "pointerup", "pointercancel"]) controle.addEventListener(evento, confirmarProgresso);
    }
    document.addEventListener("mudancamodoambiente", evento => {
      if (evento.detail.ativo) {
        expandirMini(false);
        atualizarProgresso();
      } else iniciarVisualizador();
    });
    for (const controle of [elementos.volume, elementos.miniVolume]) {
      controle.addEventListener("input", () => {
        const volume = Number(controle.value) / 100;
        alterarConfiguracao("audio.musica.volume", volume);
        atualizarVolume(volume);
      });
    }

    elementos.audio.addEventListener("loadstart", () => {
      estado.carregandoAudio = Boolean(estado.musicaAtualId);
      elementos.pagina.dataset.carregandoAudio = String(estado.carregandoAudio);
      if (estado.carregandoAudio) elementos.estadoReproducao.textContent = "Preparando faixa";
      emitirEstadoMusica();
    });
    elementos.audio.addEventListener("play", () => {
      if (
        estado.musicaInicializacao.ativa
        && estado.musicaInicializacao.idTentativa === estado.musicaAtualId
      ) {
        // `play` confirma que o navegador aceitou a reprodução, mesmo que o
        // primeiro quadro de áudio ainda esteja em buffer. O fade sonoro continua
        // esperando `playing`, mas a faixa não deve ser descartada nesse intervalo.
        estado.musicaInicializacao.reproducaoSolicitada = true;
      }
      atualizarBotoesReproducao();
    });
    elementos.audio.addEventListener("playing", () => {
      if (
        estado.musicaInicializacao.ativa
        && estado.musicaInicializacao.idTentativa === estado.musicaAtualId
      ) {
        estado.musicaInicializacao.iniciouReproducao = true;
      }
      estado.carregandoAudio = false;
      elementos.pagina.dataset.carregandoAudio = "false";
      atualizarBotoesReproducao();
    });
    elementos.audio.addEventListener("waiting", () => {
      if (!elementos.audio.paused) {
        estado.carregandoAudio = true;
        elementos.pagina.dataset.carregandoAudio = "true";
        elementos.estadoReproducao.textContent = "Carregando áudio";
      }
    });
    elementos.audio.addEventListener("pause", atualizarBotoesReproducao);
    elementos.audio.addEventListener("ended", () => proxima(true, true));
    elementos.audio.addEventListener("canplay", () => {
      if (estado.musicaAtualId) estado.idsComErro.delete(estado.musicaAtualId);
      estado.ultimoErroAudioId = null;
      estado.carregandoAudio = false;
      elementos.pagina.dataset.carregandoAudio = "false";
      window.clearTimeout(estado.temporizadorErroAudio);
      estado.temporizadorErroAudio = 0;
      atualizarBotoesReproducao();
    });
    elementos.audio.addEventListener("timeupdate", atualizarProgresso);
    elementos.audio.addEventListener("loadedmetadata", aplicarPosicoesPendentes);
    elementos.audio.addEventListener("durationchange", aplicarPosicoesPendentes);
    elementos.audio.addEventListener("seeked", atualizarProgresso);
    elementos.audio.addEventListener("error", () => {
      if (!elementos.audio.src) return;
      estado.carregandoAudio = false;
      elementos.pagina.dataset.carregandoAudio = "false";
      elementos.estadoReproducao.textContent = "Arquivo indisponível";
      const idComErro = estado.musicaAtualId;
      if (!idComErro || estado.ultimoErroAudioId === idComErro) return;
      estado.ultimoErroAudioId = idComErro;
      estado.idsComErro.add(idComErro);
      if (
        estado.musicaInicializacao.ativa
        && estado.musicaInicializacao.idTentativa === idComErro
      ) {
        tratarFalhaMusicaInicializacao(
          estado.musicaInicializacao.token,
          idComErro,
        );
        return;
      }
      notificar(
        "Arquivo de música indisponível",
        "A Estação tentará a próxima faixa válida da biblioteca.",
        "erro",
      );
      const possuiAlternativa = estado.biblioteca.some(
        (faixa) => faixa.id !== idComErro && !estado.idsComErro.has(faixa.id),
      );
      window.clearTimeout(estado.temporizadorErroAudio);
      if (possuiAlternativa) {
        const tokenErro = estado.tokenTroca;
        estado.temporizadorErroAudio = window.setTimeout(() => {
          estado.temporizadorErroAudio = 0;
          if (estado.musicaAtualId === idComErro && estado.tokenTroca === tokenErro) proxima(true);
        }, 420);
      }
      else pausar(false);
    });

    document.addEventListener("mudancapaginaaplicacao", (evento) => {
      expandirMini(false);
      estado.paginaVisivel = evento.detail?.pagina === "estacao";
      if (!estado.paginaVisivel && estado.imersivo) alternarImersivo(false, { imediato: true });
      if (estado.paginaVisivel) iniciarVisualizador();
      else limparVisualizador();
    });
    document.addEventListener("mudancamodoambiente", (evento) => {
      if (evento.detail.ativo) limparVisualizador();
      else iniciarVisualizador();
    });
    document.addEventListener("bibliotecaatualizada", (evento) => {
      atualizarEstadoBiblioteca(evento.detail?.biblioteca ?? evento.detail ?? {}, { publicarResumo: false });
    });
    elementos.telaInicializacao?.addEventListener(
      "encerramentoinicializacao",
      () => {
        const reproducaoFoiAceita = estado.musicaInicializacao.reproducaoSolicitada
          || !elementos.audio.paused;
        const reproducaoAindaNaoComecou = estado.musicaInicializacao.ativa
          && !estado.musicaInicializacao.iniciouReproducao
          && !reproducaoFoiAceita;
        finalizarMusicaInicializacao({
          pausarSePendente: reproducaoAindaNaoComecou,
          normalizarAudio: false,
          restaurarSessaoAnterior: reproducaoAindaNaoComecou,
        });
      },
    );
    document.addEventListener("configuracoesalteradas", () => {
      estado.aleatorio = Boolean(obterConfiguracao("estacao.aleatorio", estado.aleatorio));
      estado.repeticao = obterConfiguracao("estacao.repeticao", estado.repeticao);
      elementos.audio.muted = Boolean(
        obterConfiguracao("estacao.musicaSilenciada", elementos.audio.muted),
      );
      elementos.mute.setAttribute("aria-pressed", String(elementos.audio.muted));
      atualizarVolume();
      atualizarMiniPlayer();
      atualizarBotoesModos();
      atualizarDisponibilidadeControles();
      raiz.sons?.informarEstadoMusica?.({
        tocando: !elementos.audio.paused && !elementos.audio.ended,
        id: estado.musicaAtualId,
      });
      if (
        estado.musicaInicializacao.ativa
        && !introducaoPermiteMusica({ exigirVisibilidade: false })
      ) {
        concluirTentativasMusicaInicializacao();
      }
      if (!obterConfiguracao("audio.musica.ativo", true)) pausar();
      if (estado.paginaVisivel) iniciarVisualizador();
      else limparVisualizador();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") iniciarVisualizador();
      else limparVisualizador();
    });
    consultaMovimentoReduzido.addEventListener?.("change", () => {
      if (consultaMovimentoReduzido.matches) limparVisualizador();
      else iniciarVisualizador();
    });

    document.addEventListener("keydown", (evento) => {
      if (evento.defaultPrevented || evento.repeat) return;
      const alvo = evento.target;
      const introducaoAtiva = document.body.classList.contains("inicializacao-ativa");
      const alvoInterativo = alvo instanceof HTMLElement && (
        alvo.matches("input, textarea, select, button, a[href], [contenteditable='true']")
        || alvo.isContentEditable
      );
      if (evento.key === "Escape" && estado.imersivo && !document.querySelector("dialog[open]")) {
        evento.preventDefault();
        alternarImersivo(false);
        return;
      }
      if (introducaoAtiva || alvoInterativo || document.querySelector("dialog[open]")) return;
      if (evento.code === "Space") {
        evento.preventDefault();
        alternarReproducao();
      } else if (evento.ctrlKey && evento.key === "ArrowRight") {
        evento.preventDefault();
        proxima();
      } else if (evento.ctrlKey && evento.key === "ArrowLeft") {
        evento.preventDefault();
        anterior();
      } else if (!evento.ctrlKey && !evento.altKey && !evento.metaKey && evento.key.toLocaleLowerCase("pt-BR") === "m") {
        evento.preventDefault();
        alternarMute();
      }
    });

    window.addEventListener("beforeunload", persistirSessao);
    window.addEventListener("pagehide", () => {
      limparVisualizador();
      finalizarMusicaInicializacao({
        pausarSePendente: true,
        normalizarAudio: true,
        restaurarSessaoAnterior: true,
      });
      estado.removerProgressoBiblioteca?.();
    }, { once: true });
    estado.removerProgressoBiblioteca = ponte?.aoProgresso?.(receberProgressoBiblioteca) ?? null;
  }

  async function iniciar() {
    configurarEventos();
    try {
      await configuracoes?.pronto;
    } catch {
      // Os valores padrão em memória continuam permitindo usar a interface.
    }
    estado.aleatorio = Boolean(obterConfiguracao("estacao.aleatorio", false));
    estado.repeticao = obterConfiguracao("estacao.repeticao", "biblioteca");
    estado.paginaVisivel = document.body.dataset.paginaAtiva === "estacao";
    elementos.audio.muted = Boolean(obterConfiguracao("estacao.musicaSilenciada", false));
    elementos.mute.setAttribute("aria-pressed", String(elementos.audio.muted));
    // O modo imersivo pertence exclusivamente à página Estação. Esta proteção
    // evita que uma sessão encerrada nesse modo esconda o cabeçalho do painel
    // na próxima abertura do aplicativo.
    alternarImersivo(
      Boolean(obterConfiguracao("estacao.modoImersivo", false)) && estado.paginaVisivel,
      { imediato: true },
    );
    atualizarVolume();
    atualizarBotoesModos();
    atualizarDisponibilidadeControles();
    const promessaConexaoAudio = Promise.resolve(
      raiz.sons?.conectarElementoMusica?.(elementos.audio),
    ).catch(() => null);
    await carregarBiblioteca();
    await promessaConexaoAudio;
    await iniciarMusicaDaInicializacao();
  }

  const pronto = Promise.resolve().then(iniciar);
  raiz.estacao = Object.freeze({
    pronto,
    carregarBiblioteca,
    escolherPasta,
    iniciarMusicaDaInicializacao,
    reproduzir,
    pausar,
    alternarReproducao,
    proxima,
    anterior,
    obterEstado: () => ({
      musicaAtual: estado.faixasPorId.get(estado.musicaAtualId) ?? null,
      tocando: !elementos.audio.paused && !elementos.audio.ended,
      quantidade: estado.biblioteca.length,
      fila: [...estado.fila],
      aleatorio: estado.aleatorio,
      repeticao: estado.repeticao,
      silenciada: elementos.audio.muted,
      posicao: elementos.audio.currentTime || 0,
      duracao: obterDuracaoEfetiva(),
      carregando: estado.carregandoAudio,
      ajustandoProgresso: estado.ajustandoProgresso,
      musicaInicializacao: {
        avaliada: estado.musicaInicializacao.avaliada,
        ativa: estado.musicaInicializacao.ativa,
        aguardandoGesto: estado.musicaInicializacao.aguardandoGesto,
        iniciouReproducao: estado.musicaInicializacao.iniciouReproducao,
        reproducaoSolicitada: estado.musicaInicializacao.reproducaoSolicitada,
      },
    }),
    persistirSessao,
  });
})();
