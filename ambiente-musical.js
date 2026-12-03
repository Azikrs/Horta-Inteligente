(function publicarAmbienteMusical(escopo) {
  "use strict";

  const direto = Object.freeze({ decibeis: 0, corte: null, wet: 0, posicao: 0 });
  const transicao = .88;
  const transicaoContemplativa = 2.5;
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

    function ajustar(ativa, tempo) {
      rampa(contexto, nivel.gain, ativa ? 10 ** (contemplativo.decibeis / 20) : 0, tempo);
      rampa(contexto, graves.frequency, ativa ? contemplativo.graves : 130, tempo);
      rampa(contexto, agudos.frequency, Math.min(ativa ? contemplativo.corte : 14000, nyquist), tempo);
      rampa(contexto, presenca.gain, ativa ? contemplativo.presenca : 0, tempo);
      const largura = ativa ? contemplativo.largura : 1;
      rampa(contexto, abertura.gain, largura, tempo);
      rampa(contexto, centro.gain, 1 - largura, tempo);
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
    let indisponivel = false;
    let perfil = direto;
    let proporcao = 0;
    let fechado = false;

    function ajustarMolhado(tempo = transicao) {
      proporcao = molhado && perfil !== contemplativo ? perfil.wet : 0;
      rampa(contexto, seco.gain, 1 - proporcao * .42, tempo);
      if (molhado) rampa(contexto, molhado.gain, proporcao, tempo);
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
        convolver.connect(retorno);
        retorno.connect(molhado);
        molhado.connect(saida);
        filtro.connect(convolver);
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

    function ajustar(destino) {
      if (destino === perfil || fechado) return;
      const tempo = destino === contemplativo || perfil === contemplativo ? transicaoContemplativa : transicao;
      perfil = destino;
      const ambiental = perfil !== direto && perfil !== contemplativo;
      rampa(contexto, fonte.gain, ambiental ? 10 ** (perfil.decibeis / 20) : 0, tempo);
      rampa(contexto, limpo.gain, perfil === direto ? 1 : 0, tempo);
      if (ambiental) {
        rampa(contexto, filtro.frequency, Math.min(perfil.corte, nyquist), tempo);
        rampa(contexto, posicao.pan, perfil.posicao, tempo);
      }
      if (perfil === contemplativo && !telefone) {
        telefone = criarPerspectivaDoCelular(contexto, entrada, saida, rampa);
        telefone.ligarReflexoes(impulsoSala);
      }
      telefone?.ajustar(perfil === contemplativo, tempo);
      ajustarMolhado(tempo);
      if (perfil.wet > 0 && !carregando) carregando = carregarSala();
    }

    function encerrar() {
      fechado = true;
      entrada.disconnect(limpo);
      entrada.disconnect(fonte);
      telefone?.encerrar();
      for (const no of [filtro, graves, falante, limpo, fonte, seco, posicao, convolver, retorno, molhado]) no?.disconnect();
    }

    return Object.freeze({
      ajustar, encerrar,
      obterEstado: () => ({
        proporcao: perfil === contemplativo ? (telefone.temReflexoes() ? perfil.wet : 0) : proporcao,
        indisponivel, corte: perfil.corte, decibeis: perfil.decibeis, direto: perfil === direto,
      }),
    });
  }

  const api = Object.freeze({ perfilDaSala, criarMistura });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else (escopo.HortaInteligente ??= {}).ambienteMusical = api;
})(typeof window === "undefined" ? globalThis : window);
