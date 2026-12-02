(function registrarFonteSerial(escopo) {
  "use strict";
  const ponte = escopo.ponteHorta?.serial;
  const horta = escopo.HortaInteligente ??= {};
  if (!ponte) {
    if (/Electron\//.test(escopo.navigator.userAgent)) {
      horta.criarFonteDados = () => ({ tipoFonte: "arduino", iniciar: (_ler, estado) => {
        estado({ estado: "erro", mensagem: "A comunicação local do Electron está indisponível." });
      } });
    }
    return;
  }

  horta.criarFonteDados = () => {
    let removerOuvinte = null;
    let geracao = 0;
    return {
      tipoFonte: "arduino",
      iniciar(aoLer, aoMudarEstado, aoDiagnostico) {
        removerOuvinte?.();
        const atual = ++geracao;
        let recebeuEvento = false;
        removerOuvinte = ponte.aoEvento(({ tipo, dados }) => {
          if (atual !== geracao) return;
          if (tipo === "leitura" || tipo === "estado") recebeuEvento = true;
          if (tipo === "leitura") aoLer(dados);
          if (tipo === "estado") aoMudarEstado(dados);
          if (tipo === "diagnostico") aoDiagnostico(dados);
        });
        ponte.iniciar().then((estado) => {
          if (atual === geracao && !recebeuEvento) aoMudarEstado(estado);
        }).catch(() => {
          if (atual === geracao) aoMudarEstado({ estado: "erro", mensagem: "Não foi possível iniciar a leitura do Arduino." });
        });
      },
      parar() { geracao++; removerOuvinte?.(); removerOuvinte = null; },
    };
  };
})(window);
