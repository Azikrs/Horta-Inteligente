import { iniciarExperiencia, mudarExperiencia } from "./estado.js";
import { capitulos, capituloVizinho } from "./capitulos.js";
import { formaDaPeca, leituraVisivel, listaDeVistas, pecas, recorteBancada, recursoDaVista } from "./conteudo.js";
import { cicloReal, etapas } from "./flow.js";
import { criarVisor, linhasDoVisor } from "./lcd.js";
import { visorEstufa, visorEstacao } from "./visor-estufa.js";
import { caminhoDaEstufa, periodoDaEstufa } from "./cenarios.js";

const no=id=>document.getElementById(id);
const raiz=no("experiencia"), palco=no("experiencia-palco"), quadro=no("experiencia-quadro");
const menu=no("experiencia-menu"), rotulo=no("anatomy-alvo"), dock=raiz.querySelector(".experiencia-doca");
const entrada=no("experiencia-entrar"), area=no("experiencia-area"), santuario=no("santuario");
const cabecalho=document.querySelector(".painel-aplicacao > .cabecalho-aplicacao");
const mais=no("experiencia-mais"), utilidades=no("experiencia-utilidades");
const vistas=no("anatomy-vistas"), componentes=no("experiencia-componentes");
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
const arquivos=new Map();
const svgNS="http://www.w3.org/2000/svg";
const visaoGeral="O Éden reúne peças simples que trabalham juntas para repor a água da nossa planta. Explore a montagem para entender o que cada uma faz e como elas se comunicam.";
const conclusao="Peças simples, trabalhando juntas. O Éden acompanha o circuito e torna seu funcionamento mais fácil de entender.";
const dois=n=>String(n).padStart(2,"0");
let estado=iniciarExperiencia(), dados={}, imagem, vista, camada, mapa;
let apresentacao=null, fonte="demo", etapa=0, faseAnterior, ultimaFase, assinatura;
let limpezaTransicao, preCarga, sobrePeca, arraste, ignorarClique=false, pan={x:0,y:0};

function escrever(id,valor) { const el=no(id); if(el.textContent!==valor) el.textContent=valor; }
function caminho(foto) { return "recursos/apresentacao/"+foto.arquivo; }
function decodificar(foto) {
  const url=caminho(foto);
  if(arquivos.has(url)) {
    const atual=arquivos.get(url); arquivos.delete(url); arquivos.set(url,atual); return atual;
  }
  const img=new Image();
  img.draggable=false;
  img.src=url;
  const promessa=img.decode().then(()=>img).catch(erro=>{
    if(arquivos.get(url)===promessa) arquivos.delete(url);
    throw erro;
  });
  arquivos.set(url,promessa);
  while(arquivos.size>3) arquivos.delete(arquivos.keys().next().value);
  return promessa;
}
function podeAnimar() {
  const p=document.documentElement.dataset;
  return !reduzido.matches && p.movimentoReduzido!=="true" && p.animacoesAtivas!=="false";
}
function alinhar() {
  const limite=Math.max(0,cabecalho.getBoundingClientRect().bottom)+"px";
  if(cabecalho.offsetHeight) document.body.style.setProperty("--equilibrio-topo-medido",cabecalho.offsetHeight+"px");
  raiz.style.setProperty("--exp-topo",limite);
  utilidades.style.setProperty("--exp-topo",limite);
  posicionarImagem();
}
const observar=new ResizeObserver(alinhar);
for(const elemento of [cabecalho,palco,cenaEstufa,cenaEstacao,cenaAmbiente]) observar.observe(elemento);
for(const foto of [fotoEstufa,fotoEstacao,fotoAmbiente]) foto.addEventListener("load",atualizarVisores);

function leituraV6() {
  return dados.atual===true && !dados.demonstracao && !dados.pausado && dados.versao==="V6";
}
function atualizarVisores() {
  const texto=linhasDoVisor(dados);
  const ambiente=document.body.classList.contains("modo-ambiente-ativo");
  const rota=document.body.dataset.paginaAtiva;
  atualizarVisorEstufa(fotoEstufa,visorEstufa,raiz.hidden && rota==="santuario" && !ambiente && fotoCalibrada(fotoEstufa) ? texto : null,true);
  atualizarVisorEstacao(fotoEstacao,visorEstacao,rota==="estacao" && !ambiente && fotoCalibrada(fotoEstacao) ? texto : null,true);
  atualizarVisorAmbiente(fotoAmbiente,visorEstufa,ambiente && fotoCalibrada(fotoAmbiente) ? texto : null);
  atualizarVisorPalco(imagem,vista?.visor,!raiz.hidden && leituraV6() && (estado.atual.tela!=="ciclo" || fonte==="real") ? dados.linhasLCD : null);
}
function somDaMontagem(acao) {
  document.dispatchEvent(new CustomEvent("eventohorta",{detail:{tipo:"montagem",acao}}));
}
function botao(rotulo,acao) {
  const b=document.createElement("button");
  b.type="button"; b.textContent=rotulo; b.addEventListener("click",acao); return b;
}
function svg(tag, atributos) {
  const elemento=document.createElementNS(svgNS,tag);
  for(const [nome,valor] of Object.entries(atributos)) elemento.setAttribute(nome,valor);
  return elemento;
}
function limparSelecao() {
  sobrePeca?.removeAttribute("data-apontado");
  sobrePeca=null;
  rotulo.hidden=true;
  palco.removeAttribute("data-apontado");
  mapa?.querySelector(".anatomy-atenuacao")?.removeAttribute("d");
}
function identificar(forma) {
  if(sobrePeca===forma) return;
  limparSelecao();
  if(!forma || raiz.hasAttribute("data-sem-hud")) return;
  sobrePeca=forma;
  forma.dataset.apontado="";
  palco.dataset.apontado="";
  mapa.querySelector(".anatomy-atenuacao")?.setAttribute("d",`M0 0H1000V1000H0Z ${forma.getAttribute("d")}`);
  const base=palco.getBoundingClientRect(), caixa=forma.getBoundingClientRect();
  rotulo.textContent=pecas.get(forma.dataset.peca).titulo;
  rotulo.hidden=false;
  const margem=rotulo.offsetWidth/2+5;
  rotulo.style.left=Math.max(margem,Math.min(base.width-margem,(caixa.left+caixa.right)/2-base.left))+"px";
  rotulo.style.top=Math.max(rotulo.offsetHeight+16,caixa.top-base.top)+"px";
}

// Trajetos no mesmo sistema de coordenadas dos contornos da bancada.
const trajetos={
  leitura:"M533 376Q549 332 571 325Q589 304 587 271Q614 244 616 287L616 511Q617 532 650 525",
  rele:"M666 524Q684 540 715 537",
  bomba:"M751 554Q798 538 801 461T843 358Q859 337 870 352L869 495",
  agua:"M866 521Q892 526 898 478L902 342Q905 267 845 251Q756 242 677 225Q611 213 566 214",
};
function construirMapa(tela) {
  const interativo=tela==="bancada";
  if(!interativo && tela!=="ciclo" && estado.atual.id!=="mangueira") return null;
  const desenho=svg("svg",{viewBox:"0 0 1000 1000",preserveAspectRatio:"none",class:"anatomy-mapa"});
  desenho.setAttribute("aria-label",interativo ? "Componentes da bancada" : "Trajetos na bancada");
  if(interativo) desenho.append(svg("path",{class:"anatomy-atenuacao","fill-rule":"evenodd","aria-hidden":"true"}));
  // A ordem visual garante que as peças menores fiquem acima dos recipientes.
  const ordem=["aquario","reservatorio","arduino","lcd","rele","jiboia","boia","bomba","mangueira"];
  if(interativo || tela==="ciclo") for(const id of ordem) {
    const d=formaDaPeca(vista,id);
    if(!d) continue;
    const forma=svg("path",{d,class:"anatomy-peca", "data-peca":id, "vector-effect":"non-scaling-stroke"});
    desenho.append(forma);
    if(!interativo) continue;
    forma.setAttribute("role","button");
    forma.setAttribute("tabindex","0");
    forma.setAttribute("aria-label",pecas.get(id).titulo);
    forma.addEventListener("pointerenter",()=>identificar(forma));
    forma.addEventListener("pointerleave",()=>{if(document.activeElement!==forma) limparSelecao();});
    forma.addEventListener("focus",()=>identificar(forma));
    forma.addEventListener("blur",limparSelecao);
    const inspecionar=()=>{if(!ignorarClique) abrirPeca(id);};
    forma.addEventListener("click",inspecionar);
    forma.addEventListener("keydown",evento=>{
      if(evento.key!=="Enter" && evento.key!==" ") return;
      evento.preventDefault(); inspecionar();
    });
  }
  if(tela==="ciclo" || vista.arquivo==="bancada-0.webp" && estado.atual.id==="mangueira") {
    for(const [id,d] of Object.entries(trajetos)) {
      const forma=svg("path",{d,class:id==="agua"?"anatomy-agua":"anatomy-sinal","data-trajeto":id,"vector-effect":"non-scaling-stroke"});
      if(tela!=="ciclo" && id==="agua") forma.dataset.ativo="";
      desenho.append(forma);
      if(tela==="ciclo" && id==="agua") desenho.append(svg("path",{d,class:"anatomy-agua anatomy-pulso",
        "data-trajeto":id,"vector-effect":"non-scaling-stroke","pathLength":"104"}));
    }
  }
  return desenho;
}
function posicionarImagem() {
  if(!vista || !camada || raiz.hidden || !palco.clientWidth) { atualizarVisores(); return; }
  const { tela, zoom }=estado.atual;
  const [x,y,w,h]=vista.recorte ?? (tela==="peca" ? [.30,.14,.67,.74] : recorteBancada);
  const proporcao=(imagem.naturalWidth*w)/(imagem.naturalHeight*h);
  const largura=Math.min(palco.clientWidth,palco.clientHeight*proporcao), altura=largura/proporcao;
  const limitar=(v,max)=>Math.max(-max,Math.min(0,v));
  pan.x=limitar(pan.x,largura*(zoom-1));
  pan.y=limitar(pan.y,altura*(zoom-1));
  quadro.style.width=largura+"px";
  quadro.style.height=altura+"px";
  Object.assign(camada.style,{
    left:-100*x/w+"%",top:-100*y/h+"%",width:100/w+"%",height:100/h+"%",
    transform:`translate(${pan.x-(zoom-1)*largura*x/w}px,${pan.y-(zoom-1)*altura*y/h}px) scale(${zoom})`,
  });
  atualizarVisores();
}
function fecharSeletor(focar=false) {
  if(menu.hidden) return;
  menu.hidden=true;
  componentes.setAttribute("aria-expanded","false");
  if(focar) componentes.focus({preventScroll:true});
}
function abrirPeca(id) {
  if(apresentacao!==null) { mostrarEtapa(capitulos.findIndex(p=>p.id===id)+1); return; }
  void mover({tipo:"inspecionar",id});
}
function alternarSeletor() {
  if(!menu.hidden) {fecharSeletor(true); return;}
  menu.hidden=false;
  componentes.setAttribute("aria-expanded","true");
  menu.querySelector("[aria-current]")?.focus({preventScroll:true});
  if(!menu.contains(document.activeElement)) menu.querySelector("button")?.focus({preventScroll:true});
  somDaMontagem("selecao");
}
function hud(visivel) {
  fecharSeletor();
  raiz.toggleAttribute("data-sem-hud",!visivel);
  document.body.toggleAttribute("data-exp-sem-hud",!visivel);
  no("experiencia-mostrar").hidden=visivel;
  no(visivel?"experiencia-voltar":"experiencia-mostrar").focus({preventScroll:true});
}
function renderizarFluxo() {
  if(raiz.hidden || estado.atual.tela!=="ciclo") return;
  const item=fonte==="demo" ? etapas[etapa] : cicloReal(dados,faseAnterior);
  const ident=fonte==="demo" ? "Demonstração didática" : "Acompanhar circuito";
  const chave=JSON.stringify([fonte,etapa,item]);
  if(chave===assinatura) return;
  assinatura=chave;
  escrever("anatomy-identificacao",ident);
  escrever("experiencia-titulo",item.nome);
  escrever("experiencia-descricao",item.texto);
  escrever("anatomy-resumo",item.nota ?? "");
  no("anatomy-resumo").hidden=!item.nota;
  no("anatomy-etapas").hidden=fonte!=="demo";
  [...no("anatomy-etapas").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===etapa)));
  raiz.querySelectorAll("[data-anatomy=demo],[data-anatomy=real]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.anatomy===fonte)));
  mapa?.querySelectorAll("[data-peca]").forEach(p=>p.toggleAttribute("data-ativo",item.pecas.includes(p.dataset.peca)));
  mapa?.querySelectorAll("[data-trajeto]").forEach(p=>p.toggleAttribute("data-ativo",item.trajetos.includes(p.dataset.trajeto)));
  atualizarNavegador();
}
function atualizarLeituras() {
  atualizarVisores();
  if(raiz.hidden) return;
  if(estado.atual.tela==="ciclo") {renderizarFluxo(); return;}
  const peca=pecas.get(estado.atual.id);
  if(!peca) return;
  const leitura=leituraVisivel(dados,peca);
  if(peca.id==="lcd" && (!leituraV6() || !dados.linhasLCD)) {
    leitura.estado="Visor indisponível";
    leitura.observacao="";
  }
  no("experiencia-observacao").hidden=!peca.campo && !peca.nota;
  escrever("experiencia-estado",leitura.estado);
  escrever("experiencia-validade",[leitura.observacao,leitura.contagem].filter(Boolean).join(" · "));
}
function atualizarNavegador() {
  const { tela,id }=estado.atual, indice=capitulos.findIndex(p=>p.id===id);
  const roteiro=apresentacao!==null;
  const ciclo=tela==="ciclo" && fonte==="demo";
  no("anatomy-navegador").hidden=!roteiro && indice<0 && !ciclo;
  const atual=roteiro ? apresentacao : ciclo ? etapa : indice;
  const total=roteiro ? 12 : ciclo ? etapas.length : capitulos.length;
  escrever("anatomy-contador",`${dois(atual+1)} / ${dois(total)}`);
  anterior.disabled=atual<=0;
  proxima.disabled=atual>=total-1;
}
function mostrarEtapa(indice) {
  if(indice<0 || indice>11) return;
  apresentacao=indice;
  const peca=capitulos[indice-1];
  const tipo=indice===0?"geral":indice===10?"ciclo":indice===11?"conclusao":"inspecionar";
  if(tipo==="ciclo") {fonte="demo"; etapa=0;}
  void mover({tipo,id:peca?.id});
}
function alterarEtapa(indice) {
  if(indice===etapa || indice<0 || indice>=etapas.length) return;
  etapa=indice;
  renderizarFluxo();
  somDaMontagem("troca");
}
function navegar(passo) {
  if(apresentacao!==null) {
    if(apresentacao===10 && fonte==="demo" && etapa+passo>=0 && etapa+passo<etapas.length) alterarEtapa(etapa+passo);
    else mostrarEtapa(apresentacao+passo);
  }
  else if(estado.atual.tela==="ciclo" && fonte==="demo") alterarEtapa(etapa+passo);
  else if(estado.atual.tela==="peca") void mover({tipo:"capitulo",passo});
}
function atualizarVistas() {
  const lista=["bancada","peca"].includes(estado.atual.tela) ? listaDeVistas(estado.atual) : [];
  vistas.replaceChildren(...lista.map((foto,i)=>{
    const b=botao(foto.nome,()=>mover({tipo:"vista",vista:i}));
    b.setAttribute("aria-pressed",String(i===estado.atual.vista));
    const miniatura=new Image();
    miniatura.src=caminho(foto);miniatura.alt="";miniatura.loading="lazy";miniatura.decoding="async";
    b.prepend(miniatura);
    return b;
  }));
}
function atualizarEditorial() {
  const { tela,id }=estado.atual, peca=pecas.get(id);
  raiz.toggleAttribute("data-apresentacao",apresentacao!==null);
  raiz.dataset.tela=tela;
  dock.querySelector("[data-anatomy=apresentar]").setAttribute("aria-pressed",String(apresentacao!==null));
  const aba=tela==="peca"?"pecas":tela==="ciclo"?"ciclo":"geral";
  const ativa=dock.querySelector(`[data-anatomy=${apresentacao!==null?"apresentar":aba}]`);
  for(const b of dock.querySelectorAll("button")) {
    if(b===ativa) b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current");
  }
  for(const b of menu.querySelectorAll("button")) {
    if(b.dataset.id===id) b.setAttribute("aria-current","true"); else b.removeAttribute("aria-current");
  }
  escrever("anatomy-identificacao",peca?.titulo ?? (tela==="conclusao"?"Conclusão":"Montagem"));
  escrever("experiencia-titulo",peca?.chamada ?? (tela==="conclusao"?"Peças simples, trabalhando juntas.":"Cada peça tem uma função."));
  escrever("experiencia-descricao",peca?.funcao ?? (tela==="conclusao"?conclusao.slice(conclusao.indexOf(". ")+2):visaoGeral));
  escrever("anatomy-resumo",peca?.resumo ?? "");
  no("anatomy-resumo").hidden=!peca;
  no("anatomy-estados-boia").hidden=id!=="boia";
  no("anatomy-acoes").hidden=tela!=="bancada" || apresentacao!==null;
  no("anatomy-fluxo-acoes").hidden=tela!=="ciclo";
  no("anatomy-legenda").hidden=tela!=="ciclo";
  no("experiencia-observacao").hidden=true;
  assinatura=null;
  atualizarNavegador();
  atualizarVistas();
  atualizarLeituras();
  agendarDoca();
}
function cancelarTransicao() {
  limpezaTransicao?.();
  limpezaTransicao=null;
}
function aplicar(img,foto,origem) {
  const { atual }=estado;
  limparSelecao();
  if(atual.tela==="santuario") {
    raiz.hidden=true;
    hudAoSair();
    santuario.inert=false;
    document.body.removeAttribute("data-experiencia");
    document.dispatchEvent(new Event("mudancainspecao"));
    imagem=vista=camada=mapa=null;
    quadro.replaceChildren();
    arquivos.clear();
    atualizarVisores();
    if(entrada.checkVisibility()) entrada.focus({preventScroll:true});
    return;
  }
  const anterior=camada && vista!==foto && podeAnimar() ? quadro.cloneNode(true) : null;
  if(anterior) {
    anterior.removeAttribute("id");
    anterior.classList.add("anatomy-saida");
    anterior.inert=true; anterior.setAttribute("aria-hidden","true");
    palco.insertBefore(anterior,quadro);
  }
  raiz.hidden=false;
  santuario.inert=true;
  const entrou=!document.body.dataset.experiencia;
  document.body.dataset.experiencia=atual.tela;
  if(entrou) document.dispatchEvent(new Event("mudancainspecao"));
  imagem=img;
  vista=foto;
  imagem.alt=pecas.get(atual.id)?.titulo ?? "Bancada completa do Éden";
  mapa=construirMapa(atual.tela);
  camada=document.createElement("div");
  camada.className="anatomy-camada";
  camada.append(imagem);
  if(mapa) camada.append(mapa);
  quadro.replaceChildren(camada);
  pan={x:0,y:0};
  atualizarEditorial();
  posicionarImagem();
  if(podeAnimar() && (anterior || origem.tela!==atual.tela || origem.id!==atual.id)) {
    const sempre={easing:"cubic-bezier(.22,1,.36,1)",fill:"backwards"};
    const foto=quadro.animate([{opacity:anterior?0:.55},{opacity:1}],{...sempre,duration:500,delay:115});
    const texto=raiz.querySelector(".experiencia-editorial").animate(
      [{opacity:0,translate:"0 10px"},{opacity:1,translate:"0 0"}],{...sempre,duration:300,delay:385});
    const saida=anterior?.animate([{opacity:1},{opacity:0}],{...sempre,delay:115,duration:480,fill:"both"});
    limpezaTransicao=()=>{foto.cancel();texto.cancel();saida?.cancel();anterior?.remove();};
    void texto.finished.then(cancelarTransicao,()=>{});
  }
  const alvo=atual.tela==="bancada" && origem.tela==="peca" &&
    mapa?.querySelector(`[data-peca="${atual.selecionado}"]`);
  if(alvo) alvo.focus({preventScroll:true});
  else if(origem.tela=== "santuario" || !raiz.contains(document.activeElement) || menu.contains(document.activeElement)) raiz.focus({preventScroll:true});
}
function hudAoSair() {
  apresentacao=null;
  raiz.removeAttribute("data-sem-hud");
  no("experiencia-mostrar").hidden=true;
  document.body.removeAttribute("data-exp-sem-hud");
}
async function mover(evento) {
  fecharSeletor();
  const origem=estado.atual;
  const mudanca=mudarExperiencia(estado,evento);
  if(mudanca===estado) return;
  estado=mudanca;
  cancelarTransicao();
  if(preCarga!==undefined) cancelIdleCallback(preCarga);
  entrada.removeAttribute("aria-busy");
  if(!estado.destino) {
    if(evento.tipo==="sair") {
      if(!raiz.hidden) somDaMontagem("saida");
      aplicar(null,null,origem);
    }
    return;
  }
  const revisao=estado.revisao, alvo=estado.destino.atual, foto=recursoDaVista(alvo);
  entrada.setAttribute("aria-busy","true");
  try {
    if(alvo.tela!=="santuario" && !foto) throw Error("Vista indisponível");
    const img=foto ? await decodificar(foto) : null;
    if(estado.revisao!==revisao) return;
    estado=mudarExperiencia(estado,{tipo:"pronto",revisao});
    aplicar(img,foto,origem);
    const som={explorar:"entrada",inspecionar:"peca",capitulo:"troca",vista:"vista",geral:"retorno",ciclo:"troca",conclusao:"troca"};
    if(som[evento.tipo] && (origem.tela!==alvo.tela || origem.id!==alvo.id || origem.vista!==alvo.vista)) somDaMontagem(som[evento.tipo]);
    escrever("experiencia-status","");
    const proximo=alvo.tela==="peca" && recursoDaVista({tela:"peca",id:capituloVizinho(alvo.id,1),vista:0});
    if(proximo) preCarga=requestIdleCallback(()=>void decodificar(proximo).catch(()=>{}));
  } catch {
    if(estado.revisao!==revisao) return;
    estado=mudarExperiencia(estado,{tipo:"falha",revisao});
    escrever(origem.tela==="santuario"?"san3d-aviso":"experiencia-status","A vista não pôde ser carregada.");
  } finally {
    if(estado.revisao===revisao) entrada.removeAttribute("aria-busy");
  }
}
function zoom(fator,x=palco.getBoundingClientRect().x+palco.clientWidth/2,y=palco.getBoundingClientRect().y+palco.clientHeight/2) {
  if(!imagem || !["peca","bancada"].includes(estado.atual.tela)) return;
  const antiga=estado.atual.zoom, caixa=quadro.getBoundingClientRect();
  const nova=mudarExperiencia(estado,{tipo:"zoom",fator});
  if(nova.atual.zoom===antiga) return;
  estado=nova;
  const escala=estado.atual.zoom/antiga;
  pan.x=(x-caixa.left)*(1-escala)+pan.x*escala;
  pan.y=(y-caixa.top)*(1-escala)+pan.y*escala;
  limparSelecao();
  posicionarImagem();
  somDaMontagem("zoom");
}
palco.addEventListener("wheel",evento=>{
  if(evento.ctrlKey || evento.metaKey || !["peca","bancada"].includes(estado.atual.tela)) return;
  if(matchMedia("(max-width: 760px)").matches && estado.atual.zoom===1 && !evento.shiftKey) return;
  evento.preventDefault();
  zoom(evento.deltaY<0?1.10:1/1.10,evento.clientX,evento.clientY);
},{passive:false});
palco.addEventListener("dblclick",()=>zoom(1/estado.atual.zoom));
palco.addEventListener("pointerdown",evento=>{
  ignorarClique=false;
  if(evento.button!==0 || estado.atual.zoom<=1) return;
  arraste={id:evento.pointerId,x:evento.clientX,y:evento.clientY,px:pan.x,py:pan.y};
});
palco.addEventListener("pointermove",evento=>{
  if(arraste?.id!==evento.pointerId) return;
  const x=evento.clientX-arraste.x, y=evento.clientY-arraste.y;
  if(!ignorarClique && Math.hypot(x,y)<4) return;
  if(!ignorarClique) palco.setPointerCapture(evento.pointerId);
  ignorarClique=true;
  pan={x:arraste.px+x,y:arraste.py+y};
  posicionarImagem();
});
for(const tipo of ["pointerup","pointercancel","lostpointercapture"]) palco.addEventListener(tipo,()=>{arraste=null;});
for(const alvo of [entrada,area]) {
  alvo.addEventListener("click",()=>mover({tipo:"explorar"}));
  for(const nome of ["pointerenter","focus"]) alvo.addEventListener(nome,()=>{
    if(estado.atual.tela==="santuario" && !estado.destino) void decodificar(recursoDaVista({tela:"bancada",vista:0})).catch(()=>{});
  });
}
for(const peca of capitulos) {
  const b=botao(peca.titulo,()=>abrirPeca(peca.id));
  b.dataset.id=peca.id;
  const indice=document.createElement("small");
  indice.textContent=dois(menu.children.length+1);
  b.prepend(indice);
  menu.append(b);
}
for(const [i,item] of etapas.entries()) no("anatomy-etapas").append(botao(item.nome,()=>alterarEtapa(i)));
raiz.addEventListener("click",evento=>{
  const alvo=evento.target.closest("[data-anatomy]");
  if(!alvo) return;
  const acao=alvo.dataset.anatomy;
  if(acao==="pecas") alternarSeletor();
  else if(acao==="mostrar") hud(true);
  else if(acao==="demo" || acao==="real") {
    if(fonte===acao) return;
    fonte=acao; renderizarFluxo(); atualizarVisores(); somDaMontagem("troca");
  } else if(acao==="apresentar") {
    if(apresentacao===null) mostrarEtapa(0);
    else {apresentacao=null; atualizarEditorial();}
  } else {
    apresentacao=null;
    if(acao==="ciclo") {fonte="demo";etapa=0;}
    void mover({tipo:acao});
  }
});
anterior.addEventListener("click",()=>navegar(-1));
proxima.addEventListener("click",()=>navegar(1));
document.addEventListener("click",evento=>{
  if(!menu.hidden && !menu.contains(evento.target) && !evento.target.closest("[data-anatomy=pecas]")) fecharSeletor();
});
document.addEventListener("keydown",evento=>{
  if(raiz.hidden || utilidades.matches(":popover-open") || document.querySelector("dialog[open]")) return;
  if(evento.key==="Escape") {
    evento.preventDefault(); evento.stopImmediatePropagation();
    if(!menu.hidden) fecharSeletor(true);
    else if(raiz.hasAttribute("data-sem-hud")) hud(true);
    else if(apresentacao!==null) {apresentacao=null;void mover({tipo:"geral"});}
    else void mover({tipo:estado.atual.tela==="bancada"?"sair":"geral"});
    return;
  }
  if(evento.target.closest("input,textarea,select,[contenteditable=true]") || !menu.hidden ||
      evento.ctrlKey || evento.metaKey || evento.altKey) return;
  const tecla=evento.key.toLowerCase();
  if(tecla==="h") {evento.preventDefault();hud(raiz.hasAttribute("data-sem-hud"));}
  if(tecla==="+" || tecla==="-") {evento.preventDefault();zoom(tecla==="+"?1.16:1/1.16);}
  if(tecla==="arrowleft" || tecla==="arrowright") {
    evento.preventDefault();
    navegar(tecla==="arrowleft"?-1:1);
  }
},true);
document.addEventListener("dadoshortaatualizados",evento=>{
  const anterior=dados;
  dados=evento.detail;
  const fase=leituraV6()?dados.santuario?.fase:undefined;
  if(fase!==ultimaFase) {faseAnterior=fase?ultimaFase:undefined;ultimaFase=fase;}
  else if(dados.totalLeituras!==anterior.totalLeituras) faseAnterior=undefined;
  atualizarLeituras();
});
document.addEventListener("mudancapaginaaplicacao",evento=>{
  sincronizarCenario(); atualizarVisores();
  if(evento.detail.pagina!=="santuario") void mover({tipo:"sair"});
});
document.addEventListener("mudancamodoambiente",evento=>{
  sincronizarCenario(); atualizarVisores();
  if(evento.detail.ativo) void mover({tipo:"sair"});
});
window.HortaInteligente.experiencia=Object.freeze({ estado:()=>estado, modo:()=>"imagens" });

// Usa a mesma mola amortecida e o material do dock principal nas geometrias locais.
let quadroDoca=0, ultimoQuadro=0, ponteiro, deslize;
const botoesDoca=[...dock.querySelectorAll("button")];
const molas=botoesDoca.map(()=>({valor:0,velocidade:0}));
const lente=dock.querySelector(".anatomy-lente");
const molaEsquerda={valor:0,velocidade:0}, molaLargura={valor:0,velocidade:0};
function animarDoca(agora) {
  quadroDoca=0;
  if(raiz.hidden) return;
  const moverMola=window.HortaInteligente.moverMolaDock;
  const dt=podeAnimar() && moverMola ? (ultimoQuadro?Math.min(48,agora-ultimoQuadro)/1000:.016):0;
  const ativo=dock.querySelector("[aria-current]");
  let continua=false;
  const ajustar=(mola,alvo)=> {
    if(!moverMola) {mola.valor=alvo; return;}
    continua=moverMola(mola,alvo,dt,24,.91)||continua;
  };
  if(ativo) {
    if(!deslize) {molaEsquerda.valor=ativo.offsetLeft;molaLargura.valor=ativo.offsetWidth; deslize=true;}
    ajustar(molaEsquerda,ativo.offsetLeft);
    ajustar(molaLargura,ativo.offsetWidth);
    lente.style.width=molaLargura.valor+"px";
    lente.style.transform=`translateX(${molaEsquerda.valor}px)`;
  }
  const esquerdaDoca=dock.getBoundingClientRect().left;
  const centros=botoesDoca.map(b=>esquerdaDoca+b.offsetLeft+b.offsetWidth/2);
  botoesDoca.forEach((b,i)=>{
    const centro=centros[i];
    const proximidade=ponteiro===undefined?0:Math.max(0,1-Math.abs(ponteiro-centro)/95);
    ajustar(molas[i],podeAnimar()?.11*proximidade**2:0);
    b.style.setProperty("--anatomy-magnetismo",1+molas[i].valor);
  });
  ultimoQuadro=continua?agora:0;
  if(continua) agendarDoca();
}
function agendarDoca() {if(!quadroDoca) quadroDoca=requestAnimationFrame(animarDoca);}
dock.addEventListener("pointermove",evento=>{if(evento.pointerType!=="touch"){ponteiro=evento.clientX;agendarDoca();}});
dock.addEventListener("pointerleave",()=>{ponteiro=undefined;agendarDoca();});
new ResizeObserver(agendarDoca).observe(dock);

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
