import { iniciarSessao, pontos, tituloLeitura } from "./modelo.js";

const no = id => document.getElementById(id);
const raiz = no("inspection-studio");
const painel = no("santuario");
const controles = no("studio-controles");
const plano = raiz.querySelector(".studio-viewport");
const rotulos = no("studio-marcadores");
const origemBotao = no("studio-voltar");
const fotos = no("studio-fotos");
const perfil = no("studio-perfil");
const mov = matchMedia("(prefers-reduced-motion: reduce)");
const marcadores = new Map();
let atual, medidas = [], dados = tituloLeitura(), selecionado = null;

function texto(noAlvo, valor) {
  if (noAlvo.textContent !== valor) noAlvo.textContent = valor;
}
function atualizarLeitura() {
  texto(no("studio-estado"),dados.titulo);
  texto(no("studio-validade"),dados.observacao);
  raiz.dataset.tom=dados.tom;
  raiz.dataset.atual=String(dados.atual);
}
function movimento() {
  const p=document.documentElement.dataset;
  return !mov.matches && p.movimentoReduzido!=="true" && p.animacoesAtivas!=="false";
}
function alterarMovimento() {
  raiz.dataset.movimento=String(movimento());
  atual?.cena?.movimento(movimento());
}
function selecionar(id) {
  selecionado=pontos.find(p => p.id===id) ?? null;
  const resumo=no("studio-parte");
  resumo.hidden=!selecionado;
  texto(resumo,selecionado?.nome ?? "");
  for (const [chave,botao] of marcadores) botao.setAttribute("aria-pressed",String(chave===id));
  atual?.cena?.destacar(id);
}
for (const ponto of pontos) {
  const botao=document.createElement("button");
  botao.type="button";
  botao.className="studio-ponto";
  botao.textContent=ponto.nome;
  botao.setAttribute("aria-pressed","false");
  botao.addEventListener("click",() => selecionar(ponto.id));
  rotulos.append(botao);
  marcadores.set(ponto.id,botao);
}

function projetar(marcacoes = medidas) {
  medidas=marcacoes;
  if (rotulos.hidden || raiz.dataset.hud === "oculta") return;
  const ocupados=[];
  for (const {id,x,y,visivel} of marcacoes) {
    const botao=marcadores.get(id);
    const dentro = plano.clientWidth < 850 || x>340;
    const sobreposto=ocupados.some(p => Math.abs(x-p.x)<136 && Math.abs(y-p.y)<29);
    const ponto=pontos.find(item => item.id===id);
    botao.hidden=!visivel || !dentro || sobreposto || !atual?.cena?.marcadorVisivel(ponto);
    if (botao.hidden) continue;
    ocupados.push({x,y});
    botao.style.left=x+"px";
    botao.style.top=y+"px";
  }
}

function hud(visivel) {
  raiz.dataset.hud=visivel ? "visivel" : "oculta";
  document.body.dataset.studioHud=raiz.dataset.hud;
  no("studio-mostrar-hud").hidden=visivel;
  if (!visivel) no("studio-mostrar-hud").focus({preventScroll:true});
  else if (atual?.cena) no("studio-ocultar-hud").focus({preventScroll:true});
  atual?.cena?.enquadrar(visivel);
}

function mostrarFoto(nome) {
  const botoes=[...fotos.querySelectorAll("[data-studio-foto]")];
  const imagem=botoes.find(botao => botao.dataset.studioFoto===nome) ?? botoes[0];
  const alvo=no("studio-foto");
  alvo.src="recursos/inspection/"+imagem.dataset.studioFoto+".jpg";
  alvo.alt="Arduino Uno R3 DIP. Imagem renderizada. "+imagem.textContent;
  for (const botao of botoes) botao.setAttribute("aria-pressed",String(botao===imagem));
}

function fechar({ motivo="", focar=true } = {}) {
  if (!atual) return;
  const anterior=atual;
  atual=null;
  anterior.sessao.encerrar(motivo);
  anterior.cena?.destruir();
  anterior.canvas?.remove();
  raiz.hidden=true;
  raiz.removeAttribute("data-fase");
  delete document.body.dataset.inspectionStudio;
  delete document.body.dataset.studioHud;
  painel.inert=false;
  if (motivo) {
    texto(no("studio-diagnostico"),motivo+" As imagens de inspeção estão disponíveis.");
    mostrarFoto("tres-quartos");
    fotos.showModal();
    no("studio-fechar-fotos").focus();
  } else if (focar) anterior.origem.focar?.focus({preventScroll:true});
}

async function abrir(origem) {
  if (atual || fotos.open || document.body.dataset.painelSantuario!=="true") return;
  const sessao=iniciarSessao(origem);
  const entrada={sessao,origem,cena:null,canvas:null};
  atual=entrada;
  raiz.hidden=false;
  raiz.dataset.fase="carregando";
  raiz.dataset.hud="visivel";
  document.body.dataset.inspectionStudio="true";
  document.body.dataset.studioHud="visivel";
  painel.inert=true;
  controles.hidden=true;
  rotulos.hidden=true;
  no("studio-alternar-marcadores").setAttribute("aria-pressed","false");
  no("studio-mostrar-hud").hidden=true;
  no("studio-carregando").hidden=false;
  perfil.value="leve";
  selecionar(null);
  texto(origemBotao.querySelector("span"),origem.origem==="explorador" ? "Voltar ao Explorador" : "Voltar ao Santuário");
  atualizarLeitura();
  alterarMovimento();
  origemBotao.focus({preventScroll:true});
  const cabecalho=document.querySelector(".painel-aplicacao > .cabecalho-aplicacao");
  const ajustar=() => raiz.style.setProperty("--studio-top",Math.max(0,cabecalho.getBoundingClientRect().bottom)+"px");
  const observar=new ResizeObserver(ajustar);
  observar.observe(cabecalho);
  sessao.sinal.addEventListener("abort",() => observar.disconnect(),{once:true});
  ajustar();
  try {
    const { criarEstudio }=await import("./cena.js");
    if (atual!==entrada) return;
    const canvas=document.createElement("canvas");
    canvas.id="studio-canvas";
    canvas.setAttribute("aria-hidden","true");
    plano.replaceChildren(canvas);
    entrada.canvas=canvas;
    const cena=await criarEstudio({
      canvas,sinal:sessao.sinal,movimento:movimento(),
      aoPerder:motivo => { if (atual===entrada) fechar({motivo}); },
      aoSelecionar:selecionar,aoProjetar:projetar,
    });
    if (atual!==entrada) { cena?.destruir(); return; }
    entrada.cena=cena;
    raiz.dataset.fase="ativo";
    controles.hidden=false;
    no("studio-carregando").hidden=true;
  } catch (erro) {
    console.warn("Estúdio de inspeção",erro);
    if (atual===entrada) fechar({motivo:"O estúdio 3D está indisponível neste momento."});
  }
}

document.addEventListener("abririnspectionstudio",evento => { void abrir(evento.detail); });
document.addEventListener("dadoshortaatualizados",evento => {
  dados=tituloLeitura(evento.detail);
  if (atual) atualizarLeitura();
});
document.addEventListener("mudancapaginaaplicacao",evento => {
  if (evento.detail.pagina!=="dashboard") fechar({focar:false});
});
document.addEventListener("mudancamodoambiente",evento => {
  if (evento.detail.ativo) fechar({focar:false});
});
window.addEventListener("pagehide",() => fechar({focar:false}));
new MutationObserver(alterarMovimento).observe(document.documentElement,{
  attributes:true,attributeFilter:["data-movimento-reduzido","data-animacoes-ativas"],
});
mov.addEventListener("change",alterarMovimento);
origemBotao.addEventListener("click",() => fechar());
no("studio-reset").addEventListener("click",() => atual?.cena?.resetar());
no("studio-ocultar-hud").addEventListener("click",() => hud(false));
no("studio-mostrar-hud").addEventListener("click",() => hud(true));
no("studio-alternar-marcadores").addEventListener("click",evento => {
  rotulos.hidden=!rotulos.hidden;
  evento.currentTarget.setAttribute("aria-pressed",String(!rotulos.hidden));
  projetar();
});
no("studio-fechar-fotos").addEventListener("click",() => fotos.close());
fotos.addEventListener("close",() => no("santuario-componentes").focus({preventScroll:true}));
for (const botao of fotos.querySelectorAll("[data-studio-foto]")) {
  botao.addEventListener("click",() => mostrarFoto(botao.dataset.studioFoto));
}
for (const botao of controles.querySelectorAll("[data-studio-orbita],[data-studio-zoom]")) {
  botao.addEventListener("click",() => atual?.cena?.mover(Number(botao.dataset.studioOrbita ?? 0)*.18,0,Number(botao.dataset.studioZoom ?? 1)));
}
perfil.addEventListener("change",async () => {
  if (perfil.value==="estatico") { fechar({motivo:"Visualização estática selecionada."}); return; }
  const emUso=atual;
  try { await emUso?.cena?.perfil(perfil.value); }
  catch (erro) {
    if (atual!==emUso) return;
    console.warn("Perfil de estúdio",erro);
    fechar({motivo:"O perfil gráfico não pôde ser carregado."});
  }
});
document.addEventListener("keydown",evento => {
  if (!atual || document.querySelector("dialog[open]") || evento.altKey || evento.ctrlKey || evento.metaKey) return;
  const {key,target}=evento;
  if (key==="Escape") { evento.preventDefault(); fechar(); return; }
  if (target.matches("input,select,textarea")) return;
  const cena=atual.cena;
  if (!cena) return;
  const comandos = {
    Home:() => cena.resetar(),
    ArrowLeft:() => cena.mover(-.18,0), ArrowRight:() => cena.mover(.18,0),
    ArrowUp:() => cena.mover(0,-.14), ArrowDown:() => cena.mover(0,.14),
    "+":() => cena.mover(0,0,.87), "-":() => cena.mover(0,0,1.15),
    h:() => hud(raiz.dataset.hud==="oculta"), H:() => hud(raiz.dataset.hud==="oculta"),
  };
  if (Object.hasOwn(comandos,key)) { evento.preventDefault(); comandos[key](); }
},true);

window.HortaInteligente.inspectionStudio=Object.freeze({
  estado:() => ({aberto:Boolean(atual),origem:atual?.origem.origem,selecionado:selecionado?.id ?? null,dados}),
  detalhes:() => atual?.cena?.detalhes(),
  medir:() => atual?.cena?.medir(),
  amostras:() => atual?.cena?.amostras(),
  apontado:(x,y) => atual?.cena?.pegar(x,y),
});
