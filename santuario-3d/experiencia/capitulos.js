export const capitulos = Object.freeze([
  { id:"aquario", titulo:"Aquário e jiboia", funcao:"A jiboia cresce com as raízes na água que o aquário recebe durante a reposição.",
    campo:"nivel", rotulo:"Nível da água", partes:["aquario","jiboia"] },
  { id:"boia", titulo:"Boia de nível", funcao:"Informa se o nível da água está baixo ou normal.",
    campo:"nivel", rotulo:"Nível indicado pela boia", partes:["boia"] },
  { id:"arduino", titulo:"Arduino Uno", funcao:"Lê a boia e executa a lógica de reposição da água.",
    campo:"automacao", rotulo:"Automação", partes:["arduino"] },
  { id:"rele", titulo:"Relé", funcao:"Recebe o comando do Arduino para acionar a bomba.",
    campo:"bomba", rotulo:"Comando enviado à bomba", partes:["rele"] },
  { id:"bomba", titulo:"Bomba", funcao:"Faz a reposição de água do reservatório para o aquário.",
    campo:"bomba", rotulo:"Comando enviado à bomba", partes:["bomba"] },
  { id:"reservatorio", titulo:"Reservatório e mangueira", funcao:"Armazena a água usada na reposição automática e abriga a bomba.",
    rotulo:"Nível do reservatório", nota:"O sistema não mede esse nível.", partes:["reservatorio","mangueira"] },
  { id:"lcd", titulo:"LCD 16 × 2", funcao:"Exibe localmente o estado da horta.",
    campo:"lcd", rotulo:"Disponibilidade do visor", partes:["lcd"] },
]);

export const porCapitulo = new Map(capitulos.map(capitulo=>[capitulo.id,capitulo]));
export const rotaReposicao = Object.freeze(["boia","arduino","rele","bomba","aquario"]);

export function capituloVizinho(id, passo) {
  const indice=capitulos.findIndex(capitulo=>capitulo.id===id);
  return indice<0 ? undefined : capitulos[indice+passo]?.id;
}
