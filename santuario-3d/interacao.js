export const limitar = (valor,min,max) => Math.min(max, Math.max(min, valor));
export const suavizar = progresso => {
  const t = limitar(progresso,0,1);
  return t * t * (3 - 2 * t);
};

export function limitarOrbita(orbita, minimo) {
  return {
    theta: limitar(orbita.theta, -.33, .77),
    phi: limitar(orbita.phi, .69, 1.37),
    radius: limitar(orbita.radius, minimo, 16),
  };
}

export function selecionarIntersecao(intersecoes) {
  let proxy = null;
  for (const { id, transparente } of intersecoes) {
    if (transparente) {
      if (id === "aquario" || id === "reservatorio") proxy ??= id;
      continue;
    }
    return id ?? proxy;
  }
  return proxy;
}
