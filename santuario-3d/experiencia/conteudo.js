import { componentes } from "../registro.js";
import { vistasBancada } from "./bancada.js";

export const ordem = Object.freeze(["arduino","boia","rele","bomba","lcd","aquario","jiboia","reservatorio","mangueira"]);
const atributos = {
  arduino:{ funcao:"Lê a boia e executa a lógica de reposição V5.", fidelidade:"Uno R3 DIP · Modelo de referência",
    relacoes:["boia","rele","lcd"], referencia:"CAD oficial A000066 Rev3e, Arduino S.r.l.", licenca:"CC BY-SA 4.0",
    glb:"../studio/uno-asset.js", detalhes:{
      usb:["USB tipo B","Faz a comunicação com o computador.",1],
      pinos:["Pinos e microcontrolador","Os pinos recebem entradas e comandam saídas conforme o firmware.",2],
    }},
  boia:{ funcao:"Informa se o nível de água está baixo ou normal.", relacoes:["aquario","arduino"], detalhes:{
    flutuador:["Flutuador","A boia informa dois estados de nível.",1],
    fixacao:["Haste e fixação","A fixação sustenta a boia na posição ilustrada.",2],
  }},
  rele:{ funcao:"Recebe o comando de acionamento da bomba.", relacoes:["arduino","bomba"], detalhes:{
    bornes:["Bornes","São pontos de conexão do módulo. O estado do contato não é medido.",1],
    modulo:["Módulo","A telemetria informa o comando enviado à bomba.",2],
  }},
  bomba:{ funcao:"Participa do trajeto de reposição da água.", relacoes:["rele","reservatorio","mangueira"], detalhes:{
    conexao:["Conexão à mangueira","Trajeto ilustrativo. A vazão não é medida.",1],
    carcaca:["Carcaça","O estado lido é o comando da bomba.",2],
  }},
  lcd:{ funcao:"Exibe informações localmente na bancada.", relacoes:["arduino"], detalhes:{
    visor:["Área de caracteres","O firmware informa a disponibilidade do LCD.",1],
  }},
  aquario:{ funcao:"Abriga a jiboia, a água e a boia de nível.", relacoes:["jiboia","boia","mangueira"], detalhes:{
    agua:["Superfície da água","A altura ilustrada não é uma leitura do sistema.",1],
  }},
  jiboia:{ funcao:"A planta cresce diretamente na água.", relacoes:["aquario"], detalhes:{
    raizes:["Raízes","O aplicativo não recebe dados sobre a saúde da planta.",1],
  }},
  reservatorio:{ funcao:"Armazena a água destinada à reposição.", relacoes:["bomba","mangueira"], detalhes:{
    saida:["Encaixe da mangueira","O nível do reservatório não é monitorado.",1],
  }},
  mangueira:{ funcao:"Representa o trajeto da reposição na bancada.", relacoes:["reservatorio","bomba","aquario"], detalhes:{
    curva:["Trajeto da reposição","As conexões mostradas pertencem à montagem ilustrativa.",1],
  }},
};
const vistasArduino = [
  { nome:"Três quartos", caminho:"recursos/inspection/tres-quartos.jpg", pontos:{ usb:[.26,.51], pinos:[.66,.47] } },
  { nome:"Conectores", caminho:"recursos/inspection/conectores.jpg", pontos:{ usb:[.60,.64] } },
  { nome:"Detalhe dos pinos", caminho:"recursos/inspection/pinos.jpg", pontos:{ pinos:[.59,.43] } },
];

export const pecas = new Map(componentes.map(peca => [peca.id,Object.freeze({
  ...peca,
  fidelidade:"Modelo ilustrativo",
  referencia:"Protótipo da Horta Inteligente",
  licenca:"Geometria da Horta Inteligente",
  ...atributos[peca.id],
  vistas:peca.id==="arduino" ? vistasArduino : vistasBancada,
})]));

export function recursoDaVista(atual) {
  if (atual.tela==="bancada") return vistasBancada[atual.vista];
  if (atual.tela==="peca") return pecas.get(atual.id)?.vistas[atual.vista];
  return null;
}

export function leituraVisivel(dados = {}, peca) {
  const s = dados.santuario ?? {};
  const atual = dados.atual===true;
  const campos = { nivel:"Nível", bomba:"Bomba · comando", lcd:"LCD" };
  const pertinente = peca?.campos.filter(c => campos[c]).map(c => `${campos[c]}: ${dados[c] ?? "—"}`).join(" · ");
  return {
    estado: s.titulo ?? "Aguardando Arduino",
    observacao: atual ? pertinente || "Telemetria atual"
      : s.observacao ? [s.observacao,pertinente].filter(Boolean).join(" · ") : "Sem dados atuais.",
    contagem: atual && s.contagem ? `${s.contagem.rotulo}: ${s.contagem.segundos} s` : "",
    tom: atual ? dados.tomFase ?? "" : "",
  };
}
