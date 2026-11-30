export const tresQuartos = Object.freeze({ theta: -.73, phi: 1.04, distancia: 127 });
export const pontos = Object.freeze([
  { id:"pcb", nome:"Placa", pos:[-6,3,-8] },
  { id:"usb", nome:"USB tipo B", pos:[-36.6,9,-11.4] },
  { id:"alimentacao", nome:"Alimentação", pos:[-35.9,8.5,18.3] },
  { id:"headers", nome:"Conectores de pinos", pos:[19,11.6,-24.1] },
  { id:"chip", nome:"ATmega328P", pos:[12,9.7,10.3] },
  { id:"reset", nome:"Reset", pos:[-28,6.2,-22.7] },
  { id:"passivos", nome:"Componentes de superfície", pos:[-13,7,17.5] },
]);

export function limitarPose({ theta, phi, distancia }) {
  const limite = (valor, min, max) => Math.max(min, Math.min(max, valor));
  return { theta, phi:limite(phi,.27,1.38), distancia:limite(distancia,43,195) };
}

export function tituloLeitura(dados) {
  const { santuario: est = {}, atual, origem, conexao } = dados ?? {};
  return {
    titulo: est.titulo ?? "Aguardando telemetria",
    fonte: origem ?? "Aguardando fonte",
    conexao: conexao ?? "Aguardando telemetria",
    atual: atual === true,
    observacao: atual ? "Telemetria V5 atual" : est.observacao || "Sem dados atuais",
    tom: atual ? dados.tomFase ?? "" : "",
  };
}

export function iniciarSessao(origem) {
  const controle = new AbortController();
  origem.suspender?.();
  return {
    sinal:controle.signal,
    encerrar(motivo) {
      if (controle.signal.aborted) return false;
      controle.abort();
      if (motivo) origem.fallback?.(motivo);
      else origem.restaurar?.();
      return true;
    },
  };
}
