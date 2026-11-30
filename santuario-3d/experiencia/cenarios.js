export function periodoDaEstufa(data = new Date()) {
  const hora = data.getHours();
  if (hora >= 19 || hora < 6) return "noite";
  return hora >= 17 ? "entardecer" : "dia";
}

export function caminhoDaEstufa(camera, periodo) {
  const sufixo = periodo === "dia" ? "" : "-" + periodo;
  return "recursos/apresentacao/" + camera + sufixo + ".webp";
}
