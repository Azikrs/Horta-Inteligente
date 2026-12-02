"use strict";

const { problemaV6 } = require("./telemetria-v5");

const nomes = new Set([
  "NIVEL_AGUA", "BOMBA", "FASE_AUTOMACAO", "TEMPO_RESTANTE_SEG", "TEMPO_CICLO_SEG",
  "TOTAL_REPOSICOES", "ULTIMA_REPOSICAO_SEG", "TEMPO_LIGADO_SEG", "TEMPO_BOMBA_SEG",
  "LCD_LINHA_1", "LCD_LINHA_2",
]);
const numero = valor => /^\d+$/.test(valor) ? Number(valor) : NaN;
const rejeitar = erro => ({ erro });

function interpretarV6(linha) {
  const [prefixo, ...partes] = linha.replace(/\r?\n$|\r$/, "").split(";");
  if (prefixo !== "HORTA_V6") return rejeitar("identificador incompatível");
  const campos = new Map();
  for (const parte of partes) {
    const separador = parte.indexOf("=");
    if (separador < 1) return rejeitar("campo sem separador");
    const nome = parte.slice(0, separador);
    if (!nomes.has(nome)) return rejeitar("campo desconhecido");
    if (campos.has(nome)) return rejeitar("campo duplicado");
    campos.set(nome, parte.slice(separador + 1));
  }
  if (campos.size !== nomes.size) return rejeitar("campo obrigatório ausente");
  const bomba = campos.get("BOMBA");
  if (!["LIGADA", "DESLIGADA"].includes(bomba)) return rejeitar("comando de bomba inválido");
  const fase = campos.get("FASE_AUTOMACAO");
  const desdeUltimo = campos.get("ULTIMA_REPOSICAO_SEG");
  const dados = {
    versao: "V6",
    nivel: campos.get("NIVEL_AGUA"),
    bombaLigada: bomba === "LIGADA",
    estado: fase === "PROTECAO" ? "ERRO" : bomba === "LIGADA" ? "REPONDO" : "AGUARDANDO",
    fase,
    restanteS: numero(campos.get("TEMPO_RESTANTE_SEG")),
    tempoCicloS: numero(campos.get("TEMPO_CICLO_SEG")),
    acionamentos: numero(campos.get("TOTAL_REPOSICOES")),
    desdeUltimoS: desdeUltimo === "-1" ? -1 : numero(desdeUltimo),
    tempoLigadoS: numero(campos.get("TEMPO_LIGADO_SEG")),
    tempoBombaS: numero(campos.get("TEMPO_BOMBA_SEG")),
    linhasLCD: [campos.get("LCD_LINHA_1"), campos.get("LCD_LINHA_2")],
  };
  const erro = problemaV6(dados);
  return erro ? rejeitar(erro) : { dados };
}

module.exports = { interpretarV6 };
