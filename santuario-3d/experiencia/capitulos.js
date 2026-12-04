export const capitulos = Object.freeze([
  { id:"arduino", titulo:"Arduino Uno", chamada:"O cérebro de tudo.",
    funcao:"O Arduino é uma pequena placa que podemos programar. Na nossa montagem, ele recebe o sinal da boia, decide quando a água precisa ser reposta e controla o relé. Também envia informações para o LCD e para o Éden.",
    resumo:"Recebe: sinal da boia.  |  Controla: relé e LCD.", campo:"automacao", rotulo:"Automação" },
  { id:"boia", titulo:"Boia de nível", chamada:"Como sabemos que falta água?",
    funcao:"A boia acompanha a altura da água no aquário. Quando o nível baixa, sua posição muda e ela envia um sinal ao Arduino. Quando a água volta ao nível normal, o Arduino recebe outro sinal e pode desligar a bomba.",
    resumo:"Informa: nível baixo ou normal.", campo:"nivel", rotulo:"Nível indicado pela boia" },
  { id:"rele", titulo:"Relé", chamada:"O interruptor automático.",
    funcao:"O Arduino não precisa alimentar a bomba diretamente. Ele envia um comando ao relé, que funciona como um interruptor: abre ou fecha o caminho da energia que vem da fonte da bomba. Assim, o programa consegue ligar e desligar a reposição.",
    resumo:"Recebe: comando do Arduino.  |  Controla: energia da bomba.", campo:"bomba", rotulo:"Comando enviado à bomba" },
  { id:"bomba", titulo:"Bomba d’água", chamada:"A água em movimento.",
    funcao:"A bomba fica dentro do reservatório. Quando recebe energia, ela envia água pela mangueira até o aquário. Quando o nível volta ao normal, o Arduino manda desligar a bomba por meio do relé.",
    resumo:"Origem: reservatório.  |  Destino: aquário.", campo:"bomba", rotulo:"Comando enviado à bomba" },
  { id:"lcd", titulo:"Display LCD", chamada:"O que está acontecendo agora?",
    funcao:"O LCD é uma pequena tela que mostra informações do circuito, mesmo sem abrir o software. Ele ajuda a acompanhar a reposição e outros estados que o Arduino informa, deixando o funcionamento mais fácil de entender.",
    resumo:"Exibe: informações enviadas pelo Arduino.", campo:"lcd", rotulo:"Disponibilidade do visor" },
  { id:"reservatorio", titulo:"Reservatório", chamada:"Água sempre à disposição.",
    funcao:"O reservatório guarda a água usada na reposição. A bomba fica dentro dele e envia parte dessa água ao aquário quando necessário. Precisamos manter água suficiente no recipiente para que a bomba possa funcionar corretamente.",
    resumo:"Função: armazenar a água da reposição.", rotulo:"Nível do reservatório", nota:"O sistema não mede esse nível." },
  { id:"mangueira", titulo:"Mangueira", chamada:"O caminho da água.",
    funcao:"A mangueira conecta a bomba ao aquário. Quando a bomba é ligada, a água percorre esse caminho até chegar à planta. É uma peça simples, mas é ela que permite que o reservatório fique separado do aquário.",
    resumo:"Percurso: reservatório → aquário." },
  { id:"aquario", titulo:"Aquário", chamada:"Onde tudo acontece.",
    funcao:"O aquário é o espaço em que nossa jiboia fica com as raízes na água. A boia acompanha o nível nesse recipiente, e a mangueira traz água quando é preciso repor o que foi perdido.",
    resumo:"Contém: planta, água e boia.", campo:"nivel", rotulo:"Nível da água" },
  { id:"jiboia", titulo:"Jiboia", chamada:"A vida que estamos cultivando.",
    funcao:"A jiboia é a planta que escolhemos para a nossa montagem. Ela consegue se desenvolver com as raízes na água, desde que receba os cuidados necessários. Todo o circuito foi criado para ajudar a manter essa água disponível.",
    resumo:"Cultivo: raízes na água." },
]);

export const porCapitulo = new Map(capitulos.map(capitulo=>[capitulo.id,capitulo]));

export function capituloVizinho(id, passo) {
  const indice=capitulos.findIndex(capitulo=>capitulo.id===id);
  return indice<0 ? undefined : capitulos[indice+passo]?.id;
}
