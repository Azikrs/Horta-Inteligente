import { capitulos } from "./capitulos.js";
import { vistasBancada } from "./bancada.js";
import { vistasPecas } from "./pecas-vistas.js";

export const pecas = new Map(capitulos.map(peca=>[peca.id,{
  ...peca,
  vistas:peca.id==="reservatorio"
    ? [...vistasPecas.reservatorio,{...vistasBancada[1],nome:"Mangueira na montagem"}]
    : vistasPecas[peca.id],
}]));

export function listaDeVistas(atual) {
  if (atual.tela==="bancada") return vistasBancada;
  return pecas.get(atual.id)?.vistas ?? [];
}

export function recursoDaVista(atual) {
  return listaDeVistas(atual)[atual.vista];
}

export function alvoDaFoto(foto, x, y, largura, altura, { apenasPontos = false } = {}) {
  const raio=32;
  const areas=[];
  const pontos=[];
  for (const { id, partes } of capitulos) {
    for (const parte of partes) {
      const xy=foto.pontos[parte];
      if (xy) {
        const d=Math.hypot((x-xy[0])*largura,(y-xy[1])*altura);
        if (d<=raio) pontos.push({id,d});
      }
      const area=apenasPontos ? null : foto.areas?.[parte];
      if (!area) continue;
      const [x1,y1,x2,y2]=area;
      if (x>=x1 && x<=x2 && y>=y1 && y<=y2) areas.push({id,d:(x2-x1)*(y2-y1)});
    }
  }
  return (pontos.length ? pontos : areas).sort((a,b)=>a.d-b.d)[0]?.id;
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
