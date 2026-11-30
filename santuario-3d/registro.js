export const hero = Object.freeze({
  posicao: Object.freeze([6,4.9,11.7]),
  alvo: Object.freeze([.65,2.23,-.25]),
  fov: 33,
  formato: 1.6,
});

function item(id, titulo, descricao, ancora, alvo, posicao, minimo, campos) {
  return Object.freeze({
    id, grupo: id, titulo, descricao, minimo,
    ancora: Object.freeze(ancora), alvo: Object.freeze(alvo), posicao: Object.freeze(posicao),
    campos: Object.freeze(campos), acoes: Object.freeze(["inspecionar", "voltar"]),
    textoDidatico: null, ordemRoteiro: null,
  });
}

export const componentes = Object.freeze([
  item("aquario", "Aquário", "O aquário da montagem mede 15 × 15 × 15 cm. A imagem da água é ilustrativa.",
    [-.65,2.80,.65], [-.64,2.53,.12], [.25,3.52,4.45], 3.15, ["nivel"]),
  item("jiboia", "Jiboia", "As raízes ficam em água com pedras decorativas. A horta não mede parâmetros da planta.",
    [-.67,3.66,.40], [-.65,3.23,.10], [-.45,4.25,3.94], 3.1, []),
  item("boia", "Boia de nível", "A boia indica nível baixo ou normal. Ela não mede a altura da água.",
    [.08,3.25,.60], [.08,2.96,.59], [1.62,3.92,3.75], 2.6, ["nivel"]),
  item("arduino", "Arduino Uno", "O Arduino lê a boia e executa a lógica de reposição de forma autônoma.",
    [1.40,1.93,.54], [1.40,1.86,.54], [2.33,3.30,3.12], 1.55, ["origem","conexao"]),
  item("rele", "Relé", "O relé recebe o comando de acionamento. A telemetria não confirma o contato elétrico.",
    [2.56,2.00,.73], [2.53,1.90,.72], [3.52,2.89,2.85], 1.65, ["bomba"]),
  item("bomba", "Bomba", "A leitura informa o comando de reposição, sem medir vazão ou confirmar a operação física.",
    [3.35,2.08,.89], [3.35,1.97,.89], [4.25,2.84,2.97], 1.65, ["bomba"]),
  item("mangueira", "Mangueira", "A mangueira integra o caminho da reposição. A trajetória exibida é ilustrativa.",
    [1.55,3.37,-.28], [1.55,3.34,-.25], [2.15,4.65,5.22], 3.6, []),
  item("lcd", "LCD 16 × 2", "O firmware informa se o visor está disponível. O aplicativo não recebe o texto de suas linhas.",
    [1.70,2.24,-.23], [1.70,2.18,-.24], [2.88,3.49,2.62], 2.15, ["lcd"]),
  item("reservatorio", "Reservatório", "O reservatório é separado. O nível de seu conteúdo não é medido.",
    [3.62,2.48,-.29], [3.62,2.24,-.29], [4.67,3.42,3.62], 2.7, []),
]);

export const porId = new Map(componentes.map(componente => [componente.id, componente]));
export const perfis = Object.freeze({
  leve: Object.freeze({ titulo: "Leve", dpr: 1, intervalo: 1000 / 30, sombras: false }),
  completo: Object.freeze({ titulo: "Completo", dpr: 1.5, intervalo: 1000 / 60, sombras: true }),
});

export function proximoComponente(id, sentido, disponiveis = componentes.map(item => item.id)) {
  const lista = componentes.filter(item => disponiveis.includes(item.id));
  const indice = lista.findIndex(item => item.id === id);
  return indice < 0
    ? lista[sentido < 0 ? lista.length - 1 : 0]
    : lista[(indice + sentido + lista.length) % lista.length];
}
