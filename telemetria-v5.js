(function publicarContrato(escopo) {
  "use strict";

  const fases = Object.freeze({
    NORMAL: { titulo: "Nível normal", nivel: "NORMAL", bomba: false, estado: "AGUARDANDO" },
    CONFIRMACAO: { titulo: "Confirmando nível baixo", nivel: "BAIXO", bomba: false, estado: "AGUARDANDO" },
    REPOSICAO: { titulo: "Repondo água", nivel: "BAIXO", bomba: true, estado: "REPONDO",
      contagem: "Tempo até o corte de segurança", limite: 10 },
    REARME: { titulo: "Rearme", nivel: "NORMAL", bomba: false, estado: "AGUARDANDO",
      contagem: "Tempo até o rearme", limite: 5 },
    AGUARDA_NIVEL: { titulo: "Aguardando nível normal", nivel: "BAIXO", bomba: false, estado: "AGUARDANDO" },
    PROTECAO: { titulo: "Proteção ativa", nivel: "BAIXO", bomba: false, estado: "ERRO" },
    REARME_PROTECAO: { titulo: "Rearme da proteção", nivel: "NORMAL", bomba: false, estado: "ERRO",
      contagem: "Tempo até sair da proteção", limite: 5 },
  });

  const cadenciaMs = 1000;
  const validadeMs = 3 * cadenciaMs;
  const inteiroArduino = valor => Number.isInteger(valor) && valor >= 0 && valor <= 0xffffffff;
  const fasesV6 = Object.freeze({
    NORMAL: { titulo: "Nível normal", limite: 0 },
    AGUARDANDO: { titulo: "Aguardando reposição", limite: 2, contagem: "Tempo até acionar a bomba" },
    REPONDO: { titulo: "Repondo água", limite: 10, contagem: "Tempo restante do acionamento" },
    PAUSA: { titulo: "Pausa da bomba", limite: 2, contagem: "Tempo até o próximo acionamento" },
    PROTECAO: { titulo: "Proteção ativa", limite: 60, contagem: "Tempo restante de proteção" },
  });
  const faseDe = dados => (dados?.versao === "V6" ? fasesV6 : fases)[dados?.fase];

  function problemaV6(dados) {
    if (!Object.hasOwn(fasesV6, dados.fase)) return "fase desconhecida";
    if (!["NORMAL", "BAIXO"].includes(dados.nivel)) return "nível inválido";
    if (["AGUARDANDO", "REPONDO", "PAUSA"].includes(dados.fase) && dados.nivel !== "BAIXO") return "nível incompatível com a fase";
    if (dados.bombaLigada !== (dados.fase === "REPONDO")) return "comando incompatível com a fase";
    if (dados.estado !== (dados.fase === "PROTECAO" ? "ERRO" : dados.bombaLigada ? "REPONDO" : "AGUARDANDO")) return "estado incompatível com a fase";
    if (!inteiroArduino(dados.restanteS) || dados.restanteS > faseDe(dados).limite) return "tempo restante fora da fase";
    if (!inteiroArduino(dados.tempoCicloS) || dados.tempoCicloS > 60
      || (dados.fase === "NORMAL" && dados.tempoCicloS !== 0)
      || (dados.fase === "PROTECAO" && dados.tempoCicloS !== 60)) return "tempo de ciclo inválido";
    if (![dados.acionamentos, dados.tempoLigadoS, dados.tempoBombaS].every(inteiroArduino)) return "contador inválido";
    if (dados.acionamentos === 0 ? dados.desdeUltimoS !== -1 : !inteiroArduino(dados.desdeUltimoS)) return "último acionamento inválido";
    if (!Array.isArray(dados.linhasLCD) || dados.linhasLCD.length !== 2
      || !dados.linhasLCD.every(linha => typeof linha === "string" && /^[ -~]{16}$/.test(linha))) return "LCD precisa de duas linhas ASCII de 16 caracteres";
    return null;
  }

  function validar(dados) {
    if (dados?.versao === "V6") return problemaV6(dados) === null;
    if (!dados || !Object.hasOwn(fases, dados.fase)) return false;
    const fase = fases[dados.fase];
    // O loop atualiza o controle antes de emitir cada pacote. Um estado e seus
    // campos descrevem a mesma observação, inclusive na saída da proteção.
    return dados.nivel === fase.nivel
      && dados.bombaLigada === fase.bomba
      && dados.estado === fase.estado
      && inteiroArduino(dados.acionamentos)
      && inteiroArduino(dados.tempoLigadoS)
      && (dados.acionamentos === 0 ? dados.desdeUltimoS === null : inteiroArduino(dados.desdeUltimoS))
      && (fase.contagem ? inteiroArduino(dados.restanteS) && dados.restanteS <= fase.limite : dados.restanteS === null)
      && (dados.lcd === "OK" || dados.lcd === "INDISPONIVEL");
  }

  const contrato = Object.freeze({ fases, fasesV6, faseDe, problemaV6, cadenciaMs, validadeMs, validar });
  if (typeof module !== "undefined" && module.exports) module.exports = contrato;
  else (escopo.HortaInteligente ??= {}).telemetriaV5 = contrato;
})(globalThis);
