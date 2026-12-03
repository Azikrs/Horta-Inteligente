const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { createHash } = require("node:crypto");
const { resolve } = require("node:path");
const { perfilDaSala, criarMistura } = require("../ambiente-musical");
const { criarBiblioteca, criarPaisagem, escolherArea, leituraSonora, rampa } = require("../paisagem-sonora");
const { arquivos } = require("../audio-assets.json");

const parametro = (value = 1) => ({
  value,
  cancelAndHoldAtTime() {},
  setValueAtTime(valor) { this.value = valor; },
  linearRampToValueAtTime(valor) { this.value = valor; },
});
const no = () => ({
  gain: parametro(), frequency: parametro(), Q: parametro(), pan: parametro(),
  connect() {}, disconnect() {},
});
const contexto = () => ({
  sampleRate: 48000, currentTime: 5, state: "running",
  createGain: no, createBiquadFilter: no, createStereoPanner: no, createConvolver: no,
  createBufferSource() {
    return { ...no(), start() {}, stop() { this.onended(); } };
  },
});
const opcoes = (extras = {}) => ({
  horario: "dia", perspectiva: "ambiente", ambienteLigado: false, efeitosLigados: true,
  musica: true, volume: .16, ativo: true, ...extras,
});
const esperar = () => new Promise(resolver => setImmediate(resolver));

test("os recortes distribuídos correspondem ao manifesto", () => {
  assert.ok(arquivos.length >= 16);
  for (const { arquivo, distribuicao } of arquivos) {
    const dados = readFileSync(resolve(__dirname, "..", arquivo));
    assert.equal(dados.length, distribuicao.bytes, arquivo);
    assert.equal(createHash("sha256").update(dados).digest("hex"), distribuicao.sha256, arquivo);
  }
});

test("os perfis seguem área, inspeção e bypass", () => {
  assert.equal(escolherArea({ pagina: "estacao", ambiente: true }), "ambiente");
  assert.equal(escolherArea({ pagina: "santuario", inspecao: true }), "inspecao");
  assert.equal(perfilDaSala({ ativa: true, area: "estacao" }).decibeis, 0);
  const direto = perfilDaSala({ ativa: true, area: "ambiente" });
  assert.equal(direto, perfilDaSala({ ativa: true, area: "estacao" }));
  const sala = perfilDaSala({ ativa: true, area: "ambiente", contemplativo: true });
  assert.ok(sala.graves >= 350 && sala.corte <= 8000 && sala.largura < .35 && sala.decibeis <= -4);
  assert.equal(perfilDaSala({ ativa: false, area: "ambiente", contemplativo: true }), direto);
  const salas = ["dashboard", "santuario", "inspecao"].map(area => perfilDaSala({ ativa: true, area }));
  assert.deepEqual(salas.map(perfil => perfil.wet), [.13, .23, .41]);
  assert.equal(new Set(salas.map(perfil => perfil.impulso)).size, 3);
});

test("convolução indisponível preserva a caixa filtrada e o bypass integral", async () => {
  const ctx = contexto();
  ctx.createConvolver = () => { throw Error("sem convolver"); };
  const mistura = criarMistura(ctx, no(), no(), { obter: async () => ({}) }, rampa);
  mistura.ajustar(perfilDaSala({ ativa: true, area: "ambiente", contemplativo: true }));
  await esperar();
  assert.deepEqual(mistura.obterEstado(), {
    proporcao: 0, indisponivel: true, corte: 7550, decibeis: -5.5, direto: false,
  });
  mistura.ajustar(perfilDaSala({ ativa: false, area: "ambiente" }));
  assert.ok(mistura.obterEstado().direto);
  mistura.encerrar();
});

test("o carregamento tardio da resposta de impulso respeita o último pedido", async () => {
  let liberar;
  const dados = new Promise(resolver => { liberar = resolver; });
  const mistura = criarMistura(contexto(), no(), no(), { obter: () => dados }, rampa);
  mistura.preparar();
  mistura.ajustar(perfilDaSala({ ativa: true, area: "ambiente", contemplativo: true }));
  mistura.ajustar(perfilDaSala({ ativa: true, area: "ambiente" }));
  liberar({});
  await esperar();
  assert.equal(mistura.obterEstado().proporcao, 0);
  mistura.ajustar(perfilDaSala({ ativa: true, area: "santuario" }));
  assert.equal(mistura.obterEstado().proporcao, .23);
  mistura.encerrar();
});

test("a mudança de sala automatiza o envio de cada IR e deixa os retornos ligados", async () => {
  const ctx = contexto();
  const curvas = [];
  const carregados = [];
  const saida = no();
  const retornos = [];
  ctx.createBiquadFilter = () => {
    const retorno = no();
    retorno.connect = destino => retornos.push({ retorno, destino });
    return retorno;
  };
  const mistura = criarMistura(ctx, no(), saida, {
    obter: async arquivo => { carregados.push(arquivo); return {}; },
  }, (_, alvo, destino, duracao) => curvas.push({ alvo, destino, duracao }));
  const perfil = area => perfilDaSala({ ativa: true, area });
  mistura.preparar();
  await esperar();
  mistura.ajustar(perfil("dashboard"));
  const bancada = curvas.find(item => item.destino === .13);
  assert.equal(bancada.duracao, .65);
  mistura.ajustar(perfil("santuario"));
  const estufa = curvas.find(item => item.destino === .23);
  assert.equal(estufa.duracao, .48);
  assert.equal(curvas.filter(item => item.alvo === bancada.alvo).at(-1).destino, 0);
  mistura.ajustar(perfil("inspecao"));
  assert.equal(curvas.find(item => item.destino === .41).duracao, .92);
  mistura.ajustar(perfil("estacao"));
  assert.equal(curvas.filter(item => item.alvo === estufa.alvo).at(-1).destino, 0);
  assert.equal(retornos.filter(item => item.destino === saida && item.retorno.type === "lowpass").length, 3);
  assert.equal(carregados.length, 3);
  mistura.encerrar();
});

test("a perspectiva do Ambiente pode inverter a rampa sem recomeçar a sessão", async () => {
  const ctx = contexto();
  const rampas = [];
  const mistura = criarMistura(ctx, no(), no(), { obter: async () => null }, (_, alvo, valor, duracao, curva) => {
    rampas.push({ alvo, valor, duracao, curva });
  });
  const celular = perfilDaSala({ ativa: true, area: "ambiente", contemplativo: true });
  mistura.ajustar(celular);
  const corte = rampas.find(rampa => rampa.valor === celular.graves);
  assert.equal(corte.duracao, 2.8);
  assert.ok(corte.curva[0] < .01 && corte.curva.at(-2) > .99);
  const antes = rampas.length;
  mistura.ajustar(celular);
  assert.equal(rampas.length, antes);
  mistura.ajustar(perfilDaSala({ ativa: true, area: "ambiente" }));
  const retorno = rampas.filter(rampa => rampa.alvo === corte.alvo).at(-1);
  assert.equal(retorno.duracao, 2.8);
  assert.equal(retorno.curva, corte.curva);
  assert.ok(mistura.obterEstado().direto);
  await esperar();
  mistura.encerrar();
});

test("cache dos recortes compartilha o mesmo pedido e aborta no encerramento", async () => {
  let chamadas = 0, sinal;
  const biblioteca = criarBiblioteca({ decodeAudioData: async data => data }, assert.fail, async (url, opcoes) => {
    chamadas++;
    sinal = opcoes.signal;
    assert.equal(url, "recursos/acustica/abrir.wav");
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(12) };
  });
  const primeira = biblioteca.obter("abrir.wav");
  assert.equal(biblioteca.obter("abrir.wav"), primeira);
  assert.equal((await primeira).byteLength, 12);
  assert.equal(chamadas, 1);
  biblioteca.encerrar();
  assert.ok(sinal.aborted);
});

test("hardware só recebe reposição validada da fonte ativa", () => {
  const reposicao = { atual: true, bomba: "Ligada", santuario: { fase: "REPONDO" } };
  assert.ok(leituraSonora(reposicao, "arduino").reposicao);
  assert.ok(leituraSonora(reposicao, "simulador").reposicao);
  assert.equal(leituraSonora(reposicao, "historico").reposicao, false);
  assert.equal(leituraSonora({ ...reposicao, atual: false }, "arduino").reposicao, false);
  assert.equal(leituraSonora({ ...reposicao, bomba: "Desligada" }, "arduino").reposicao, false);
  for (const fase of ["AGUARDANDO", "PAUSA", "PROTECAO", "NORMAL"]) {
    assert.equal(leituraSonora({ ...reposicao, santuario: { fase } }, "arduino").reposicao, false);
  }
});

test("foley limita repetição e não reproduz pedidos pendentes depois do mute", async () => {
  const ctx = contexto();
  let liberar;
  const amostra = new Promise(resolver => { liberar = resolver; });
  const mixer = criarPaisagem(ctx, { interface: no(), ambiente: no(), hardware: no() }, {
    obter: () => amostra,
  }, assert.fail);
  mixer.ajustar(opcoes());
  const tocando = mixer.tocar("confirmar");
  assert.equal(await mixer.tocar("confirmar"), false);
  mixer.ajustar(opcoes({ efeitosLigados: false }));
  liberar({});
  assert.equal(await tocando, false);
  assert.equal(mixer.obterEstado().vozes, 0);
  mixer.encerrar();
});

test("uma amostra pendente perde validade se a fonte mudar ou a telemetria ficar antiga", async () => {
  const ctx = contexto();
  let liberar;
  const amostra = new Promise(resolver => { liberar = resolver; });
  const mixer = criarPaisagem(ctx, { interface: no(), ambiente: no(), hardware: no() }, {
    obter: () => amostra,
  }, assert.fail);
  mixer.ajustar(opcoes());
  mixer.definirLeitura(leituraSonora({ atual: true, santuario: { fase: "NORMAL" } }, "arduino"));
  mixer.definirLeitura(leituraSonora({ atual: true, santuario: { fase: "PROTECAO" } }, "arduino"));
  mixer.definirLeitura(leituraSonora({}, "simulador"));
  liberar({});
  await esperar();
  assert.equal(mixer.obterEstado().vozes, 0);
  assert.equal(mixer.obterEstado().fonte, "simulador");
  mixer.encerrar();
});

test("a montagem descarta um gesto atrasado e limita a repetição do zoom", async () => {
  const ctx = contexto();
  let liberar;
  const amostra = new Promise(resolver => { liberar = resolver; });
  const mixer = criarPaisagem(ctx, { interface: no(), ambiente: no(), hardware: no() }, {
    obter: arquivo => arquivo === "montagem-entrada.wav" ? amostra : Promise.resolve({}),
  }, assert.fail);
  mixer.ajustar(opcoes());
  const entrada = mixer.tocar("montagem-entrada");
  assert.equal(await mixer.tocar("montagem-zoom"), true);
  ctx.currentTime += .12;
  assert.equal(await mixer.tocar("montagem-zoom"), false);
  liberar({});
  assert.equal(await entrada, false);
  assert.equal(mixer.obterEstado().vozes, 1);
  mixer.ajustar(opcoes({ efeitosLigados: false }));
  assert.equal(mixer.obterEstado().vozes, 0);
  mixer.encerrar();
});

test("as bases reutilizam três elementos mesmo depois de silenciar e retomar", async (t) => {
  let elementos = 0;
  t.mock.method(globalThis, "setTimeout", (original => (fn, ms) => {
    if (ms >= 18000) return original(() => {}, ms);
    return original(fn, 0);
  })(setTimeout));
  const Original = globalThis.Audio;
  globalThis.Audio = class {
    constructor() { elementos++; }
    addEventListener() {}
    removeEventListener() {}
    removeAttribute() {}
    load() {}
    play() { return Promise.resolve(); }
    pause() {}
  };
  const ctx = { ...contexto(), createMediaElementSource: no };
  const mixer = criarPaisagem(ctx, { interface: no(), ambiente: no(), hardware: no() }, {
    obter: async () => null,
  }, assert.fail);
  try {
    for (const horario of ["dia", "entardecer", "noite", "dia", "noite", "entardecer"]) {
      mixer.ajustar(opcoes({ horario, ambienteLigado: true }));
      await new Promise(resolve => setTimeout(resolve, 5));
      assert.equal(mixer.obterEstado().transicoes, 1);
    }
    mixer.ajustar(opcoes({ ambienteLigado: false }));
    await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal(mixer.obterEstado().transicoes, 0);
    mixer.ajustar(opcoes({ horario: "dia", ambienteLigado: true }));
    assert.equal(mixer.obterEstado().transicoes, 1);
    assert.equal(elementos, 3);
  } finally {
    mixer.encerrar();
    if (Original) globalThis.Audio = Original;
    else delete globalThis.Audio;
  }
});
