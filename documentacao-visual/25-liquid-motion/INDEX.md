# Liquid Glass + Motion

## A · Auditoria

Base local `dd1d367` da Interface Edition. O HTML foi executado no Electron com perfil descartável e rede bloqueada. Foram abertas as quatro áreas, o menu, o fallback fosco e a saída da exploração de exemplo. O [comparativo de composição](00-estudo-e-base.jpg) mostra o estudo à esquerda e a aplicação à direita. O [menu do estudo](00-estudo-menu.png) contém ações de prévia. A aplicação usa sua navegação e telemetria reais.

O dock da Interface Edition é claro e opaco, com seleção fixa por cor. O estudo usa uma cápsula neutra, controles superiores separados e uma entrada sans em duas linhas. A inspeção continuará usando `santuario-3d/experiencia/interface.js`, o shell permanece em `index.html` e `interface-sistema.js` e as preferências vêm de `configuracoes.js`. O trabalho óptico complementa os tokens de `interface-edition.css`.

Os [cinco ensaios da base](base-medicoes.jsonl) usam 20 trocas, 1366 × 768, Cultivo e hora visual 12h. A aceleração e a rede externa foram desabilitadas e a porta Serial simulada. Os 48 testes passaram. Os arquivos locais anteriores do firmware, README e arquivos de evidência .7z foram preservados.

## B e C · Vidro e movimento

- O [Estudo Visual 01 lado a lado com a implementação final](03-estudo-e-liquid.jpg) permite conferir a composição, a leitura sobre a cena e a escala dos controles.
- O dock e os controles foram verificados de [dia](01-material-dia.png), à [noite](01-material-noite.png), no [estúdio escuro](01-material-estudio.png) e com o [acabamento fosco](01-material-fosco.png).
- A lente de seleção e a resposta aos controles aparecem em [repouso](02-repouso.png), [hover](02-hover.png), [pressão](02-press.png) e [foco por teclado](02-foco.png). O [menu aberto](02-menu-aberto.png), [fechado](02-menu-fechado.png) e a [gravação do piloto](02-movimento-piloto.webm) mostram a origem do movimento no controle.
- As [referências da Apple e decisões de implementação](referencias.md) descrevem o acabamento, as superfícies de leitura e a continuidade dos controles. Os [ensaios de blur](material.jsonl) e as [amostras de movimento](movimento.json) registram os dados do piloto.

## D e E · Comparativos finais

| Rota | Antes e depois | Evidência complementar |
| --- | --- | --- |
| Santuário | [Composição, cabeçalho e dock](03-santuario-comparativo.jpg) | [Entardecer](05-entardecer.png), [montagem](04-montagem.png) e [LCD](04-inspecao-lcd.png) |
| Estação | [Cena, comandos e estado da biblioteca](03-estacao-comparativo.jpg) | [Faixa tocando](04-estacao-player.png), [biblioteca](04-biblioteca.png), [fila](04-fila.png) e [cena noturna](05-estacao-noite.png) |
| Painel | [Hierarquia e superfícies de leitura](03-painel-comparativo.jpg) | [Reposição](05-v5-reposicao.png), [proteção](05-v5-protecao.png), [desconexão](05-v5-desconectado.png), [diagnóstico](04-diagnostico.png) e [tema Claro](05-claro.png) |
| Ambiente | [Relógio, cena e comandos](03-ambiente-comparativo.jpg) | [Vista final](04-ambiente.png) |

Os comparativos usam a mesma resolução e a mesma imagem diurna. O relógio do Ambiente registra o horário de cada execução.

- As [Configurações](04-ajustes.png) e a categoria [Sistema](04-ajustes-sistema.png) mostram as superfícies de leitura. A [vista de 400 px](05-400px.png) documenta o ajuste à largura menor.
- O miniplayer pode ser conferido no [Santuário](04-miniplayer.png) e no [Painel com aviso V5](05-painel-miniplayer.png). A [verificação de geometria](colisao-painel.json) registra quatro fases a 1366 × 768.
- O [vídeo contínuo de navegação](06-navegacao.webm) tem cerca de 31 s e percorre Estação, Santuário, montagem, Ambiente e Painel, com música do acervo sintético de teste. A [verificação do arquivo](video-verificacao.json) confirma a decodificação de imagem e áudio.
- Os [resultados e método de medição](medicoes.md) comparam as duas edições. Os [cenários V5](v5-cenarios.jsonl) e a [regressão final no Electron](regressao-final.jsonl) complementam a suíte automatizada.
