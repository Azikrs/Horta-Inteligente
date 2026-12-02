"use strict";

// Mesma ordem e formatação do snprintf de atualizarSerial no sketch V6 local.
const fases = {
  NORMAL: ["NORMAL", "DESLIGADA", 0, 0, "Horta", "Inteligente"],
  AGUARDANDO: ["BAIXO", "DESLIGADA", 2, 0, "Nivel baixo", "Aguardando: 2s"],
  REPONDO: ["BAIXO", "LIGADA", 8, 4, "Repondo agua...", "Restam: 8s"],
  PAUSA: ["BAIXO", "DESLIGADA", 2, 12, "Pausa na bomba", "Restam: 2s"],
  PROTECAO: ["NORMAL", "DESLIGADA", 59, 60, "MODO PROTECAO", "Restam: 59s"],
};

function lcd(texto) {
  return texto.padStart(texto.length + Math.floor((16 - texto.length) / 2)).padEnd(16);
}

function linhaV6(fase = "NORMAL", sobrescrever = {}) {
  const [nivel, bomba, restante, ciclo, primeira, segunda] = fases[fase];
  const aguardando = fase === "NORMAL" || fase === "AGUARDANDO";
  const campos = {
    NIVEL_AGUA: nivel, BOMBA: bomba, FASE_AUTOMACAO: fase,
    TEMPO_RESTANTE_SEG: restante, TEMPO_CICLO_SEG: ciclo,
    TOTAL_REPOSICOES: aguardando ? 0 : 1, ULTIMA_REPOSICAO_SEG: aguardando ? -1 : 2,
    TEMPO_LIGADO_SEG: 65, TEMPO_BOMBA_SEG: aguardando ? 0 : 2,
    LCD_LINHA_1: lcd(primeira), LCD_LINHA_2: lcd(segunda),
    ...sobrescrever,
  };
  return ["HORTA_V6", ...Object.entries(campos).map(([nome, valor]) => `${nome}=${valor}`)].join(";");
}

module.exports = { fases, linhaV6 };
