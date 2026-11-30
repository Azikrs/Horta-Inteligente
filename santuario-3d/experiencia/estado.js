const origem = Object.freeze({ tela:"santuario" });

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
      if (destino || atual.tela!=="bancada" || !evento.id) return estado;
      return preparar(estado,{ tela:"peca", id:evento.id, vista:0, detalhe:null, zoom:1 },
        { ...atual, selecionado:evento.id });
    case "vista":
      if (destino || atual.tela==="santuario" || !Number.isInteger(evento.vista) || evento.vista<0) return estado;
      return preparar(estado,{ ...atual, vista:evento.vista, zoom:1,
        ...(atual.tela==="peca" ? { detalhe:evento.detalhe ?? null } : {}) },retorno);
    case "zoom":
      if (destino || atual.tela==="santuario" || !Number.isFinite(evento.fator)) return estado;
      return { ...estado, atual:{ ...atual, zoom:Math.min(1.65,Math.max(1,atual.zoom*evento.fator)) } };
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
      return { ...iniciarExperiencia(), revisao:revisao+1 };
    default:
      return estado;
  }
}
