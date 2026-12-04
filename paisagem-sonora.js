(function publicarPaisagemSonora(escopo) {
  "use strict";

  const pasta = "recursos/acustica/";
  const bases = Object.freeze({ dia: "dia.ogg", entardecer: "entardecer.ogg", noite: "noite.ogg" });
  const perspectivas = Object.freeze({
    santuario: [1, 14500], estacao: [.51, 11000], ambiente: [.7, 10500],
    dashboard: [.46, 6200], inspecao: [.36, 9200],
  });
  const efeitos = Object.freeze({
    toque: ["toque-1.wav", "toque-2.wav"],
    navegacao: ["navegacao.wav"],
    abrir: ["abrir.wav"],
    fechar: ["fechar.wav"],
    ligar: ["ligar.wav"],
    desligar: ["desligar.wav"],
    confirmar: ["confirmar.wav"],
    alerta: ["atencao.wav"],
    "vidro-toque": ["vidro-toque.wav"],
    "vidro-ligar": ["vidro-ligar.wav"],
    "vidro-desligar": ["vidro-desligar.wav"],
    "vidro-abrir": ["vidro-abrir.wav"],
    "vidro-fechar": ["vidro-fechar.wav"],
    "notificacao-info": ["notificacao-universfield-reverb.wav"],
    "notificacao-atencao": ["notificacao-universfield-reverb.wav"],
    "notificacao-limpar": ["notificacao-limpeza.wav"],
    "montagem-entrada": ["montagem-entrada.wav"],
    "montagem-selecao": ["toque-1.wav"],
    "montagem-peca": ["montagem-peca.wav"],
    "montagem-zoom": ["montagem-zoom.wav"],
    "montagem-vista": ["montagem-vista.wav"],
    "montagem-troca": ["montagem-troca.wav"],
    "montagem-retorno": ["montagem-retorno.wav"],
    "montagem-saida": ["montagem-saida.wav"],
  });
  const ganhosEfeitos = Object.freeze({
    alerta: .88,
    "notificacao-info": 1.25,
    "notificacao-atencao": 1.34,
    "notificacao-limpar": 1.25,
    "montagem-selecao": 1.55,
    "montagem-peca": 1.27,
    "montagem-zoom": 1.47,
    "montagem-vista": 1.17,
    "montagem-troca": 1.20,
    "montagem-retorno": 1.28,
  });
  const detalhes = Object.freeze({
    dia: ["ave-1.wav", "ave-2.wav", "folha-1.wav"],
    entardecer: ["folha-1.wav", "folha-2.wav", "fauna-entardecer.wav"],
    noite: ["folha-2.wav"],
  });

  function escolherArea({ pagina, ambiente, inspecao }) {
    return ambiente ? "ambiente" : inspecao ? "inspecao"
      : Object.hasOwn(perspectivas, pagina) ? pagina : "santuario";
  }

  function leituraSonora(leitura = {}, fonte) {
    const fase = leitura.santuario?.fase;
    const ativa = leitura.atual === true && (fonte === "arduino" || fonte === "simulador");
    return {
      fonte, ativa,
      reposicao: ativa && leitura.bomba === "Ligada" && ["REPONDO", "REPOSICAO"].includes(fase),
      protecao: ativa && fase === "PROTECAO",
    };
  }

  function criarBiblioteca(contexto, aoFalhar, carregar = fetch) {
    const cache = new Map();
    const abortar = new AbortController();
    async function buscar(arquivo) {
      try {
        const resposta = await carregar(pasta + arquivo, { signal: abortar.signal });
        if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
        return await contexto.decodeAudioData(await resposta.arrayBuffer());
      } catch (erro) {
        if (!abortar.signal.aborted) aoFalhar(erro, arquivo);
        return null;
      }
    }
    return {
      obter(arquivo) {
        if (!cache.has(arquivo)) cache.set(arquivo, buscar(arquivo));
        return cache.get(arquivo);
      },
      encerrar() { abortar.abort(); cache.clear(); },
    };
  }

  function rampa(contexto, parametro, valor, tempo, curva) {
    const agora = contexto.currentTime;
    const atual = parametro.value;
    if (typeof parametro.cancelAndHoldAtTime === "function") parametro.cancelAndHoldAtTime(agora);
    else {
      parametro.cancelScheduledValues(agora);
      parametro.setValueAtTime(atual, agora);
    }
    if (tempo <= 0) parametro.setValueAtTime(valor, agora);
    else if (!curva) parametro.linearRampToValueAtTime(valor, agora + tempo);
    else {
      for (const [indice, peso] of curva.entries()) {
        parametro.linearRampToValueAtTime(atual + (valor - atual) * peso, agora + tempo * (indice + 1) / curva.length);
      }
    }
  }

  function criarPaisagem(contexto, saidas, biblioteca, aoFalhar) {
    const { interface: saidaInterface, ambiente, hardware } = saidas;
    const filtro = contexto.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 14500;
    filtro.Q.value = .64;
    filtro.connect(ambiente);
    const campo = contexto.createGain();
    campo.gain.value = 1;
    campo.connect(filtro);
    const posicaoAgua = contexto.createStereoPanner();
    posicaoAgua.pan.value = .32;
    posicaoAgua.connect(hardware);

    const trilhas = new Map();
    const basesIndisponiveis = new Set();
    const vozes = new Set();
    const ultimoEfeito = new Map();
    const ultimosArquivos = new Map();
    let periodo, area, horaSons, leitura = leituraSonora(), agua, sessaoAgua = 0;
    let ambienteAtivo = false, efeitosAtivos = false, fechado = false;
    let volumes = {};
    let ciclo = 0;
    let geracaoFonte = 0;
    let geracaoMontagem = 0;
    let geracaoVidro = 0;
    let pedidos = 0;

    function escolherVariante(chave, conjunto) {
      const anterior = ultimosArquivos.get(chave);
      const elegiveis = conjunto.length > 1 ? conjunto.filter(item => item !== anterior) : conjunto;
      const arquivo = elegiveis[Math.floor(Math.random() * elegiveis.length)];
      ultimosArquivos.set(chave, arquivo);
      return arquivo;
    }

    function pararVoz(voz, segundos = .018) {
      if (voz.parando) return;
      voz.parando = true;
      rampa(contexto, voz.ganho.gain, 0, segundos);
      voz.fonte.stop(contexto.currentTime + segundos);
    }

    function criarVoz(buffer, destino, volume, pan, familia, loop = false) {
      const fonte = contexto.createBufferSource();
      const ganho = contexto.createGain();
      const panorama = contexto.createStereoPanner();
      const voz = { fonte, ganho, familia, parando: false };
      fonte.buffer = buffer;
      fonte.loop = loop;
      ganho.gain.value = loop ? 0 : volume;
      panorama.pan.value = pan;
      fonte.connect(ganho);
      ganho.connect(panorama);
      panorama.connect(destino);
      vozes.add(voz);
      fonte.onended = () => {
        vozes.delete(voz);
        fonte.disconnect();
        ganho.disconnect();
        panorama.disconnect();
      };
      fonte.start();
      if (loop) rampa(contexto, ganho.gain, volume, .22);
      return voz;
    }

    async function tocar(familia, valido = () => true, volume = 1) {
      if (fechado || !efeitosAtivos || !Object.hasOwn(efeitos, familia) || contexto.state !== "running") return false;
      const agora = contexto.currentTime;
      const montagem = familia.startsWith("montagem-");
      const vidro = familia.startsWith("vidro-");
      const intervalo = familia === "montagem-zoom" ? .34 : .11;
      if (agora - (ultimoEfeito.get(familia) ?? -1) < intervalo || pedidos >= 3) return false;
      ultimoEfeito.set(familia, agora);
      const geracao = ciclo;
      const gesto = montagem ? ++geracaoMontagem : 0;
      const contato = vidro ? ++geracaoVidro : 0;
      pedidos++;
      try {
        const buffer = await biblioteca.obter(escolherVariante(familia, efeitos[familia]));
        if (!buffer || fechado || ciclo !== geracao || !efeitosAtivos || !valido()
          || (montagem && gesto !== geracaoMontagem)
          || (vidro && contato !== geracaoVidro)
          || contexto.state !== "running" || contexto.currentTime - agora > .3) return false;
        const ativas = [...vozes].filter(voz => voz.familia === "interface" && !voz.parando);
        if (montagem || vidro) {
          for (const voz of vozes) {
            if (montagem && voz.familia === "montagem") pararVoz(voz, .045);
            if (vidro && voz.familia === "vidro") pararVoz(voz);
          }
        } else if (ativas.length >= 3) {
          if (familia !== "alerta" && familia !== "confirmar") return false;
          pararVoz(ativas[0]);
        }
        criarVoz(buffer, saidaInterface, (ganhosEfeitos[familia] ?? 1) * volume * (montagem ? 1.41 : 1), 0,
          vidro ? "vidro" : montagem ? "montagem" : "interface");
        return true;
      } finally {
        pedidos--;
      }
    }

    function pausarTrilha(trilha) {
      clearTimeout(trilha.retirar);
      trilha.retirar = undefined;
      trilha.ativa = false;
      trilha.audio.pause();
    }

    function mudarBase(proxima, segundos = 8) {
      if (proxima === periodo && (proxima === undefined || trilhas.get(proxima)?.ativa)) return;
      periodo = proxima;
      for (const [chave, trilha] of trilhas) {
        if (!trilha.ativa) continue;
        clearTimeout(trilha.retirar);
        rampa(contexto, trilha.ganho.gain, chave === proxima ? 1 : 0, segundos);
        if (chave !== proxima) {
          trilha.retirar = setTimeout(() => pausarTrilha(trilha), segundos * 1000 + 80);
        }
      }
      if (!proxima || basesIndisponiveis.has(proxima)) return;
      let trilha = trilhas.get(proxima);
      if (trilha?.ativa) return;
      if (!trilha) trilha = criarTrilha(proxima);
      trilha.ativa = true;
      const pedido = Symbol();
      trilha.pedido = pedido;
      void trilha.audio.play().then(() => {
        if (!fechado && trilha.ativa && periodo === proxima && trilha.pedido === pedido) {
          rampa(contexto, trilha.ganho.gain, 1, segundos);
        }
      }, erro => {
        if (fechado || !trilha.ativa || trilha.pedido !== pedido) return;
        if (erro.name !== "NotAllowedError" && erro.name !== "AbortError") {
          basesIndisponiveis.add(proxima);
          aoFalhar(erro, bases[proxima]);
        }
        pausarTrilha(trilha);
      });
    }

    function criarTrilha(chave) {
      // Leitos locais independentes da fila e do elemento da Estação.
      // Cada horário reutiliza seu elemento e fonte, inclusive após fades.
      const audio = new Audio();
      audio.loop = true;
      audio.preload = "auto";
      const fonte = contexto.createMediaElementSource(audio);
      const ganho = contexto.createGain();
      ganho.gain.value = 0;
      fonte.connect(ganho);
      ganho.connect(campo);
      const falhou = () => {
        if (fechado || basesIndisponiveis.has(chave)) return;
        basesIndisponiveis.add(chave);
        aoFalhar(audio.error, bases[chave]);
        pausarTrilha(trilha);
      };
      const trilha = { audio, fonte, ganho, ativa: false, retirar: undefined, falhou };
      trilhas.set(chave, trilha);
      audio.addEventListener("error", falhou);
      audio.src = pasta + bases[chave];
      return trilha;
    }

    function cancelarDetalhe() {
      clearTimeout(horaSons);
      horaSons = undefined;
    }

    function agendarDetalhe(horario) {
      if (horaSons !== undefined || !detalhes[horario]) return;
      const espera = horario === "noite" ? 36000 : horario === "dia" ? 18000 : 27000;
      const agendado = setTimeout(async () => {
        const arquivo = escolherVariante(horario, detalhes[horario]);
        const buffer = await biblioteca.obter(arquivo);
        if (horaSons !== agendado) return;
        horaSons = undefined;
        if (fechado || !ambienteAtivo || periodo !== horario) return;
        if (buffer && contexto.state === "running") {
          const folha = arquivo.startsWith("folha");
          criarVoz(buffer, campo, folha ? .52 : .45, folha ? -.31 : .22, "detalhe");
        }
        agendarDetalhe(horario);
      }, espera + Math.random() * espera * .85);
      horaSons = agendado;
    }

    function pararAgua() {
      sessaoAgua++;
      if (agua) pararVoz(agua, .22);
      agua = null;
    }

    async function conciliarAgua() {
      if (!ambienteAtivo || !leitura.reposicao || fechado) {
        pararAgua();
        return;
      }
      if (agua) return;
      const pedido = ++sessaoAgua;
      const buffer = await biblioteca.obter("agua.ogg");
      if (pedido === sessaoAgua && buffer && !fechado && contexto.state === "running") {
        agua = criarVoz(buffer, posicaoAgua, .68, 0, "hardware", true);
      }
    }

    function definirLeitura(proxima, alertaProtecao = true) {
      const mesmaFonte = leitura.fonte === proxima.fonte;
      if (mesmaFonte && leitura.ativa === proxima.ativa && leitura.reposicao === proxima.reposicao
        && leitura.protecao === proxima.protecao) return;
      const entradaEmProtecao = mesmaFonte && leitura.ativa && proxima.protecao && !leitura.protecao;
      if (!mesmaFonte || !proxima.ativa) geracaoFonte++;
      if (!mesmaFonte) pararAgua();
      leitura = proxima;
      if (entradaEmProtecao && alertaProtecao) {
        const fonteAtual = geracaoFonte;
        void tocar("alerta", () => fonteAtual === geracaoFonte && leitura.protecao);
      }
      void conciliarAgua();
    }

    function ajustar({ horario, perspectiva, ambienteLigado, efeitosLigados, musica, volume, ativo, fadeDeEntrada = .47, chegadaMusical }) {
      if (fechado) return;
      const permitirAmbiente = ativo && ambienteLigado && volume > 0;
      const permitirEfeitos = ativo && efeitosLigados;
      if (efeitosAtivos !== permitirEfeitos) {
        ciclo++;
        efeitosAtivos = permitirEfeitos;
        if (!efeitosAtivos) for (const voz of vozes) {
          if (voz.familia === "interface" || voz.familia === "montagem" || voz.familia === "vidro") pararVoz(voz);
        }
      }
      const chave = Object.hasOwn(perspectivas, perspectiva) ? perspectiva : "santuario";
      if (area !== chave || volumes.musica !== musica || volumes.volume !== volume || ambienteAtivo !== permitirAmbiente) {
        const [ganho, corte] = perspectivas[chave];
        const transicao = permitirAmbiente && ambienteAtivo && musica && !volumes.musica ? chegadaMusical : undefined;
        const duracao = permitirAmbiente && !ambienteAtivo ? fadeDeEntrada : .47;
        rampa(contexto, ambiente.gain, permitirAmbiente ? ganho * volume * (musica ? .33 : 1) : 0, transicao?.duracao ?? duracao, transicao?.curva);
        rampa(contexto, hardware.gain, permitirAmbiente ? ganho * volume * (musica ? .48 : 1) : 0, transicao?.duracao ?? .36, transicao?.curva);
        rampa(contexto, filtro.frequency, corte, .55);
        rampa(contexto, posicaoAgua.pan, chave === "inspecao" ? .18 : .32, .55);
        area = chave;
        volumes = { musica, volume };
      }
      const antiga = ambienteAtivo;
      ambienteAtivo = permitirAmbiente;
      const proximo = permitirAmbiente && Object.hasOwn(bases, horario) ? horario : undefined;
      if (proximo !== periodo) {
        cancelarDetalhe();
        for (const voz of vozes) if (voz.familia === "detalhe") pararVoz(voz, .25);
      }
      mudarBase(proximo, !proximo ? .24 : antiga ? 8 : .7);
      if (proximo) agendarDetalhe(proximo);
      if (antiga !== permitirAmbiente) void conciliarAgua();
    }

    function encerrar() {
      fechado = true;
      cancelarDetalhe();
      pararAgua();
      for (const trilha of trilhas.values()) {
        pausarTrilha(trilha);
        trilha.audio.removeEventListener("error", trilha.falhou);
        trilha.audio.removeAttribute("src");
        trilha.audio.load();
        trilha.fonte.disconnect();
        trilha.ganho.disconnect();
      }
      trilhas.clear();
      for (const voz of vozes) pararVoz(voz);
      campo.disconnect();
      filtro.disconnect();
      posicaoAgua.disconnect();
    }

    return Object.freeze({
      ajustar, tocar, definirLeitura, encerrar,
      preparar: () => new Set(Object.values(efeitos).flat()).forEach(arquivo => void biblioteca.obter(arquivo)),
      obterEstado: () => ({
        periodo, area, transicoes: [...trilhas.values()].filter(trilha => trilha.ativa).length,
        vozes: vozes.size, agua: Boolean(agua),
        fonte: leitura.fonte, efeitosAtivos, ambienteAtivo,
      }),
    });
  }

  const api = Object.freeze({ criarBiblioteca, criarPaisagem, escolherArea, leituraSonora, rampa });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else (escopo.HortaInteligente ??= {}).paisagemSonora = api;
})(typeof window === "undefined" ? globalThis : window);
