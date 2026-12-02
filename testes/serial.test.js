"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { setTimeout: esperar } = require("node:timers/promises");
const { interpretarLinhaArduino, criarServicoSerial } = require("../serial-arduino");
const { fases, linhaV5 } = require("./fixture-v5");
const { fases: fasesV6, linhaV6 } = require("./fixture-v6");
const { interpretarV6 } = require("../parser-v6");
const interpretar = linha => interpretarLinhaArduino(linha, "COM3");

test("interpreta as sete fases e seus campos conforme o V5", () => {
  for (const [fase, [nivel, bomba, estado, restante]] of Object.entries(fases)) {
    const dados = interpretar(linhaV5(fase));
    assert.equal(dados.fase, fase);
    assert.equal(dados.nivel, nivel);
    assert.equal(dados.estado, estado);
    assert.equal(dados.bombaLigada, bomba === "LIGADA");
    assert.equal(dados.restanteS, restante === "NA" ? null : Number(restante));
    assert.equal(dados.acionamentos, 12);
    assert.equal(dados.tempoLigadoS, 108);
    assert.equal(dados.desdeUltimoS, 5);
    assert.equal(dados.lcd, "OK");
    assert.equal(dados.estadoArduino.porta, "COM3");
    assert.equal(dados.fonteDados, "arduino-serial");
  }
});

test("aceita ordem diferente, espaços, CRLF e limites uint32, preservando NA e zero", () => {
  const primeira = linhaV5("NORMAL", { ACIONAMENTOS: 0, TEMPO_LIGADO_S: 0, DESDE_ULTIMO_S: "NA" });
  const dados = interpretar(primeira.split("; ").reverse().join(" ; ").replaceAll("=", " = ") + "\r\n");
  assert.equal(dados.acionamentos, 0);
  assert.equal(dados.desdeUltimoS, null);
  assert.equal(dados.restanteS, null);
  const emCurso = interpretar(linhaV5("REARME", {
    TEMPO_LIGADO_S: 4294967295, DESDE_ULTIMO_S: 0, RESTANTE_S: 0, LCD: "INDISPONIVEL",
  }));
  assert.equal(emCurso.tempoLigadoS, 4294967295);
  assert.equal(emCurso.restanteS, 0);
  assert.equal(emCurso.desdeUltimoS, 0);
  assert.equal(emCurso.lcd, "INDISPONIVEL");
});

test("rejeita campos ausentes, repetidos, desconhecidos e inconsistentes com o V5", () => {
  const normal = linhaV5();
  const invalidas = [
    normal.replace("; LCD=OK", ""), normal.replace("LCD=OK", "FASE=NORMAL"),
    normal.replace("LCD=OK", "OUTRO=OK"), normal.replace("BOMBA=DESLIGADA", "BOMBA=1"),
    linhaV5("NORMAL", { NIVEL: "CHEIO" }), linhaV5("NORMAL", { ACIONAMENTOS: -1 }),
    linhaV5("NORMAL", { TEMPO_LIGADO_S: 4294967296 }), linhaV5("NORMAL", { DESDE_ULTIMO_S: "NA" }),
    linhaV5("CONFIRMACAO", { RESTANTE_S: 1 }), linhaV5("REPOSICAO", { BOMBA: "DESLIGADA" }),
    linhaV5("REPOSICAO", { RESTANTE_S: 11 }), linhaV5("REARME_PROTECAO", { RESTANTE_S: 6 }),
    linhaV5("REARME", { RESTANTE_S: "NA" }), linhaV5("PROTECAO", { ESTADO: "AGUARDANDO" }),
    "ERRO LCD", "ERRO I2C", "Dispositivo I2C encontrado em 0x27",
    "BOMBA = Desigada; UMIDADE = 99%; BRUTO = 1014; LEITURAS = 4",
  ];
  for (const linha of invalidas) assert.equal(interpretar(linha), null, linha);
});

function preparar(t, opcoes = {}) {
  const portas = [], eventos = [];
  class Porta extends EventEmitter {
    constructor(config) { super(); this.config = config; this.isOpen = false; portas.push(this); }
    open(callback) { this.isOpen = true; callback(); }
    close(callback) { this.isOpen = false; this.emit("close"); callback?.(); }
    recebe(texto) { this.emit("data", Buffer.from(texto)); }
  }
  const servico = criarServicoSerial({
    publicar: evento => eventos.push(evento), ClassePorta: Porta, caminhoPorta: "COM_TESTE",
    intervaloReconexao: 10, ...opcoes,
  });
  t.after(() => servico.finalizar());
  servico.iniciar();
  return { portas, eventos, servico, leituras: () => eventos.filter(e => e.tipo === "leitura") };
}

test("V6 preserva as cinco fases do sketch e o LCD com espaços e sinal de igual", () => {
  for (const fase of Object.keys(fasesV6)) {
    const resultado = interpretar(linhaV6(fase) + "\r\n");
    assert.equal(resultado.fase, fase);
    assert.equal(resultado.versao, "V6");
    assert.equal(resultado.linhasLCD.every(linha => linha.length === 16), true);
  }
  const linhaLCD = "   A=B          ";
  assert.equal(interpretar(linhaV6("NORMAL", { LCD_LINHA_2: linhaLCD })).linhasLCD[1], linhaLCD);
  assert.equal(interpretar(linhaV6()).desdeUltimoS, -1);
  assert.equal(interpretar(linhaV6("PROTECAO")).nivel, "NORMAL");
});

test("V6 rejeita números parciais, contagens inválidas, duplicatas e campos extras", () => {
  for (const campos of [
    { TEMPO_CICLO_SEG: "" }, { TEMPO_LIGADO_SEG: "25s" }, { TOTAL_REPOSICOES: 4294967296 },
    { FASE_AUTOMACAO: "REARME" }, { LCD_LINHA_2: "sem alinhamento" },
    { NIVEL_AGUA: "CHEIO" }, { BOMBA: "LIGADA" }, { ULTIMA_REPOSICAO_SEG: 0 },
    { TEMPO_RESTANTE_SEG: 2 }, { ADICIONAL: "NOVO" },
  ]) assert.ok(interpretarV6(linhaV6("NORMAL", campos)).erro);
  assert.equal(interpretarV6(linhaV6()+";BOMBA=DESLIGADA").erro, "campo duplicado");
  assert.ok(interpretarV6(linhaV6().slice(0, -7)).erro);
});

test("V6 suporta divisão em todos os bytes de um pacote e recupera após excesso", t => {
  const { portas, leituras, servico } = preparar(t);
  const linha = linhaV6("PAUSA") + "\r\n";
  const porta = portas[0];
  for (let i=1; i<linha.length; i++) {
    porta.recebe(linha.slice(0,i));
    assert.equal(leituras().length, i-1);
    porta.recebe(linha.slice(i));
    assert.equal(leituras().length, i);
  }
  porta.recebe("x".repeat(500) + "\n" + linhaV6("NORMAL", { LCD_LINHA_2: "" }) + "\n" + linha);
  const d = servico.diagnostico();
  assert.equal(d.validos, linha.length);
  assert.equal(d.rejeitados, 2);
  assert.equal(d.motivos["linha acima do limite"], 1);
  assert.equal(d.versao, "V6");
  assert.equal(d.ultimoBruto, linha.slice(0,-2));
});

test("a seleção manual fecha a porta anterior e não reabre após pedido de encerramento", async t => {
  const { servico, portas } = preparar(t);
  await servico.selecionarPorta("COM7");
  assert.equal(portas[0].isOpen, false);
  assert.equal(portas[1].isOpen, true);
  const troca = servico.selecionarPorta("COM8");
  await servico.finalizar();
  await troca;
  assert.equal(portas.length, 2);
  assert.equal(portas[1].isOpen, false);
});

test("recompõe fragmentos, ignora ruído/diagnóstico e preserva fases com mesmo contador e uptime", t => {
  const { portas, eventos, leituras } = preparar(t);
  const porta = portas[0];
  assert.equal(porta.config.baudRate, 9600);
  porta.recebe("ERRO LCD\r\nERRO I2C\nScanner I2C\n");
  assert.equal(leituras().length, 0);
  assert.equal(eventos.some(e => e.dados.estado === "conectado"), false);
  assert.deepEqual(eventos.filter(e => e.tipo === "diagnostico").map(e => e.dados.mensagem), ["ERRO LCD", "ERRO I2C"]);
  const linha = linhaV5();
  porta.recebe(linha.slice(0, 26));
  assert.equal(leituras().length, 0);
  porta.recebe(linha.slice(26) + "\r\n" + linhaV5("CONFIRMACAO") + "\n");
  porta.recebe("x".repeat(1000) + linha + "\n" + linhaV5("REPOSICAO") + "\n");
  assert.deepEqual(leituras().map(e => e.dados.fase), ["NORMAL", "CONFIRMACAO", "REPOSICAO"]);
});

test("sinaliza protocolo legado observado e se recupera na mesma porta quando chega o V5", t => {
  const { portas, eventos, leituras } = preparar(t);
  portas[0].recebe("; UMIDADE = 90%; BRUTO = 929; LEITURAS = 2\r\n");
  assert.equal(eventos.at(-1).dados.estado, "incompativel");
  assert.equal(leituras().length, 0);
  portas[0].recebe(linhaV5() + "\n");
  assert.equal(leituras().length, 1);
  assert.equal(portas.length, 1);
});

test("silêncio curto invalida a leitura sem fechar a porta, e o reinício recupera o fluxo", async t => {
  const { portas, eventos, leituras } = preparar(t, { tempoDesatualizado: 22, tempoSemLeitura: 130 });
  portas[0].recebe(linhaV5("REPOSICAO") + "\n");
  await esperar(35);
  assert.equal(eventos.at(-1).dados.estado, "desatualizado");
  assert.equal(portas[0].isOpen, true);
  portas[0].recebe(linhaV5("NORMAL", { ACIONAMENTOS: 0, TEMPO_LIGADO_S: 0, DESDE_ULTIMO_S: "NA" }) + "\n");
  assert.equal(leituras().length, 2);
  assert.equal(portas.length, 1);
});

test("troca de tentativa descarta fragmentos e remove listeners das portas antigas", async t => {
  const { portas, leituras } = preparar(t);
  const linha = linhaV5();
  for (let i = 0; i < 3; i++) {
    const antiga = portas[i];
    const callbackAntigo = antiga.listeners("data")[0];
    antiga.recebe(linha.slice(0, 30));
    antiga.close();
    await esperar(30);
    assert.equal(portas.length, i + 2);
    for (const nome of ["data", "error", "close"]) assert.equal(antiga.listenerCount(nome), 0);
    callbackAntigo(Buffer.from(linha + "\n"));
    portas[i + 1].recebe(linha.slice(30) + "\n");
    assert.equal(leituras().length, i);
    portas[i + 1].recebe(linha + "\n");
  }
  assert.equal(leituras().length, 3);
});
