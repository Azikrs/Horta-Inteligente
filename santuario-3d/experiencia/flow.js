export const etapas = Object.freeze([
  { nome:"Detectar", texto:"O nível da água baixa. A boia avisa o Arduino.", pecas:["boia"], trajetos:["leitura"] },
  { nome:"Decidir", texto:"O Arduino verifica essa informação e decide se deve repor a água.", pecas:["arduino"], trajetos:["leitura"] },
  { nome:"Acionar", texto:"O relé recebe o comando e libera a energia para a bomba.", pecas:["rele","bomba"], trajetos:["rele","bomba"] },
  { nome:"Repor", texto:"A bomba envia água pela mangueira até o aquário.", pecas:["bomba","mangueira","aquario"], trajetos:["agua"] },
  { nome:"Encerrar", texto:"Quando o nível volta ao normal, o Arduino desliga a bomba.", pecas:["boia","rele"], trajetos:[] },
]);

export function cicloReal(dados={}, faseAnterior) {
  const { fase, titulo, contagem, aviso } = dados.santuario ?? {};
  const semTrajetos = { pecas:[], trajetos:[] };
  if (dados.pausado) return { ...semTrajetos, nome:"Visualização pausada", texto:"Retome no Painel para acompanhar o circuito." };
  if (dados.demonstracao) return { ...semTrajetos, nome:"Fonte simulada", texto:"Selecione Arduino Serial nas Configurações para acompanhar o circuito físico." };
  if (!dados.atual || dados.versao !== "V6") return { ...semTrajetos, nome:dados.atual ? "O Flow ao vivo requer V6" : "Sem dados atuais", texto:dados.atual ? "Conecte o Arduino com o firmware V6." : aviso || dados.conexao || "Aguardando telemetria V6." };
  const tempo = contagem && `${contagem.rotulo}: ${contagem.segundos} s`;
  const repouso = { ...semTrajetos, nome:titulo || "Aguardando", texto:"O Arduino monitora a boia. A bomba está desligada." };
  if (fase==="AGUARDANDO") return { ...etapas[1], nota:tempo };
  if (fase==="REPONDO" && dados.bomba==="Ligada") return { ...etapas[3], nota:tempo, texto:"O Arduino informa que o comando da bomba está ligado. O trajeto mostra o sentido previsto da água." };
  if (fase==="PAUSA") return { ...repouso, nome:"Pausa na reposição", nota:tempo, pecas:["bomba"] };
  if (fase==="PROTECAO") return { ...repouso, nome:"Proteção ativa", texto:"A reposição está bloqueada e o comando da bomba está desligado.", nota:tempo, pecas:["arduino","rele"] };
  if (fase==="NORMAL" && ["REPONDO","PAUSA","PROTECAO"].includes(faseAnterior)) return etapas[4];
  return repouso;
}
