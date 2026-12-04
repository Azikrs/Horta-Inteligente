import { capitulos } from "./capitulos.js";
import { vistasBancada } from "./bancada.js";
import { vistasPecas } from "./pecas-vistas.js";

export const recorteBancada = [.27,.11,.70,.80];
const detalhes = {
  jiboia: [
    { arquivo:"aquario-1.webp", nome:"Folhas e raízes", recorte:[.35,.12,.53,.71] },
    { arquivo:"aquario-0.webp", nome:"Cultivo no aquário", recorte:[.32,.14,.59,.74] },
  ],
  mangueira: [
    { ...vistasBancada[0], nome:"Trajeto até o aquário", recorte:[.43,.11,.50,.46] },
    { arquivo:"reservatorio-1.webp", nome:"Conexão com a bomba", recorte:[.37,.23,.53,.56] },
  ],
};

export const pecas = new Map(capitulos.map(peca=>[peca.id,{
  ...peca, vistas:detalhes[peca.id] ?? vistasPecas[peca.id],
}]));

export function listaDeVistas(atual) {
  if (atual.tela==="bancada") return vistasBancada;
  if (["ciclo","conclusao"].includes(atual.tela)) return [vistasBancada[0]];
  return pecas.get(atual.id)?.vistas ?? [];
}

export function recursoDaVista(atual) {
  return listaDeVistas(atual)[atual.vista];
}

// Transformação da câmera original para o novo render de 1600 × 900 no Blender.
const mapaBancada = [.9, 1, -.049, .008];
const projetarBancada = ([x,y]) => [.9*x-.049, y+.008];
const bancadaInspection = {
  ...vistasBancada[0], arquivo:"inspection-bancada.webp", base:vistasBancada[0],
  transformacao:mapaBancada, visor:vistasBancada[0].visor.map(projetarBancada),
};

export function recursoInspection(atual) {
  if (atual.tela==="bancada" && atual.vista===0) return bancadaInspection;
  const foto=recursoDaVista(atual);
  if (atual.id==="boia" && foto) return { ...foto, arquivo:`inspection-boia-${atual.vista}.webp` };
  return foto;
}

// Contornos normalizados no render frontal da bancada, do fundo para a frente.
const frontal = {
  aquario:"M386 245L526 207 612 226 619 489 551 564 393 527Z",
  reservatorio:"M796 363Q804 340 850 330L936 350 951 384 926 570 800 546Z",
  arduino:"M565 494L610 469 680 482 683 533 725 553 694 581 574 554Z",
  lcd:"M642 407L768 421 763 535 640 510Z",
  rele:"M697 515L752 510 780 531 777 574 717 572 695 548Z",
  jiboia:"M440 203L448 171 476 185 502 183 514 153 587 132 607 138 552 170 558 185 531 217 510 248 509 355 491 472 471 489 479 348 470 260 432 234Z",
  boia:"M518 365L538 365 545 388 548 415 541 441 540 459 523 459 520 440 512 430 513 396Z",
  bomba:"M835 485Q859 479 890 489L893 526 885 549 836 542 824 526 827 500Z",
  mangueira:"M552 207Q612 204 680 218T844 244Q908 257 910 341L895 347Q901 266 839 257Q750 248 678 231T552 223Z",
};

export function formaDaPeca(foto, id) {
  foto=foto.base ?? foto;
  if (foto===vistasBancada[0]) return frontal[id];
  const caixa=foto.areas?.[id];
  if (caixa) {
    const [a,b,c,d]=caixa.map(n=>n*1000);
    return `M${a} ${b}H${c}V${d}H${a}Z`;
  }
  const ponto=foto.pontos?.[id];
  if (ponto) {
    const [x,y]=ponto.map(n=>n*1000);
    return `M${x-20} ${y-14}h40v28h-40Z`;
  }
}

export function leituraVisivel(dados={}, peca) {
  const san=dados.santuario ?? {};
  const atual=dados.atual===true;
  const contagem=atual && san.contagem ? `${san.contagem.rotulo}: ${san.contagem.segundos} s` : "";
  if (!atual) {
    const historico=san.observacao ? [san.titulo,san.observacao].filter(Boolean).join(" · ") : "";
    if (!historico && peca?.nota) return { estado:peca.rotulo, observacao:peca.nota, contagem:"", tom:"" };
    return { estado:"Sem dados atuais", observacao:historico, contagem:"", tom:"" };
  }
  if (peca?.nota) return { estado:peca.rotulo, observacao:peca.nota, contagem:"", tom:"" };
  if (peca?.campo) return {
    estado:peca.rotulo, observacao:peca.campo==="automacao" ? san.titulo : dados[peca.campo] ?? "—",
    contagem:peca.campo==="automacao" || peca.campo==="bomba" ? contagem : "", tom:dados.tomFase ?? "",
  };
  return { estado:san.titulo ?? "", observacao:"", contagem, tom:dados.tomFase ?? "" };
}
