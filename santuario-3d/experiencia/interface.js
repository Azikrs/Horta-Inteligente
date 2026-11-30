import { iniciarExperiencia, mudarExperiencia } from "./estado.js";
import { leituraVisivel, ordem, pecas, recursoDaVista } from "./conteudo.js";
import { vigiarOrbita } from "./ritmo.js";

const no = id => document.getElementById(id);
const raiz = no("experiencia"), palco = no("experiencia-palco"), quadro = no("experiencia-quadro");
const pontos = no("experiencia-marcadores"), menu = no("experiencia-menu");
const entrada = no("experiencia-entrar"), area = no("experiencia-area"), santuario = no("santuario");
const cabecalho=document.querySelector(".painel-aplicacao > .cabecalho-aplicacao");
const mais=no("experiencia-mais"), utilidades=no("experiencia-utilidades");
const botoesMenu=[no("experiencia-vistas"),no("experiencia-detalhes")];
const reduzido=matchMedia("(prefers-reduced-motion: reduce)");
const arquivos=new Map();
let estado=iniciarExperiencia(), dados={}, focoEntrada=entrada, imagem, vista, animacoes=[], camada, acionadorMenu, preCarga;
let posicoes=[], leitura, sessao3D=null;

function escrever(id,valor) { const alvo=no(id); if(alvo.textContent!==valor) alvo.textContent=valor; }
function caminho(foto) { return foto.caminho ?? "recursos/experiencia/"+foto.arquivo; }
function decodificar(foto) {
  const url=caminho(foto);
  if(arquivos.has(url)) {
    const existente=arquivos.get(url);
    arquivos.delete(url); arquivos.set(url,existente);
    return existente;
  }
  const img=new Image();
  img.src=url;
  img.alt="";
  const promessa=img.decode().then(()=>img).catch(erro=>{ arquivos.delete(url); throw erro; });
  arquivos.set(url,promessa);
  while(arquivos.size>2) arquivos.delete(arquivos.keys().next().value);
  return promessa;
}
function movimento() {
  const p=document.documentElement.dataset;
  return !reduzido.matches && p.movimentoReduzido!=="true" && p.animacoesAtivas!=="false";
}
function alinhar() {
  const limite=Math.max(0,cabecalho.getBoundingClientRect().bottom)+"px";
  raiz.style.setProperty("--exp-topo",limite);
  utilidades.style.setProperty("--exp-topo",limite);
  posicionar();
}
const observar=new ResizeObserver(alinhar);
observar.observe(cabecalho); observar.observe(palco);

function fecharMenu(devolverFoco=false) {
  menu.hidden=true;
  for(const botao of botoesMenu) botao.setAttribute("aria-expanded","false");
  if(devolverFoco) acionadorMenu?.focus({preventScroll:true});
  acionadorMenu=null;
}
function botao(rotulo, acao, ativo=false) {
  const b=document.createElement("button");
  b.type="button"; b.textContent=rotulo;
  if(ativo) b.setAttribute("aria-current","true");
  b.addEventListener("click",acao);
  return b;
}
function opcoes(origem,tipo) {
  if(acionadorMenu===origem) { fecharMenu(); return; }
  fecharMenu();
  acionadorMenu=origem;
  origem.setAttribute("aria-expanded","true");
  menu.replaceChildren();
  const { atual }=estado;
  if(tipo==="vistas") {
    const lista=atual.tela==="bancada" ? recursoListaBancada() : pecas.get(atual.id).vistas;
    for(const [i,foto] of lista.entries()) {
      if(!foto) continue;
      menu.append(botao(foto.nome,()=>mover({tipo:"vista",vista:i}),i===atual.vista));
    }
    if(!sessao3D && atual.id==="arduino") menu.append(botao("Órbita 3D",iniciarOrbita));
    if(sessao3D) menu.append(botao("Voltar às imagens",()=>{ fecharMenu(); sairDaOrbita(); }));
  } else if(atual.tela==="bancada") {
    for(const id of ordem) {
      const item=botao(pecas.get(id).titulo,()=>mover({tipo:"inspecionar",id}),id===atual.selecionado);
      item.dataset.peca=id;
      menu.append(item);
    }
  } else {
    const peca=pecas.get(atual.id);
    for(const [id,[nome,,i]] of Object.entries(peca.detalhes)) {
      if(peca.vistas[i]) menu.append(botao(nome,()=>verDetalhe(id,i),id===atual.detalhe));
    }
  }
  menu.append(botao("Aproximar",()=>aproximar(1.16)),
    botao("Afastar",()=>aproximar(1/1.16)),
    botao("Ocultar interface",()=>hud(false)));
  menu.hidden=false;
  menu.querySelector("button")?.focus({preventScroll:true});
}
function recursoListaBancada() {
  const fotos=[];
  for(let i=0; i<4; i++) fotos.push(recursoDaVista({tela:"bancada",vista:i}));
  return fotos;
}
function hud(visivel) {
  fecharMenu();
  raiz.toggleAttribute("data-sem-hud",!visivel);
  document.body.toggleAttribute("data-exp-sem-hud",!visivel);
  no("experiencia-mostrar").hidden=visivel;
  no(visivel?"experiencia-detalhes":"experiencia-mostrar").focus({preventScroll:true});
  sessao3D?.cena?.enquadrar(visivel);
}

function aproximar(fator) {
  if(sessao3D?.cena) { fecharMenu(true); sessao3D.cena.mover(0,0,1/fator); }
  else void mover({tipo:"zoom",fator});
}

function pontosDaVista() {
  const { atual }=estado;
  if(atual.tela==="bancada") {
    return ordem.map(id=>({id,titulo:pecas.get(id).titulo,xy:vista?.pontos[id], acao:()=>mover({tipo:"inspecionar",id})}));
  }
  const peca=pecas.get(atual.id);
  if(!peca) return [];
  return Object.entries(peca.detalhes).map(([id,[titulo,,i]])=>({
    id,titulo,xy:vista?.pontos?.[id],acao:()=>verDetalhe(id,i),
  }));
}
function posicionar() {
  if(!imagem || raiz.hidden || sessao3D?.cena) return;
  const caixa=imagem.getBoundingClientRect(), base=palco.getBoundingClientRect();
  posicoes=[];
  for(const ponto of pontos.children) {
    const { xy }=ponto.marcacao;
    const x=caixa.left-base.left+caixa.width*xy[0], y=caixa.top-base.top+caixa.height*xy[1];
    const candidatos=[[x,y],[x+26,y-30],[x-26,y-29],[x+24,y+28],[x-26,y+29]];
    const local=candidatos.find(([a,b])=>a>=22 && a<=base.width-22 && b>=23 && b<=base.height-23
      && !posicoes.some(p=>Math.hypot(a-p.x,b-p.y)<41)
      && (base.width<860 || a>base.width*.255));
    ponto.hidden=!local;
    if(!local) continue;
    ponto.style.left=local[0]+"px"; ponto.style.top=local[1]+"px";
    const dx=x-local[0], dy=y-local[1];
    ponto.style.setProperty("--exp-conector",Math.hypot(dx,dy)+"px");
    ponto.style.setProperty("--exp-angulo",Math.atan2(dy,dx)+"rad");
    posicoes.push({x:local[0],y:local[1],origem:{x,y},ponto});
  }
}
function mostrarMarcadores(orbitando=false) {
  pontos.replaceChildren();
  const { atual }=estado;
  for(const marca of pontosDaVista().filter(p=>orbitando || p.xy)) {
    const b=botao("",marca.acao,marca.id===(atual.selecionado ?? atual.detalhe));
    b.className="experiencia-ponto"; b.dataset.peca=marca.id; b.marcacao=marca; b.hidden=orbitando;
    b.setAttribute("aria-label",marca.titulo);
    const span=document.createElement("span"); span.textContent=marca.titulo; span.setAttribute("aria-hidden","true");
    b.append(span);
    pontos.append(b);
  }
  posicionar();
}
function atualizarLeituras() {
  if(raiz.hidden) return;
  const peca=pecas.get(estado.atual.id), santuario=dados.santuario;
  leitura=leituraVisivel(dados,peca);
  no("experiencia-observacao").hidden=!(peca || santuario?.observacao ||
    (dados.atual && santuario?.fase && santuario.fase!=="NORMAL"));
  raiz.dataset.tom=leitura.tom;
  escrever("experiencia-estado",leitura.estado);
  escrever("experiencia-validade",[leitura.observacao,leitura.contagem].filter(Boolean).join(" · "));
}
function aplicar(img, novo, anterior) {
  const { atual }=estado;
  cancelIdleCallback(preCarga);
  if(atual.tela==="santuario") {
    raiz.hidden=true; santuario.inert=false;
    raiz.removeAttribute("data-sem-hud");
    no("experiencia-mostrar").hidden=true;
    delete document.body.dataset.experiencia;
    document.body.removeAttribute("data-exp-sem-hud");
    imagem=null; quadro.replaceChildren();
    focoEntrada?.focus({preventScroll:true});
    return;
  }
  const peca=pecas.get(atual.id);
  raiz.hidden=false;
  santuario.inert=true;
  document.body.dataset.experiencia=atual.tela;
  imagem=img; vista=novo;
  img.setAttribute("aria-label",peca?.titulo ?? "Bancada completa com os componentes da Horta Inteligente");
  img.setAttribute("role","img");
  quadro.replaceChildren(img);
  raiz.style.setProperty("--exp-zoom",atual.zoom);
  escrever("experiencia-titulo",peca?.titulo ?? "Montagem");
  escrever("experiencia-descricao",peca?.detalhes[atual.detalhe]?.[1] ?? peca?.funcao ?? "Escolha um componente.");
  escrever("experiencia-fidelidade",peca?.fidelidade ?? "");
  no("experiencia-fidelidade").hidden=!peca;
  atualizarLeituras();
  mostrarMarcadores();
  if(anterior.tela==="peca" && atual.tela==="bancada") {
    const alvo=[...pontos.children].find(b=>b.dataset.peca===atual.selecionado && !b.hidden);
    (alvo ?? no("experiencia-detalhes")).focus({preventScroll:true});
  } else if(atual.tela!==anterior.tela || !raiz.contains(document.activeElement) || menu.contains(document.activeElement)) {
    no("experiencia-titulo").focus({preventScroll:true});
  }
  const proxima=recursoDaVista({...atual,vista:atual.vista+1});
  if(proxima) preCarga=requestIdleCallback(()=>decodificar(proxima).catch(()=>{}),{timeout:1200});
}
function cancelarAnimacao() {
  for(const item of animacoes) item.cancel();
  animacoes=[];
  camada?.remove(); camada=null;
  document.body.removeAttribute("data-exp-troca");
}
async function transitar(novo, img, anterior) {
  if(!movimento()) return;
  camada=document.createElement("div"); camada.className="experiencia-transicao";
  camada.style.setProperty("--exp-topo",Math.max(0,cabecalho.getBoundingClientRect().bottom)+"px");
  let foto;
  if(img) {
    const frame=document.createElement("div");
    frame.className="experiencia-quadro";
    foto=img.cloneNode();
    frame.append(foto); camada.append(frame);
  }
  document.body.append(camada);
  document.body.toggleAttribute("data-exp-troca",true);
  const chegaDaEstufa=anterior.tela==="santuario";
  const duracao=chegaDaEstufa?655:280;
  animacoes=[camada.animate(
    novo.tela==="santuario"?[{opacity:0},{opacity:1,offset:.42},{opacity:1}]:[{opacity:0},{opacity:1,offset:.58},{opacity:1}],
    {duration:duracao,easing:"ease",fill:"both"})];
  if(foto) {
    const ancora=posicoes.find(item=>item.ponto.dataset.peca===novo.id)?.origem;
    const limite=valor=>Math.min(164,Math.max(-164,valor));
    const x=ancora ? limite((ancora.x-palco.clientWidth*.62)*.45) : 0;
    const y=ancora ? limite((ancora.y-palco.clientHeight*.52)*.45) : 0;
    const inicio=novo.tela==="peca" ? `translate(${x}px, ${y}px) scale(.86)` : "none";
    animacoes.push(foto.animate([
    {opacity:0,transform:inicio},
    {opacity:0,transform:inicio,offset:chegaDaEstufa?.37:.25},
    {opacity:1,transform:"none"},
    ],{duration:duracao,easing:"cubic-bezier(.2,.7,.24,1)",fill:"both"}));
  }
  await Promise.allSettled(animacoes.map(a=>a.finished));
}
async function mover(evento) {
  fecharMenu();
  if(sessao3D && evento.tipo!=="zoom") sairDaOrbita({focar:false});
  const anterior=estado.atual, destinoAnterior=estado.destino;
  const mudanca=mudarExperiencia(estado,evento);
  if(mudanca===estado) return;
  estado=mudanca;
  if(evento.tipo==="zoom") {
    raiz.style.setProperty("--exp-zoom",estado.atual.zoom);
    posicionar();
    return;
  }
  if(!estado.destino) {
    cancelarAnimacao();
    entrada.removeAttribute("aria-busy");
    if(evento.tipo==="sair") aplicar(null,null,anterior);
    if(destinoAnterior) escrever("experiencia-status","");
    return;
  }
  const revisao=estado.revisao, alvo=estado.destino.atual;
  const foto=recursoDaVista(alvo);
  const manter=()=>estado.revisao===revisao && Boolean(estado.destino);
  entrada.setAttribute("aria-busy","true");
  try {
    if(alvo.tela!=="santuario" && !foto) throw Error("Vista indisponível");
    const img=foto ? await decodificar(foto) : null;
    if(!manter()) return;
    await transitar(alvo,img,anterior);
    if(!manter()) return;
    estado=mudarExperiencia(estado,{tipo:"pronto",revisao});
    cancelarAnimacao();
    aplicar(img,foto,anterior);
    escrever("experiencia-status","");
  } catch {
    if(!manter()) return;
    estado=mudarExperiencia(estado,{tipo:"falha",revisao});
    cancelarAnimacao();
    escrever(anterior.tela==="santuario"?"san3d-aviso":"experiencia-status","A vista não pôde ser carregada. Tente outra vista.");
  } finally {
    if(estado.revisao===revisao) entrada.removeAttribute("aria-busy");
  }
}
function explorar() {
  focoEntrada=entrada;
  void mover({tipo:"explorar"});
}
entrada.addEventListener("click",explorar);
area.addEventListener("click",explorar);

const atalho={
  diagnostico:{ origem:no("santuario-diagnostico"), dialogo:no("painel-detalhes") },
  atividade:{ origem:no("santuario-atividade"), dialogo:no("santuario-gaveta") },
  configuracoes:{ origem:cabecalho.querySelector(".santuario-configuracoes"), dialogo:no("central-configuracoes") },
  classico:{ origem:cabecalho.querySelector('[data-abrir-pagina="dashboard"]') },
  contemplar:{ origem:no("santuario-contemplar") },
  som:{ origem:no("botao-som-painel") },
  pausa:{ origem:no("botao-pausar") },
};
utilidades.addEventListener("beforetoggle",evento=>{
  if(evento.newState!=="open") return;
  alinhar();
  utilidades.querySelector('[data-exp-acao="som"]').textContent=atalho.som.origem.getAttribute("aria-pressed")==="true"
    ? "Desativar som da interface" : "Ativar som da interface";
  utilidades.querySelector('[data-exp-acao="pausa"]').textContent=atalho.pausa.origem.getAttribute("aria-pressed")==="true"
    ? "Retomar visualização" : "Pausar visualização";
  utilidades.querySelector('[data-exp-acao="contemplar"]').textContent=santuario.dataset.contemplando==="true"
    ? "Voltar às leituras" : "Contemplar";
});
utilidades.addEventListener("click",evento=>{
  const acao=evento.target.closest("[data-exp-acao]")?.dataset.expAcao;
  if(!acao) return;
  const { origem, dialogo }=atalho[acao];
  utilidades.hidePopover();
  mais.focus({preventScroll:true});
  if(acao==="classico" || acao==="contemplar") void mover({tipo:"sair"});
  if(acao==="contemplar" && document.body.dataset.paginaAtiva!=="dashboard") no("nav-santuario").click();
  if(acao==="contemplar" && santuario.dataset.contemplando==="true") no("santuario-voltar-hud").click();
  else origem.click();
  if(dialogo?.open) dialogo.addEventListener("close",()=>mais.focus({preventScroll:true}),{once:true});
});
no("santuario-voltar-hud").addEventListener("click",()=>mais.focus({preventScroll:true}));
for(const alvo of [entrada,area]) {
  for(const evento of ["pointerenter","focus"]) alvo.addEventListener(evento,()=>{
    decodificar(recursoDaVista({tela:"bancada",vista:0})).catch(()=>{});
  },{once:true});
}
const partes3D={usb:"usb",pinos:"headers"};
const poses3D=[null,{theta:.77,phi:1.09,distancia:121},{theta:-.37,phi:.29,distancia:112}];

function aplicarDetalhe3D(id) {
  const detalhe=pecas.get("arduino").detalhes[id];
  escrever("experiencia-descricao",detalhe?.[1] ?? pecas.get("arduino").funcao);
  sessao3D?.cena?.destacar(partes3D[id] ?? null);
  for(const ponto of pontos.children) {
    if(ponto.dataset.peca===id) ponto.setAttribute("aria-current","true");
    else ponto.removeAttribute("aria-current");
  }
}
function verDetalhe(id,i) {
  if(sessao3D?.cena) {
    fecharMenu(true);
    aplicarDetalhe3D(id);
    sessao3D.cena.ir(poses3D[i]);
  } else void mover({tipo:"vista",vista:i,detalhe:id});
}
function posicionarOrbita(mapa,pontosLocais) {
  if(!sessao3D?.cena || raiz.hasAttribute("data-sem-hud")) return;
  const canvas=sessao3D.canvas.getBoundingClientRect(), base=palco.getBoundingClientRect();
  const ocupados=[];
  for(const b of pontos.children) {
    const parte=partes3D[b.dataset.peca];
    const p=mapa.find(p=>p.id===parte), modelo=pontosLocais.find(x=>x.id===parte);
    const x=p ? p.x+canvas.left-base.left : 0, y=p ? p.y+canvas.top-base.top : 0;
    b.hidden=!p?.visivel || x<(base.width>860?base.width*.29:24) || x>base.width-24 ||
      ocupados.some(a=>Math.hypot(a.x-x,a.y-y)<42) || !sessao3D.cena.marcadorVisivel(modelo);
    if(b.hidden) continue;
    ocupados.push({x,y});
    b.style.left=x+"px"; b.style.top=y+"px";
  }
}
function sairDaOrbita({ aviso="", focar=true }={}) {
  if(!sessao3D) return;
  const anterior=sessao3D;
  sessao3D=null;
  anterior.controle.abort();
  anterior.canvas.remove();
  if(imagem) imagem.hidden=false;
  if(!raiz.hidden) {
    const peca=pecas.get(estado.atual.id);
    if(peca) escrever("experiencia-descricao",peca.detalhes[estado.atual.detalhe]?.[1] ?? peca.funcao);
    mostrarMarcadores();
    escrever("experiencia-status",aviso);
    if(focar) no("experiencia-vistas").focus({preventScroll:true});
  }
}
async function iniciarOrbita() {
  if(sessao3D || estado.destino || estado.atual.id!=="arduino") return;
  fecharMenu(true);
  const canvas=document.createElement("canvas");
  canvas.className="experiencia-orbita";
  canvas.tabIndex=0;
  canvas.setAttribute("aria-label","Arduino em 3D. Arraste ou use as setas para orbitar. Mais e menos ajustam a aproximação.");
  quadro.append(canvas);
  const controle=new AbortController(), sessao={controle, canvas};
  sessao3D=sessao;
  const vigiar=vigiarOrbita();
  const fallback=()=>sairDaOrbita({aviso:"A vista em imagem continua disponível."});
  escrever("experiencia-status","Preparando órbita 3D…");
  try {
    const [{ criarEstudio },{ pontos:locais }]=await Promise.all([import("../studio/cena.js"),import("../studio/modelo.js")]);
    if(controle.signal.aborted) return;
    const cena=await criarEstudio({canvas,sinal:controle.signal,movimento:movimento(),somenteAcelerado:true,
      aoPerder:fallback,
      aoQuadro:(agora,ativa)=>{ if(!vigiar(agora,ativa)) fallback(); },
      aoProjetar:mapa=>posicionarOrbita(mapa,locais),
      aoSelecionar:id=>aplicarDetalhe3D(id==="usb" ? "usb" : ["headers","chip"].includes(id) ? "pinos" : null),
    });
    if(controle.signal.aborted || !cena) return;
    const { calls, triangles, dpr }=cena.detalhes();
    if(calls>45 || triangles>50000 || dpr>1) { fallback(); return; }
    sessao.cena=cena;
    const pose=poses3D[estado.atual.vista];
    if(pose) cena.ir(pose);
    else cena.enquadrar(!raiz.hasAttribute("data-sem-hud"));
    imagem.hidden=true;
    mostrarMarcadores(true);
    aplicarDetalhe3D(estado.atual.detalhe);
    canvas.dataset.pronto="true";
    canvas.focus({preventScroll:true});
    escrever("experiencia-status","");
  } catch {
    if(!controle.signal.aborted) fallback();
  }
}
no("experiencia-voltar").addEventListener("click",()=>mover({tipo:"voltar"}));
botoesMenu[0].addEventListener("click",()=>opcoes(botoesMenu[0],"vistas"));
botoesMenu[1].addEventListener("click",()=>opcoes(botoesMenu[1],"detalhes"));
no("experiencia-mostrar").addEventListener("click",()=>hud(true));
palco.addEventListener("click",evento=>{
  if(evento.target!==imagem || estado.atual.tela!=="bancada") return;
  const base=palco.getBoundingClientRect();
  const x=evento.clientX-base.left,y=evento.clientY-base.top;
  const candidatos=posicoes.map(a=>({a,d:Math.hypot(x-a.origem.x,y-a.origem.y)})).sort((a,b)=>a.d-b.d);
  if(candidatos[0]?.d<42) candidatos[0].a.ponto.marcacao.acao();
});
palco.addEventListener("wheel",evento=>{
  if(sessao3D?.cena) return;
  if(evento.ctrlKey || evento.metaKey) return;
  evento.preventDefault();
  void mover({tipo:"zoom",fator:evento.deltaY<0?1.075:1/1.075});
},{passive:false});
document.addEventListener("click",evento=>{ if(!menu.hidden && !menu.parentElement.contains(evento.target)) fecharMenu(); });
document.addEventListener("keydown",evento=>{
  if ((!estado.destino && estado.atual.tela==="santuario") || utilidades.matches(":popover-open") ||
      document.querySelector("dialog[open]")) return;
  if(evento.key==="Escape") {
    evento.preventDefault();
    if(!menu.hidden) fecharMenu(true);
    else if(raiz.hasAttribute("data-sem-hud")) hud(true);
    else if(sessao3D) sairDaOrbita();
    else void mover({tipo:"voltar"});
    return;
  }
  if(evento.target.matches("input,textarea,select") || !menu.hidden) return;
  if(evento.key==="+" || evento.key==="-") aproximar(evento.key==="+"?1.16:1/1.16);
  const setas={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.10],ArrowDown:[0,-.10]};
  if(sessao3D?.cena && evento.target===sessao3D.canvas && setas[evento.key]) {
    evento.preventDefault(); sessao3D.cena.mover(...setas[evento.key]);
  }
  if(evento.key.toLowerCase()==="h" && !raiz.hidden) hud(raiz.hasAttribute("data-sem-hud"));
},true);
document.addEventListener("dadoshortaatualizados",evento=>{ dados=evento.detail; atualizarLeituras(); });
document.addEventListener("mudancapaginaaplicacao",evento=>{ if(evento.detail.pagina!=="dashboard") void mover({tipo:"sair"}); });
document.addEventListener("mudancamodoambiente",evento=>{ if(evento.detail.ativo) void mover({tipo:"sair"}); });
const atualizarMovimento=()=>sessao3D?.cena?.movimento(movimento());
reduzido.addEventListener("change",atualizarMovimento);
new MutationObserver(atualizarMovimento).observe(document.documentElement,{
  attributes:true,attributeFilter:["data-movimento-reduzido","data-animacoes-ativas"],
});
window.HortaInteligente.experiencia=Object.freeze({
  estado:()=>estado, modo:()=>sessao3D?.cena?"3D":"imagens", diagnostico3D:()=>sessao3D?.cena?.detalhes(),
});
