# Botanical Sanctuary Interactive

## Como abrir

Na branch local `horta-sanctuary-interactive`, execute `npm start` na raiz. Se as dependências ainda não estiverem disponíveis, instale as versões do lockfile com `npm ci` antes da execução. Com as dependências instaladas, o aplicativo funciona offline. O Electron identifica o Arduino quando houver telemetria. Em **Fonte de dados**, selecione **Demonstração** para acompanhar o ciclo simulado.

O Santuário abre com o render aprovado do Cycles. **Explorar em 3D** carrega a estufa GLB em WebGL 2. Clique em uma peça, escolha um marcador ou use a lista **Inspecionar**. Arraste para orbitar e use a roda ou os botões para ajustar a distância. **Visão geral** ou **Home** restaura a câmera. **Esc** volta à visão geral e, a partir dela, sai da exploração. No modo de movimento reduzido, a câmera muda de vista sem travelling.

- **Leve** desenha sob demanda e limita o DPR a 1.
- **Completo** permite DPR até 1,5, sombras direcionais e o movimento sutil da textura da água.
- **Estático** usa o render Cycles e seus marcadores. É a alternativa automática quando o WebGL falha. O Painel clássico e o diagnóstico permanecem acessíveis.

O GLB contém nove grupos selecionáveis. A oclusão considera a bancada, a estrutura sólida e os componentes. Os vidros selecionáveis funcionam como proxies para o aquário e o reservatório. O jardim distante fica fora da consulta de seleção para preservar a fluidez. [Pipeline e procedência](ASSETS.md).

## Estado real e apresentação

A camada visual ouve o resumo que o Painel já recebe. Reposição destaca o relé e a bomba e anima um sinal ilustrativo entre eles. As contagens vêm de `RESTANTE_S`. Proteção interrompe o sinal. Pausa, perda de comunicação e ausência de dados recentes retiram os efeitos operacionais e mostram a última observação, quando disponível. A boia indica dois estados e o LCD visualiza disponibilidade. O desenho da bomba representa o comando recebido.

O seletor de fonte troca o assinante do Painel e limpa o histórico da fonte anterior. Ao sair da demonstração, o Painel aguarda um pacote V5 antes de mostrar telemetria atual. O serviço Serial existente conserva a conexão.

`santuario-3d/registro.js` reserva IDs, grupo de malha, câmera, âncora, leituras e ações para cada ponto de inspeção. Os campos de roteiro e de texto didático estão vazios.

## Referências e decisões

| Referência consultada | Relação com o trabalho |
| --- | --- |
| [Aqueous Eden, descrição e pranchas](https://muhammadawaisazhar.artstation.com/projects/K31q0B) | Preservação das raízes visíveis, separação da folhagem distante e destaque do aquário transparente. |
| [Botany Manor, material oficial](https://store.steampowered.com/app/1425350/Botany_Manor/) | A bancada permanece a referência espacial durante as aproximações. Cada objeto tem uma pose de inspeção própria. |
| [Spirit City, press kit](https://mooncubegames.com/home/spirit-city-lofi-sessions-press-kit/) | Estufa contínua entre Estação, Imersivo e Ambiente, com as ferramentas musicais na periferia. |
| [Hogwarts Legacy, portfólio técnico](https://amirsalarsoley.artstation.com/projects/dy4AEX) | Mudanças localizadas em seleção e hover, aplicadas como realce discreto de material e marcadores. |
| [San Rita](https://tympanus.net/codrops/2026/03/24/digital-craft-wild-soul-building-san-ritas-topographic-web-experience/) e [84—24](https://tympanus.net/codrops/2024/04/08/case-study-84-24/) | Exploração iniciada pelo usuário, retorno à pose de referência e interface em torno do objeto. |
| [Bisous](https://tympanus.net/codrops/2026/06/29/inside-bisous-designing-an-editorial-experience-for-cinematic-cgi/) | Composição editorial, cenário em primeiro plano e HUD exibida após a abertura. |
| [Apple visionOS](https://developer.apple.com/design/human-interface-guidelines/ornaments?changes=l_8) | Doca compartilhada e seletores periféricos com fundo opaco e foco de teclado. |
| [Three.js](https://threejs.org/docs/) e [demonstração de transmissão](https://threejs.org/examples/webgl_materials_physical_transmission.html) | Exportação GLB, seleção por raio e materiais PBR locais. A transparência do vidro no aplicativo usa mistura de alpha e clearcoat para limitar o custo. |

Foi possível consultar páginas dos autores, o texto indexado dos estudos do Codrops e materiais públicos dos projetos. Parte dos artigos retornou bloqueio no acesso direto. A consulta aos jogos se limitou aos materiais públicos e portfólios.

## Limites da edição

O Cycles ainda tem iluminação indireta, sombras e reflexos mais convincentes. A navegação 3D real fica disponível por escolha do usuário. A montagem é ilustrativa, com geometria própria para as peças e sem confirmação das revisões do hardware. As superfícies de abertura, Estação, Imersivo e Ambiente preservam a estufa renderizada. O Contemplar e o Ambiente usam uma máscara sobre uma área da folhagem. A variante noturna e o conteúdo da apresentação didática ficam para outra etapa.

A avaliação física no SENAC e a revisão auditiva ficam pendentes. A validação em Electron usou uma porta simulada e áudio silenciado para as gravações.

## Validação local

`npm test` passou de 24 testes de referência para 29 após o trabalho. Os cinco testes novos cobrem o registro, a adaptação das sete fases, oclusão e proxies, limites de órbita e interpolação, e isolamento entre fontes. O Electron foi exercitado com HTTP e HTTPS bloqueados, porta simulada e biblioteca de WAVs local.

As três inicializações, medidas da criação da janela até o Painel visível, foram de 2,58 s e 2,58 s sem placa, e 2,52 s com pacotes V5 injetados. O renderer usou 135–138 MiB de memória residente na medição inicial. A comparação com os 2,46–2,51 s e 177,6 MiB do refinamento anterior é indicativa. O instante de amostragem e as condições do processo diferem.

| Perfil e cenário, 1366 × 768 | Duração | FPS | Intervalo p50 / p95 | Memória residente do renderer ao final |
| --- | ---: | ---: | --- | ---: |
| Completo, cena parada | 60 s | 60,0 | 18,2 / 18,3 ms | 200,9 MiB |
| Completo, seleção contínua e órbita | 60 s | 59,8 | 18,1 / 30,2 ms | 210,6 MiB |
| Leve, alternância entre duas poses | 12 s | 30,1 | 36,2 / 36,5 ms | 245,6 MiB |

Medição local com RTX 2060. O intervalo mede quadros efetivamente renderizados. A projeção dos marcadores consultava também o jardim distante. Restringir a consulta à bancada, à estrutura e aos componentes, e regular o prazo entre quadros elevou a exploração de 19,5 fps no ensaio inicial para 59,8 fps. Na câmera de referência, foram 137 chamadas de desenho, 469.251 triângulos, 133 geometrias e cinco texturas do renderer. Depois de dez ciclos, havia um canvas e as mesmas contagens de geometrias e texturas. A memória residente do renderer passou de 210,6 para 222,9 MiB nesse recorte.
