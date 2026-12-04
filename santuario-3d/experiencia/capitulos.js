export const capitulos = Object.freeze([
  { id:"aquario", titulo:"Aquário e jiboia", funcao:"No aquário, a jiboia cresce com as raízes na água. Com o tempo, parte dessa água evapora e parte é absorvida pela planta. O sistema repõe o que falta para manter as raízes na água.",
    campo:"nivel", rotulo:"Nível da água", partes:["aquario","jiboia"] },
  { id:"boia", titulo:"Boia de nível", funcao:"A parte móvel da boia sobe e desce com a água do aquário. Ela funciona como um interruptor e avisa ao Arduino se o nível está baixo ou normal. É assim que o Arduino sabe quando precisa repor água.",
    campo:"nivel", rotulo:"Nível indicado pela boia", partes:["boia"] },
  { id:"arduino", titulo:"Arduino Uno", funcao:"O Arduino é a placa que coordena a reposição. Ele lê a boia, manda o relé ligar ou desligar a bomba e limita o tempo que ela pode ficar ligada. Esse controle funciona mesmo com o aplicativo fechado.",
    campo:"automacao", rotulo:"Automação", partes:["arduino"] },
  { id:"rele", titulo:"Relé", funcao:"O relé é um interruptor acionado pelo Arduino. Quando recebe o comando, ele liga ou corta a energia que vem da fonte da bomba. Assim, a placa controla a reposição sem precisar alimentar a bomba diretamente.",
    campo:"bomba", rotulo:"Comando enviado à bomba", partes:["rele"] },
  { id:"bomba", titulo:"Bomba", funcao:"A bomba fica mergulhada no reservatório. Quando é ligada, ela empurra água pela mangueira até o aquário. No nosso projeto, ela funciona só durante a reposição, sem fazer a água circular continuamente.",
    campo:"bomba", rotulo:"Comando enviado à bomba", partes:["bomba"] },
  { id:"reservatorio", titulo:"Reservatório e mangueira", funcao:"O reservatório guarda a água de reserva e abriga a bomba. A mangueira leva essa água até o aquário quando a bomba é ligada. Para ter água disponível na próxima reposição, o reservatório precisa ser abastecido à mão.",
    rotulo:"Nível do reservatório", nota:"O sistema não mede esse nível.", partes:["reservatorio","mangueira"] },
  { id:"lcd", titulo:"LCD 16 × 2", funcao:"O LCD é a tela de duas linhas instalada junto do Arduino. Ela mostra como está a reposição, por exemplo, se o nível está normal ou se a bomba foi acionada. Assim, dá para acompanhar a horta sem abrir o aplicativo.",
    campo:"lcd", rotulo:"Disponibilidade do visor", partes:["lcd"] },
]);

export const porCapitulo = new Map(capitulos.map(capitulo=>[capitulo.id,capitulo]));
export const rotaReposicao = Object.freeze(["boia","arduino","rele","bomba","aquario"]);

export function capituloVizinho(id, passo) {
  const indice=capitulos.findIndex(capitulo=>capitulo.id===id);
  return indice<0 ? undefined : capitulos[indice+passo]?.id;
}
