"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { interpretarLinhaArduino } = require("../serial-arduino");
const { validar } = require("../telemetria-v5");
const { fases, linhaV5 } = require("./fixture-v5");
const { linhaV6 } = require("./fixture-v6");

function preparar({ demo = false, restaurarPonte = false, aoIniciarMusica, configuracoesProntas, animacoesDaOrigin } = {}) {
  const eventos = [], quadros = [], temporizadores = new Map(), intervalos = new Map(), nos = new Map();
  let agora = 1800000000000;
  let id = 0;
  class Alvo {
    ouvintes = {};
    dataset = {};
    atributos = {};
    classList = { add() {}, remove() {}, toggle() {} };
    children = [];
    textContent = "";
    addEventListener(tipo, fn) { (this.ouvintes[tipo] ??= []).push(fn); }
    dispatchEvent(evento) { this.ouvintes[evento.type]?.forEach(fn => fn(evento)); }
    click() { this.dispatchEvent({ type: "click", currentTarget: this }); }
    setAttribute(chave, valor) { this.atributos[chave] = valor; }
    removeAttribute(chave) { delete this.atributos[chave]; }
    getAttribute(chave) { return this.atributos[chave]; }
    closest() { return null; }
    focus() {}
    append(...itens) { this.children.push(...itens); }
    replaceChildren(...itens) { this.children = itens; }
    showModal() { this.open = true; }
  }
  const no = chave => {
    if (!nos.has(chave)) nos.set(chave, new Alvo());
    return nos.get(chave);
  };
  const documento = new Alvo();
  if (animacoesDaOrigin) no("tela-inicializacao").getAnimations = () => animacoesDaOrigin;
  Object.assign(documento, {
    body: no("body"), documentElement: no("html"), getElementById: no,
    querySelector: seletor => no(seletor.replace(/^#/, "")), querySelectorAll: () => [], createElement: () => new Alvo(),
  });
  class Evento {
    constructor(type, { detail } = {}) { Object.assign(this, { type, detail }); }
  }
  const disparar = documento.dispatchEvent.bind(documento);
  documento.dispatchEvent = evento => { eventos.push(evento); disparar(evento); };

  let publicar;
  const ouvintesSerial = new Set();
  let resolverInicio;
  const escopo = Object.assign(new Alvo(), {
    document: documento, navigator: { userAgent: demo ? "Chrome" : "Electron/43" }, CustomEvent: Evento,
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [agora])); } static now() { return agora; } },
    matchMedia: () => ({ matches: false }), requestAnimationFrame: fn => { quadros.push(fn); return ++id; },
    cancelAnimationFrame() {}, setTimeout: (fn, ms) => { temporizadores.set(++id, { fn, alvo: agora + ms }); return id; },
    clearTimeout: chave => temporizadores.delete(chave),
    setInterval: (fn, ms) => { intervalos.set(++id, { fn, ms }); return id; },
    clearInterval: chave => intervalos.delete(chave),
  });
  if (!demo) escopo.ponteHorta = { serial: {
    iniciar: () => restaurarPonte ? new Promise(r => { resolverInicio = r; }) : Promise.resolve({ estado: "aguardando" }),
    aoEvento: callback => {
      publicar = callback;
      ouvintesSerial.add(callback);
      return () => ouvintesSerial.delete(callback);
    },
  } };
  escopo.window = escopo;
  escopo.HortaInteligente = {
    ...(aoIniciarMusica && {
      estacao: { retomarMusicaAposOrigin: async () => aoIniciarMusica() },
    }),
    ...(configuracoesProntas && { configuracoes: { pronto: configuracoesProntas } }),
  };
  const contexto = vm.createContext(escopo);
  for (const js of ["telemetria-v5", "simulador", "fonte-serial", "inicializacao", "principal"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", js + ".js"), "utf8"), contexto, { filename: js + ".js" });
  }
  const quadro = () => { while (quadros.length) quadros.shift()(); };
  quadro();
  return {
    eventos, no, quadro,
    relogio(ms) {
      agora += ms;
      for (const [chave, item] of temporizadores) {
        if (item.alvo <= agora) { temporizadores.delete(chave); item.fn(); }
      }
      for (const { fn } of intervalos.values()) fn();
      quadro();
    },
    evento: (tipo, dados) => publicar({ tipo, dados }),
    ler(fase = "NORMAL", campos) {
      const dados = interpretarLinhaArduino(linhaV5(fase, campos), "COM17");
      publicar({ tipo: "leitura", dados: { ...dados, ultimaAtualizacao: new Date(agora).toISOString() } });
    },
    lerV6(idade = 0) {
      const dados = interpretarLinhaArduino(linhaV6(), "COM17");
      publicar({ tipo: "leitura", dados: { ...dados, ultimaAtualizacao: new Date(agora - idade).toISOString() } });
    },
    estado: estado => publicar({ tipo: "estado", dados: { estado, porta: "COM17", mensagem: estado } }),
    trocarFonte(tipo) {
      const seletor = no("seletor-fonte-dados");
      seletor.value = tipo;
      seletor.dispatchEvent({ type: "change" });
      quadro();
    },
    quantidadeOuvintes: () => ouvintesSerial.size,
    resolverInicio: estado => resolverInicio(estado),
    pronto: () => escopo.HortaInteligente.inicializacao.estaConcluida(),
    atividade: () => no("lista-atividades").children.map(li => li.children[0].children[0].textContent),
  };
}

test("trocar de fonte descarta o histórico anterior e mantém um assinante ativo", () => {
  const p = preparar();
  p.ler("PROTECAO");
  p.quadro();
  assert.equal(p.quantidadeOuvintes(), 1);
  p.trocarFonte("simulador");
  assert.equal(p.quantidadeOuvintes(), 0);
  assert.equal(p.no("nome-fonte-dados").textContent, "Demonstração");
  const antes = p.no("fase-automacao").textContent;
  p.ler("PROTECAO");
  p.quadro();
  assert.equal(p.no("fase-automacao").textContent, antes);
  p.trocarFonte("arduino");
  assert.equal(p.quantidadeOuvintes(), 1);
  assert.equal(p.no("acionamentos-v5").textContent, "—");
  assert.equal(p.no("observacao-automacao").hidden, true);
  p.trocarFonte("arduino");
  assert.equal(p.quantidadeOuvintes(), 1);
  p.ler("NORMAL");
  p.quadro();
  assert.equal(p.no("fase-automacao").textContent, "Nível normal");
});

test("a abertura registra a entrada manual antecipada e mantém a busca pelo Arduino", async () => {
  const p = preparar();
  assert.equal(p.no(".origin-opcoes").hidden, false);
  assert.equal(p.pronto(), false);
  p.no("pular-abertura").click();
  assert.equal(p.pronto(), false);
  await Promise.resolve();
  p.relogio(4800);
  p.relogio(1250);
  assert.equal(p.pronto(), true);
  assert.equal(p.no("painel-aplicacao").hidden, false);
  p.estado("sincronizando");
  p.estado("conectado");
  p.evento("diagnostico", { mensagem: "ERRO LCD", porta: "COM17" });
  p.quadro();
  assert.match(p.no("estado-arduino").textContent, /Porta aberta/);
  p.no("[data-abrir-detalhes=arduino]").click();
  assert.match(p.no("diagnostico-v5").textContent, /ERRO LCD/);
  assert.equal(p.no("bomba-comando").textContent, "—");
  p.ler();
  p.quadro();
  assert.equal(p.no("estado-arduino").textContent, "Telemetria recebida");
});

test("a abertura automática exige telemetria válida e atual mesmo com a porta aberta", async () => {
  const p = preparar();
  p.estado("sincronizando");
  p.estado("conectado");
  await Promise.resolve();
  p.relogio(4800);
  assert.equal(p.pronto(), false);
  assert.equal(p.no(".origin-opcoes").hidden, false);
  p.ler();
  assert.equal(p.pronto(), false);
  assert.equal(p.no("estado-inicializacao").textContent, "Telemetria V5 recebida");
  p.lerV6(4800);
  assert.equal(p.pronto(), false);
  p.lerV6();
  assert.equal(p.no("estado-inicializacao").textContent, "Arduino conectado");
  assert.equal(p.pronto(), true);
  p.relogio(1250);
  assert.equal(p.no("tela-inicializacao").hidden, true);
});

test("perder a conexão durante a marca impede a saída automática", async () => {
  const p = preparar();
  p.lerV6();
  p.estado("desconectado");
  await Promise.resolve();
  p.relogio(4800);
  assert.equal(p.pronto(), false);
  assert.equal(p.no(".origin-opcoes").hidden, false);
});

test("a música começa ao terminar a abertura, mesmo durante a espera sem Arduino", async () => {
  let inicios = 0;
  const p = preparar({ aoIniciarMusica: () => { inicios++; } });
  await Promise.resolve();
  assert.equal(inicios, 0);
  assert.equal(p.pronto(), false);
  p.relogio(4800);
  assert.equal(inicios, 1);
  assert.equal(p.pronto(), false);
  p.no("pular-abertura").click();
  p.relogio(1250);
  assert.equal(inicios, 1);
  assert.equal(p.pronto(), true);
});

test("a busca Serial segue enquanto as configurações carregam e a Origin exige leitura recente", async () => {
  let liberar;
  const p = preparar({ configuracoesProntas: new Promise(r => { liberar = r; }) });
  assert.equal(p.quantidadeOuvintes(), 1);
  p.lerV6();
  p.relogio(4800);
  assert.equal(p.pronto(), false);
  liberar();
  for (let i = 0; i < 4; i++) await Promise.resolve();
  assert.equal(p.pronto(), false);
  assert.equal(p.no("estado-inicializacao").textContent, "Dados desatualizados");
  p.lerV6();
  assert.equal(p.pronto(), true);
});

test("a mensagem de preparo permanece quando os recursos essenciais atrasam", async () => {
  let liberar, pausas = 0, retomadas = 0, musica = 0;
  const animacao = animationName => ({ animationName, pause: () => { pausas++; }, play: () => { retomadas++; } });
  const p = preparar({
    configuracoesProntas: new Promise(resolve => { liberar = resolve; }),
    animacoesDaOrigin: [animacao("origin-texto-sair"), animacao("origin-entrada"), animacao("origin-texto-subir")],
    aoIniciarMusica: () => { musica++; },
  });
  p.relogio(3150);
  assert.equal(pausas, 2);
  p.relogio(2500);
  assert.equal(musica, 0);
  liberar();
  for (let i = 0; i < 4; i++) await Promise.resolve();
  assert.equal(retomadas, 2);
  p.relogio(1650);
  assert.equal(musica, 1);
  assert.equal(p.pronto(), false);
  p.lerV6();
  assert.equal(p.pronto(), true);
});

test("registra cada transição antes do quadro, inclusive durante pausa", () => {
  const p = preparar();
  p.ler();
  p.quadro();
  p.no("botao-pausar").click();
  p.ler("CONFIRMACAO");
  p.ler("REPOSICAO");
  p.ler("REARME");
  p.quadro();
  assert.equal(p.no("fase-automacao").textContent, "Nível normal");
  assert.match(p.no("observacao-automacao").textContent, /Último estado observado às \d{2}:\d{2}:\d{2}/);
  assert.equal(p.no("contagem-automacao").hidden, true);
  assert.deepEqual(p.atividade(), []);
  p.no("botao-pausar").click();
  assert.deepEqual(p.atividade(), ["Rearme", "Repondo água", "Confirmando nível baixo"]);
  assert.deepEqual(p.no("lista-atividades").children.map(item => item.dataset.tom), ["atencao", "reposicao", "atencao"]);
  assert.equal(p.no("valor-contagem-automacao").textContent, "5 s");
  assert.equal(p.no("rotulo-contagem-automacao").textContent, "Tempo até o rearme");
  p.ler("REARME");
  p.quadro();
  assert.equal(p.atividade().length, 3);
});

test("retira contagem ao vencer ou desconectar e sincroniza o resumo das outras telas", () => {
  const p = preparar();
  p.ler("REPOSICAO", { RESTANTE_S: 1 });
  p.quadro();
  assert.equal(p.no("contagem-automacao").hidden, false);
  assert.equal(p.no("instrumento-automacao").dataset.fase, "REPOSICAO");
  assert.equal(p.no("progresso-automacao").max, 10);
  assert.equal(p.no("progresso-automacao").value, 1);
  const resumoAtual = p.eventos.filter(e => e.type === "dadoshortaatualizados").at(-1).detail.santuario;
  assert.equal(resumoAtual.fase, "REPOSICAO");
  assert.equal(resumoAtual.contagem.segundos, 1);
  assert.equal(resumoAtual.contagem.limite, 10);
  p.relogio(1000);
  assert.equal(p.no("contagem-automacao").hidden, true);
  p.relogio(2000);
  assert.equal(p.no("estado-arduino").textContent, "Dados desatualizados");
  p.ler("REARME_PROTECAO");
  p.quadro();
  assert.equal(p.no("contagem-automacao").hidden, false);
  assert.equal(p.no("progresso-automacao").max, 5);
  p.estado("desconectado");
  p.quadro();
  assert.equal(p.no("contagem-automacao").hidden, true);
  assert.equal(p.no("instrumento-automacao").dataset.fase, "");
  assert.equal(p.no("progresso-automacao").value, 0);
  const resumo = p.eventos.filter(e => e.type === "dadoshortaatualizados").at(-1).detail;
  assert.equal(p.no("fase-automacao").textContent, "Rearme da proteção");
  assert.equal(p.no("observacao-automacao").hidden, false);
  assert.equal(resumo.atual, false);
  assert.match(resumo.fase, /Último estado observado.*Rearme da proteção/);
  assert.equal(resumo.santuario.fase, "");
  assert.equal(resumo.santuario.contagem, null);
  assert.match(resumo.santuario.observacao, /Último estado observado às/);
  p.ler("NORMAL");
  p.quadro();
  assert.deepEqual(p.atividade(), ["Conexão interrompida"]);
});

test("reinício possível e LCD indisponível permanecem distintos da proteção", () => {
  const p = preparar();
  p.ler("REPOSICAO");
  p.ler("NORMAL", { ACIONAMENTOS: 0, TEMPO_LIGADO_S: 0, DESDE_ULTIMO_S: "NA", LCD: "INDISPONIVEL" });
  p.quadro();
  assert.deepEqual(p.atividade(), ["Possível reinício do Arduino"]);
  assert.equal(p.no("lista-atividades").children[0].dataset.tom, "atencao");
  assert.equal(p.no("lcd-arduino").textContent, "Indisponível");
  assert.equal(p.no("fase-automacao").dataset.protecao, "false");
  assert.equal(p.no("ultimo-acionamento-v5").textContent, "—");
  assert.equal(p.eventos.some(e => e.detail?.tipo === "atuador"), false);
});

test("resposta de inicialização atrasada não sobrescreve um evento da ponte", async () => {
  const p = preparar({ restaurarPonte: true });
  p.ler();
  p.resolverInicio({ estado: "procurando" });
  await Promise.resolve();
  p.quadro();
  assert.equal(p.no("estado-arduino").textContent, "Telemetria recebida");
});

test("demonstração percorre as sete fases, falha LCD, desconexão e retorno", () => {
  const p = preparar({ demo: true });
  const notas = new Set();
  for (let t = 0; t <= 56; t++) {
    notas.add(p.no("fase-automacao").textContent);
    p.relogio(1000);
  }
  assert.equal(p.no("nome-fonte-dados").textContent, "Demonstração");
  for (const fase of Object.keys(fases)) {
    assert.ok(validar(interpretarLinhaArduino(linhaV5(fase), "COM17")));
  }
  for (const nome of ["Nível normal", "Confirmando nível baixo", "Repondo água", "Rearme",
    "Aguardando nível normal", "Proteção ativa", "Rearme da proteção"]) assert.ok(notas.has(nome), nome);
  const resumos = p.eventos.filter(e => e.type === "dadoshortaatualizados").map(e => e.detail);
  assert.ok(resumos.some(e => e.lcd === "Indisponível"));
  assert.ok(resumos.some(e => e.conexao === "Conexão interrompida"));
  assert.equal(resumos.at(-1).atual, true);
});
