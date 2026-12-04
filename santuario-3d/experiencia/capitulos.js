export const capitulos = Object.freeze([
  { id:"aquario", titulo:"Aquário e jiboia", funcao:"O aquário guarda a água onde ficam as raízes da jiboia. Ali, a boia acompanha o nível, e a mangueira traz água do reservatório quando é preciso repor.",
    campo:"nivel", rotulo:"Nível da água", partes:["aquario","jiboia"] },
  { id:"boia", titulo:"Boia de nível", funcao:"A boia é um pequeno interruptor que sobe e desce com a água. No aquário, ela avisa o Arduino quando o nível está baixo ou voltou ao normal.",
    campo:"nivel", rotulo:"Nível indicado pela boia", partes:["boia"] },
  { id:"arduino", titulo:"Arduino Uno", funcao:"O Arduino é uma placa que pode ser programada. Aqui, ele lê o sinal da boia, decide quando repor a água e envia ao relé o comando para ligar ou desligar a bomba.",
    campo:"automacao", rotulo:"Automação", partes:["arduino"] },
  { id:"rele", titulo:"Relé", funcao:"O relé funciona como um interruptor controlado pelo Arduino. Ele libera ou corta a energia que vem da fonte da bomba para iniciar ou parar a reposição.",
    campo:"bomba", rotulo:"Comando enviado à bomba", partes:["rele"] },
  { id:"bomba", titulo:"Bomba", funcao:"É uma pequena bomba que fica dentro do reservatório. Quando recebe energia, ela empurra água pela mangueira até o aquário para repor o que faltou.",
    campo:"bomba", rotulo:"Comando enviado à bomba", partes:["bomba"] },
  { id:"reservatorio", titulo:"Reservatório e mangueira", funcao:"O reservatório é o recipiente que guarda a água da reposição e abriga a bomba. A mangueira é o tubo que leva essa água da bomba até o aquário.",
    rotulo:"Nível do reservatório", nota:"O sistema não mede esse nível.", partes:["reservatorio","mangueira"] },
  { id:"lcd", titulo:"LCD 16 × 2", funcao:"O LCD é uma pequena tela de duas linhas. Ele mostra informações do Arduino, como o estado da reposição, para acompanhar o circuito sem abrir o aplicativo.",
    campo:"lcd", rotulo:"Disponibilidade do visor", partes:["lcd"] },
]);

export const porCapitulo = new Map(capitulos.map(capitulo=>[capitulo.id,capitulo]));
export const rotaReposicao = Object.freeze(["boia","arduino","rele","bomba","aquario"]);

export function capituloVizinho(id, passo) {
  const indice=capitulos.findIndex(capitulo=>capitulo.id===id);
  return indice<0 ? undefined : capitulos[indice+passo]?.id;
}
