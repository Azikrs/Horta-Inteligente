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

## Comparativos e capturas finais

| Área | Comparativo com a Landscape |
| --- | --- |
| Santuário | [Entrada e navegação](03-santuario-comparativo.jpg) |
| Estação | [Controles durante a reprodução](03-estacao-comparativo.jpg) |
| Painel | [Hierarquia da automação e sessão](03-painel-comparativo.jpg) |
| Ambiente | [Relógio e preservação da bancada](03-ambiente-comparativo.jpg) |

- Material em [dia](05-santuario-dia.jpg), [entardecer](05-santuario-entardecer.jpg), [noite](05-santuario-noite.jpg) e [modo fosco](05-material-fosco.png). O [estudo intermediário de material](01-material.jpg) registrou a prova antes da aplicação às quatro áreas.
- [Mais com foco por teclado](04-menu-foco.png), [Aparência](04-configuracoes-aparencia.png), [Sistema](04-configuracoes-sistema.png) e [diagnóstico de porta ocupada](04-diagnostico.png).
- [Biblioteca](04-biblioteca.png), [fila](04-fila.png), [miniplayer no Santuário](04-miniplayer.png) e [Painel com miniplayer](04-painel-e-miniplayer.png).
- [Montagem com dock contextual](04-montagem.png) e [inspeção do LCD](04-peca-lcd.png).
- [Tema Claro](06-painel-claro.png), [tema Escuro](06-painel-escuro.png), [ajustes a 400 px](06-ajustes-400px.png), [Painel com texto ampliado a 400 px](06-painel-400px.png) e [Estação a 1920 × 1080](06-estacao-1920.png).
- [Reposição](07-v5-reposicao.png), [proteção](07-v5-protecao.png) e [desconexão](07-v5-desconectado.png).
- [Navegação contínua com faixa de teste](08-navegacao.webm).

[Matriz de referências](referencias.md) e [validação e desempenho](medicoes.md).
