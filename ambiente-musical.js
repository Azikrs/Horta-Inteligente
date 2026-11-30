(function publicarAmbienteMusical(escopo) {
  "use strict";

  const duracaoImpulso = .72;
  const rampa = .46;
  const reflexos = [[.017,.29], [.026,.21], [.043,.12], [.064,.092], [.093,.073], [.132,.048]];

  function proporcaoDaSala({ ativa, pagina, imersivo = false, ambiente = false }) {
    if (!ativa || ambiente || pagina !== "estacao") return 0;
    return imersivo ? .19 : .14;
  }

  function criarImpulso(contexto) {
    const taxa = contexto.sampleRate;
    const impulso = contexto.createBuffer(2, Math.ceil(taxa * duracaoImpulso), taxa);
    for (let canal = 0; canal < 2; canal++) {
      const dados = impulso.getChannelData(canal);
      for (const [segundos, amplitude] of reflexos) {
        const atraso = canal ? .003 + segundos * .018 : 0;
        dados[Math.round((segundos + atraso) * taxa)] = amplitude * (canal ? .93 : 1);
      }

      let semente = 521 + 83 * canal;
      for (let instante = .15; instante < duracaoImpulso - .001; instante += .005) {
        semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
        const amostra = (semente / 4294967296) * 2 - 1;
        const atraso = amostra * .001;
        const ganho = .012 * Math.exp(-7.3 * (instante - .15));
        dados[Math.round((instante + atraso) * taxa)] = amostra * ganho;
      }
    }
    return impulso;
  }

  function transicionar(parametro, destino, agora) {
    if (typeof parametro.cancelAndHoldAtTime === "function") parametro.cancelAndHoldAtTime(agora);
    else {
      const atual = parametro.value;
      parametro.cancelScheduledValues(agora);
      parametro.setValueAtTime(atual, agora);
    }
    parametro.linearRampToValueAtTime(destino, agora + rampa);
  }

  function criarMistura(contexto, entrada, saida) {
    const seco = contexto.createGain();
    seco.connect(saida);
    entrada.connect(seco);

    let molhado = null;
    let indisponivel = false;
    let destino = 0;

    function criarCaminhoMolhado() {
      const convolver = contexto.createConvolver();
      convolver.normalize = false;
      convolver.buffer = criarImpulso(contexto);
      const filtro = contexto.createBiquadFilter();
      filtro.type = "lowpass";
      filtro.frequency.value = 4300;
      filtro.Q.value = .5;
      const saidaMolhada = contexto.createGain();
      saidaMolhada.gain.value = 0;
      convolver.connect(filtro);
      filtro.connect(saidaMolhada);
      saidaMolhada.connect(saida);
      entrada.connect(convolver);
      return saidaMolhada;
    }

    function ajustar(proporcao) {
      const valor = Number.isFinite(proporcao) ? Math.min(.22, Math.max(0, proporcao)) : 0;
      if (indisponivel || destino === valor) return destino;
      if (valor && !molhado) {
        try { molhado = criarCaminhoMolhado(); }
        catch { indisponivel = true; return 0; }
      }
      const agora = contexto.currentTime;
      transicionar(seco.gain, 1 - valor, agora);
      transicionar(molhado.gain, valor, agora);
      destino = valor;
      return destino;
    }

    return Object.freeze({ ajustar, obterEstado: () => ({ proporcao: destino, indisponivel }) });
  }

  const api = Object.freeze({ proporcaoDaSala, criarImpulso, criarMistura });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else {
    escopo.HortaInteligente ??= {};
    escopo.HortaInteligente.ambienteMusical = api;
  }
})(typeof window === "undefined" ? globalThis : window);
