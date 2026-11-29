"use strict";

const fases = {
  NORMAL: ["NORMAL", "DESLIGADA", "AGUARDANDO", "NA"],
  CONFIRMACAO: ["BAIXO", "DESLIGADA", "AGUARDANDO", "NA"],
  REPOSICAO: ["BAIXO", "LIGADA", "REPONDO", "10"],
  REARME: ["NORMAL", "DESLIGADA", "AGUARDANDO", "5"],
  AGUARDA_NIVEL: ["BAIXO", "DESLIGADA", "AGUARDANDO", "NA"],
  PROTECAO: ["BAIXO", "DESLIGADA", "ERRO", "NA"],
  REARME_PROTECAO: ["NORMAL", "DESLIGADA", "ERRO", "5"],
};

function linhaV5(fase = "NORMAL", campos = {}) {
  const [nivel, bomba, estado, restante] = fases[fase];
  return Object.entries({
    NIVEL: nivel, BOMBA: bomba, ESTADO: estado, ACIONAMENTOS: 12, TEMPO_LIGADO_S: 108,
    DESDE_ULTIMO_S: 5, FASE: fase, RESTANTE_S: restante, LCD: "OK", ...campos,
  }).map(([chave, valor]) => `${chave}=${valor}`).join("; ");
}

module.exports = { fases, linhaV5 };
