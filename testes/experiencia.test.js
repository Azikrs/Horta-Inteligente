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
  assert.deepEqual(estado.atual,{tela:"peca",id:"rele",vista:0,zoom:1});
  estado=pronto(mudar(estado,{tipo:"voltar"}));
  assert.deepEqual(estado.atual,{tela:"bancada",vista:2,selecionado:"arduino",zoom:1.2});
  assert.equal(pronto(mudar(estado,{tipo:"voltar"})).atual.tela,"santuario");
});

test("há sete capítulos públicos com vistas locais e nenhuma subdivisão de placa", async () => {
  const { existsSync } = require("node:fs");
  const { join } = require("node:path");
  const { pecas } = await import("../santuario-3d/experiencia/conteudo.js");
  assert.deepEqual([...pecas.keys()],["aquario","boia","arduino","rele","bomba","reservatorio","lcd"]);
  assert.deepEqual(pecas.get("aquario").partes,["aquario","jiboia"]);
  assert.deepEqual(pecas.get("reservatorio").partes,["reservatorio","mangueira"]);
  for (const { id,vistas } of pecas.values()) {
    assert.equal(vistas.length,id==="reservatorio"?3:2);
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

test("cada ângulo permite clicar diretamente no Arduino e na bomba", async () => {
  const { alvoDaFoto, listaDeVistas } = await import("../santuario-3d/experiencia/conteudo.js");
  for (const vista of listaDeVistas({tela:"bancada"})) {
    for (const id of ["arduino","bomba"]) {
      for (const [largura,altura] of [[1080,675],[440,275]]) {
        assert.equal(alvoDaFoto(vista,...vista.pontos[id],largura,altura),id);
      }
    }
    assert.equal(alvoDaFoto(vista,.08,.1,1080,675),undefined);
  }
});

test("passar o cursor fora dos pontos não destaca o aquário pela área de clique", async () => {
  const { alvoDaFoto, listaDeVistas } = await import("../santuario-3d/experiencia/conteudo.js");
  const [vista] = listaDeVistas({tela:"bancada"});
  assert.equal(alvoDaFoto(vista,.39,.24,1080,675),"aquario");
  assert.equal(alvoDaFoto(vista,.39,.24,1080,675,{apenasPontos:true}),undefined);
  assert.equal(alvoDaFoto(vista,...vista.pontos.aquario,1080,675,{apenasPontos:true}),"aquario");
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

test("a órbita só recua após uma janela ativa lenta e ignora os intervalos parados", async () => {
  const { vigiarOrbita } = await import("../santuario-3d/experiencia/ritmo.js");
  const observar=vigiarOrbita();
  let agora=0;
  for(let i=0;i<180;i++) assert.ok(observar(agora+=1000/30,true));
  assert.ok(observar(agora+=55000,false));
  for(let i=0;i<59;i++) assert.ok(observar(agora+=50,true));
  assert.equal(observar(agora+=50,true),false);
});
