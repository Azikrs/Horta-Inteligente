import { iniciarExperiencia, mudarExperiencia } from "./estado.js";
import { capitulos, capituloVizinho } from "./capitulos.js";
import { alvoDaFoto, leituraVisivel, listaDeVistas, pecas, recursoDaVista } from "./conteudo.js";
import { criarVisor, linhasDoVisor } from "./lcd.js";
import { visorEstufa } from "./visor-estufa.js";

const no=id=>document.getElementById(id);
const raiz=no("experiencia"), palco=no("experiencia-palco"), quadro=no("experiencia-quadro");
const pontos=no("experiencia-marcadores"), menu=no("experiencia-menu");
const entrada=no("experiencia-entrar"), area=no("experiencia-area"), santuario=no("santuario");
const cabecalho=document.querySelector(".painel-aplicacao > .cabecalho-aplicacao");
const mais=no("experiencia-mais"), utilidades=no("experiencia-utilidades");
const vistas=no("experiencia-vistas"), componentes=no("experiencia-componentes");
const anterior=no("experiencia-anterior"), proxima=no("experiencia-proxima");
const cenaEstufa=santuario.querySelector(".santuario-cena"), fotoEstufa=cenaEstufa.querySelector("img");
const atualizarVisorEstufa=criarVisor(cenaEstufa), atualizarVisorPalco=criarVisor(palco);
const reduzido=matchMedia("(prefers-reduced-motion: reduce)");
const arquivos=new Map();
let estado=iniciarExperiencia(), dados={}, imagem, vista, preCarga, camada, animacao, acionadorMenu, sobrePeca;

function escrever(id,valor) { const el=no(id); if(el.textContent!==valor) el.textContent=valor; }
function caminho(foto) { return "recursos/apresentacao/"+foto.arquivo; }
function decodificar(foto) {
  const url=caminho(foto);
  const existente=arquivos.get(url);
  if(existente) {
    arquivos.delete(url);
    arquivos.set(url,existente);
    return existente;
  }
  const img=new Image();
  img.alt="";
  img.draggable=false;
  img.src=url;
  const promessa=img.decode().then(()=>img).catch(erro=>{
    if(arquivos.get(url)===promessa) arquivos.delete(url);
    throw erro;
  });
  arquivos.set(url,promessa);
  while(arquivos.size>2) arquivos.delete(arquivos.keys().next().value);
  return promessa;
}
function podeAnimar() {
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
observar.observe(cabecalho);
observar.observe(palco);
observar.observe(cenaEstufa);
fotoEstufa.addEventListener("load",atualizarVisores);

function atualizarVisores() {
  const texto=linhasDoVisor(dados);
  const estufaAtual=raiz.hidden && fotoEstufa.src.endsWith("/recursos/apresentacao/santuario.webp");
  atualizarVisorEstufa(fotoEstufa,visorEstufa,estufaAtual ? texto : null,true);
  atualizarVisorPalco(imagem,vista?.visor,raiz.hidden ? null : texto);
  const bomba=pontos.querySelector('[data-peca="bomba"]');
  if(bomba) {
    const comando=dados.atual===true && dados.bomba==="Ligada";
    const nome=comando ? "Bomba · comando ligado" : "Bomba";
    bomba.toggleAttribute("data-comando",comando);
    if(bomba.getAttribute("aria-label")!==nome) {
      bomba.setAttribute("aria-label",nome);
      bomba.firstElementChild.textContent=nome;
    }
  }
}

function fecharMenu(focar=false) {
  menu.hidden=true;
  vistas.setAttribute("aria-expanded","false");
  componentes.setAttribute("aria-expanded","false");
  if(focar) acionadorMenu?.focus({preventScroll:true});
  acionadorMenu=null;
}
function botao(rotulo, acao, ativo=false) {
  const b=document.createElement("button");
  b.type="button";
  b.textContent=rotulo;
  if(ativo) b.setAttribute("aria-current","true");
  b.addEventListener("click",acao);
  return b;
}
function abrirMenu(origem) {
  if(acionadorMenu===origem) { fecharMenu(true); return; }
  fecharMenu();
  acionadorMenu=origem;
  origem.setAttribute("aria-expanded","true");
  menu.replaceChildren();
  const { atual }=estado;
  if(origem===componentes) {
    for(const {id,titulo} of capitulos) {
      const item=botao(titulo,()=>mover({tipo:"inspecionar",id}),id===atual.selecionado);
      item.dataset.peca=id;
      menu.append(item);
    }
  } else {
    for(const [i,foto] of listaDeVistas(atual).entries()) {
      menu.append(botao(foto.nome,()=>mover({tipo:"vista",vista:i}),i===atual.vista));
    }
    menu.append(botao("Aproximar",()=>mover({tipo:"zoom",fator:1.16})),
      botao("Afastar",()=>mover({tipo:"zoom",fator:1/1.16})),
      botao("Ocultar interface",()=>hud(false)));
  }
  menu.hidden=false;
  menu.querySelector("button")?.focus({preventScroll:true});
}
function hud(visivel) {
  fecharMenu();
  raiz.toggleAttribute("data-sem-hud",!visivel);
  document.body.toggleAttribute("data-exp-sem-hud",!visivel);
  no("experiencia-mostrar").hidden=visivel;
  no(visivel?"experiencia-voltar":"experiencia-mostrar").focus({preventScroll:true});
}
function posicionar() {
  atualizarVisores();
  if(!imagem || raiz.hidden || estado.atual.tela!=="bancada") return;
  const foto=imagem.getBoundingClientRect(), base=palco.getBoundingClientRect(), usados=[];
  for(const b of pontos.children) {
    const [u,v]=b.ancora;
    const x=foto.left-base.left+foto.width*u, y=foto.top-base.top+foto.height*v;
    const disposicoes=[[0,0],[27,-34],[-28,-34],[29,36],[-29,36],[52,0],[-52,0]];
    const local=disposicoes.map(([dx,dy])=>[x+dx,y+dy]).find(([a,c])=>a>=24 && a<=base.width-24 &&
      c>=24 && c<=base.height-28 && (base.width<930 || a>Math.min(362,base.width*.26)) &&
      !usados.some(([b,d])=>Math.hypot(a-b,c-d)<44));
    b.hidden=!local;
    if(!local) continue;
    const [a,c]=local;
    b.style.left=a+"px";
    b.style.top=c+"px";
    b.style.setProperty("--exp-conector",Math.hypot(x-a,y-c)+"px");
    b.style.setProperty("--exp-angulo",Math.atan2(y-c,x-a)+"rad");
    b.style.setProperty("--exp-rotulo-x",Math.max(96,Math.min(base.width-96,a))-a+"px");
    usados.push(local);
  }
}
function mostrarMarcadores() {
  pontos.replaceChildren();
  const { atual }=estado;
  if(atual.tela!=="bancada") return;
  for(const {id,titulo} of capitulos) {
    const xy=vista.pontos[id];
    if(!xy) continue;
    const b=botao("",()=>mover({tipo:"inspecionar",id}),id===atual.selecionado);
    b.className="experiencia-ponto";
    b.dataset.peca=id;
    b.ancora=xy;
    b.setAttribute("aria-label",titulo);
    const rotulo=document.createElement("span");
    rotulo.textContent=titulo;
    rotulo.setAttribute("aria-hidden","true");
    b.append(rotulo);
    pontos.append(b);
  }
  posicionar();
}

function atualizarLeituras() {
  atualizarVisores();
  if(raiz.hidden) return;
  const peca=pecas.get(estado.atual.id), san=dados.santuario;
  const leitura=leituraVisivel(dados,peca);
  raiz.dataset.tom=leitura.tom;
  no("experiencia-observacao").hidden=!(peca || san?.observacao || (dados.atual && san?.fase && san.fase!=="NORMAL"));
  escrever("experiencia-estado",leitura.estado);
  escrever("experiencia-validade",[leitura.observacao,leitura.contagem].filter(Boolean).join(" · "));
}
function aplicar(img, novaVista, origem) {
  const { atual }=estado;
  cancelIdleCallback(preCarga);
  apagarHover();
  if(atual.tela==="santuario") {
    raiz.hidden=true;
    santuario.inert=false;
    raiz.removeAttribute("data-sem-hud");
    no("experiencia-mostrar").hidden=true;
    delete document.body.dataset.experiencia;
    document.body.removeAttribute("data-exp-sem-hud");
    imagem=vista=null;
    quadro.replaceChildren();
    pontos.replaceChildren();
    arquivos.clear();
    atualizarVisores();
    if(entrada.checkVisibility()) entrada.focus({preventScroll:true});
    return;
  }

  const peca=pecas.get(atual.id);
  raiz.hidden=false;
  santuario.inert=true;
  document.body.dataset.experiencia=atual.tela;
  imagem=img;
  vista=novaVista;
  imagem.alt=peca?.titulo ?? "Bancada completa da Horta Inteligente";
  quadro.replaceChildren(imagem);
  raiz.style.setProperty("--exp-zoom",atual.zoom);
  escrever("experiencia-titulo",peca?.titulo ?? "Montagem");
  escrever("experiencia-descricao",peca?.funcao ?? "Selecione uma peça para conhecer sua função.");
  no("experiencia-nota-lcd").hidden=peca?.id!=="lcd";
  componentes.hidden=Boolean(peca);
  anterior.hidden=proxima.hidden=!peca;
  anterior.disabled=!capituloVizinho(atual.id,-1);
  proxima.disabled=!capituloVizinho(atual.id,1);
  atualizarLeituras();
  mostrarMarcadores();
  if(origem.tela==="peca" && atual.tela==="bancada") {
    const alvo=[...pontos.children].find(b=>b.dataset.peca===atual.selecionado && !b.hidden);
    (alvo ?? componentes).focus({preventScroll:true});
  } else if(origem.tela!==atual.tela || !raiz.contains(document.activeElement) ||
      menu.contains(document.activeElement)) raiz.focus({preventScroll:true});

  const seguinte=recursoDaVista({...atual,vista:atual.vista+1});
  if(seguinte) preCarga=requestIdleCallback(()=>decodificar(seguinte).catch(()=>{}),{timeout:1200});
}
function cancelarAnimacao() {
  animacao?.cancel();
  animacao=null;
  camada?.remove();
  camada=null;
  document.body.removeAttribute("data-exp-troca");
}
async function transitar(img) {
  if(!podeAnimar() || img===imagem) return;
  camada=document.createElement("div");
  camada.className="experiencia-transicao";
  camada.setAttribute("aria-hidden","true");
  camada.style.setProperty("--exp-topo",Math.max(0,cabecalho.getBoundingClientRect().bottom)+"px");
  if(img) {
    const frame=document.createElement("div");
    frame.className="experiencia-quadro";
    frame.append(img);
    camada.append(frame);
  }
  document.body.append(camada);
  document.body.toggleAttribute("data-exp-troca",true);
  animacao=camada.animate([{opacity:0},{opacity:.54,offset:.38},{opacity:1}],
    {duration:200,easing:"ease-in-out",fill:"both"});
  await animacao.finished.catch(()=>{});
}
async function mover(evento) {
  const focoMenu=document.activeElement;
  fecharMenu();
  const origem=estado.atual, pedidoAnterior=estado.destino;
  const mudanca=mudarExperiencia(estado,evento);
  if(mudanca===estado) return;
  estado=mudanca;
  if(evento.tipo==="zoom") {
    raiz.style.setProperty("--exp-zoom",estado.atual.zoom);
    posicionar();
    if(menu.contains(focoMenu)) vistas.focus({preventScroll:true});
    return;
  }
  if(!estado.destino) {
    cancelarAnimacao();
    entrada.removeAttribute("aria-busy");
    if(evento.tipo==="sair") aplicar(null,null,origem);
    if(pedidoAnterior) escrever("experiencia-status","");
    return;
  }
  const revisao=estado.revisao, alvo=estado.destino.atual, foto=recursoDaVista(alvo);
  const manter=()=>estado.revisao===revisao && Boolean(estado.destino);
  cancelIdleCallback(preCarga);
  entrada.setAttribute("aria-busy","true");
  try {
    if(alvo.tela!=="santuario" && !foto) throw Error("Vista indisponível");
    const img=foto ? await decodificar(foto) : null;
    if(!manter()) return;
    await transitar(img);
    if(!manter()) return;
    estado=mudarExperiencia(estado,{tipo:"pronto",revisao});
    cancelarAnimacao();
    aplicar(img,foto,origem);
    escrever("experiencia-status","");
  } catch {
    if(!manter()) return;
    estado=mudarExperiencia(estado,{tipo:"falha",revisao});
    cancelarAnimacao();
    escrever(origem.tela==="santuario"?"san3d-aviso":"experiencia-status","A vista não pôde ser carregada. Tente outra vista.");
  } finally {
    if(estado.revisao===revisao) entrada.removeAttribute("aria-busy");
  }
}

function apagarHover() {
  sobrePeca?.removeAttribute("data-apontado");
  sobrePeca=null;
  palco.removeAttribute("data-apontado");
}
function detectarPeca(evento) {
  if(evento.target!==imagem || estado.atual.tela!=="bancada" || raiz.hasAttribute("data-sem-hud")) return;
  const caixa=imagem.getBoundingClientRect();
  return alvoDaFoto(vista,(evento.clientX-caixa.left)/caixa.width,(evento.clientY-caixa.top)/caixa.height,
    caixa.width,caixa.height);
}
palco.addEventListener("pointermove",evento=>{
  const id=detectarPeca(evento);
  if(id===sobrePeca?.dataset.peca) return;
  apagarHover();
  if(!id) return;
  sobrePeca=[...pontos.children].find(b=>b.dataset.peca===id);
  sobrePeca?.setAttribute("data-apontado","true");
  palco.toggleAttribute("data-apontado",true);
});
palco.addEventListener("pointerleave",apagarHover);
palco.addEventListener("click",evento=>{
  const id=detectarPeca(evento);
  if(id) void mover({tipo:"inspecionar",id});
});
palco.addEventListener("wheel",evento=>{
  if(evento.ctrlKey || evento.metaKey || matchMedia("(max-width: 900px)").matches) return;
  evento.preventDefault();
  void mover({tipo:"zoom",fator:evento.deltaY<0?1.075:1/1.075});
},{passive:false});
for(const alvo of [entrada,area]) {
  alvo.addEventListener("click",()=>mover({tipo:"explorar"}));
  for(const nome of ["pointerenter","focus"]) alvo.addEventListener(nome,()=>{
    if(estado.atual.tela==="santuario" && !estado.destino) decodificar(recursoDaVista({tela:"bancada",vista:0})).catch(()=>{});
  });
}
no("experiencia-voltar").addEventListener("click",()=>mover({tipo:"voltar"}));
anterior.addEventListener("click",()=>mover({tipo:"capitulo",passo:-1}));
proxima.addEventListener("click",()=>mover({tipo:"capitulo",passo:1}));
vistas.addEventListener("click",()=>abrirMenu(vistas));
componentes.addEventListener("click",()=>abrirMenu(componentes));
no("experiencia-mostrar").addEventListener("click",()=>hud(true));
document.addEventListener("click",evento=>{ if(!menu.hidden && !menu.parentElement.contains(evento.target)) fecharMenu(); });
document.addEventListener("keydown",evento=>{
  if((!estado.destino && estado.atual.tela==="santuario") || utilidades.matches(":popover-open") ||
      document.querySelector("dialog[open]")) return;
  if(evento.key==="Escape") {
    evento.preventDefault();
    if(!menu.hidden) fecharMenu(true);
    else if(raiz.hasAttribute("data-sem-hud")) hud(true);
    else void mover({tipo:"voltar"});
    return;
  }
  if(evento.target.matches("input,textarea,select") || !menu.hidden || evento.ctrlKey || evento.metaKey || evento.altKey) return;
  const tecla=evento.key.toLowerCase();
  if(tecla==="h" && !raiz.hidden) hud(raiz.hasAttribute("data-sem-hud"));
  if(tecla==="+" || tecla==="-") void mover({tipo:"zoom",fator:tecla==="+"?1.16:1/1.16});
  if(estado.atual.tela==="peca" && (tecla==="arrowleft" || tecla==="arrowright")) {
    evento.preventDefault();
    void mover({tipo:"capitulo",passo:tecla==="arrowleft"?-1:1});
  }
},true);
document.addEventListener("dadoshortaatualizados",evento=>{ dados=evento.detail; atualizarLeituras(); });
document.addEventListener("mudancapaginaaplicacao",evento=>{ if(evento.detail.pagina!=="dashboard") void mover({tipo:"sair"}); });
document.addEventListener("mudancamodoambiente",evento=>{ if(evento.detail.ativo) void mover({tipo:"sair"}); });
window.HortaInteligente.experiencia=Object.freeze({ estado:()=>estado, modo:()=>"imagens" });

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
