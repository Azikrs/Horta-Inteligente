
import { adaptarEstado } from "./estado.js";
import { componentes, porId, proximoComponente } from "./registro.js";

const no = id => document.getElementById(id);
const painel = no("santuario");
const fundo = painel.querySelector(".santuario-cena");
const entrar = no("san3d-entrar");
const controles = no("san3d-controles");
const seletor = no("san3d-componente");
const perfil = no("san3d-perfil");
const alternar = no("san3d-alternar-rotulos");
const rotulos = no("san3d-marcadores");
const aviso = no("san3d-aviso");
const consulta = matchMedia("(prefers-reduced-motion: reduce)");
const campos = { nivel:"Nível da água", bomba:"Bomba · comando", lcd:"LCD", conexao:"Comunicação", origem:"Fonte" };
let cena, canvas, solicitacao = 0, selecionado = null;
let dados = adaptarEstado();
const marcadores = new Map();

function texto(id, valor) { if (no(id).textContent !== valor) no(id).textContent = valor; }

function posicoes(medidas) {
  const caixas = [];
  const largura = painel.clientWidth;
  const altura = canvas?.clientHeight ?? painel.clientHeight;
  const zonaFicha = no("san3d-controles").querySelector(".san3d-ficha").getBoundingClientRect();
  const margem = largura >= 900 ? zonaFicha.right + 12 : 10;
  const yMin = largura >= 900 ? 97 : 30;
  const yMax = altura - (largura >= 900 ? 105 : 48);
  const ordem = [...medidas].sort((a, b) => Number(b.id === selecionado) - Number(a.id === selecionado));
  for (const { id, x, y, oculto } of ordem) {
    const botão = marcadores.get(id);
    if (!botão) continue;
    const larguraRotulo = 44 + botão.textContent.length * 7;
    const l = Math.max(10, Math.min(largura - larguraRotulo - 12, x + 12));
    const t = y - 23;
    const ocupado = caixas.some(c => t < c.t + 32 && t + 30 > c.t && l < c.l + c.w && l + larguraRotulo > c.l);
    botão.hidden = oculto || ocupado || l < margem || t < yMin || t > yMax;
    if (botão.hidden) continue;
    caixas.push({ l, t, w: larguraRotulo });
    botão.style.left = l + "px";
    botão.style.top = t + "px";
    const dx = x - l - 8, dy = y - t - 15;
    botão.style.setProperty("--san3d-linha",Math.hypot(dx,dy) + "px");
    botão.style.setProperty("--san3d-angulo",Math.atan2(dy,dx) + "rad");
  }
}

function atualizarEstado() {
  texto("san3d-origem",dados.origem === "Demonstração" ? "Simulação · V5" : dados.origem);
  texto("san3d-estado",dados.estado);
  texto("san3d-pacote",dados.atual ? dados.conexao : dados.observacao);
  const componente = porId.get(selecionado);
  const lista = componente?.campos.filter(chave => chave !== "origem" && chave !== "conexao") ?? ["nivel","bomba","lcd"];
  const leituras = lista.map(chave => campos[chave] + ": " + dados[chave]).join(" · ");
  const historico = !dados.atual && ["nivel","bomba","lcd"].some(chave => dados[chave] !== "—");
  texto("san3d-leituras",historico && leituras ? "Última observação · " + leituras : leituras);
  controles.dataset.tom = dados.tom;
  const mostrador = no("san3d-temporizador");
  no("san3d-rotulo-temporizador").hidden = !dados.contagem;
  mostrador.hidden = !dados.contagem;
  if (dados.contagem) {
    const { segundos, limite, rotulo } = dados.contagem;
    mostrador.style.setProperty("--san3d-fracao",segundos / limite);
    mostrador.setAttribute("aria-label",rotulo + ": " + segundos + " segundos");
    texto("san3d-segundos",segundos + " s");
    texto("san3d-rotulo-temporizador",rotulo);
  }
  cena?.estado(dados);
}

function escolher(id) {
  if (!cena) return;
  selecionado = cena.selecionar(id);
  seletor.value = selecionado ?? "";
  const item = porId.get(selecionado);
  no("san3d-inspecionar-arduino").hidden = selecionado !== "arduino";
  texto("san3d-titulo",item?.titulo ?? "Visão geral");
  texto("san3d-descricao",item?.descricao ?? "Arraste para orbitar a bancada. Use a roda ou os controles para aproximar.");
  for (const [chave, botão] of marcadores) botão.setAttribute("aria-pressed",String(chave === selecionado));
  atualizarEstado();
}

function parar(mensagem = "", descartar = false, devolverFoco = true) {
  solicitacao++;
  painel.removeAttribute("data-san3d");
  controles.hidden = true;
  canvas?.setAttribute("hidden","");
  entrar.disabled = false;
  entrar.setAttribute("aria-expanded","false");
  aviso.textContent = mensagem;
  if (descartar) {
    cena?.destruir();
    cena = null;
    canvas?.remove();
    canvas = null;
  } else cena?.manter(false);
  if (devolverFoco && entrar.checkVisibility()) entrar.focus({ preventScroll: true });
}

function preencherLista() {
  seletor.replaceChildren(new Option("Visão geral",""));
  rotulos.replaceChildren();
  marcadores.clear();
  for (const item of componentes.filter(item => cena.ids.includes(item.id))) {
    seletor.add(new Option(item.titulo,item.id));
    const botão = document.createElement("button");
    botão.type = "button";
    botão.className = "san3d-marcador";
    botão.textContent = item.titulo;
    botão.dataset.componente = item.id;
    botão.hidden = true;
    botão.addEventListener("click",() => escolher(item.id));
    botão.setAttribute("aria-pressed","false");
    marcadores.set(item.id,botão);
    rotulos.append(botão);
  }
}

function movimento() {
  const { movimentoReduzido, animacoesAtivas } = document.documentElement.dataset;
  cena?.movimento(!consulta.matches && movimentoReduzido !== "true" && animacoesAtivas !== "false");
}

async function explorar(id) {
  const pedido = ++solicitacao;
  aviso.textContent = "Preparando a cena 3D…";
  entrar.disabled = true;
  if (perfil.value === "estatico") perfil.value = "leve";
  try {
    if (!cena) {
      const { criarCena } = await import("./cena.js");
      if (pedido !== solicitacao) return;
      const alvo = document.createElement("canvas");
      alvo.className = "san3d-canvas";
      alvo.setAttribute("aria-hidden","true");
      fundo.append(alvo);
      canvas = alvo;
      const criada = await criarCena({
        canvas: alvo, perfil:perfil.value, aoSelecionar:escolher, aoProjetar:posicoes,
        aoFalhar: msg => parar(msg,true),
      });
      if (pedido !== solicitacao) { criada.destruir(); alvo.remove(); return; }
      cena = criada;
      preencherLista();
    }
    movimento();
    painel.dataset.san3d = "ativo";
    controles.hidden = false;
    canvas.hidden = false;
    canvas.dataset.pronto = "true";
    cena.manter(true);
    escolher(id ?? "");
    aviso.textContent = "";
    entrar.disabled = false;
    entrar.setAttribute("aria-expanded","true");
    seletor.focus({ preventScroll:true });
  } catch (erro) {
    console.warn("Cena local em modo estático.",erro);
    if (pedido === solicitacao) parar("A exploração 3D está indisponível. O Santuário estático continua ativo.",true);
  }
}
entrar.setAttribute("aria-controls",controles.id);
entrar.setAttribute("aria-expanded","false");
entrar.addEventListener("click",() => { void explorar(); });
document.addEventListener("inspecionarsantuario", evento => { void explorar(evento.detail); });
no("san3d-inspecionar-arduino").addEventListener("click", evento => {
  if (!cena || selecionado !== "arduino") return;
  document.dispatchEvent(new CustomEvent("abririnspectionstudio", {
    detail: {
      origem:"explorador", focar:evento.currentTarget,
      suspender:() => cena?.manter(false),
      restaurar:() => cena?.manter(true),
      fallback:mensagem => parar(mensagem,true,false),
    },
  }));
});
controles.addEventListener("submit",evento => evento.preventDefault());
no("san3d-sair").addEventListener("click",() => parar());
no("san3d-geral").addEventListener("click",() => escolher(""));
seletor.addEventListener("change",() => escolher(seletor.value));
function navegar(sentido) {
  const item = proximoComponente(selecionado, sentido, cena.ids);
  if (item) escolher(item.id);
}
no("san3d-anterior").addEventListener("click",() => navegar(-1));
no("san3d-proximo").addEventListener("click",() => navegar(1));
alternar.addEventListener("click",() => {
  rotulos.hidden = !rotulos.hidden;
  alternar.setAttribute("aria-pressed",String(!rotulos.hidden));
  if (!rotulos.hidden) cena?.reprojetar();
});
perfil.addEventListener("change",() => {
  if (perfil.value === "estatico") parar("Visualização estática selecionada.");
  else cena?.perfil(perfil.value);
});
for (const botão of controles.querySelectorAll("[data-san3d-orbita]")) {
  botão.addEventListener("click",() => cena?.orbitar(Number(botão.dataset.san3dOrbita)*.13,0));
}
for (const botão of controles.querySelectorAll("[data-san3d-zoom]")) {
  botão.addEventListener("click",() => cena?.aproximar(Number(botão.dataset.san3dZoom)));
}
document.addEventListener("keydown",evento => {
  if (controles.hidden || painel.inert || document.querySelector("dialog[open]")) return;
  if (evento.key !== "Escape" && (evento.key !== "Home" || evento.target.matches("input,select,textarea"))) return;
  evento.preventDefault();
  if (evento.key === "Escape" && !selecionado) parar();
  else escolher("");
});
document.addEventListener("mudancapaginaaplicacao",evento => {
  if (evento.detail.pagina !== "dashboard") parar("",false,false);
});
document.addEventListener("mudancamodoambiente",evento => {
  if (evento.detail.ativo) parar("",false,false);
});
document.querySelector('.navegacao-principal [data-abrir-pagina="dashboard"]').addEventListener("click",() => {
  if (!controles.hidden || entrar.disabled) parar("",false,false);
});
document.addEventListener("dadoshortaatualizados",evento => {
  dados = adaptarEstado(evento.detail);
  atualizarEstado();
});
consulta.addEventListener("change",movimento);
new MutationObserver(movimento).observe(document.documentElement,{
  attributes:true,attributeFilter:["data-movimento-reduzido","data-animacoes-ativas"],
});
window.addEventListener("pagehide",evento => { if (!evento.persisted) parar("",true,false); });
window.HortaInteligente.exploracao = Object.freeze({
  estado: () => ({ ativa:!controles.hidden, selecionado, ids:cena?.ids ?? [], dados }),
  detalhes: () => cena?.detalhes(),
  apontado: (x,y) => cena?.raycast(x,y),
  medir: () => cena?.medir(),
  medida: () => cena?.medida(),
});
