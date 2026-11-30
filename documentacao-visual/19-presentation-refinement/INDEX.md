# Botanical Sanctuary · Presentation Refinement

A prova parte do Santuário e atravessa a Montagem e as inspeções com dados simulados. Para percorrer a mesma jornada, use **Explorar montagem**, clique numa peça e avance pelos capítulos em **Próxima** ou pelas setas do teclado.

- [Vídeo contínuo da jornada · 34 s](08-jornada.webm). Santuário, seleção direta de Arduino e bomba, troca de vista e retorno. Sem áudio.
- [Comparativos das fotografias e dos modelos](01-provas-hardware.jpg). Bomba, boia, relé, Arduino, LCD e reservatório.
- [Montagem antes e depois](02-bancada-antes-depois.jpg) e [master Cycles de 2560 × 1600](02-bancada-cycles.png).
- [Relatório, critérios, referências e reprodução](../../renderizacao-santuario/experiencia/APRESENTACAO.md). [Dados da medição local](medicoes.json).

## Santuário e Montagem

| Captura | O que verificar |
| --- | --- |
| [Santuário com telemetria simulada como Serial](02-santuario-normal.png) | Peças atualizadas na estufa, leituras e ação de entrada. |
| [Montagem a 1366 × 768](03-montagem-1366.png) · [1440 × 900](03-montagem-1440.png) · [Lateral](03-montagem-lateral.png) · [Sem interface](03-montagem-sem-hud.png) | Palco, pontos, alternativas de câmera e ocultação da HUD. |
| [Janela de 390 × 820](06-janela-estreita.png) · [Peça em janela estreita](06-bomba-estreita.png) · [Zoom de 125%](06-zoom-125.png) | Adaptação da composição e preservação de texto e controles. |

## Sete capítulos em 1366 × 768

| Capítulo | Captura |
| --- | --- |
| Aquário e jiboia | [Vista principal](04-aquario.png) |
| Boia de nível | [Vista principal](04-boia.png) |
| Arduino | [Vista principal](04-arduino.png) |
| Relé | [Vista principal](04-rele.png) |
| Bomba | [Vista principal](04-bomba.png) |
| Reservatório e mangueira | [Vista principal](04-reservatorio.png) · [Outra vista do pote](04-reservatorio-vista.png) |
| LCD | [Vista principal](04-lcd.png) · [Backpack I2C](04-lcd-vista.png) |

A fonte em modo Arduino foi exercitada por uma simulação da porta Serial. O botão **Componentes** oferece os mesmos capítulos para quem navega por teclado. As vistas extras ficam em **Vistas**.

## Operação e regressão

- [Montagem com leitura normal](05-montagem-normal.png) · [Bomba em reposição](05-bomba-reposicao.png) · [Último estado durante desconexão](05-bomba-desconexao.png) · [Demonstração identificada](05-demonstracao.png).
- [Diagnóstico](06-diagnostico.png) · [Contemplar](06-contemplar.png) · [Ambiente](06-ambiente.png) · [Painel clássico](06-painel-classico.png).
- [Estação](07-estacao.png) · [Biblioteca](07-biblioteca.png) · [Fila](07-fila.png) · [Miniplayer](07-miniplayer.png) · [Inicialização com música configurada](07-inicializacao-musical.png).

## Autoria

[Bancada editável](bancada.blend) e [Estufa editável](estufa.blend). As duas cenas compartilham [a biblioteca de hardware](../../renderizacao-santuario/experiencia/hardware.py). O script [renderizar.py](../../renderizacao-santuario/experiencia/renderizar.py) também gera os enquadramentos individuais. Confira os passos de reprodução no relatório.

A validação física da montagem, da projeção, da escuta do áudio e do desempenho no computador do SENAC continua pendente.

