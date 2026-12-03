(function publicarAmbienteMusical(escopo) {
  "use strict";

  const direto = Object.freeze({ decibeis: 0, corte: null, wet: 0, posicao: 0, largura: 1, calor: 0, brilho: 0 });
  const curvaSala = Array.from({ length: 16 }, (_, i) => {
    const t = (i + 1) / 16;
    return t * t * (3 - 2 * t);
  });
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
    santuario: Object.freeze({
      impulso: "ir-santuario.wav", decibeis: -.35, corte: 8300, wet: .23, posicao: .075, largura: .88, calor: 1.1, brilho: -1.7,
    }),
    dashboard: Object.freeze({
      impulso: "ir-painel.wav", decibeis: -.12, corte: 9200, wet: .13, posicao: .045, largura: .95, calor: .45, brilho: -.65,
      ressonancia: { frequencia: 465, ganho: -10, largura: .84 },
    }),
    inspecao: Object.freeze({
      impulso: "ir-montagem.wav", decibeis: -1.35, corte: 6900, wet: .41, posicao: .11, largura: .84, calor: .55, brilho: -2.6,
      ressonancia: { frequencia: 440, ganho: -10, largura: .82 },
    }),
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
    const calor = contexto.createBiquadFilter();
    const brilho = contexto.createBiquadFilter();
    const lados = contexto.createGain();
    const centro = contexto.createGain();
    const seco = contexto.createGain();
    const posicao = contexto.createStereoPanner();
    calor.type = "lowshelf";
    calor.frequency.value = 310;
    brilho.type = "highshelf";
    brilho.frequency.value = 3200;
    centro.channelCount = 1;
    centro.channelCountMode = "explicit";
    centro.gain.value = 0;
    entrada.connect(calor);
    calor.connect(brilho);
    brilho.connect(lados);
    brilho.connect(centro);
    lados.connect(seco);
    centro.connect(seco);
    seco.connect(posicao);
    posicao.connect(saida);

    const salas = new Map();
    let telefone, carregandoTelefone;
    let perfil = direto;
    let fechado = false;
    let telefoneIndisponivel = false;

    function duracaoEntre(origem, destino) {
      if (origem === contemplativo || destino === contemplativo) return transicaoContemplativa;
      if (destino === perfis.inspecao) return .92;
      if (origem === perfis.inspecao) return .78;
      if (destino === direto) return .58;
      if (origem === direto) return .65;
      return .48;
    }

    async function carregarSala(sala, configuracao) {
      try {
        const impulso = await biblioteca.obter(configuracao.impulso);
        if (fechado) return;
        if (!impulso) throw new Error("Resposta ao impulso indisponível");
        const convolver = sala.convolver = contexto.createConvolver();
        convolver.normalize = false;
        convolver.buffer = impulso;
        const retorno = sala.retorno = contexto.createBiquadFilter();
        retorno.type = "lowpass";
        retorno.frequency.value = Math.min(configuracao.corte, contexto.sampleRate / 2);
        retorno.Q.value = .65;
        const envio = sala.envio = contexto.createGain();
        envio.gain.value = 0;
        envio.connect(convolver);
        if (configuracao.ressonancia) {
          const { frequencia, ganho, largura } = configuracao.ressonancia;
          const correcao = sala.correcao = contexto.createBiquadFilter();
          correcao.type = "peaking";
          correcao.frequency.value = frequencia;
          correcao.gain.value = ganho;
          correcao.Q.value = largura;
          convolver.connect(correcao);
          correcao.connect(retorno);
        } else convolver.connect(retorno);
        retorno.connect(saida);
        entrada.connect(envio);
        if (perfil === configuracao) rampa(contexto, envio.gain, configuracao.wet, .55, curvaSala);
      } catch {
        sala.indisponivel = true;
        sala.envio?.disconnect();
        sala.convolver?.disconnect();
        sala.correcao?.disconnect();
        sala.retorno?.disconnect();
        sala.envio = null;
      }
    }

    function preparar() {
      for (const configuracao of Object.values(perfis)) {
        if (!configuracao.impulso || salas.has(configuracao)) continue;
        const sala = {};
        salas.set(configuracao, sala);
        void carregarSala(sala, configuracao);
      }
    }

    function ajustar(destino) {
      if (destino === perfil || fechado) return;
      const duracao = duracaoEntre(perfil, destino);
      const curva = duracao === transicaoContemplativa ? curvaContemplativa : curvaSala;
      const animar = (parametro, valor) => rampa(contexto, parametro, valor, duracao, curva);
      perfil = destino;
      if (perfil.impulso) preparar();
      const emContemplacao = perfil === contemplativo;
      const proximoSeco = emContemplacao ? direto : perfil;
      animar(seco.gain, emContemplacao ? 0 : 10 ** (proximoSeco.decibeis / 20));
      animar(calor.gain, proximoSeco.calor);
      animar(brilho.gain, proximoSeco.brilho);
      animar(posicao.pan, proximoSeco.posicao);
      animar(lados.gain, proximoSeco.largura);
      animar(centro.gain, 1 - proximoSeco.largura);
      // Muda o sinal enviado à resposta. O retorno continua aberto para a cauda decair naturalmente.
      for (const [configuracao, sala] of salas) {
        if (sala.envio) animar(sala.envio.gain, perfil === configuracao ? perfil.wet : 0);
      }
      if (emContemplacao && !telefone) {
        telefone = criarPerspectivaDoCelular(contexto, entrada, saida, rampa);
      }
      if (emContemplacao && !carregandoTelefone) {
        carregandoTelefone = biblioteca.obter("estufa-reflexoes.wav").then(impulso => {
          if (fechado) return;
          telefone.ligarReflexoes(impulso);
          telefoneIndisponivel = !telefone.temReflexoes();
        }).catch(() => { telefoneIndisponivel = true; });
      }
      telefone?.ajustar(emContemplacao, animar);
    }

    function encerrar() {
      fechado = true;
      entrada.disconnect(calor);
      telefone?.encerrar();
      for (const no of [calor, brilho, lados, centro, seco, posicao]) no.disconnect();
      for (const { envio, convolver, correcao, retorno } of salas.values()) {
        if (envio) entrada.disconnect(envio);
        for (const no of [envio, convolver, correcao, retorno]) no?.disconnect();
      }
    }

    return Object.freeze({
      ajustar, encerrar, preparar,
      obterEstado: () => ({
        proporcao: (perfil === contemplativo ? telefone.temReflexoes() : salas.get(perfil)?.envio) ? perfil.wet : 0,
        indisponivel: perfil === contemplativo ? telefoneIndisponivel : Boolean(salas.get(perfil)?.indisponivel),
        corte: perfil.corte, decibeis: perfil.decibeis, direto: perfil === direto,
      }),
    });
  }

  const api = Object.freeze({ perfilDaSala, criarMistura });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else (escopo.HortaInteligente ??= {}).ambienteMusical = api;
})(typeof window === "undefined" ? globalThis : window);
