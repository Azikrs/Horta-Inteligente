import { escreverMatrizLCD } from "./matriz-lcd.js";

const fixas = {
  CONFIRMACAO:["Nivel agua baixo","Confirmando..."],
  AGUARDA_NIVEL:["Aguardando nivel","Nivel agua baixo"],
  PROTECAO:["Modo protecao","Nivel agua baixo"],
};

export function linhasDoVisor(dados={}) {
  if(dados.atual!==true) return null;
  if(dados.linhasLCD) {
    const [primeira, segunda]=dados.linhasLCD;
    // A identificação antiga vira Éden no visor virtual. Os pacotes e as demais páginas permanecem intactos.
    if (primeira.trim()==="Horta" && segunda.trim()==="Inteligente") {
      return ["      EDEN      ", "                "];
    }
    return dados.linhasLCD;
  }
  if(dados.lcd!=="Disponível") return null;
  const { fase, contagem, acionamentos }=dados.santuario ?? {};
  const segundos=Number.isInteger(contagem?.segundos) && contagem.segundos>=0
    ? String(contagem.segundos).padStart(2,"0") : "";
  if(fase==="REPOSICAO") return ["Repondo agua...",segundos ? `Restam: ${segundos}s` : ""];
  if(fase==="REARME" || fase==="REARME_PROTECAO") return [
    fase==="REARME" ? "Nivel atingido!" : "Modo protecao",segundos ? `Rearme em: ${segundos}s` : "",
  ];
  if(fase==="NORMAL") {
    const digitos=String(acionamentos ?? "").replace(/\D/g,"");
    const ciclos=Number(digitos);
    // O V5 não transmite qual das três páginas normais está aberta.
    return ["EDEN",digitos ? `Ciclos: ${ciclos<=99999999 ? ciclos : Math.floor(ciclos/1000000)+"M"}` : ""];
  }
  return fixas[fase] ?? null;
}

export function matrizDoVisor([[x0,y0],[x1,y1],[x2,y2],[x3,y3]], largura, altura) {
  const dx=x0-x1+x2-x3, dy=y0-y1+y2-y3;
  const ax=x1-x2, ay=y1-y2, bx=x3-x2, by=y3-y2;
  const det=ax*by-bx*ay;
  if(Math.abs(det)<.000001) return null;
  const g=(dx*by-bx*dy)/det, h=(ax*dy-dx*ay)/det;
  return [
    (x1-x0+g*x1)/largura,(y1-y0+g*y1)/largura,0,g/largura,
    (x3-x0+h*x3)/altura,(y3-y0+h*y3)/altura,0,h/altura,
    0,0,1,0,x0,y0,0,1,
  ];
}

export function criarVisor(superficie) {
  const visor=document.createElement("div");
  visor.className="experiencia-visor";
  visor.setAttribute("role","img");
  visor.hidden=true;
  const linhas=[document.createElement("span"),document.createElement("span")];
  const pixels=document.createElement("canvas");
  pixels.width=192;
  pixels.height=44;
  pixels.setAttribute("aria-hidden","true");
  let anterior="", transformacao="";
  visor.append(pixels,...linhas);
  superficie.append(visor);

  return (foto, cantos, texto, cobrir=false)=>{
    if(!foto || !cantos || !texto) { visor.hidden=true; return; }
    const caixa=foto.getBoundingClientRect(), base=superficie.getBoundingClientRect();
    if(!caixa.width || !caixa.height || !foto.naturalWidth) { visor.hidden=true; return; }
    const escala=Math.max(caixa.width/foto.naturalWidth,caixa.height/foto.naturalHeight);
    const largura=cobrir ? foto.naturalWidth*escala : caixa.width;
    const altura=cobrir ? foto.naturalHeight*escala : caixa.height;
    const esquerda=caixa.left-base.left+(caixa.width-largura)/2;
    const topo=caixa.top-base.top+(caixa.height-altura)/2;
    const pontos=cantos.map(([x,y])=>[esquerda+x*largura,topo+y*altura]);
    const matriz=matrizDoVisor(pontos,160,44);
    visor.hidden=!matriz;
    if(!matriz) return;
    const resultado=`matrix3d(${matriz.join(",")})`;
    if(resultado!==transformacao) {
      visor.style.transform=resultado;
      transformacao=resultado;
    }
    for(let i=0;i<linhas.length;i++) {
      if(linhas[i].textContent!==texto[i]) linhas[i].textContent=texto[i];
    }
    const assinatura=texto.join("|");
    if(assinatura!==anterior) {
      const contexto=pixels.getContext("2d");
      if(contexto) escreverMatrizLCD(contexto,texto);
      anterior=assinatura;
    }
    const descricao=`LCD reconstruído pela telemetria: ${texto.filter(Boolean).join(" · ")}`;
    if(visor.getAttribute("aria-label")!==descricao) visor.setAttribute("aria-label",descricao);
  };
}
