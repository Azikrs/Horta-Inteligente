(function publicarAmbienteMusical(escopo) {
  "use strict";

  const direto = Object.freeze({ decibeis: 0, corte: null, wet: 0, posicao: 0 });
  const curvaSala = Array.from({ length: 16 }, (_, i) => {
    const t = (i + 1) / 16;
    return t * t * (3 - 2 * t);
  });
  const nivelReverbMontagem = .41;
  const transicaoContemplativa = 2.8;
  // Entrada e saída arredondadas, com velocidade estável no miolo do percurso.
  const curvaContemplativa = Array.from({ length: 24 }, (_, indice) => {
    const t = (indice + 1) / 24;
    const borda = .24;
    const distancia = Math.min(t, 1 - t);
    const u = distancia / borda;
    const percurso = u < 1 ? borda * u ** 3 * (1 - u / 2) : distancia - borda / 2;
    const peso = percurso / (1 - borda);
    return t > .5 ? 1 - peso : peso;
  });
  const contemplativo = Object.freeze({
    decibeis: -5.5, graves: 470, corte: 7550, presenca: 3.1, largura: .26, wet: .41, posicao: 0,
  });
  const perfis = Object.freeze({
    estacao: direto,
    santuario: Object.freeze({ decibeis: 1, corte: 3200, wet: .43, posicao: .24 }),
    dashboard: Object.freeze({ decibeis: .55, corte: 3800, wet: .35, posicao: .19 }),
    inspecao: Object.freeze({ decibeis: 1.2, corte: 2050, wet: .57, posicao: .34 }),
  });

  function perfilDaSala({ ativa, area, contemplativo: emContemplacao }) {
    if (!ativa) return direto;
    if (area === "ambiente" && emContemplacao) return contemplativo;
    return Object.hasOwn(perfis, area) ? perfis[area] : direto;
  }

  function criarPerspectivaDoCelular(contexto, entrada, saida, rampa) {
    const graves = contexto.createBiquadFilter();
    graves.type = "highpass";
    graves.frequency.value = 130;
    graves.Q.value = .707;
    const presenca = contexto.createBiquadFilter();
    presenca.type = "peaking";
    presenca.frequency.value = 1780;
    presenca.Q.value = .95;
    presenca.gain.value = 0;
    const agudos = contexto.createBiquadFilter();
    agudos.type = "lowpass";
    const nyquist = contexto.sampleRate / 2;
    agudos.frequency.value = Math.min(14000, nyquist);
    agudos.Q.value = .707;
    const abertura = contexto.createGain();
    const centro = contexto.createGain();
    centro.channelCount = 1;
    centro.channelCountMode = "explicit";
    centro.gain.value = 0;
    const fonte = contexto.createGain();
    const detalhe = contexto.createGain();
    detalhe.gain.value = 0;
    const nivel = contexto.createGain();
    nivel.gain.value = 0;
    entrada.connect(graves);
    graves.connect(presenca);
    presenca.connect(agudos);
    agudos.connect(abertura);
    agudos.connect(centro);
    // A soma da faixa estéreo com a cópia central preserva o centro e atenua as laterais.
    abertura.connect(fonte);
    centro.connect(fonte);
    fonte.connect(nivel);
    detalhe.connect(nivel);
    nivel.connect(saida);
    let reflexoes, retorno, tentouReflexoes;

    function ajustar(ativa, animar) {
      animar(nivel.gain, ativa ? 10 ** (contemplativo.decibeis / 20) : 0);
      animar(graves.frequency, ativa ? contemplativo.graves : 130);
      animar(agudos.frequency, Math.min(ativa ? contemplativo.corte : 14000, nyquist));
      animar(presenca.gain, ativa ? contemplativo.presenca : 0);
      const largura = ativa ? contemplativo.largura : 1;
      animar(abertura.gain, largura);
      animar(centro.gain, 1 - largura);
    }

    function ligarReflexoes(impulso) {
      if (!impulso || tentouReflexoes) return;
      tentouReflexoes = true;
      try {
        reflexoes = contexto.createConvolver();
        reflexoes.normalize = false;
        reflexoes.buffer = impulso;
        retorno = contexto.createBiquadFilter();
        retorno.type = "lowpass";
        retorno.frequency.value = Math.min(5100, nyquist);
        retorno.Q.value = .65;
        reflexoes.connect(retorno);
        retorno.connect(detalhe);
        fonte.connect(reflexoes);
        rampa(contexto, detalhe.gain, contemplativo.wet, .68);
      } catch {
        reflexoes?.disconnect();
        retorno?.disconnect();
        reflexoes = null;
        retorno = null;
      }
    }

    function encerrar() {
      entrada.disconnect(graves);
      for (const no of [graves, presenca, agudos, abertura, centro, fonte, detalhe, nivel, reflexoes, retorno]) no?.disconnect();
    }

    return { ajustar, ligarReflexoes, encerrar, temReflexoes: () => Boolean(reflexoes) };
  }

  function criarMistura(contexto, entrada, saida, biblioteca, rampa) {
    const filtro = contexto.createBiquadFilter();
    const graves = contexto.createBiquadFilter();
    const falante = contexto.createBiquadFilter();
    const limpo = contexto.createGain();
    const fonte = contexto.createGain();
    const seco = contexto.createGain();
    const posicao = contexto.createStereoPanner();
    const nyquist = contexto.sampleRate / 2;
    fonte.channelCount = 1;
    fonte.channelCountMode = "explicit";
    fonte.gain.value = 0;
    graves.type = "highpass";
    graves.frequency.value = 115;
    graves.Q.value = .65;
    falante.type = "lowpass";
    falante.frequency.value = 3100;
    falante.Q.value = .707;
    filtro.type = "lowpass";
    filtro.frequency.value = 2400;
    filtro.Q.value = .707;
    entrada.connect(limpo);
    limpo.connect(saida);
    entrada.connect(fonte);
    fonte.connect(graves);
    graves.connect(falante);
    falante.connect(filtro);
    filtro.connect(seco);
    seco.connect(posicao);
    posicao.connect(saida);

    let molhado, convolver, retorno, carregando, telefone, impulsoSala;
    let envioMontagem, reverbMontagem, eqMontagem, retornoMontagem, carregandoMontagem;
    let indisponivel = false;
    let perfil = direto;
    let proporcao = 0;
    let fechado = false;

    const animarSala = (parametro, valor) => rampa(contexto, parametro, valor, .48, curvaSala);

    function ajustarMolhado(animar = animarSala) {
      proporcao = molhado && perfil !== contemplativo ? perfil.wet : 0;
      animar(seco.gain, 1 - proporcao * .42);
      if (molhado) animar(molhado.gain, envioMontagem && perfil === perfis.inspecao ? 0 : proporcao);
    }

    async function carregarSala() {
      try {
        const impulso = await biblioteca.obter("estufa-reflexoes.wav");
        if (fechado) return;
        if (!impulso) {
          indisponivel = true;
          return;
        }
        impulsoSala = impulso;
        telefone?.ligarReflexoes(impulsoSala);
        convolver = contexto.createConvolver();
        convolver.normalize = false;
        convolver.buffer = impulso;
        retorno = contexto.createBiquadFilter();
        retorno.type = "lowpass";
        retorno.frequency.value = 3200;
        retorno.Q.value = .65;
        molhado = contexto.createGain();
        molhado.gain.value = 0;
        filtro.connect(molhado);
        molhado.connect(convolver);
        convolver.connect(retorno);
        retorno.connect(saida);
        ajustarMolhado();
      } catch {
        indisponivel = true;
        molhado?.disconnect();
        retorno?.disconnect();
        convolver?.disconnect();
        molhado = null;
        ajustarMolhado();
      }
    }

    async function carregarMontagem() {
      try {
        const impulso = await biblioteca.obter("ir-montagem.wav");
        if (fechado || !impulso) return;
        reverbMontagem = contexto.createConvolver();
        reverbMontagem.normalize = false;
        reverbMontagem.buffer = impulso;
        eqMontagem = contexto.createBiquadFilter();
        eqMontagem.type = "peaking";
        eqMontagem.frequency.value = 440;
        eqMontagem.gain.value = -10;
        eqMontagem.Q.value = .82;
        retornoMontagem = contexto.createBiquadFilter();
        retornoMontagem.type = "lowpass";
        retornoMontagem.frequency.value = Math.min(6900, nyquist);
        retornoMontagem.Q.value = .65;
        envioMontagem = contexto.createGain();
        envioMontagem.gain.value = 0;
        envioMontagem.connect(reverbMontagem);
        reverbMontagem.connect(eqMontagem);
        eqMontagem.connect(retornoMontagem);
        retornoMontagem.connect(saida);
        entrada.connect(envioMontagem);
        if (perfil === perfis.inspecao) {
          ajustarMolhado();
          animarSala(envioMontagem.gain, nivelReverbMontagem);
        }
      } catch {
        for (const no of [envioMontagem, reverbMontagem, eqMontagem, retornoMontagem]) no?.disconnect();
        envioMontagem = null;
      }
    }

    function ajustar(destino) {
      if (destino === perfil || fechado) return;
      const duracao = destino === contemplativo || perfil === contemplativo ? transicaoContemplativa
        : destino === perfis.inspecao ? .92
        : perfil === perfis.inspecao ? .78
        : destino === direto ? .58
        : perfil === direto ? .65 : .48;
      const curva = duracao === transicaoContemplativa ? curvaContemplativa : curvaSala;
      const animar = (parametro, valor) => rampa(contexto, parametro, valor, duracao, curva);
      perfil = destino;
      const ambiental = perfil !== direto && perfil !== contemplativo;
      animar(fonte.gain, ambiental ? 10 ** (perfil.decibeis / 20) : 0);
      animar(limpo.gain, perfil === direto ? 1 : 0);
      if (ambiental) {
        animar(filtro.frequency, Math.min(perfil.corte, nyquist));
        animar(posicao.pan, perfil.posicao);
      }
      if (perfil === contemplativo && !telefone) {
        telefone = criarPerspectivaDoCelular(contexto, entrada, saida, rampa);
        telefone.ligarReflexoes(impulsoSala);
      }
      telefone?.ajustar(perfil === contemplativo, animar);
      ajustarMolhado(animar);
      // O envio varia durante a transição. O retorno continua aberto para a cauda decair.
      if (envioMontagem) animar(envioMontagem.gain, perfil === perfis.inspecao ? nivelReverbMontagem : 0);
      if (perfil.wet > 0 && !carregando) carregando = carregarSala();
      if (ambiental && !carregandoMontagem) carregandoMontagem = carregarMontagem();
    }

    function encerrar() {
      fechado = true;
      entrada.disconnect(limpo);
      entrada.disconnect(fonte);
      if (envioMontagem) entrada.disconnect(envioMontagem);
      telefone?.encerrar();
      for (const no of [filtro, graves, falante, limpo, fonte, seco, posicao, convolver, retorno, molhado]) no?.disconnect();
      for (const no of [envioMontagem, reverbMontagem, eqMontagem, retornoMontagem]) no?.disconnect();
    }

    return Object.freeze({
      ajustar, encerrar,
      obterEstado: () => ({
        proporcao: perfil === contemplativo ? (telefone.temReflexoes() ? perfil.wet : 0)
          : perfil === perfis.inspecao && envioMontagem ? nivelReverbMontagem : proporcao,
        indisponivel, corte: perfil.corte, decibeis: perfil.decibeis, direto: perfil === direto,
      }),
    });
  }

  const api = Object.freeze({ perfilDaSala, criarMistura });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else (escopo.HortaInteligente ??= {}).ambienteMusical = api;
})(typeof window === "undefined" ? globalThis : window);
