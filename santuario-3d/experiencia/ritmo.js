export function vigiarOrbita() {
  let ultimo, aquecimento=0, duracao=0, quadros=0;
  return (agora, ativa) => {
    const delta=ultimo===undefined ? 0 : agora-ultimo;
    ultimo=agora;
    if (!ativa) {
      duracao=quadros=0;
      return true;
    }
    if (aquecimento<700) {
      aquecimento+=delta;
      return true;
    }
    duracao+=delta;
    quadros++;
    if (duracao<3000) return true;
    const fluida=quadros*1000/duracao>=24;
    duracao=quadros=0;
    return fluida;
  };
}
