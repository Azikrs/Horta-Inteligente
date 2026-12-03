(function publicarAmbienteMusical(escopo) {
  "use strict";

  const direto = Object.freeze({ decibeis: 0, corte: null, wet: 0, posicao: 0 });
  const transicao = .88;
  const perfis = Object.freeze({
    estacao: direto,
    santuario: Object.freeze({ decibeis: 1, corte: 3200, wet: .43, posicao: .24 }),
    ambiente: Object.freeze({ decibeis: 1.3, corte: 2400, wet: .53, posicao: .30 }),
    dashboard: Object.freeze({ decibeis: .55, corte: 3800, wet: .35, posicao: .19 }),
    inspecao: Object.freeze({ decibeis: 1.2, corte: 2050, wet: .57, posicao: .34 }),
  });

  function perfilDaSala({ ativa, area }) {
    return ativa && Object.hasOwn(perfis, area) ? perfis[area] : direto;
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
    filtro.frequency.value = perfis.ambiente.corte;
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

    let molhado, convolver, retorno, carregando;
    let indisponivel = false;
    let perfil = direto;
    let proporcao = 0;
    let fechado = false;

    function ajustarMolhado() {
      proporcao = molhado ? perfil.wet : 0;
      rampa(contexto, seco.gain, 1 - proporcao * .42, transicao);
      if (molhado) rampa(contexto, molhado.gain, proporcao, transicao);
    }

    async function carregarSala() {
      try {
        const impulso = await biblioteca.obter("estufa-reflexoes.wav");
        if (fechado) return;
        if (!impulso) {
          indisponivel = true;
          return;
        }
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
      perfil = destino;
      const ambiental = perfil !== direto;
      rampa(contexto, fonte.gain, ambiental ? 10 ** (perfil.decibeis / 20) : 0, transicao);
      rampa(contexto, limpo.gain, ambiental ? 0 : 1, transicao);
      if (ambiental) {
        rampa(contexto, filtro.frequency, Math.min(perfil.corte, nyquist), transicao);
        rampa(contexto, posicao.pan, perfil.posicao, transicao);
      }
      ajustarMolhado();
      if (perfil.wet > 0 && !carregando) carregando = carregarSala();
    }

    function encerrar() {
      fechado = true;
      entrada.disconnect(limpo);
      entrada.disconnect(fonte);
      for (const no of [filtro, graves, falante, limpo, fonte, seco, posicao, convolver, retorno, molhado]) no?.disconnect();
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
