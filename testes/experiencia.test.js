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

test("cada peça abre três vistas locais e uma leitura antiga perde a contagem", async () => {
  const { existsSync } = require("node:fs");
  const { join } = require("node:path");
  const { ordem, pecas, leituraVisivel } = await import("../santuario-3d/experiencia/conteudo.js");
  assert.equal(pecas.size,9);
  for (const id of ordem) {
    const { vistas, detalhes }=pecas.get(id);
    assert.equal(vistas.length,3);
    for (const { arquivo, pontos } of vistas) {
      assert.ok(existsSync(join(__dirname,"..","recursos","experiencia",arquivo)),arquivo);
      for (const [chave, xy] of Object.entries(pontos)) {
        assert.ok(detalhes[chave]);
        assert.ok(xy.every(v=>v>=0 && v<=1),`${id} ${chave}: ${xy}`);
      }
    }
  }
  const dados={bomba:"Ligada",tomFase:"reposicao",santuario:{titulo:"Repondo água",
    observacao:"Último estado observado",contagem:{segundos:8,rotulo:"Tempo até o corte de segurança"}}};
  assert.equal(leituraVisivel({...dados,atual:true},pecas.get("bomba")).contagem,"Tempo até o corte de segurança: 8 s");
  assert.deepEqual(leituraVisivel(dados,pecas.get("bomba")),{
    estado:"Repondo água",observacao:"Último estado observado · Bomba · comando: Ligada",contagem:"",tom:"",
  });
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
