"use strict";

const { test }=require("node:test");
const assert=require("node:assert/strict");
const modulo=()=>import("../santuario-3d/experiencia/lcd.js");

test("o visor visual representa as sete fases com linhas de até 16 caracteres",async()=>{
  const { linhasDoVisor }=await modulo();
  const fases={
    NORMAL:["EDEN","Ciclos: 12450"],
    CONFIRMACAO:["Nivel agua baixo","Confirmando..."],
    REPOSICAO:["Repondo agua...","Restam: 04s"],
    REARME:["Nivel atingido!","Rearme em: 04s"],
    AGUARDA_NIVEL:["Aguardando nivel","Nivel agua baixo"],
    PROTECAO:["Modo protecao","Nivel agua baixo"],
    REARME_PROTECAO:["Modo protecao","Rearme em: 04s"],
  };
  for(const [fase,esperadas] of Object.entries(fases)) {
    const linhas=linhasDoVisor({atual:true,lcd:"Disponível",santuario:{fase,contagem:{segundos:4},acionamentos:"12.450"}});
    assert.deepEqual(linhas,esperadas);
    assert.ok(linhas.every(linha=>linha.length<=16));
  }
  assert.deepEqual(linhasDoVisor({atual:true,lcd:"Disponível",santuario:{fase:"NORMAL",acionamentos:"4.294.967.295"}}),
    ["EDEN","Ciclos: 4294M"]);
});

test("o visor troca somente a página de marca do V6",async()=>{
  const { linhasDoVisor }=await modulo();
  const marca=["     Horta      ","  Inteligente   "];
  const estado=["Repondo agua... ","   Restam: 8s   "];
  assert.deepEqual(linhasDoVisor({atual:true,linhasLCD:marca}),["      EDEN      ","                "]);
  assert.equal(linhasDoVisor({atual:true,linhasLCD:estado}),estado);
});

test("em pausa, desconectado ou com LCD indisponível não mantém luz nem contagem antiga",async()=>{
  const { linhasDoVisor }=await modulo();
  const santuario={fase:"REPOSICAO",contagem:{segundos:0}};
  assert.equal(linhasDoVisor(),null);
  assert.equal(linhasDoVisor({atual:false,lcd:"Disponível",santuario}),null);
  assert.equal(linhasDoVisor({atual:true,lcd:"Indisponível",santuario}),null);
  assert.deepEqual(linhasDoVisor({atual:true,lcd:"Disponível",santuario}),["Repondo agua...","Restam: 00s"]);
  assert.deepEqual(linhasDoVisor({atual:true,lcd:"Disponível",santuario:{fase:"REARME"}}),["Nivel atingido!",""]);
});

test("a perspectiva do visor ajusta os quatro cantos sem distorcer a área clicável",async()=>{
  const { matrizDoVisor }=await modulo();
  const cantos=[[25,32],[269,45],[241,106],[21,112]];
  const m=matrizDoVisor(cantos,160,44);
  for(const [index,[u,v]] of [[0,0],[160,0],[160,44],[0,44]].entries()) {
    const denominador=m[3]*u+m[7]*v+1;
    const x=(m[0]*u+m[4]*v+m[12])/denominador;
    const y=(m[1]*u+m[5]*v+m[13])/denominador;
    assert.ok(Math.abs(x-cantos[index][0])<.001);
    assert.ok(Math.abs(y-cantos[index][1])<.001);
  }
  assert.equal(matrizDoVisor([[0,0],[0,0],[0,0],[0,0]],160,44),null);
});

test("as vistas principais levam a projeção do visor no enquadramento local",async()=>{
  const { visorEstufa }=await import("../santuario-3d/experiencia/visor-estufa.js");
  const { vistasBancada }=await import("../santuario-3d/experiencia/bancada.js");
  const { vistasPecas }=await import("../santuario-3d/experiencia/pecas-vistas.js");
  for(const quad of [visorEstufa,vistasBancada[0].visor,...vistasPecas.lcd.map(vista=>vista.visor)]) {
    assert.equal(quad.length,4);
    assert.ok(quad.every(p=>p.length===2 && p.every(n=>n>0 && n<1)));
  }
});
