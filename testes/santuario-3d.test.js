"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { fases } = require("./fixture-v5");

test("registro mantém IDs de malha, câmeras e navegação circular", async () => {
  const { componentes, proximoComponente } = await import("../santuario-3d/registro.js");
  const ids = ["aquario", "jiboia", "boia", "arduino", "rele", "bomba", "mangueira", "lcd", "reservatorio"];
  assert.deepEqual(componentes.map(item => item.id), ids);
  for (const item of componentes) {
    assert.equal(item.grupo, item.id);
    assert.equal(item.textoDidatico, null);
    assert.equal(item.ordemRoteiro, null);
    assert.equal(item.ancora.length, 3);
    assert.ok([...item.ancora, ...item.alvo, ...item.posicao].every(Number.isFinite));
    assert.ok(Math.hypot(...item.posicao.map((coord, eixo) => coord - item.alvo[eixo])) >= item.minimo);
  }
  assert.equal(proximoComponente(null, 1).id, "aquario");
  assert.equal(proximoComponente("aquario", -1).id, "reservatorio");
  assert.equal(proximoComponente("reservatorio", 1).id, "aquario");
  assert.equal(proximoComponente("aquario", 1, ["aquario", "arduino"]).id, "arduino");
  assert.equal(proximoComponente(null, 1, []), undefined);
});

test("adaptador reaproveita as sete fases e retira os efeitos quando perde atualidade", async () => {
  const { adaptarEstado } = await import("../santuario-3d/estado.js");
  const contagem = { segundos: 2, limite: 10, rotulo: "Tempo até o corte" };
  const destaqueEsperado = {
    NORMAL: null, CONFIRMACAO: "boia", REPOSICAO: "rele", REARME: "boia",
    AGUARDA_NIVEL: "boia", PROTECAO: "rele", REARME_PROTECAO: "rele",
  };
  for (const [fase, [nivel,,, restante]] of Object.entries(fases)) {
    const dados = {
      atual: true, origem: "Demonstração", nivel: nivel === "BAIXO" ? "Baixo" : "Normal", lcd: "Disponível",
      santuario: { fase, titulo: fase, observacao: "Último estado observado às 12:00:00", contagem: restante === "NA" ? null : contagem },
    };
    const atual = adaptarEstado(dados);
    assert.equal(atual.fase, fase);
    assert.equal(atual.destaque, destaqueEsperado[fase]);
    assert.equal(atual.reposicao, fase === "REPOSICAO");
    assert.equal(atual.nivelBaixo, nivel === "BAIXO");
    assert.equal(atual.visorDisponivel, true);
    assert.equal(atual.contagem, dados.santuario.contagem);
    const anterior = adaptarEstado({ ...dados, atual: false });
    assert.equal(anterior.contagem, null);
    assert.equal(anterior.reposicao, false);
    assert.equal(anterior.nivelBaixo, false);
    assert.equal(anterior.visorDisponivel, false);
    assert.equal(anterior.destaque, null);
    assert.equal(anterior.fase, "");
    assert.equal(anterior.estado, fase);
    assert.equal(anterior.origem, "Demonstração");
    assert.match(anterior.observacao, /12:00:00/);
  }
});

test("picking ignora vidro decorativo e resolve proxies e oclusão pela frente", async () => {
  const { selecionarIntersecao } = await import("../santuario-3d/interacao.js");
  const vidro = { id: null, transparente: true };
  const parede = { id: null, transparente: false };
  const aquario = { id: "aquario", transparente: true };
  const boia = { id: "boia", transparente: false };
  assert.equal(selecionarIntersecao([vidro, aquario, boia]), "boia");
  assert.equal(selecionarIntersecao([vidro, parede, boia]), null);
  assert.equal(selecionarIntersecao([aquario, parede, boia]), "aquario");
  assert.equal(selecionarIntersecao([aquario]), "aquario");
  assert.equal(selecionarIntersecao([vidro]), null);
  assert.equal(selecionarIntersecao([]), null);
});

test("órbita mantém a distância de inspeção e easing fixa os extremos", async () => {
  const { limitarOrbita, suavizar } = await import("../santuario-3d/interacao.js");
  assert.deepEqual(limitarOrbita({ theta: -.9, phi: 1.6, radius: .1 }, 2.5), { theta: -.33, phi: 1.37, radius: 2.5 });
  assert.deepEqual(limitarOrbita({ theta: .9, phi: .4, radius: 70 }, 2.5), { theta: .77, phi: .69, radius: 16 });
  assert.deepEqual([-.1, 0, .5, 1, 2].map(suavizar), [0, 0, .5, 1, 1]);
  assert.ok(suavizar(.25) < .25 && suavizar(.75) > .75);
});
