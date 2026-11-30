"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");

const carregar = () => import("../santuario-3d/studio/modelo.js");

test("a órbita limita altura e distância e preserva a rotação de retorno", async () => {
  const { limitarPose, tresQuartos, pontos } = await carregar();
  assert.deepEqual(limitarPose(tresQuartos), tresQuartos);
  assert.deepEqual(limitarPose({theta:-3.8,phi:2,distancia:4}),{theta:-3.8,phi:1.38,distancia:43});
  assert.deepEqual(limitarPose({theta:9,phi:0,distancia:1000}),{theta:9,phi:.27,distancia:195});
  assert.deepEqual(pontos.map(p => p.id),["pcb","usb","alimentacao","headers","chip","reset","passivos"]);
});

test("ao sair, cancela o carregamento e devolve o Explorador apenas uma vez", async () => {
  const { iniciarSessao } = await carregar();
  const passos=[];
  const sessao=iniciarSessao({suspender:() => passos.push("pausa"),restaurar:() => passos.push("retorno")});
  sessao.sinal.addEventListener("abort",() => passos.push("libera"));
  assert.equal(sessao.sinal.aborted,false);
  assert.equal(sessao.encerrar(),true);
  assert.equal(sessao.encerrar(),false);
  assert.deepEqual(passos,["pausa","libera","retorno"]);
});

test("a perda de contexto libera a cena e encaminha para imagens", async () => {
  const { iniciarSessao } = await carregar();
  const etapas=[];
  const sessao=iniciarSessao({
    restaurar:() => assert.fail("O retorno normal não deve rodar sem WebGL."),
    fallback:motivo => etapas.push(motivo),
  });
  sessao.sinal.addEventListener("abort",() => etapas.push("liberou WebGL"));
  sessao.encerrar("Contexto perdido");
  assert.equal(sessao.sinal.aborted,true);
  assert.deepEqual(etapas,["liberou WebGL","Contexto perdido"]);
});

test("pausa conserva a última leitura e retira a cor de estado atual", async () => {
  const { tituloLeitura } = await carregar();
  const entrada={atual:true,origem:"Demonstração",tomFase:"falha",conexao:"Conectado",
    santuario:{titulo:"Proteção ativa",observacao:"Último estado observado às 12:00:00"}};
  assert.equal(tituloLeitura(entrada).tom,"falha");
  const pausado=tituloLeitura({...entrada,atual:false});
  assert.equal(pausado.atual,false);
  assert.equal(pausado.tom,"");
  assert.equal(pausado.fonte,"Demonstração");
  assert.equal(pausado.titulo,"Proteção ativa");
  assert.equal(pausado.observacao,"Último estado observado às 12:00:00");
  assert.equal(tituloLeitura().observacao,"Sem dados atuais");
});
