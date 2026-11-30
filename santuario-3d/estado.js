const efeitos = Object.freeze({
  CONFIRMACAO: ["boia", "atencao"], AGUARDA_NIVEL: ["boia", "atencao"],
  REPOSICAO: ["rele", "reposicao"], REARME: ["boia", "atencao"],
  PROTECAO: ["rele", "falha"], REARME_PROTECAO: ["rele", "falha"],
});

export function adaptarEstado(dados = {}) {
  const santuario = dados.santuario ?? {};
  const atual = dados.atual === true;
  const efeito = atual ? efeitos[santuario.fase] ?? [] : [];
  return {
    atual,
    fase: atual ? santuario.fase ?? "" : "",
    tom: efeito[1] ?? (atual ? "normal" : ""),
    destaque: efeito[0] ?? null,
    reposicao: atual && santuario.fase === "REPOSICAO",
    nivelBaixo: atual && dados.nivel === "Baixo",
    visorDisponivel: atual && dados.lcd === "Disponível",
    contagem: atual ? santuario.contagem ?? null : null,
    estado: santuario.titulo || "Aguardando telemetria",
    origem: dados.origem || "—",
    observacao: atual ? "" : santuario.observacao || santuario.aviso || "Sem dados atuais",
    nivel: dados.nivel || "—",
    bomba: dados.bomba || "—",
    lcd: dados.lcd || "—",
    conexao: dados.conexao || "—",
  };
}
