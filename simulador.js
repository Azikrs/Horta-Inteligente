(function registrarFonteSimulada(escopo) {
  "use strict";

  const horta = escopo.HortaInteligente ??= {};
  const { fases, cadenciaMs } = horta.telemetriaV5;
  const roteiro = [
    ["NORMAL", 4], ["CONFIRMACAO", 1], ["REPOSICAO", 3, 10],
    ["REARME", 2, 5], ["AGUARDA_NIVEL", 2], ["REARME", 5, 5],
    ["NORMAL", 3], ["CONFIRMACAO", 1], ["REPOSICAO", 10, 10],
    ["PROTECAO", 4], ["REARME_PROTECAO", 5, 5], ["NORMAL", 4, null, true],
  ];

  function criarFonteDados() {
    let temporizador = null;

    function iniciar(aoLer, aoMudarEstado, aoDiagnostico) {
      parar();
      let etapa = 0;
      let segundoNaEtapa = 0;
      let tempo = 0;
      let acionamentos = 0;
      let ultimoAcionamento = 0;
      let lcd = "OK";
      const porta = "Demonstração";

      function publicar() {
        if (etapa === roteiro.length) {
          if (segundoNaEtapa++ === 0) {
            aoMudarEstado({ estado: "desconectado", porta, mensagem: "Demonstração de perda de comunicação." });
          }
          // Intervalo sem observação antes da retomada, com novo boot simulado.
          if (segundoNaEtapa === 5) {
            etapa = 0;
            segundoNaEtapa = tempo = acionamentos = ultimoAcionamento = 0;
            lcd = "OK";
          } else tempo++;
          return;
        }

        const [fase, duracao, contagem, falhaLCD] = roteiro[etapa];
        const { nivel, bomba, estado } = fases[fase];
        if (segundoNaEtapa === 0 && bomba) {
          acionamentos++;
          ultimoAcionamento = tempo;
        }
        if (falhaLCD && lcd === "OK") {
          lcd = "INDISPONIVEL";
          aoDiagnostico({ mensagem: "ERRO I2C", porta, horario: new Date().toISOString() });
        }
        aoLer({
          fase, nivel, bombaLigada: bomba, estado, acionamentos, tempoLigadoS: tempo,
          desdeUltimoS: acionamentos ? tempo - ultimoAcionamento : null,
          restanteS: contagem == null ? null : contagem - segundoNaEtapa, lcd,
          fonteDados: "simulador", estadoArduino: { porta, conexao: "conectado" },
          ultimaAtualizacao: new Date().toISOString(),
        });
        tempo++;
        if (++segundoNaEtapa === duracao) {
          etapa++;
          segundoNaEtapa = 0;
        }
      }

      publicar();
      temporizador = escopo.setInterval(publicar, cadenciaMs);
    }

    function parar() {
      escopo.clearInterval(temporizador);
      temporizador = null;
    }

    return { tipoFonte: "simulador", iniciar, parar };
  }

  horta.criarFonteSimulada = criarFonteDados;
  horta.criarFonteDados ??= criarFonteDados;
})(window);
