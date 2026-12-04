/* Sessão musical, barramentos e ciclo de vida do áudio do Éden. */
(function prepararSistemaSonoro(escopoAplicacao) {
  "use strict";

  const telaInicializacao = document.querySelector("#tela-inicializacao");
  const ConstrutorContextoAudio =
    escopoAplicacao.AudioContext || escopoAplicacao.webkitAudioContext;
  const prefereMovimentoReduzido = escopoAplicacao.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );

  const configuracaoAudio = Object.freeze({
    volumeMestre: .78,
    volumeInterface: .25,
    volumeAmbiente: 1,
    volumeMusica: .92,
  });

  /*
   * A música atravessa quatro planos sonoros sem trocar de faixa ou player.
   * Os ganhos abaixo multiplicam o volume escolhido pelo usuário; portanto,
   * 15% continua terminando em 15%, e 70% continua terminando em 70%.
   *
   * Os tempos da música são independentes da disponibilidade da serial.
   * O acabamento acompanha a saída visual de inicializacao.js.
   */
  const configuracaoMusicaInicializacao = Object.freeze({
    frequenciaCorpo: 180,
    frequenciaPresenca: 2400,
    amostrasCurva: 72,
    entradaSegundos: 0.72,
    sincronizacaoSegundos: 0.62,
    revelacaoSegundos: 0.9,
    acabamentoSegundos: 1.32,
    movimentoReduzido: Object.freeze({
      entradaSegundos: 0.28,
      sincronizacaoSegundos: 0.12,
      revelacaoSegundos: 0.24,
      acabamentoSegundos: 0.24,
    }),
    planos: Object.freeze({
      distante: Object.freeze({
        frequencia: 1050,
        ganho: 0.32,
        corpo: -1.2,
        presenca: -3.2,
        q: 0.62,
      }),
      sincronizando: Object.freeze({
        frequencia: 1650,
        ganho: 0.36,
        corpo: -0.8,
        presenca: -2.25,
        q: 0.64,
      }),
      conectado: Object.freeze({
        frequencia: 5200,
        ganho: 0.54,
        corpo: -0.2,
        presenca: -0.55,
        q: 0.68,
      }),
      erro: Object.freeze({
        frequencia: 820,
        ganho: 0.27,
        corpo: -1.5,
        presenca: -3.8,
        q: 0.58,
      }),
    }),
  });

  const estadoAudioUsuario = {
    somGeralAtivo: true,
    efeitosAtivos: true,
    volumeEfeitos: .32,
    ambienteAtivo: true,
    volumeAmbiente: .16,
    musicaAtiva: true,
    volumeMusica: 0.72,
    duckingAtivo: true,
    nivelDucking: 0.8,
    retornoDuckingMs: 380,
    silencioAcessibilidade: false,
  };

  let somAtivado = true;
  let contextoAudio = null;
  let nosAudio = {};
  let sistemaIniciado = false;
  let sistemaEncerrado = false;
  let introducaoEncerrada = Boolean(
    telaInicializacao?.hidden || document.body.classList.contains("painel-visivel"),
  );
  let estadoInicializacao = telaInicializacao?.dataset.estado || "iniciando";
  let temporizadorSuspensao = null;
  let desbloqueioRegistrado = false;
  let geracaoOperacao = 0;
  let ultimoErro = "";
  let erroJaInformado = false;
  let musicaEmReproducao = false;
  let tratamentoMusicaInicializacaoAtivo = false;
  let faseTratamentoMusicaInicializacao = "normal";
  let temporizadorBypassMusicaInicializacao = null;
  let geracaoTratamentoMusicaInicializacao = 0;
  let elementoMusicaPrincipal = null;
  let temporizadorDucking = null;
  let geracaoDucking = 0;
  let removerAssinaturaAudio = null;
  let removerAssinaturaAcessibilidade = null;
  let fontesMusicaPorElemento = new WeakMap();
  let promessasConexaoPorElemento = new WeakMap();
  const elementosMusicaConectados = new Set();

  function informarErro(erro, contexto) {
    ultimoErro = `${contexto}: ${erro?.message || String(erro)}`;
    if (!erroJaInformado) {
      console.warn("[Éden] O sistema de som encontrou um problema.", erro);
      erroJaInformado = true;
    }
    atualizarControlesSom();
  }

  function limitarVolume(valor, padrao = 1) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) return padrao;
    return Math.min(1, Math.max(0, numero));
  }

  function obterConfiguracoesCentrais() {
    return escopoAplicacao.HortaInteligente?.configuracoes || null;
  }

  const paisagem = () => escopoAplicacao.HortaInteligente.paisagemSonora;

  function areaSonoraAtual() {
    return paisagem().escolherArea({
      pagina: document.body.dataset.paginaAtiva,
      ambiente: document.body.classList.contains("modo-ambiente-ativo"),
      inspecao: Boolean(document.body.dataset.experiencia),
    });
  }

  let ambienteOriginIniciado = false;
  let salaMusicalDaOriginPronta = false;
  let preparandoChegadaMusical = false;
  const duracaoChegadaMusical = 3.2;
  const curvaChegadaMusical = Float32Array.from({ length: 64 }, (_, i) => {
    const t = i / 63;
    return t ** 3 * (t * (6 * t - 15) + 10);
  });

  function atualizarSalaMusical(area) {
    const sala = escopoAplicacao.HortaInteligente.ambienteMusical;
    nosAudio.salaMusical?.ajustar(sala.perfilDaSala({
      ativa: (introducaoEncerrada || salaMusicalDaOriginPronta)
        && obterConfiguracoesCentrais()?.obter("audio.musica.ambientacao", true),
      area,
      contemplativo: document.body.dataset.ambienteContemplativo !== undefined,
    }));
  }

  function aoMudarContemplacao() {
    if (nosAudio.salaMusical) atualizarSalaMusical(areaSonoraAtual());
  }

  function atualizarAmbientacaoMusical() {
    if (!nosAudio.paisagem) return;
    const area = areaSonoraAtual();
    atualizarSalaMusical(area);
    nosAudio.paisagem.ajustar({
      horario: document.body.dataset.horarioEstufa,
      perspectiva: area,
      ambienteLigado: estadoAudioUsuario.ambienteAtivo,
      efeitosLigados: introducaoEncerrada && estadoAudioUsuario.efeitosAtivos && estadoAudioUsuario.volumeEfeitos > 0,
      musica: musicaEmReproducao && !elementoMusicaPrincipal?.muted && estadoAudioUsuario.musicaAtiva
        && estadoAudioUsuario.volumeMusica > 0,
      volume: estadoAudioUsuario.volumeAmbiente,
      ativo: (introducaoEncerrada || ambienteOriginIniciado) && somAtivado && contextoAudio?.state === "running" && !document.hidden,
      fadeDeEntrada: ambienteOriginIniciado && !introducaoEncerrada ? 4 : undefined,
      chegadaMusical: preparandoChegadaMusical ? { duracao: duracaoChegadaMusical, curva: curvaChegadaMusical } : undefined,
    });
  }

  function textoDoControle(controle, ligado) {
    const estaNaIntroducao = controle.classList.contains("botao-som-inicializacao");
    if (estaNaIntroducao) return ligado ? "SOM LIGADO" : "SOM DESLIGADO";
    return ligado ? "Som ligado" : "Som desligado";
  }

  function atualizarControlesSom() {
    document.querySelectorAll("[data-controle-som]").forEach((controle) => {
      const texto = controle.querySelector("[data-texto-som]");

      if (!ConstrutorContextoAudio) {
        controle.disabled = true;
        controle.setAttribute("aria-pressed", "false");
        controle.setAttribute("aria-label", "Som indisponível neste dispositivo");
        controle.title = "Som indisponível neste dispositivo";
        controle.dataset.situacaoSom = "indisponivel";
        if (texto) texto.textContent = textoDoControle(controle, false);
        return;
      }

      controle.disabled = false;
      const aguardandoAtivacao = somAtivado && contextoAudio?.state !== "running";
      controle.setAttribute("aria-pressed", String(somAtivado));
      controle.setAttribute(
        "aria-label",
        aguardandoAtivacao
          ? "Som ligado, aguardando ativação"
          : somAtivado ? "Som do aplicativo ligado" : "Som do aplicativo desligado",
      );
      controle.title = aguardandoAtivacao
        ? "Ativar saída de som"
        : somAtivado ? "Desativar todos os sons" : "Ativar todos os sons";
      controle.dataset.situacaoSom = !somAtivado
        ? "desativado"
        : contextoAudio?.state === "running" ? "ativo" : "aguardando-interacao";
      if (texto) texto.textContent = textoDoControle(controle, somAtivado);
    });
  }

  function animarParametro(parametro, valorFinal, duracao = 0.12) {
    if (!contextoAudio || !parametro) return;
    const agora = contextoAudio.currentTime;

    if (typeof parametro.cancelAndHoldAtTime === "function") {
      parametro.cancelAndHoldAtTime(agora);
    } else {
      const valorAtual = parametro.value;
      parametro.cancelScheduledValues(agora);
      parametro.setValueAtTime(valorAtual, agora);
    }

    if (duracao <= 0) {
      parametro.setValueAtTime(valorFinal, agora);
    } else {
      parametro.linearRampToValueAtTime(valorFinal, agora + duracao);
    }
  }

  function atualizarGanhosDasCategorias(duracao = 0.16) {
    if (!contextoAudio) return;

    animarParametro(
      nosAudio.efeitos?.gain,
      estadoAudioUsuario.efeitosAtivos ? estadoAudioUsuario.volumeEfeitos : 0,
      duracao,
    );
    animarParametro(
      nosAudio.musica?.gain,
      estadoAudioUsuario.musicaAtiva
        ? estadoAudioUsuario.volumeMusica * configuracaoAudio.volumeMusica
        : 0,
      duracao,
    );
    if (!estadoAudioUsuario.duckingAtivo && nosAudio.duckingMusica) {
      geracaoDucking += 1;
      if (temporizadorDucking !== null) {
        escopoAplicacao.clearTimeout(temporizadorDucking);
        temporizadorDucking = null;
      }
      animarParametro(nosAudio.duckingMusica.gain, 1, duracao);
    }

    atualizarAmbientacaoMusical();
  }

  function obterTempoMusicaInicializacao(nomeTempo) {
    if (prefereMovimentoReduzido.matches) {
      return configuracaoMusicaInicializacao.movimentoReduzido[nomeTempo];
    }
    return configuracaoMusicaInicializacao[nomeTempo];
  }

  function calcularProgressoCurvaMusica(progresso, perfil) {
    const t = Math.min(1, Math.max(0, progresso));
    const suave = t * t * t * (t * ((t * 6) - 15) + 10);
    if (perfil === "antecipacao") return Math.pow(suave, 1.22);
    if (perfil === "revelacao") return Math.pow(suave, 0.9);
    return suave;
  }

  function manterValorAtualDoParametro(parametro, agora) {
    const valorAtual = parametro.value;
    if (typeof parametro.cancelAndHoldAtTime === "function") {
      parametro.cancelAndHoldAtTime(agora);
      return parametro.value;
    }
    parametro.cancelScheduledValues(agora);
    parametro.setValueAtTime(valorAtual, agora);
    return valorAtual;
  }

  /*
   * `setValueCurveAtTime` deixa todas as etapas contínuas mesmo quando um novo
   * estado chega no meio da automação. Frequências percorrem escala geométrica;
   * ganhos de equalização percorrem dB; o fade inicial usa amplitude para não
   * concentrar toda a audibilidade nos últimos milissegundos.
   */
  function animarParametroComCurva(
    parametro,
    valorFinal,
    duracao,
    { perfil = "suave", escala = "linear", agora = contextoAudio?.currentTime } = {},
  ) {
    if (!contextoAudio || !parametro || !Number.isFinite(agora)) return;
    const valorInicial = manterValorAtualDoParametro(parametro, agora);
    if (duracao <= 0 || Math.abs(valorFinal - valorInicial) < 0.00001) {
      parametro.setValueAtTime(valorFinal, agora);
      return;
    }

    const quantidade = configuracaoMusicaInicializacao.amostrasCurva;
    const curva = new Float32Array(quantidade);
    const inicioSeguro = Math.max(0.0001, valorInicial);
    const finalSeguro = Math.max(0.0001, valorFinal);
    for (let indice = 0; indice < quantidade; indice += 1) {
      const t = indice / (quantidade - 1);
      const progresso = calcularProgressoCurvaMusica(t, perfil);
      curva[indice] = escala === "geometrica"
        ? inicioSeguro * Math.pow(finalSeguro / inicioSeguro, progresso)
        : valorInicial + ((valorFinal - valorInicial) * progresso);
    }
    parametro.setValueCurveAtTime(curva, agora, duracao);
  }

  function obterPlanoMusicaInicializacao(estado = estadoInicializacao) {
    if (estado === "sincronizando") {
      return ["sincronizando", configuracaoMusicaInicializacao.planos.sincronizando];
    }
    if (estado === "conectado") {
      return ["conectado", configuracaoMusicaInicializacao.planos.conectado];
    }
    if (estado === "erro") {
      return ["erro", configuracaoMusicaInicializacao.planos.erro];
    }
    return ["distante", configuracaoMusicaInicializacao.planos.distante];
  }

  function prepararNosDoTratamento(plano, ganho = 0) {
    if (!contextoAudio) return;
    const agora = contextoAudio.currentTime;
    nosAudio.filtroMusicaInicializacao.type = "lowpass";
    nosAudio.corpoMusicaInicializacao.type = "lowshelf";
    nosAudio.presencaMusicaInicializacao.type = "highshelf";
    animarParametro(nosAudio.filtroMusicaInicializacao.frequency, plano.frequencia, 0);
    animarParametro(nosAudio.filtroMusicaInicializacao.Q, plano.q, 0);
    animarParametro(nosAudio.corpoMusicaInicializacao.gain, plano.corpo, 0);
    animarParametro(nosAudio.presencaMusicaInicializacao.gain, plano.presenca, 0);
    nosAudio.ganhoMusicaInicializacao.gain.cancelScheduledValues(agora);
    nosAudio.ganhoMusicaInicializacao.gain.setValueAtTime(ganho, agora);
  }

  function transicionarParaPlanoMusica(
    nomePlano,
    plano,
    { duracao, perfil = "suave", entrada = false } = {},
  ) {
    if (!contextoAudio || !tratamentoMusicaInicializacaoAtivo) return false;
    const agora = contextoAudio.currentTime;
    nosAudio.filtroMusicaInicializacao.type = "lowpass";
    animarParametroComCurva(
      nosAudio.filtroMusicaInicializacao.frequency,
      plano.frequencia,
      duracao,
      { perfil, escala: "geometrica", agora },
    );
    animarParametroComCurva(
      nosAudio.filtroMusicaInicializacao.Q,
      plano.q,
      duracao,
      { perfil, agora },
    );
    animarParametroComCurva(
      nosAudio.corpoMusicaInicializacao.gain,
      plano.corpo,
      duracao,
      { perfil, agora },
    );
    animarParametroComCurva(
      nosAudio.presencaMusicaInicializacao.gain,
      plano.presenca,
      duracao,
      { perfil, agora },
    );
    animarParametroComCurva(
      nosAudio.ganhoMusicaInicializacao.gain,
      plano.ganho,
      duracao,
      { perfil, escala: entrada ? "linear" : "geometrica", agora },
    );
    faseTratamentoMusicaInicializacao = nomePlano;
    return true;
  }

  function iniciarEntradaMusicaInicializacao() {
    if (
      !tratamentoMusicaInicializacaoAtivo
      || faseTratamentoMusicaInicializacao !== "preparado"
    ) return false;
    const [nomePlano, plano] = obterPlanoMusicaInicializacao();
    return transicionarParaPlanoMusica(nomePlano, plano, {
      duracao: obterTempoMusicaInicializacao("entradaSegundos"),
      perfil: "suave",
      entrada: true,
    });
  }

  function acompanharEstadoMusicaInicializacao(novoEstado) {
    if (!tratamentoMusicaInicializacaoAtivo) return false;
    const [nomePlano, plano] = obterPlanoMusicaInicializacao(novoEstado);
    if (faseTratamentoMusicaInicializacao === "preparado") {
      prepararNosDoTratamento(plano, 0);
      return true;
    }
    if (faseTratamentoMusicaInicializacao === nomePlano) return true;

    const sincronizando = nomePlano === "sincronizando";
    const conectado = nomePlano === "conectado";
    return transicionarParaPlanoMusica(nomePlano, plano, {
      duracao: conectado
        ? obterTempoMusicaInicializacao("revelacaoSegundos")
        : sincronizando
          ? obterTempoMusicaInicializacao("sincronizacaoSegundos")
          : prefereMovimentoReduzido.matches ? 0.05 : 0.48,
      perfil: sincronizando ? "antecipacao" : conectado ? "revelacao" : "suave",
    });
  }

  function normalizarTratamentoMusicaInicializacao(contextoTratado, nosTratados) {
    if (contextoAudio !== contextoTratado || nosAudio !== nosTratados) return;
    const agora = contextoTratado.currentTime;
    const frequenciaAberta = contextoTratado.sampleRate / 2;
    const definir = (parametro, valor) => {
      parametro.cancelScheduledValues(agora);
      parametro.setValueAtTime(valor, agora);
    };
    definir(nosTratados.ganhoMusicaInicializacao.gain, 1);
    definir(nosTratados.corpoMusicaInicializacao.gain, 0);
    definir(nosTratados.presencaMusicaInicializacao.gain, 0);
    definir(nosTratados.filtroMusicaInicializacao.frequency, frequenciaAberta);
    definir(nosTratados.filtroMusicaInicializacao.Q, 0.0001);
    nosTratados.filtroMusicaInicializacao.type = "allpass";
    faseTratamentoMusicaInicializacao = "normal";
  }

  /**
   * Prepara, ainda em silêncio, o processamento temporário da mesma saída da
   * Estação. A entrada audível só começa no evento `playing`; carregamento lento
   * e tentativas alternativas nunca consomem o fade antes de a faixa existir.
   */
  function aplicarTratamentoMusicaInicializacao({ entrada = true } = {}) {
    if (introducaoEncerrada || sistemaEncerrado) return false;
    const contexto = criarGrafoAudio();
    if (
      !contexto
      || !nosAudio.filtroMusicaInicializacao
      || !nosAudio.corpoMusicaInicializacao
      || !nosAudio.presencaMusicaInicializacao
      || !nosAudio.ganhoMusicaInicializacao
    ) return false;

    geracaoTratamentoMusicaInicializacao += 1;
    if (temporizadorBypassMusicaInicializacao !== null) {
      escopoAplicacao.clearTimeout(temporizadorBypassMusicaInicializacao);
      temporizadorBypassMusicaInicializacao = null;
    }
    tratamentoMusicaInicializacaoAtivo = true;
    faseTratamentoMusicaInicializacao = "preparado";
    const [nomePlano, plano] = obterPlanoMusicaInicializacao();
    prepararNosDoTratamento(plano, entrada ? 0 : plano.ganho);
    if (!entrada) faseTratamentoMusicaInicializacao = nomePlano;
    return true;
  }

  function removerTratamentoMusicaInicializacao({ imediato = false } = {}) {
    const haviaTratamento = tratamentoMusicaInicializacaoAtivo
      || faseTratamentoMusicaInicializacao !== "normal";
    geracaoTratamentoMusicaInicializacao += 1;
    const geracaoAtual = geracaoTratamentoMusicaInicializacao;
    if (temporizadorBypassMusicaInicializacao !== null) {
      escopoAplicacao.clearTimeout(temporizadorBypassMusicaInicializacao);
      temporizadorBypassMusicaInicializacao = null;
    }
    tratamentoMusicaInicializacaoAtivo = false;
    if (!haviaTratamento) return false;
    if (
      !contextoAudio
      || !nosAudio.filtroMusicaInicializacao
      || !nosAudio.corpoMusicaInicializacao
      || !nosAudio.presencaMusicaInicializacao
      || !nosAudio.ganhoMusicaInicializacao
    ) {
      faseTratamentoMusicaInicializacao = "normal";
      return false;
    }

    const contextoTratado = contextoAudio;
    const nosTratados = nosAudio;
    const deveNormalizarImediatamente = imediato
      || contextoTratado.state !== "running"
      || !somAtivado;
    const duracao = deveNormalizarImediatamente
      ? 0
      : obterTempoMusicaInicializacao("acabamentoSegundos");
    const frequenciaAberta = contextoTratado.sampleRate / 2;
    faseTratamentoMusicaInicializacao = duracao > 0 ? "acabamento" : "normal";

    if (duracao > 0) {
      const agora = contextoTratado.currentTime;
      animarParametroComCurva(
        nosTratados.ganhoMusicaInicializacao.gain,
        1,
        duracao,
        { perfil: "revelacao", escala: "geometrica", agora },
      );
      animarParametroComCurva(
        nosTratados.corpoMusicaInicializacao.gain,
        0,
        duracao,
        { perfil: "revelacao", agora },
      );
      animarParametroComCurva(
        nosTratados.presencaMusicaInicializacao.gain,
        0,
        duracao,
        { perfil: "revelacao", agora },
      );
      animarParametroComCurva(
        nosTratados.filtroMusicaInicializacao.frequency,
        frequenciaAberta,
        duracao,
        { perfil: "revelacao", escala: "geometrica", agora },
      );
      animarParametroComCurva(
        nosTratados.filtroMusicaInicializacao.Q,
        0.707,
        duracao,
        { perfil: "revelacao", agora },
      );
    }

    const ativarBypass = () => {
      temporizadorBypassMusicaInicializacao = null;
      if (
        contextoAudio !== contextoTratado
        || nosAudio !== nosTratados
        || tratamentoMusicaInicializacaoAtivo
        || geracaoAtual !== geracaoTratamentoMusicaInicializacao
      ) return;
      normalizarTratamentoMusicaInicializacao(contextoTratado, nosTratados);
    };
    if (duracao <= 0) ativarBypass();
    else {
      temporizadorBypassMusicaInicializacao = escopoAplicacao.setTimeout(
        ativarBypass,
        (duracao * 1000) + 35,
      );
    }
    return true;
  }

  function criarGrafoAudio() {
    if (!ConstrutorContextoAudio || sistemaEncerrado) return null;
    if (contextoAudio?.state === "closed") {
      if (temporizadorBypassMusicaInicializacao !== null) {
        escopoAplicacao.clearTimeout(temporizadorBypassMusicaInicializacao);
        temporizadorBypassMusicaInicializacao = null;
      }
      encerrarCamadas();
      contextoAudio = null;
      nosAudio = {};
      tratamentoMusicaInicializacaoAtivo = false;
      faseTratamentoMusicaInicializacao = "normal";
    }
    if (contextoAudio) return contextoAudio;

    let contextoParcial = null;
    try {
      try {
        contextoParcial = new ConstrutorContextoAudio({ latencyHint: "interactive" });
      } catch (erroConfiguracao) {
        contextoParcial = new ConstrutorContextoAudio();
      }
      contextoAudio = contextoParcial;

      const agora = contextoAudio.currentTime;
      nosAudio.mestre = contextoAudio.createGain();
      nosAudio.interface = contextoAudio.createGain();
      nosAudio.hardware = contextoAudio.createGain();
      nosAudio.efeitos = contextoAudio.createGain();
      nosAudio.ambiente = contextoAudio.createGain();
      nosAudio.limitador = contextoAudio.createDynamicsCompressor();
      nosAudio.analisador = contextoAudio.createAnalyser();
      nosAudio.analisadorMusica = contextoAudio.createAnalyser();
      nosAudio.corpoMusicaInicializacao = contextoAudio.createBiquadFilter();
      nosAudio.filtroMusicaInicializacao = contextoAudio.createBiquadFilter();
      nosAudio.presencaMusicaInicializacao = contextoAudio.createBiquadFilter();
      nosAudio.ganhoMusicaInicializacao = contextoAudio.createGain();
      nosAudio.musica = contextoAudio.createGain();
      nosAudio.duckingMusica = contextoAudio.createGain();
      nosAudio.mestre.gain.setValueAtTime(0, agora);
      nosAudio.interface.gain.setValueAtTime(configuracaoAudio.volumeInterface, agora);
      nosAudio.efeitos.gain.setValueAtTime(
        estadoAudioUsuario.efeitosAtivos ? estadoAudioUsuario.volumeEfeitos : 0,
        agora,
      );
      nosAudio.ambiente.gain.setValueAtTime(0, agora);
      nosAudio.hardware.gain.setValueAtTime(0, agora);
      nosAudio.musica.gain.setValueAtTime(
        estadoAudioUsuario.musicaAtiva
          ? estadoAudioUsuario.volumeMusica * configuracaoAudio.volumeMusica
          : 0,
        agora,
      );
      nosAudio.duckingMusica.gain.setValueAtTime(1, agora);
      nosAudio.limitador.threshold.setValueAtTime(-2, agora);
      nosAudio.limitador.knee.setValueAtTime(1, agora);
      nosAudio.limitador.ratio.setValueAtTime(16, agora);
      nosAudio.limitador.attack.setValueAtTime(0.003, agora);
      nosAudio.limitador.release.setValueAtTime(0.12, agora);
      nosAudio.analisador.fftSize = 1024;
      nosAudio.analisador.smoothingTimeConstant = 0.22;
      nosAudio.analisadorMusica.fftSize = 1024;
      nosAudio.analisadorMusica.smoothingTimeConstant = 0.78;
      nosAudio.corpoMusicaInicializacao.type = "lowshelf";
      nosAudio.corpoMusicaInicializacao.frequency.setValueAtTime(
        configuracaoMusicaInicializacao.frequenciaCorpo,
        agora,
      );
      nosAudio.corpoMusicaInicializacao.gain.setValueAtTime(0, agora);
      nosAudio.filtroMusicaInicializacao.type = "allpass";
      nosAudio.filtroMusicaInicializacao.frequency.setValueAtTime(
        contextoAudio.sampleRate / 2,
        agora,
      );
      nosAudio.filtroMusicaInicializacao.Q.setValueAtTime(0.0001, agora);
      nosAudio.presencaMusicaInicializacao.type = "highshelf";
      nosAudio.presencaMusicaInicializacao.frequency.setValueAtTime(
        configuracaoMusicaInicializacao.frequenciaPresenca,
        agora,
      );
      nosAudio.presencaMusicaInicializacao.gain.setValueAtTime(0, agora);
      nosAudio.ganhoMusicaInicializacao.gain.setValueAtTime(1, agora);

      nosAudio.interface.connect(nosAudio.efeitos);
      nosAudio.efeitos.connect(nosAudio.mestre);
      nosAudio.ambiente.connect(nosAudio.mestre);
      nosAudio.hardware.connect(nosAudio.mestre);
      const sala = escopoAplicacao.HortaInteligente.ambienteMusical;
      try {
        nosAudio.biblioteca = paisagem().criarBiblioteca(contextoAudio, informarErro);
        nosAudio.paisagem = paisagem().criarPaisagem(contextoAudio, nosAudio, nosAudio.biblioteca, informarErro);
        if (ultimaLeituraSonora) nosAudio.paisagem.definirLeitura(ultimaLeituraSonora);
        if (estadoAudioUsuario.efeitosAtivos) nosAudio.paisagem.preparar();
        nosAudio.salaMusical = sala.criarMistura(
          contextoAudio, nosAudio.analisadorMusica, nosAudio.corpoMusicaInicializacao,
          nosAudio.biblioteca, paisagem().rampa,
        );
      } catch (erroAudio) {
        informarErro(erroAudio, "camadas acústicas");
      }
      if (!nosAudio.salaMusical) nosAudio.analisadorMusica.connect(nosAudio.corpoMusicaInicializacao);
      atualizarAmbientacaoMusical();
      nosAudio.corpoMusicaInicializacao.connect(nosAudio.filtroMusicaInicializacao);
      nosAudio.filtroMusicaInicializacao.connect(nosAudio.presencaMusicaInicializacao);
      nosAudio.presencaMusicaInicializacao.connect(nosAudio.ganhoMusicaInicializacao);
      nosAudio.ganhoMusicaInicializacao.connect(nosAudio.musica);
      nosAudio.musica.connect(nosAudio.duckingMusica);
      nosAudio.duckingMusica.connect(nosAudio.mestre);
      nosAudio.mestre.connect(nosAudio.limitador);
      nosAudio.limitador.connect(nosAudio.analisador);
      nosAudio.analisador.connect(contextoAudio.destination);

      contextoAudio.onstatechange = () => {
        atualizarControlesSom();
        atualizarAmbientacaoMusical();
      };
      return contextoAudio;
    } catch (erroAudio) {
      informarErro(erroAudio, "criação do grafo");
      if (contextoParcial?.state !== "closed") {
        contextoParcial.close().catch(() => {});
      }
      contextoAudio = null;
      nosAudio = {};
      return null;
    }
  }

  function removerDesbloqueioPorGesto() {
    if (!desbloqueioRegistrado) return;
    escopoAplicacao.removeEventListener("pointerdown", desbloquearPorGesto, true);
    escopoAplicacao.removeEventListener("keydown", desbloquearPorGesto, true);
    desbloqueioRegistrado = false;
  }

  function registrarDesbloqueioPorGesto() {
    if (desbloqueioRegistrado || sistemaEncerrado || !somAtivado) return;
    escopoAplicacao.addEventListener("pointerdown", desbloquearPorGesto, true);
    escopoAplicacao.addEventListener("keydown", desbloquearPorGesto, true);
    desbloqueioRegistrado = true;
  }

  function desbloquearPorGesto(evento) {
    if (evento.target instanceof Element && evento.target.closest("[data-controle-som]")) return;
    garantirContexto().catch(() => {});
  }

  async function garantirContexto() {
    if (!somAtivado || sistemaEncerrado || !ConstrutorContextoAudio) return null;
    const contexto = criarGrafoAudio();
    if (!contexto) return null;

    if (document.hidden) {
      atualizarControlesSom();
      return contexto;
    }

    try {
      if (["suspended", "interrupted"].includes(contexto.state)) {
        registrarDesbloqueioPorGesto();
        await contexto.resume();
      }
      if (contexto !== contextoAudio || !somAtivado || sistemaEncerrado) return null;

      if (contexto.state === "running") {
        removerDesbloqueioPorGesto();
        animarParametro(nosAudio.mestre.gain, configuracaoAudio.volumeMestre, 0.08);
        atualizarAmbientacaoMusical();
      } else {
        registrarDesbloqueioPorGesto();
      }
    } catch (erroAudio) {
      informarErro(erroAudio, "ativação do dispositivo de áudio");
      registrarDesbloqueioPorGesto();
    }

    atualizarControlesSom();
    return contexto.state === "running" ? contexto : null;
  }

  function solicitarDucking(duracaoMs = 640) {
    if (
      !contextoAudio
      || !nosAudio.duckingMusica
      || !estadoAudioUsuario.duckingAtivo
      || !estadoAudioUsuario.musicaAtiva
      || !musicaEmReproducao
    ) return;

    geracaoDucking += 1;
    const geracaoAtual = geracaoDucking;
    if (temporizadorDucking !== null) {
      escopoAplicacao.clearTimeout(temporizadorDucking);
    }

    animarParametro(
      nosAudio.duckingMusica.gain,
      estadoAudioUsuario.nivelDucking,
      0.045,
    );
    temporizadorDucking = escopoAplicacao.setTimeout(() => {
      temporizadorDucking = null;
      if (geracaoAtual !== geracaoDucking || !nosAudio.duckingMusica) return;
      animarParametro(
        nosAudio.duckingMusica.gain,
        1,
        estadoAudioUsuario.retornoDuckingMs / 1000,
      );
    }, Math.max(80, duracaoMs));
  }

  function tocarEfeito(familia, volume, valido) {
    if (!somAtivado || !estadoAudioUsuario.efeitosAtivos || estadoAudioUsuario.volumeEfeitos <= 0
      || sistemaEncerrado || document.hidden || !introducaoEncerrada) return false;
    const inicio = performance.now();
    const tocar = () => {
      if (performance.now() - inicio > 250) return;
      void nosAudio.paisagem?.tocar(familia, valido, volume).then(tocou => {
        if (tocou && familia === "alerta") solicitarDucking(260);
      });
    };
    if (contextoAudio?.state === "running") tocar();
    else garantirContexto().then(tocar).catch(() => {});
    return true;
  }

  const tocarNavegacao = () => tocarEfeito("navegacao");
  const tocarAberturaPainel = () => tocarEfeito("abrir");
  const tocarFechamentoPainel = () => tocarEfeito("fechar");
  const tocarConfirmacao = () => tocarEfeito("confirmar");
  const tocarAlertaSuave = () => tocarEfeito("alerta");

  function aoMudarEstadoInicializacao({ detail }) {
    if (introducaoEncerrada || !detail?.estado) return;
    estadoInicializacao = detail.estado;
    acompanharEstadoMusicaInicializacao(estadoInicializacao);
  }

  function encerrarAmbienteDaIntroducao() {
    if (introducaoEncerrada) return;
    introducaoEncerrada = true;
    removerTratamentoMusicaInicializacao();
    atualizarAmbientacaoMusical();
  }

  let ultimaLeituraSonora;
  function aoReceberLeitura({ detail }) {
    ultimaLeituraSonora = paisagem().leituraSonora(detail, document.body.dataset.origemTelemetria);
    nosAudio.paisagem?.definirLeitura(ultimaLeituraSonora, !escopoAplicacao.HortaInteligente?.notificacoes);
  }

  function aoEventoDaHorta({ detail = {} }) {
    if (!document.body.classList.contains("painel-visivel")) return;
    if (detail.tipo === "pagina" && detail.acao === "navegou") {
      if (detail.peloDock) tocarEfeito("vidro-toque");
      else tocarNavegacao();
    }
    else if (detail.tipo === "aba" && detail.acao === "ativou") tocarEfeito("vidro-toque");
    else if (detail.tipo === "monitoramento") tocarEfeito(detail.acao === "pausou" ? "vidro-desligar" : "vidro-ligar");
    else if (["detalhes", "configuracoes", "gaveta-musical"].includes(detail.tipo)) {
      if (detail.acao === "abriu") tocarEfeito("vidro-abrir");
      if (detail.acao === "fechou") tocarEfeito("vidro-fechar");
      if (detail.tipo === "gaveta-musical" && detail.acao === "selecionou") tocarEfeito("vidro-toque");
      if (detail.tipo === "gaveta-musical" && detail.acao === "editou") tocarEfeito("vidro-ligar");
    } else if (detail.tipo === "biblioteca" && detail.acao === "importou") tocarConfirmacao();
    else if (detail.tipo === "biblioteca" && detail.acao === "falhou") tocarAlertaSuave();
    else if (detail.tipo === "notificacao" && detail.acao === "limpou") tocarEfeito("notificacao-limpar");
    else if (detail.tipo === "mini-player") tocarEfeito(detail.acao === "expandiu" ? "vidro-abrir" : "vidro-fechar");
    else if (detail.tipo === "vidro") tocarEfeito(`vidro-${detail.acao}`);
    else if (detail.tipo === "montagem") tocarEfeito(`montagem-${detail.acao}`);
  }

  function aoMudarModoAmbiente({ detail }) {
    atualizarAmbientacaoMusical();
    if (detail?.peloDock) tocarEfeito("vidro-toque");
    else if (!detail?.porNavegacao) tocarNavegacao();
  }

  function aoMudarInspecao() {
    atualizarAmbientacaoMusical();
  }

  function encerrarCamadas() {
    nosAudio.paisagem?.encerrar();
    nosAudio.biblioteca?.encerrar();
    nosAudio.salaMusical?.encerrar();
  }

  async function aplicarAtivacaoEfetiva(ativo, tocarTeste = false) {
    if (sistemaEncerrado || !ConstrutorContextoAudio) return false;
    const novoEstado = Boolean(ativo);
    if (novoEstado === somAtivado && contextoAudio?.state === "running") {
      if (tocarTeste) tocarConfirmacao();
      atualizarControlesSom();
      return somAtivado;
    }

    somAtivado = novoEstado;
    geracaoOperacao += 1;
    const operacaoAtual = geracaoOperacao;

    if (!somAtivado) {
      atualizarAmbientacaoMusical();
      removerDesbloqueioPorGesto();
      if (temporizadorSuspensao !== null) {
        escopoAplicacao.clearTimeout(temporizadorSuspensao);
        temporizadorSuspensao = null;
      }
      if (contextoAudio && nosAudio.mestre) {
        animarParametro(nosAudio.mestre.gain, 0, 0.08);
        temporizadorSuspensao = escopoAplicacao.setTimeout(async () => {
          temporizadorSuspensao = null;
          if (somAtivado || operacaoAtual !== geracaoOperacao) return;
          try {
            if (contextoAudio?.state === "running") await contextoAudio.suspend();
          } catch (erroAudio) {
            informarErro(erroAudio, "suspensão do som");
          }
          atualizarControlesSom();
        }, 105);
      }
      atualizarControlesSom();
      return false;
    }

    if (temporizadorSuspensao !== null) {
      escopoAplicacao.clearTimeout(temporizadorSuspensao);
      temporizadorSuspensao = null;
    }
    const contexto = await garantirContexto();
    if (!contexto || operacaoAtual !== geracaoOperacao || !somAtivado) {
      atualizarControlesSom();
      return somAtivado;
    }

    atualizarAmbientacaoMusical();

    // A confirmação imediata permite verificar alto-falante e volume sem
    // aguardar uma mudança futura de sensor.
    if (tocarTeste) tocarConfirmacao();
    atualizarControlesSom();
    return true;
  }

  /*
   * Configurações mudam primeiro no estado central. O grafo apenas traduz o
   * snapshot recebido em ganhos; ele não possui uma segunda persistência. Isso
   * mantém introdução, dashboard e Estação sempre sincronizados.
   */
  function sincronizarConfiguracoesAudio(configuracoesAudio = null) {
    const configuracoes = obterConfiguracoesCentrais();
    const audio = configuracoesAudio || configuracoes?.obter("audio", {}) || {};
    const silenciarAcessibilidade = configuracoes?.obter(
      "acessibilidade.silenciarTudo",
      false,
    ) ?? false;

    estadoAudioUsuario.somGeralAtivo = typeof audio.somGeralAtivo === "boolean"
      ? audio.somGeralAtivo
      : estadoAudioUsuario.somGeralAtivo;
    estadoAudioUsuario.efeitosAtivos = typeof audio.efeitos?.ativo === "boolean"
      ? audio.efeitos.ativo
      : estadoAudioUsuario.efeitosAtivos;
    estadoAudioUsuario.volumeEfeitos = limitarVolume(
      audio.efeitos?.volume,
      estadoAudioUsuario.volumeEfeitos,
    );
    estadoAudioUsuario.ambienteAtivo = typeof audio.ambiente?.ativo === "boolean"
      ? audio.ambiente.ativo
      : estadoAudioUsuario.ambienteAtivo;
    estadoAudioUsuario.volumeAmbiente = limitarVolume(
      audio.ambiente?.volume,
      estadoAudioUsuario.volumeAmbiente,
    );
    estadoAudioUsuario.musicaAtiva = typeof audio.musica?.ativo === "boolean"
      ? audio.musica.ativo
      : estadoAudioUsuario.musicaAtiva;
    estadoAudioUsuario.volumeMusica = limitarVolume(
      audio.musica?.volume,
      estadoAudioUsuario.volumeMusica,
    );
    estadoAudioUsuario.duckingAtivo = typeof audio.ducking?.ativo === "boolean"
      ? audio.ducking.ativo
      : estadoAudioUsuario.duckingAtivo;
    estadoAudioUsuario.nivelDucking = limitarVolume(
      audio.ducking?.nivel,
      estadoAudioUsuario.nivelDucking,
    );
    estadoAudioUsuario.retornoDuckingMs = Math.min(
      3000,
      Math.max(80, Number(audio.ducking?.retornoMs) || estadoAudioUsuario.retornoDuckingMs),
    );
    estadoAudioUsuario.silencioAcessibilidade = Boolean(silenciarAcessibilidade);
    atualizarAmbientacaoMusical();

    const somEfetivamenteAtivo = estadoAudioUsuario.somGeralAtivo
      && !estadoAudioUsuario.silencioAcessibilidade;
    atualizarGanhosDasCategorias();
    if (somEfetivamenteAtivo !== somAtivado) {
      aplicarAtivacaoEfetiva(somEfetivamenteAtivo, false).catch((erroAudio) => {
        informarErro(erroAudio, "aplicação das configurações de áudio");
      });
    } else {
      atualizarControlesSom();
    }

    return obterEstado();
  }

  function alterarConfiguracaoAudio(caminho, valor, aplicarLocalmente) {
    const configuracoes = obterConfiguracoesCentrais();
    if (configuracoes) {
      configuracoes.alterar(caminho, valor);
      return;
    }

    aplicarLocalmente();
    sincronizarConfiguracoesAudio({
      somGeralAtivo: estadoAudioUsuario.somGeralAtivo,
      efeitos: {
        ativo: estadoAudioUsuario.efeitosAtivos,
        volume: estadoAudioUsuario.volumeEfeitos,
      },
      ambiente: {
        ativo: estadoAudioUsuario.ambienteAtivo,
        volume: estadoAudioUsuario.volumeAmbiente,
      },
      musica: {
        ativo: estadoAudioUsuario.musicaAtiva,
        volume: estadoAudioUsuario.volumeMusica,
      },
      ducking: {
        ativo: estadoAudioUsuario.duckingAtivo,
        nivel: estadoAudioUsuario.nivelDucking,
        retornoMs: estadoAudioUsuario.retornoDuckingMs,
      },
    });
  }

  function definirAtivo(ativo, registrarConfiguracao = true) {
    const novoEstado = Boolean(ativo);
    if (registrarConfiguracao) {
      const configuracoes = obterConfiguracoesCentrais();
      if (
        novoEstado
        && configuracoes?.obter("acessibilidade.silenciarTudo", false)
      ) {
        configuracoes.alterarLote({
          "audio.somGeralAtivo": true,
          "acessibilidade.silenciarTudo": false,
        });
      } else {
        alterarConfiguracaoAudio("audio.somGeralAtivo", novoEstado, () => {
          estadoAudioUsuario.somGeralAtivo = novoEstado;
        });
      }
    } else {
      estadoAudioUsuario.somGeralAtivo = novoEstado;
    }

    return aplicarAtivacaoEfetiva(
      novoEstado && !estadoAudioUsuario.silencioAcessibilidade,
      novoEstado,
    );
  }

  function definirEfeitosAtivos(ativo) {
    alterarConfiguracaoAudio("audio.efeitos.ativo", Boolean(ativo), () => {
      estadoAudioUsuario.efeitosAtivos = Boolean(ativo);
    });
    return Boolean(ativo);
  }

  function definirVolumeEfeitos(volume) {
    const valor = limitarVolume(volume, estadoAudioUsuario.volumeEfeitos);
    alterarConfiguracaoAudio("audio.efeitos.volume", valor, () => {
      estadoAudioUsuario.volumeEfeitos = valor;
    });
    return valor;
  }

  function definirAmbienteAtivo(ativo) {
    alterarConfiguracaoAudio("audio.ambiente.ativo", Boolean(ativo), () => {
      estadoAudioUsuario.ambienteAtivo = Boolean(ativo);
    });
    return Boolean(ativo);
  }

  function definirVolumeAmbiente(volume) {
    const valor = limitarVolume(volume, estadoAudioUsuario.volumeAmbiente);
    alterarConfiguracaoAudio("audio.ambiente.volume", valor, () => {
      estadoAudioUsuario.volumeAmbiente = valor;
    });
    return valor;
  }

  function definirMusicaAtiva(ativo) {
    alterarConfiguracaoAudio("audio.musica.ativo", Boolean(ativo), () => {
      estadoAudioUsuario.musicaAtiva = Boolean(ativo);
    });
    return Boolean(ativo);
  }

  function definirVolumeMusica(volume) {
    const valor = limitarVolume(volume, estadoAudioUsuario.volumeMusica);
    alterarConfiguracaoAudio("audio.musica.volume", valor, () => {
      estadoAudioUsuario.volumeMusica = valor;
    });
    return valor;
  }

  function informarEstadoMusica(estado) {
    const novoEstado = typeof estado === "boolean"
      ? estado
      : Boolean(estado?.tocando ?? estado?.reproduzindo);
    musicaEmReproducao = novoEstado;

    if (musicaEmReproducao && somAtivado && !document.hidden && contextoAudio?.state !== "running") {
      garantirContexto().catch((erroAudio) => informarErro(erroAudio, "início da reprodução musical"));
    }

    if (!musicaEmReproducao && nosAudio.duckingMusica) {
      geracaoDucking += 1;
      if (temporizadorDucking !== null) {
        escopoAplicacao.clearTimeout(temporizadorDucking);
        temporizadorDucking = null;
      }
      animarParametro(nosAudio.duckingMusica.gain, 1, 0.12);
    }

    atualizarGanhosDasCategorias();
    return musicaEmReproducao;
  }

  function algumElementoMusicaTocando() {
    return [...elementosMusicaConectados].some((elemento) => (
      !elemento.paused && !elemento.ended && elemento.readyState > 0
    ));
  }

  /*
   * Cada HTMLAudioElement pode originar somente um MediaElementAudioSourceNode.
   * O WeakMap torna chamadas repetidas idempotentes e o analisador exclusivo
   * deixa o visualizador reagir apenas à música, nunca aos SFX do software.
   */
  async function conectarElementoMusica(elementoAudio) {
    const ElementoMidia = escopoAplicacao.HTMLMediaElement;
    if (!ElementoMidia || !(elementoAudio instanceof ElementoMidia)) {
      throw new TypeError("conectarElementoMusica requer um elemento <audio> válido.");
    }

    const registroExistente = fontesMusicaPorElemento.get(elementoAudio);
    if (registroExistente) {
      if (!registroExistente.conectado) {
        registroExistente.fonte.connect(nosAudio.analisadorMusica);
        registroExistente.eventos.forEach((nomeEvento) => {
          elementoAudio.addEventListener(
            nomeEvento,
            registroExistente.reconciliarReproducao,
          );
        });
        registroExistente.conectado = true;
        elementosMusicaConectados.add(elementoAudio);
      }
      elementoMusicaPrincipal = elementoAudio;
      return nosAudio.analisadorMusica;
    }

    const conexaoPendente = promessasConexaoPorElemento.get(elementoAudio);
    if (conexaoPendente) return conexaoPendente;

    // A promessa entra no WeakMap antes do primeiro await. Assim chamadas vindas
    // simultaneamente da inicialização e do botão Play compartilham uma só fonte.
    const promessaConexao = (async () => {
      const contexto = criarGrafoAudio();
      if (!contexto || !nosAudio.analisadorMusica) return null;
      if (somAtivado && !document.hidden) {
        await garantirContexto();
      } else if (!somAtivado && contexto.state === "running") {
        // O player pode ser conectado depois que a preferência mestre já foi
        // carregada. Nesse caso o contexto recém-criado também deve nascer em
        // repouso, não apenas com ganho zero.
        try { await contexto.suspend(); } catch { /* janela em encerramento */ }
        if (somAtivado && !document.hidden) await garantirContexto();
      }
      if (sistemaEncerrado || contexto !== contextoAudio || !nosAudio.analisadorMusica) return null;

      const registroCriadoEnquantoAguardava = fontesMusicaPorElemento.get(elementoAudio);
      if (registroCriadoEnquantoAguardava) return nosAudio.analisadorMusica;

      try {
        const fonte = contexto.createMediaElementSource(elementoAudio);
        fonte.connect(nosAudio.analisadorMusica);
        const reconciliarReproducao = (evento) => {
          informarEstadoMusica(algumElementoMusicaTocando());
          if (evento?.type === "playing" && elementoAudio === elementoMusicaPrincipal) {
            iniciarEntradaMusicaInicializacao();
          }
        };
        const eventos = ["play", "playing", "pause", "ended", "emptied"];
        eventos.forEach((nomeEvento) => {
          elementoAudio.addEventListener(nomeEvento, reconciliarReproducao);
        });

        fontesMusicaPorElemento.set(elementoAudio, {
          fonte,
          eventos,
          reconciliarReproducao,
          conectado: true,
        });
        elementosMusicaConectados.add(elementoAudio);
        elementoMusicaPrincipal = elementoAudio;
        reconciliarReproducao();
        return nosAudio.analisadorMusica;
      } catch (erroAudio) {
        informarErro(erroAudio, "conexão do player musical");
        return null;
      }
    })();

    promessasConexaoPorElemento.set(elementoAudio, promessaConexao);
    void promessaConexao.finally(() => {
      if (promessasConexaoPorElemento.get(elementoAudio) === promessaConexao) {
        promessasConexaoPorElemento.delete(elementoAudio);
      }
    }).catch(() => {});
    return promessaConexao;
  }

  function desconectarElementoMusica(elementoAudio) {
    const registro = fontesMusicaPorElemento.get(elementoAudio);
    if (!registro) return false;

    registro.eventos.forEach((nomeEvento) => {
      elementoAudio.removeEventListener(nomeEvento, registro.reconciliarReproducao);
    });
    try {
      registro.fonte.disconnect();
    } catch (erroDesconexao) {
      // O encerramento do AudioContext pode ter desconectado o nó primeiro.
    }
    registro.conectado = false;
    elementosMusicaConectados.delete(elementoAudio);
    if (elementoMusicaPrincipal === elementoAudio) elementoMusicaPrincipal = null;
    informarEstadoMusica(algumElementoMusicaTocando());
    return true;
  }

  function obterAnalisadorMusica() {
    criarGrafoAudio();
    return nosAudio.analisadorMusica || null;
  }

  function testarEfeito() {
    return tocarEfeito("vidro-toque");
  }

  function alternarSom() {
    return definirAtivo(!somAtivado);
  }

  function aoClicarControleSom(evento) {
    const controle = evento.target instanceof Element
      ? evento.target.closest("[data-controle-som]")
      : null;
    if (!controle) return;

    // Se o navegador aguardava um gesto, o primeiro clique deve desbloquear a
    // saída — nunca transformar “som ligado” em “desligado” por acidente.
    if (somAtivado && contextoAudio?.state !== "running") {
      aplicarAtivacaoEfetiva(true, true);
      return;
    }
    alternarSom();
  }

  async function suspenderEnquantoOculto() {
    geracaoOperacao += 1;
    atualizarAmbientacaoMusical();
    if (!contextoAudio || contextoAudio.state !== "running") return;

    // Um player deve continuar audível ao minimizar. Só o ambiente e vozes
    // temporárias param; a Estação interrompe separadamente seu visualizador.
    if (musicaEmReproducao && estadoAudioUsuario.musicaAtiva && somAtivado) {
      atualizarControlesSom();
      return;
    }

    try {
      animarParametro(nosAudio.mestre.gain, 0, 0.055);
      await new Promise((resolver) => escopoAplicacao.setTimeout(resolver, 70));
      if (document.hidden && contextoAudio?.state === "running") {
        await contextoAudio.suspend();
      }
    } catch (erroAudio) {
      informarErro(erroAudio, "suspensão em segundo plano");
    }
    atualizarControlesSom();
  }

  function aoMudarVisibilidade() {
    if (document.hidden) {
      suspenderEnquantoOculto();
      return;
    }

    if (!somAtivado || sistemaEncerrado) return;
    garantirContexto()
      .catch((erroAudio) => informarErro(erroAudio, "retomada da janela"));
  }

  function obterNivelSaida() {
    if (!nosAudio.analisador) return { pico: 0, rms: 0 };
    const amostras = new Float32Array(nosAudio.analisador.fftSize);
    nosAudio.analisador.getFloatTimeDomainData(amostras);
    let pico = 0;
    let somaQuadrados = 0;

    amostras.forEach((amostra) => {
      pico = Math.max(pico, Math.abs(amostra));
      somaQuadrados += amostra * amostra;
    });

    return {
      pico: Number(pico.toFixed(5)),
      rms: Number(Math.sqrt(somaQuadrados / amostras.length).toFixed(5)),
    };
  }

  function obterEstado() {
    return {
      somAtivado,
      somGeralAtivo: estadoAudioUsuario.somGeralAtivo,
      estadoContexto: contextoAudio?.state || (ConstrutorContextoAudio ? "nao-criado" : "indisponivel"),
      estadoInicializacao,
      introducaoEncerrada,
      ambienteAtivo: Boolean(nosAudio.paisagem?.obterEstado().ambienteAtivo),
      paisagem: nosAudio.paisagem?.obterEstado(),
      musicaEmReproducao,
      tratamentoMusicaInicializacao: {
        ativo: tratamentoMusicaInicializacaoAtivo,
        fase: faseTratamentoMusicaInicializacao,
        tipoFiltro: nosAudio.filtroMusicaInicializacao?.type ?? "inexistente",
        ganhoAtual: Number(
          (nosAudio.ganhoMusicaInicializacao?.gain.value ?? 1).toFixed(4),
        ),
        frequenciaAtual: Math.round(
          nosAudio.filtroMusicaInicializacao?.frequency.value ?? 0,
        ),
        corpoDb: Number(
          (nosAudio.corpoMusicaInicializacao?.gain.value ?? 0).toFixed(2),
        ),
        presencaDb: Number(
          (nosAudio.presencaMusicaInicializacao?.gain.value ?? 0).toFixed(2),
        ),
      },
      elementoMusicaConectado: Boolean(elementoMusicaPrincipal),
      ambientacaoMusical: nosAudio.salaMusical?.obterEstado() ?? { proporcao: 0, indisponivel: true },
      fontesAtivas: nosAudio.paisagem?.obterEstado().vozes ?? 0,
      nivelSaida: obterNivelSaida(),
      ultimoErro,
      volumes: {
        calibracao: { ...configuracaoAudio },
        efeitos: estadoAudioUsuario.volumeEfeitos,
        ambiente: estadoAudioUsuario.volumeAmbiente,
        musica: estadoAudioUsuario.volumeMusica,
      },
      categorias: {
        efeitosAtivos: estadoAudioUsuario.efeitosAtivos,
        ambienteAtivo: estadoAudioUsuario.ambienteAtivo,
        musicaAtiva: estadoAudioUsuario.musicaAtiva,
      },
      ducking: {
        ativo: estadoAudioUsuario.duckingAtivo,
        nivelConfigurado: estadoAudioUsuario.nivelDucking,
        ganhoAtual: Number((nosAudio.duckingMusica?.gain.value ?? 1).toFixed(4)),
      },
    };
  }

  function integrarConfiguracoesCentrais() {
    const configuracoes = obterConfiguracoesCentrais();
    if (!configuracoes) {
      document.addEventListener("configuracoesprontas", integrarConfiguracoesCentrais, {
        once: true,
      });
      return;
    }

    removerAssinaturaAudio?.();
    removerAssinaturaAcessibilidade?.();
    removerAssinaturaAudio = configuracoes.assinar("audio", (audio) => {
      sincronizarConfiguracoesAudio(audio);
    });
    removerAssinaturaAcessibilidade = configuracoes.assinar(
      "acessibilidade.silenciarTudo",
      () => sincronizarConfiguracoesAudio(),
    );
  }

  async function encerrarSistemaSonoro(evento) {
    if (evento?.persisted) {
      suspenderEnquantoOculto();
      return;
    }
    if (sistemaEncerrado) return;
    sistemaEncerrado = true;
    somAtivado = false;
    geracaoOperacao += 1;
    atualizarAmbientacaoMusical();
    removerDesbloqueioPorGesto();
    geracaoDucking += 1;
    if (temporizadorDucking !== null) {
      escopoAplicacao.clearTimeout(temporizadorDucking);
      temporizadorDucking = null;
    }
    if (temporizadorSuspensao !== null) {
      escopoAplicacao.clearTimeout(temporizadorSuspensao);
      temporizadorSuspensao = null;
    }

    document.removeEventListener("click", aoClicarControleSom);
    document.removeEventListener("configuracoesprontas", integrarConfiguracoesCentrais);
    removerAssinaturaAudio?.();
    removerAssinaturaAcessibilidade?.();
    removerAssinaturaAudio = null;
    removerAssinaturaAcessibilidade = null;
    telaInicializacao?.removeEventListener(
      "mudancaestadoinicializacao",
      aoMudarEstadoInicializacao,
    );
    telaInicializacao?.removeEventListener(
      "encerramentoinicializacao",
      encerrarAmbienteDaIntroducao,
    );
    document.removeEventListener("eventohorta", aoEventoDaHorta);
    document.removeEventListener("mudancapaginaaplicacao", atualizarAmbientacaoMusical);
    document.removeEventListener("mudancamodoambiente", aoMudarModoAmbiente);
    document.removeEventListener("mudancacontemplacaoambiente", aoMudarContemplacao);
    document.removeEventListener("mudancainspecao", aoMudarInspecao);
    document.removeEventListener("horariodaestufa", atualizarAmbientacaoMusical);
    document.removeEventListener("dadoshortaatualizados", aoReceberLeitura);
    document.removeEventListener("visibilitychange", aoMudarVisibilidade);
    escopoAplicacao.removeEventListener("focus", aoMudarVisibilidade);
    escopoAplicacao.removeEventListener("pagehide", encerrarSistemaSonoro);

    encerrarCamadas();

    elementosMusicaConectados.forEach((elemento) => {
      const registro = fontesMusicaPorElemento.get(elemento);
      registro?.eventos.forEach((nomeEvento) => {
        elemento.removeEventListener(nomeEvento, registro.reconciliarReproducao);
      });
      try {
        registro?.fonte.disconnect();
      } catch (erroDesconexao) {
        // O contexto pode ter sido encerrado antes da limpeza dos elementos.
      }
    });
    elementosMusicaConectados.clear();
    fontesMusicaPorElemento = new WeakMap();
    promessasConexaoPorElemento = new WeakMap();
    elementoMusicaPrincipal = null;
    musicaEmReproducao = false;
    tratamentoMusicaInicializacaoAtivo = false;
    faseTratamentoMusicaInicializacao = "normal";
    geracaoTratamentoMusicaInicializacao += 1;
    if (temporizadorBypassMusicaInicializacao !== null) {
      escopoAplicacao.clearTimeout(temporizadorBypassMusicaInicializacao);
      temporizadorBypassMusicaInicializacao = null;
    }

    if (contextoAudio) {
      const contextoParaFechar = contextoAudio;
      contextoParaFechar.onstatechange = null;
      try {
        if (contextoParaFechar.state !== "closed") await contextoParaFechar.close();
      } catch (erroAudio) {
        // O encerramento da BrowserWindow também libera o dispositivo.
      }
      contextoAudio = null;
      nosAudio = {};
    }
  }

  function iniciarSistemaSonoro() {
    if (sistemaIniciado || sistemaEncerrado) return;
    sistemaIniciado = true;
    integrarConfiguracoesCentrais();
    document.addEventListener("click", aoClicarControleSom);
    telaInicializacao?.addEventListener(
      "mudancaestadoinicializacao",
      aoMudarEstadoInicializacao,
    );
    telaInicializacao?.addEventListener(
      "encerramentoinicializacao",
      encerrarAmbienteDaIntroducao,
    );
    document.addEventListener("eventohorta", aoEventoDaHorta);
    document.addEventListener("mudancapaginaaplicacao", atualizarAmbientacaoMusical);
    document.addEventListener("mudancamodoambiente", aoMudarModoAmbiente);
    document.addEventListener("mudancacontemplacaoambiente", aoMudarContemplacao);
    document.addEventListener("mudancainspecao", aoMudarInspecao);
    document.addEventListener("horariodaestufa", atualizarAmbientacaoMusical);
    document.addEventListener("dadoshortaatualizados", aoReceberLeitura);
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    // O foco apenas solicita uma reconciliação; ele nunca é requisito para som.
    escopoAplicacao.addEventListener("focus", aoMudarVisibilidade);
    escopoAplicacao.addEventListener("pagehide", encerrarSistemaSonoro);

    const iniciarSaidaConfigurada = () => {
      if (sistemaEncerrado) return;
      sincronizarConfiguracoesAudio();
      atualizarControlesSom();
      if (!somAtivado) return;

      // Cria o contexto somente depois de carregar a preferência persistida;
      // assim, uma sessão silenciada nunca vaza um instante de som no boot.
      criarGrafoAudio();
      if (!document.hidden) {
        garantirContexto()
              .catch((erroAudio) => informarErro(erroAudio, "inicialização do som"));
      }
    };

    const configuracoes = obterConfiguracoesCentrais();
    if (configuracoes?.pronto) {
      configuracoes.pronto.then(iniciarSaidaConfigurada).catch((erroConfiguracoes) => {
        informarErro(erroConfiguracoes, "carregamento das configurações de som");
        iniciarSaidaConfigurada();
      });
    } else {
      iniciarSaidaConfigurada();
    }
  }

  const apiSons = Object.freeze({
    iniciar: iniciarSistemaSonoro,
    definirAtivo,
    ativar: () => definirAtivo(true),
    desativar: () => definirAtivo(false),
    alternar: alternarSom,
    obterEstado,
    tocarNavegacao,
    tocarAberturaPainel,
    tocarFechamentoPainel,
    tocarConfirmacao,
    tocarAlertaSuave,
    tocarNotificacao: (atencao, volume, valido) => tocarEfeito(
      atencao ? "notificacao-atencao" : "notificacao-info", volume, valido,
    ),
    testarEfeito,
    sincronizarConfiguracoesAudio,
    definirEfeitosAtivos,
    definirVolumeEfeitos,
    definirAmbienteAtivo,
    definirVolumeAmbiente,
    definirMusicaAtiva,
    definirVolumeMusica,
    iniciarAmbienteDaOrigin() {
      ambienteOriginIniciado = true;
      atualizarAmbientacaoMusical();
    },
    prepararSalaMusicalDaOrigin() {
      salaMusicalDaOriginPronta = true;
      atualizarSalaMusical(areaSonoraAtual());
    },
    prepararChegadaMusical() {
      const ganho = nosAudio.ganhoMusicaInicializacao?.gain;
      if (!ganho || !contextoAudio) return;
      preparandoChegadaMusical = true;
      const agora = contextoAudio.currentTime;
      ganho.cancelAndHoldAtTime(agora);
      ganho.setValueAtTime(0, agora);
    },
    concluirChegadaMusical(iniciou) {
      if (!preparandoChegadaMusical) return;
      preparandoChegadaMusical = false;
      const ganho = nosAudio.ganhoMusicaInicializacao?.gain;
      if (!ganho || !contextoAudio) return;
      const agora = contextoAudio.currentTime;
      ganho.cancelAndHoldAtTime(agora);
      if (iniciou) ganho.setValueCurveAtTime(curvaChegadaMusical, agora, duracaoChegadaMusical);
      else ganho.setValueAtTime(1, agora);
    },
    aplicarTratamentoMusicaInicializacao,
    removerTratamentoMusicaInicializacao,
    conectarElementoMusica,
    desconectarElementoMusica,
    informarEstadoMusica,
    obterAnalisadorMusica,
    encerrar: encerrarSistemaSonoro,
  });

  const hortaInteligente = escopoAplicacao.HortaInteligente ?? {};
  hortaInteligente.sons = apiSons;
  escopoAplicacao.HortaInteligente = hortaInteligente;
  iniciarSistemaSonoro();
})(window);
