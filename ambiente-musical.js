(function publicarAmbienteMusical(escopo) {
  "use strict";

  const direto = Object.freeze({ decibeis: 0, corte: null, wet: 0 });
  const perfis = Object.freeze({
    estacao: direto,
    santuario: Object.freeze({ decibeis: -1.35, corte: 10500, wet: .085 }),
    ambiente: Object.freeze({ decibeis: -2.4, corte: 7900, wet: .135 }),
    dashboard: Object.freeze({ decibeis: -.8, corte: 12900, wet: .045 }),
    inspecao: Object.freeze({ decibeis: -3.2, corte: 6400, wet: .12 }),
  });

  function perfilDaSala({ ativa, area }) {
    return ativa && Object.hasOwn(perfis, area) ? perfis[area] : direto;
  }

  function criarMistura(contexto, entrada, saida, biblioteca, rampa) {
    const filtro = contexto.createBiquadFilter();
    const ganho = contexto.createGain();
    const seco = contexto.createGain();
    const nyquist = contexto.sampleRate / 2;
    filtro.type = "lowpass";
    filtro.frequency.value = nyquist;
    filtro.Q.value = .707;
    entrada.connect(filtro);
    filtro.connect(seco);
    seco.connect(ganho);
    ganho.connect(saida);

    let molhado, convolver, retorno, carregando;
    let indisponivel = false;
    let perfil = direto;
    let proporcao = 0;
    let fechado = false;

    function ajustarMolhado() {
      proporcao = molhado ? perfil.wet : 0;
      rampa(contexto, seco.gain, 1 - proporcao, .55);
      if (molhado) rampa(contexto, molhado.gain, proporcao, .55);
    }

    async function carregarSala() {
      try {
        const impulso = await biblioteca.obter("sala.wav");
        if (fechado) return;
        if (!impulso) {
          indisponivel = true;
          return;
        }
        convolver = contexto.createConvolver();
        convolver.buffer = impulso;
        retorno = contexto.createBiquadFilter();
        retorno.type = "lowpass";
        retorno.frequency.value = 5400;
        molhado = contexto.createGain();
        molhado.gain.value = 0;
        convolver.connect(retorno);
        retorno.connect(molhado);
        molhado.connect(ganho);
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
      perfil = destino;
      rampa(contexto, ganho.gain, 10 ** (perfil.decibeis / 20), .55);
      rampa(contexto, filtro.frequency, perfil.corte ?? nyquist, .55);
      ajustarMolhado();
      if (perfil.wet > 0 && !carregando) carregando = carregarSala();
    }

    function encerrar() {
      fechado = true;
      for (const no of [filtro, ganho, seco, convolver, retorno, molhado]) no?.disconnect();
    }

    return Object.freeze({
      ajustar, encerrar,
      obterEstado: () => ({
        proporcao, indisponivel, corte: perfil.corte, decibeis: perfil.decibeis, direto: perfil === direto,
      }),
    });
  }

  const api = Object.freeze({ perfilDaSala, criarMistura });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else (escopo.HortaInteligente ??= {}).ambienteMusical = api;
})(typeof window === "undefined" ? globalThis : window);
