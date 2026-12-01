# Interface Edition

A branch `horta-interface-edition` parte da Landscape `4b5e24d`. O sketch V5 e a indicação no README já estavam modificados no workspace antes da criação da branch. Foram mantidos como alterações locais independentes. Os três arquivos .7z anteriores também permanecem locais.

## Lote A · Base

Os 48 testes passaram. O [inventário real do Electron](00-inventario-antes.jpg) cobre as quatro áreas, montagem, Mais, ajustes, miniplayer, biblioteca, fila e diagnóstico. O acervo e a porta COM são de teste. Os [dados brutos](base-medicoes.jsonl) registram cinco partidas com 1366 × 768, Cultivo, cena diurna para a navegação, rede bloqueada e aceleração desativada. A [regressão da base](base-regressao.jsonl) cobre os três temas, as sete fases, as inspeções e a continuidade da faixa.

| Superfície | Dono e operação rastreada | Problema verificado |
| --- | --- | --- |
| Cabeçalho, dock e Mais | `index.html`, `equilibrio.css`, `living-edition.css` e `interface-sistema.js`. Navegação, foco, popover e visibilidade contextual. | Grupos do cabeçalho quase sem contraste de escala. Seleção do dock com caixa e linha duplicadas sobre a cápsula. |
| Santuário e Ambiente | `santuario.js`, `santuario-refino.css` e `living-edition.css`. Cena local, relógio, retorno e contemplação. | Marca duplicada na abertura. O tratamento do título repete a densidade dos controles. |
| Painel e diagnóstico | `principal.js`, `painel-living.css`, `estilos.css` e `interface-sistema.js`. Atividade, Fluxo, diagnóstico, pausa e origem. | Cartões de peso semelhante disputam a leitura. Atividade em faixa própria e estado distante das métricas da sessão. |
| Estação e miniplayer | `estacao.js`, `santuario.js`, `estilos.css` e `living-edition.css`. Uma instância de áudio, sliders, fila, biblioteca e preferências. | Ações da Estação em cápsulas individuais e transporte em caixa; miniplayer com outra densidade. |
| Montagem e peças | `santuario-3d/experiencia/interface.js` e `visual.css`. Acionamento por teclado e mouse, retorno de vista e LCD. | O dock contextual tem proporções próprias e o menu de peças se distingue pouco das demais superfícies de contexto. |
| Ajustes e diálogos | `configuracoes.js` e `interface-sistema.js` usam IDs e chaves `data-configuracao`. | Cabeçalho e rodapé densos para poucas linhas visíveis. A aparência se divide entre Geral e Acessibilidade. |

A gramática proposta separa o plano editorial da cena, o plano periférico de controle e o plano fosco de leitura. A regra tipográfica é Georgia em títulos de entrada e Segoe UI nos controles e números. A família de ícones lineares já existente continua no aplicativo. A interface usa fontes do sistema, sem redistribuir Georgia ou Segoe UI. A base dos ícones Lucide tem licença ISC e as ilustrações originais da Horta permanecem locais.
