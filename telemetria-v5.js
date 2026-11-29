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

  function validar(dados) {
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

  const contrato = Object.freeze({ fases, cadenciaMs, validadeMs, validar });
  if (typeof module !== "undefined" && module.exports) module.exports = contrato;
  else (escopo.HortaInteligente ??= {}).telemetriaV5 = contrato;
})(globalThis);
