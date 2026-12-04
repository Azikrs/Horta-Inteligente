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
  estado=pronto(mudar(estado,{tipo:"vista",vista:1}));
  estado=pronto(mudar(estado,{tipo:"capitulo",passo:1}));
  assert.deepEqual(estado.atual,{tela:"peca",id:"boia",vista:0,zoom:1});
  estado=pronto(mudar(estado,{tipo:"voltar"}));
  assert.deepEqual(estado.atual,{tela:"bancada",vista:2,selecionado:"arduino",zoom:1.2});
  assert.equal(pronto(mudar(estado,{tipo:"voltar"})).atual.tela,"santuario");
});

test("há nove capítulos na ordem da apresentação e todos têm vistas locais", async () => {
  const { existsSync } = require("node:fs");
  const { join } = require("node:path");
  const { pecas } = await import("../santuario-3d/experiencia/conteudo.js");
  assert.deepEqual([...pecas.keys()],["arduino","boia","rele","bomba","lcd","reservatorio","mangueira","aquario","jiboia"]);
  for (const { id,vistas } of pecas.values()) {
    assert.equal(vistas.length,2,id);
    for (const { arquivo } of vistas) {
      assert.ok(existsSync(join(__dirname,"..","recursos","apresentacao",arquivo)),arquivo);
    }
  }
});

test("telemetria antiga usa horário, perde a cor atual e remove a contagem", async () => {
  const { pecas, leituraVisivel } = await import("../santuario-3d/experiencia/conteudo.js");
  const dados={bomba:"Ligada",tomFase:"reposicao",santuario:{titulo:"Repondo água",
    observacao:"Último estado observado às 14:26:00",contagem:{segundos:8,rotulo:"Tempo até o corte de segurança"}}};
  assert.equal(leituraVisivel({...dados,atual:true},pecas.get("bomba")).contagem,"Tempo até o corte de segurança: 8 s");
  assert.deepEqual(leituraVisivel(dados,pecas.get("bomba")),{
    estado:"Sem dados atuais",observacao:"Repondo água · Último estado observado às 14:26:00",contagem:"",tom:"",
  });
  assert.equal(leituraVisivel({},pecas.get("reservatorio")).observacao,"O sistema não mede esse nível.");
});

test("cada ângulo tem uma área própria para os nove componentes", async () => {
  const { formaDaPeca, listaDeVistas, pecas } = await import("../santuario-3d/experiencia/conteudo.js");
  for (const vista of listaDeVistas({tela:"bancada"})) {
    for (const id of pecas.keys()) assert.match(formaDaPeca(vista,id),/^M.+Z$/);
  }
});

test("Flow ao vivo não usa telemetria simulada, antiga ou pausada e só destaca água com comando ativo", async () => {
  const { cicloReal } = await import("../santuario-3d/experiencia/flow.js");
  const base={atual:true,versao:"V6",bomba:"Ligada",santuario:{fase:"REPONDO"}};
  assert.deepEqual(cicloReal(base).trajetos,["agua"]);
  for (const alteracao of [{atual:false},{versao:"V5"},{demonstracao:true},{pausado:true},{bomba:"Desligada"}]) {
    assert.deepEqual(cicloReal({...base,...alteracao}).trajetos,[]);
  }
  const protecao=cicloReal({...base,bomba:"Desligada",santuario:{fase:"PROTECAO"}});
  assert.equal(protecao.nome,"Proteção ativa");
  assert.deepEqual(protecao.trajetos,[]);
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

test("o retorno cinematográfico mantém a bancada montada até seu término", async () => {
  const { iniciarExperiencia, mudarExperiencia:mudar } = await modulo();
  let estado=mudar(iniciarExperiencia(),{tipo:"explorar"});
  estado=mudar(estado,{tipo:"pronto",revisao:estado.revisao});
  const retorno=mudar(estado,{tipo:"santuario"});
  assert.equal(retorno.atual.tela,"bancada");
  assert.equal(retorno.destino.atual.tela,"santuario");
  assert.equal(mudar(retorno,{tipo:"santuario"}),retorno);
  assert.equal(mudar(retorno,{tipo:"pronto",revisao:retorno.revisao}).atual.tela,"santuario");
});

test("a órbita só recua após uma janela ativa lenta e ignora os intervalos parados", async () => {
  const { vigiarOrbita } = await import("../santuario-3d/experiencia/ritmo.js");
  const observar=vigiarOrbita();
  let agora=0;
  for(let i=0;i<180;i++) assert.ok(observar(agora+=1000/30,true));
  assert.ok(observar(agora+=55000,false));
  for(let i=0;i<59;i++) assert.ok(observar(agora+=50,true));
  assert.equal(observar(agora+=50,true),false);
});
