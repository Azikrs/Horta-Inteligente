export const capitulos = Object.freeze([
  { id:"aquario", titulo:"Aquário e jiboia", funcao:"A jiboia cresce com as raízes na água que o aquário recebe durante a reposição.",
    campo:"nivel", rotulo:"Nível da água", partes:["aquario","jiboia"] },
  { id:"boia", titulo:"Boia de nível", funcao:"Indica se a água está no nível de referência ou abaixo dele.",
    campo:"nivel", rotulo:"Nível indicado pela boia", partes:["boia"] },
  { id:"arduino", titulo:"Arduino", funcao:"Lê a boia e decide quando comandar a reposição.",
    campo:"automacao", rotulo:"Automação", partes:["arduino"] },
  { id:"rele", titulo:"Relé", funcao:"Permite que o Arduino comande o circuito que alimenta a bomba.",
    campo:"bomba", rotulo:"Comando enviado à bomba", partes:["rele"] },
  { id:"bomba", titulo:"Bomba", funcao:"Move a água do reservatório ao aquário pela mangueira.",
    campo:"bomba", rotulo:"Comando enviado à bomba", partes:["bomba"] },
  { id:"reservatorio", titulo:"Reservatório e mangueira", funcao:"O pote armazena a água. A mangueira conduz a reposição até o aquário.",
    rotulo:"Nível do reservatório", nota:"O sistema não mede esse nível.", partes:["reservatorio","mangueira"] },
  { id:"lcd", titulo:"LCD", funcao:"Mostra informações de funcionamento na própria montagem.",
    campo:"lcd", rotulo:"Disponibilidade do visor", partes:["lcd"] },
]);

export const porCapitulo = new Map(capitulos.map(capitulo=>[capitulo.id,capitulo]));
export const rotaReposicao = Object.freeze(["boia","arduino","rele","bomba","aquario"]);

export function capituloVizinho(id, passo) {
  const indice=capitulos.findIndex(capitulo=>capitulo.id===id);
  return indice<0 ? undefined : capitulos[indice+passo]?.id;
}
