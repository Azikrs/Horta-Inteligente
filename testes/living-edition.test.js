"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");

test("o período da estufa muda nos limites da hora local", async () => {
  const { periodoDaEstufa, caminhoDaEstufa } = await import("../santuario-3d/experiencia/cenarios.js");
  for (const [hora,minuto,periodo] of [
    [0,0,"noite"],[5,59,"noite"],[6,0,"dia"],[16,59,"dia"],
    [17,0,"entardecer"],[18,59,"entardecer"],[19,0,"noite"],[23,59,"noite"],
  ]) {
    assert.equal(periodoDaEstufa(new Date(2026,10,30,hora,minuto)),periodo);
  }
  assert.equal(caminhoDaEstufa("santuario","dia"),"recursos/apresentacao/santuario.webp");
  assert.equal(caminhoDaEstufa("estacao","noite"),"recursos/apresentacao/estacao-noite.webp");
});

test("Estação e Santuário projetam o mesmo estado por quadriláteros próprios", async () => {
  const { matrizDoVisor, linhasDoVisor } = await import("../santuario-3d/experiencia/lcd.js");
  const { visorEstufa, visorEstacao } = await import("../santuario-3d/experiencia/visor-estufa.js");
  const entrada = { atual:true, lcd:"Disponível", santuario:{ fase:"REPOSICAO",contagem:{segundos:4} } };
  const linhas = linhasDoVisor(entrada);
  assert.deepEqual(linhas,["Repondo agua...","Restam: 04s"]);
  assert.notDeepEqual(visorEstufa,visorEstacao);
  for (const cena of [visorEstufa,visorEstacao]) {
    assert.equal(cena.length,4);
    const px = cena.map(([x,y])=>[x*1600,y*1000]);
    const m = matrizDoVisor(px,160,44);
    for (const [i,[x,y]] of [[0,0],[160,0],[160,44],[0,44]].entries()) {
      const w = m[3]*x+m[7]*y+1;
      assert.ok(Math.abs((m[0]*x+m[4]*y+m[12])/w-px[i][0])<.001);
      assert.ok(Math.abs((m[1]*x+m[5]*y+m[13])/w-px[i][1])<.001);
    }
  }
  assert.equal(linhasDoVisor({...entrada,atual:false}),null);
  assert.equal(linhasDoVisor({...entrada,lcd:"Indisponível"}),null);
});

test("o bitmap descarta qualquer caractere além das 16 colunas", async () => {
  const { escreverMatrizLCD } = await import("../santuario-3d/experiencia/matriz-lcd.js");
  const desenhar = texto => {
    const pixels = [];
    escreverMatrizLCD({ clearRect() {}, fillRect(x,y){ pixels.push([x,y]); } }, [texto,"04s"]);
    return pixels;
  };
  const tamanho = "ABCDEFGHIJKLMNOP";
  const pixels = desenhar(tamanho);
  assert.ok(pixels.length>0 && pixels.every(([x,y])=>x>=0 && x<192 && y>=0 && y<44));
  assert.deepEqual(desenhar(tamanho+"ABC"),pixels);
});

test("a acústica segue a Estação e volta ao bypass em outras áreas", () => {
  const { proporcaoDaSala } = require("../ambiente-musical");
  assert.equal(proporcaoDaSala({ ativa:true,pagina:"estacao" }),.14);
  assert.equal(proporcaoDaSala({ ativa:true,pagina:"estacao",imersivo:true }),.19);
  for (const pagina of ["santuario","dashboard","ambiente"]) {
    assert.equal(proporcaoDaSala({ ativa:true,pagina }),0);
  }
  assert.equal(proporcaoDaSala({ ativa:false,pagina:"estacao" }),0);
  assert.equal(proporcaoDaSala({ ativa:true,pagina:"estacao",ambiente:true }),0);
});

test("falha do convolver preserva o caminho seco em ganho unitário", () => {
  const { criarMistura } = require("../ambiente-musical");
  const saida = {};
  const conexoes = [];
  const seco = { gain: {value:1}, connect: no => conexoes.push(no) };
  const entrada = { connect: no => conexoes.push(no) };
  const mistura = criarMistura({
    createGain: () => seco,
    createConvolver: () => { throw Error("sem convolver"); },
  }, entrada, saida);
  assert.equal(mistura.ajustar(.14),0);
  assert.deepEqual(mistura.obterEstado(),{ proporcao:0,indisponivel:true });
  assert.deepEqual(conexoes,[saida,seco]);
  assert.equal(seco.gain.value,1);
});
