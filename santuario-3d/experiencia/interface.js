import { iniciarExperiencia, mudarExperiencia } from "./estado.js";
import { capitulos, capituloVizinho } from "./capitulos.js";
import { alvoDaFoto, leituraVisivel, listaDeVistas, pecas, recursoDaVista } from "./conteudo.js";
import { criarVisor, linhasDoVisor } from "./lcd.js";
import { visorEstufa, visorEstacao } from "./visor-estufa.js";
import { caminhoDaEstufa, periodoDaEstufa } from "./cenarios.js";

const no=id=>document.getElementById(id);
const raiz=no("experiencia"), palco=no("experiencia-palco"), quadro=no("experiencia-quadro");
const pontos=no("experiencia-marcadores"), menu=no("experiencia-menu");
const entrada=no("experiencia-entrar"), area=no("experiencia-area"), santuario=no("santuario");
const cabecalho=document.querySelector(".painel-aplicacao > .cabecalho-aplicacao");
const mais=no("experiencia-mais"), utilidades=no("experiencia-utilidades");
const vistas=no("experiencia-vistas"), componentes=no("experiencia-componentes");
const anterior=no("experiencia-anterior"), proxima=no("experiencia-proxima");
const cenaEstufa=santuario.querySelector(".santuario-cena"), fotoEstufa=cenaEstufa.querySelector("img");
const cenaEstacao=document.querySelector(".estacao-cena");
const fotoEstacao=cenaEstacao.querySelector("img");
const cenaAmbiente=document.querySelector(".ambiente-cena");
const fotoAmbiente=cenaAmbiente.querySelector("img");
const atualizarVisorEstufa=criarVisor(cenaEstufa), atualizarVisorPalco=criarVisor(palco);
const atualizarVisorEstacao=criarVisor(cenaEstacao);
const atualizarVisorAmbiente=criarVisor(cenaAmbiente);
const ativos = new WeakMap();
const caminhoDaCamera = new WeakMap([[fotoEstufa,"santuario"],[fotoEstacao,"estacao"],[fotoAmbiente,"santuario"]]);

function prepararFoto(foto, camera) {
  const caminho=caminhoDaEstufa(camera,periodoDaEstufa());
  if (foto.getAttribute("src")===caminho || ativos.get(foto)===caminho) return foto;
  const reserva=new Image();
  ativos.set(foto,caminho);
  reserva.src=caminho;
  if (!foto.hasAttribute("src")) foto.src=caminhoDaEstufa(camera,"dia");
  void reserva.decode().then(()=>{
    if(ativos.get(foto)===caminho) foto.src=caminho;
  },()=>{}).finally(()=>{
    if(ativos.get(foto)===caminho) ativos.delete(foto);
  });
  return foto;
}
function sincronizarCenario() {
  if (document.hidden) return;
  const horario = periodoDaEstufa();
  if (document.body.dataset.horarioEstufa !== horario) {
    document.body.dataset.horarioEstufa = horario;
    document.dispatchEvent(new Event("horariodaestufa"));
  }
  if (document.body.classList.contains("modo-ambiente-ativo")) prepararFoto(fotoAmbiente,"santuario");
  else if(document.body.dataset.paginaAtiva==="estacao") prepararFoto(fotoEstacao,"estacao");
  else if(document.body.dataset.paginaAtiva==="santuario") prepararFoto(fotoEstufa,"santuario");
}
function fotoCalibrada(foto) {
  const camera=caminhoDaCamera.get(foto);
  return ["dia","entardecer","noite"].some(periodo=>foto.getAttribute("src")===caminhoDaEstufa(camera,periodo));
}
window.HortaInteligente.cenarios=Object.freeze({prepararEstacao:()=>prepararFoto(fotoEstacao,"estacao")});
window.addEventListener("focus",sincronizarCenario);
document.addEventListener("visibilitychange",sincronizarCenario);
const relogioCenario=window.setInterval(sincronizarCenario,60000);
window.addEventListener("pagehide",()=>clearInterval(relogioCenario),{once:true});
sincronizarCenario();
const reduzido=matchMedia("(prefers-reduced-motion: reduce)");
const descricaoMontagem=no("experiencia-descricao").textContent;
const arquivos=new Map();
const animacoesDissolucao=[];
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
  if (cabecalho.offsetHeight) document.body.style.setProperty("--equilibrio-topo-medido", cabecalho.offsetHeight + "px");
  raiz.style.setProperty("--exp-topo",limite);
  utilidades.style.setProperty("--exp-topo",limite);
  posicionar();
}
const observar=new ResizeObserver(alinhar);
observar.observe(cabecalho);
observar.observe(palco);
observar.observe(cenaEstufa);
observar.observe(cenaEstacao);
observar.observe(cenaAmbiente);
fotoEstufa.addEventListener("load",atualizarVisores);
fotoEstacao.addEventListener("load",atualizarVisores);
fotoAmbiente.addEventListener("load",atualizarVisores);

function atualizarVisores() {
  const texto=linhasDoVisor(dados);
  const ambiente=document.body.classList.contains("modo-ambiente-ativo");
  const rota=document.body.dataset.paginaAtiva;
  const estufaAtual=raiz.hidden && rota==="santuario" && !ambiente && fotoCalibrada(fotoEstufa);
  const estacaoAtual=rota==="estacao" && !ambiente && fotoCalibrada(fotoEstacao);
  const ambienteAtual=ambiente && fotoCalibrada(fotoAmbiente);
  atualizarVisorEstufa(fotoEstufa,visorEstufa,estufaAtual ? texto : null,true);
  atualizarVisorEstacao(fotoEstacao,visorEstacao,estacaoAtual ? texto : null,true);
  atualizarVisorAmbiente(fotoAmbiente,visorEstufa,ambienteAtual ? texto : null);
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
  if(origem===componentes) somDaMontagem("selecao");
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
    const b=botao("",()=>mover({tipo:"inspecionar",id}));
    b.className="experiencia-ponto";
    b.dataset.peca=id;
    b.ancora=xy;
    b.setAttribute("aria-label",titulo);
    const rotulo=document.createElement("span");
    rotulo.className="lm-vidro";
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
    document.dispatchEvent(new Event("mudancainspecao"));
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
  const entrouNaInspecao = !document.body.dataset.experiencia;
  document.body.dataset.experiencia=atual.tela;
  if (entrouNaInspecao) document.dispatchEvent(new Event("mudancainspecao"));
  imagem=img;
  vista=novaVista;
  imagem.alt=peca?.titulo ?? "Bancada completa do Éden";
  quadro.replaceChildren(imagem);
  raiz.style.setProperty("--exp-zoom",atual.zoom);
  escrever("experiencia-titulo",peca?.titulo ?? "Montagem");
  escrever("experiencia-descricao",peca?.funcao ?? descricaoMontagem);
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
  for(const efeito of animacoesDissolucao.splice(0)) efeito.cancel();
  camada?.remove();
  camada=null;
  document.body.removeAttribute("data-exp-troca");
}
function animarCamada(de, para, duracao) {
  animacao=camada.animate([{opacity:de},{opacity:para}],
    {duration:duracao,easing:"cubic-bezier(.16,1,.3,1)",fill:"both"});
  return animacao.finished.catch(()=>{});
}
function dissolverMontagem(entrada) {
  const inicio=document.timeline.currentTime;
  const duracao=480;
  const fluxo=entrada ? [{opacity:0},{opacity:1}] : [{opacity:1},{opacity:0}];
  const cena={duration:duracao,easing:"cubic-bezier(.42,0,.24,1)",fill:"both"};
  animacao=raiz.animate(fluxo,cena);
  const opacidadeMontagem=entrada ? [{opacity:0},{opacity:0,offset:.45},{opacity:1}]
    : [{opacity:1},{opacity:0,offset:.36},{opacity:0}];
  const opacidadeSantuario=entrada ? [{opacity:1},{opacity:0,offset:.36},{opacity:0}]
    : [{opacity:0},{opacity:0,offset:.49},{opacity:1}];
  const detalhes={duration:duracao,easing:"cubic-bezier(.16,1,.3,1)",fill:"both"};
  animacoesDissolucao.push(cabecalho.animate(fluxo,{...cena,pseudoElement:"::before"}),
    santuario.querySelector(".santuario-hud").animate(opacidadeSantuario,detalhes));
  for (const parte of raiz.querySelectorAll(".experiencia-editorial,.experiencia-base,.experiencia-marcadores")) {
    animacoesDissolucao.push(parte.animate(opacidadeMontagem,detalhes));
  }
  if (inicio!==null) {
    animacao.startTime=inicio;
    for(const efeito of animacoesDissolucao) efeito.startTime=inicio;
  }
  return animacao.finished.catch(()=>{});
}
function prepararTransicao() {
  camada=document.createElement("div");
  camada.className="experiencia-transicao";
  camada.setAttribute("aria-hidden","true");
  camada.style.setProperty("--exp-topo",Math.max(0,cabecalho.getBoundingClientRect().bottom)+"px");
  document.body.append(camada);
  document.body.dataset.expTroca="vista";
}
function somDaMontagem(acao) {
  document.dispatchEvent(new CustomEvent("eventohorta",{detail:{tipo:"montagem",acao}}));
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
    if(estado.atual.zoom!==origem.zoom) somDaMontagem("zoom");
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
  cancelarAnimacao();
  const revisao=estado.revisao, alvo=estado.destino.atual, foto=recursoDaVista(alvo);
  const manter=()=>estado.revisao===revisao && Boolean(estado.destino);
  cancelIdleCallback(preCarga);
  entrada.setAttribute("aria-busy","true");
  try {
    if(alvo.tela!=="santuario" && !foto) throw Error("Vista indisponível");
    const img=foto ? await decodificar(foto) : null;
    if(!manter()) return;
    const animar=podeAnimar() && img!==imagem;
    const entrando=animar && origem.tela==="santuario";
    const saindo=animar && alvo.tela==="santuario";
    if(saindo) {
      await fotoEstufa.decode().catch(()=>{});
      if(!manter()) return;
      await dissolverMontagem(false);
    } else if(animar && !entrando) {
      prepararTransicao();
      await animarCamada(0,1,110);
    }
    if(!manter()) return;
    estado=mudarExperiencia(estado,{tipo:"pronto",revisao});
    aplicar(img,foto,origem);
    if(evento.tipo==="explorar") somDaMontagem("entrada");
    if(evento.tipo==="inspecionar") somDaMontagem("peca");
    if(evento.tipo==="capitulo") somDaMontagem("troca");
    if(evento.tipo==="vista" && alvo.vista!==origem.vista) somDaMontagem("vista");
    if(evento.tipo==="voltar") somDaMontagem(alvo.tela==="bancada"?"retorno":"saida");
    escrever("experiencia-status","");
    if(entrando) await dissolverMontagem(true);
    else if(animar && !saindo) {
      animacao.cancel();
      await animarCamada(1,0,180);
    }
    if(estado.revisao===revisao) cancelarAnimacao();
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
function detectarPeca(evento, opcoes) {
  if(evento.target!==imagem || estado.atual.tela!=="bancada" || raiz.hasAttribute("data-sem-hud")) return;
  const caixa=imagem.getBoundingClientRect();
  return alvoDaFoto(vista,(evento.clientX-caixa.left)/caixa.width,(evento.clientY-caixa.top)/caixa.height,
    caixa.width,caixa.height,opcoes);
}
palco.addEventListener("pointermove",evento=>{
  const id=detectarPeca(evento,{apenasPontos:true});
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
document.addEventListener("mudancapaginaaplicacao",evento=>{ sincronizarCenario(); atualizarVisores(); if(evento.detail.pagina!=="santuario") void mover({tipo:"sair"}); });
document.addEventListener("mudancamodoambiente",evento=>{ sincronizarCenario(); atualizarVisores(); if(evento.detail.ativo) void mover({tipo:"sair"}); });
window.HortaInteligente.experiencia=Object.freeze({ estado:()=>estado, modo:()=>"imagens" });

function moverFocoOpcoes(evento) {
  const tecla = evento.key;
  if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(tecla)) return;
  evento.preventDefault();
  if (!utilidades.matches(":popover-open")) utilidades.showPopover();
  const itens = [...utilidades.querySelectorAll("button:not([hidden]):not(:disabled)")];
  const atual = itens.indexOf(document.activeElement);
  const passo = tecla === "ArrowUp" ? -1 : 1;
  const proximo = tecla === "Home" || (atual < 0 && tecla === "ArrowDown") ? 0
    : tecla === "End" || atual < 0 ? itens.length - 1
    : (atual + passo + itens.length) % itens.length;
  itens[proximo]?.focus({ preventScroll: true });
}
for (const elemento of [mais, utilidades]) elemento.addEventListener("keydown", moverFocoOpcoes);
utilidades.addEventListener("beforetoggle", evento => {
  if (evento.newState !== "open") return;
  alinhar();
});
utilidades.addEventListener("click", evento => {
  if (!evento.target.closest('[data-exp-acao="configuracoes"]')) return;
  utilidades.hidePopover();
  window.HortaInteligente.interfaceSistema.abrirConfiguracoes(null, mais);
});
