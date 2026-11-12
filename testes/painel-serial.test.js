"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Executa o renderer real, sem Electron, com apenas as operações DOM usadas
// pelo painel. Não duplica validação, textos ou cálculo de estado do produto.
function prepararPainel() {
  class Elemento {
    constructor(tag = "div") {
      this.tag = tag;
      this.dataset = {};
      this.children = [];
      this.textContent = "";
      this.listeners = new Map();
      this.attributes = new Map();
      const classes = new Set();
      this.classList = {
        add: (...nomes) => nomes.forEach(nome => classes.add(nome)),
        remove: (...nomes) => nomes.forEach(nome => classes.delete(nome)),
        contains: nome => classes.has(nome),
      };
      this.style = { setProperty() {} };
    }
    setAttribute(nome, valor) { this.attributes.set(nome, valor); }
    removeAttribute(nome) { this.attributes.delete(nome); }
    getAttribute(nome) { return this.attributes.get(nome); }
    addEventListener(tipo, callback) { this.listeners.set(tipo, callback); }
    dispatchEvent(evento) { this.listeners.get(evento.type)?.(evento); }
    append(...itens) { this.children.push(...itens); }
    replaceChildren(...itens) { this.children = itens.flatMap(item => item.tag === "fragmento" ? item.children : [item]); }
    querySelector(tag) { return this.children.find(item => item.tag === tag) ?? this.children.map(item => item.querySelector(tag)).find(Boolean) ?? null; }
    querySelectorAll(seletor) { return seletor === "[data-evento-id]" ? this.children.filter(item => item.dataset.eventoId) : []; }
    showModal() { this.open = true; }
  }
  const elementos = new Map();
  const obter = seletor => {
    if (!elementos.has(seletor)) elementos.set(seletor, new Elemento());
    return elementos.get(seletor);
  };
  const botaoDetalhes = new Elemento("button");
  botaoDetalhes.dataset.abrirDetalhes = "automacao";
  const eventos = [];
  const quadros = [];
  let confirmacoes = 0;
  const document = {
    body: new Elemento(), documentElement: new Elemento(),
    querySelector: obter,
    querySelectorAll: seletor => seletor === "[data-abrir-detalhes]" ? [botaoDetalhes] : [],
    createElement: tag => new Elemento(tag),
    createDocumentFragment: () => new Elemento("fragmento"),
    addEventListener() {},
    dispatchEvent: evento => eventos.push(evento),
  };
  const window = {
    matchMedia: () => ({ matches: true }),
    addEventListener() {}, setInterval() {}, clearInterval() {},
    requestAnimationFrame: callback => { quadros.push(callback); return quadros.length; },
    cancelAnimationFrame() {},
    HortaInteligente: {
      criarFonteDados: () => ({ tipoFonte: "arduino", iniciar() {} }),
      inicializacao: {
        configurarFonte() {}, informarEstadoDaFonte() {},
        confirmarPrimeiraLeitura: () => { confirmacoes++; },
        informarFalha: mensagem => { throw new Error(mensagem); },
      },
    },
  };
  const contexto = vm.createContext({
    window, document, globalThis: window,
    CustomEvent: class { constructor(type, opcoes) { this.type = type; this.detail = opcoes.detail; } },
    console: { error: (...args) => { throw new Error(args.map(String).join(" ")); } },
  });
  for (const arquivo of ["ciclo-iluminacao.js", "principal.js"]) {
    vm.runInContext(readFileSync(path.join(__dirname, "..", arquivo), "utf8"), contexto, { filename: arquivo });
  }
  return {
    api: window.HortaInteligente, eventos, obter,
    confirmacoes: () => confirmacoes,
    renderizar() { while (quadros.length) quadros.shift()(); },
    abrirDetalhes() { botaoDetalhes.dispatchEvent({ type: "click" }); },
  };
}

const leitura = (bombaLigada, numeroLeitura = 1) => ({
  umidadeSolo: 90, valorBrutoSensor: 929, bombaLigada,
  iluminacaoLigada: null, horarioRtc: null,
  horarioIluminacaoInicio: null, horarioIluminacaoFim: null,
  estadoArduino: { conexao: "conectado", porta: "COM3", recebendoDados: true },
  numeroLeitura, intervaloAtualizacao: 4000, fonteDados: "arduino-serial",
});

test("Arduino com bomba desconhecida libera o painel e não apresenta repouso confirmado", () => {
  const painel = prepararPainel();
  assert.equal(painel.api.receberDadosHorta(leitura(null)), true);
  painel.renderizar();
  assert.equal(painel.confirmacoes(), 1);
  assert.equal(painel.obter("#estado-bomba").textContent, "Estado indisponível");
  assert.equal(painel.obter("#descricao-bomba").textContent, "A fonte não informou o estado da bomba");
  painel.abrirDetalhes();
  assert.equal(painel.obter("#valor-metrica-um").textContent, "Não informada");
  assert.equal(painel.obter("#estado-painel-detalhes").textContent, "Estados não informados");
  assert.equal(painel.obter("#valor-painel-detalhes").textContent, "--");
});

test("contrato só permite bomba desconhecida explicitamente na fonte Arduino", () => {
  const { api } = prepararPainel();
  assert.equal(api.leituraDaHortaValida(leitura(null)), true);
  for (const valor of [undefined, "desconhecida", "", 2, {}]) {
    assert.equal(api.leituraDaHortaValida(leitura(valor)), false);
  }
  assert.equal(api.leituraDaHortaValida({ ...leitura(null), fonteDados: "simulador" }), false);
  assert.equal(api.leituraDaHortaValida(leitura(false)), true);
  assert.equal(api.leituraDaHortaValida(leitura(true)), true);
});

test("ausência de telemetria não gera falso desligamento nem ativação da bomba", () => {
  const painel = prepararPainel();
  for (const [indice, estado] of [true, null, false, true, false].entries()) {
    assert.equal(painel.api.receberDadosHorta(leitura(estado, indice + 1)), true);
    painel.renderizar();
  }
  const alteracoes = painel.eventos.filter(evento => evento.type === "eventohorta" && evento.detail.tipo === "atuador" && evento.detail.alvo === "bomba");
  assert.deepEqual(alteracoes.map(evento => evento.detail.ligado), [true, false]);
});
