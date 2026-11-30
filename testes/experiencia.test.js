"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const modulo = () => import("../santuario-3d/experiencia/estado.js");

test("o retorno de uma peça restaura a vista, a seleção e o zoom da bancada", async () => {
  const { iniciarExperiencia, mudarExperiencia:mudar } = await modulo();
  const pronto = estado => mudar(estado,{tipo:"pronto",revisao:estado.revisao});
  let estado=pronto(mudar(iniciarExperiencia(),{tipo:"explorar"}));
  estado=pronto(mudar(estado,{tipo:"vista",vista:2}));
  estado=mudar(estado,{tipo:"zoom",fator:1.2});
  estado=pronto(mudar(estado,{tipo:"inspecionar",id:"arduino"}));
  assert.equal(estado.atual.tela,"peca");
  estado=pronto(mudar(estado,{tipo:"vista",vista:1,detalhe:"usb"}));
  assert.equal(estado.atual.detalhe,"usb");
  estado=pronto(mudar(estado,{tipo:"voltar"}));
  assert.deepEqual(estado.atual,{tela:"bancada",vista:2,selecionado:"arduino",zoom:1.2});
  assert.equal(pronto(mudar(estado,{tipo:"voltar"})).atual.tela,"santuario");
});

test("Esc e saídas invalidam carregamentos atrasados, e falhar conserva a vista atual", async () => {
  const { iniciarExperiencia, mudarExperiencia:mudar } = await modulo();
  const inicial=iniciarExperiencia();
  const transicao=mudar(inicial,{tipo:"explorar"});
  assert.equal(mudar(transicao,{tipo:"explorar"}),transicao);
  const cancelado=mudar(transicao,{tipo:"voltar"});
  assert.equal(mudar(cancelado,{tipo:"pronto",revisao:transicao.revisao}),cancelado);
  const nova=mudar(cancelado,{tipo:"explorar"});
  const erro=mudar(nova,{tipo:"falha",revisao:nova.revisao});
  assert.equal(erro.atual.tela,"santuario");
  assert.equal(erro.destino,null);
  const saida=mudar(nova,{tipo:"sair"});
  assert.equal(mudar(saida,{tipo:"pronto",revisao:nova.revisao}),saida);
});
