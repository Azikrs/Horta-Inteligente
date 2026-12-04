import { capituloVizinho, porCapitulo } from "./capitulos.js";

const origem = Object.freeze({ tela:"santuario" });
const inspecao = id => ({ tela:"peca", id, vista:0, zoom:1 });

export function iniciarExperiencia() {
  return { atual:origem, retorno:null, destino:null, revisao:0 };
}

function preparar(estado, atual, retorno) {
  return { ...estado, destino:{ atual, retorno }, revisao:estado.revisao+1 };
}

export function mudarExperiencia(estado, evento) {
  const { atual, retorno, destino, revisao } = estado;
  switch (evento.tipo) {
    case "explorar":
      if (destino || atual.tela!=="santuario") return estado;
      return preparar(estado,{ tela:"bancada", vista:0, selecionado:null, zoom:1 },null);
    case "inspecionar":
      if (atual.tela==="santuario" || !porCapitulo.has(evento.id)) return estado;
      return preparar(estado,inspecao(evento.id),
        { ...(atual.tela==="bancada" ? atual : retorno ?? { tela:"bancada", vista:0, zoom:1 }), selecionado:evento.id });
    case "capitulo": {
      const peca=destino?.atual.tela==="peca" ? destino.atual : atual;
      if (peca.tela!=="peca" || ![-1,1].includes(evento.passo)) return estado;
      const id=capituloVizinho(peca.id,evento.passo);
      return id ? preparar(estado,inspecao(id),retorno) : estado;
    }
    case "geral":
      return preparar(estado,atual.tela==="bancada" ? atual : retorno ?? { tela:"bancada", vista:0, selecionado:null, zoom:1 },null);
    case "santuario":
      return atual.tela!=="santuario" && destino?.atual.tela!=="santuario" ? preparar(estado,origem,null) : estado;
    case "ciclo":
    case "conclusao":
      return preparar(estado,{ tela:evento.tipo, vista:0, zoom:1 },atual.tela==="bancada" ? atual : retorno);
    case "vista":
      if (!["bancada","peca"].includes(atual.tela) || !Number.isInteger(evento.vista) || evento.vista<0 || evento.vista===atual.vista && !destino) return estado;
      return preparar(estado,{ ...atual, vista:evento.vista, zoom:1 },retorno);
    case "zoom":
      if (destino || atual.tela==="santuario" || !Number.isFinite(evento.fator)) return estado;
      return { ...estado, atual:{ ...atual, zoom:Math.min(2,Math.max(1,atual.zoom*evento.fator)) } };
    case "voltar":
      if (destino) return { ...estado, destino:null, revisao:revisao+1 };
      if (atual.tela==="santuario") return estado;
      return preparar(estado,retorno ?? origem,null);
    case "pronto":
      return destino && evento.revisao===revisao
        ? { ...estado, ...destino, destino:null }
        : estado;
    case "falha":
      return destino && evento.revisao===revisao ? { ...estado, destino:null } : estado;
    case "sair":
      if (atual.tela==="santuario" && !destino) return estado;
      return { ...iniciarExperiencia(), revisao:revisao+1 };
    default:
      return estado;
  }
}
