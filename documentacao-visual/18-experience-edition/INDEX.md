# Botanical Sanctuary · Experience Edition

A prova mostra a jornada local em imagens do Santuário à bancada e às peças. A órbita acelerada do Arduino é uma opção dentro da mesma inspeção.

- [Vídeo da jornada · 36 s](08-jornada.webm) — percurso contínuo com demonstração, troca de vista, inspeções do Arduino e da bomba e retorno. Sem áudio.
- [Comparativo com a versão anterior](00-comparacao.jpg) — bancada e Arduino antes e depois.
- [Validação técnica e referências](../../renderizacao-santuario/experiencia/VALIDACAO.md) · [Medições](medicoes.json) · [Procedência, licenças e reprodução](../../renderizacao-santuario/experiencia/ASSETS.md).

## Cenário e interface

| Captura | O que mostra |
| --- | --- |
| [Bancada em Cycles · 2560 × 1600](01-bancada-cycles-2560.png) | Render de autoria com luz, vidro, metal e piso. |
| [Prova inicial de composição da HUD](01-bancada-hud-prova.png) | Primeiro enquadramento a 1366 × 768, antes da validação de navegação. |
| [Santuário normal](02-santuario-normal.png) · [Reposição](02-santuario-reposicao.png) · [Desconexão](02-santuario-desconexao.png) | Página inicial com telemetria simulada como Serial. Durante perda, registra o estado e o horário da última leitura. |
| [1366 × 768](03-bancada-1366.png) · [1440 × 900](03-bancada-1440.png) · [Vista elevada](03-bancada-elevada.png) · [Sem interface](03-bancada-sem-hud.png) | Entre com um clique na bancada ou em **Explorar montagem**. Troque o ângulo em **Vistas** e oculte os controles com `H`. |
| [Normal](05-bancada-normal.png) · [Reposição](05-bancada-reposicao.png) · [Proteção](05-bancada-protecao.png) · [Desconexão](05-bancada-desconexao.png) · [Demonstração](05-bancada-demonstracao.png) | Leitura na bancada durante transições. A origem é visível nos diferentes cenários. |
| [Bomba em reposição](05-bomba-reposicao.png) · [Último comando observado](05-bomba-desconexao.png) | A inspeção acompanha os estados da automação e identifica dados históricos. |
| [Janela estreita](06-janela-estreita.png) · [Textos ampliados](06-bancada-fonte-ampliada.png) | Resposta da HUD e dos pontos de inspeção. |
| [Menu Mais](06-mais.png) · [Diagnóstico](06-diagnostico.png) · [Atividade](06-atividade.png) · [Painel clássico](06-painel-classico.png) · [Claro](06-painel-classico-claro.png) | Utilidades e configurações acessíveis a partir do mesmo topo. |
| [Contemplar](06-contemplar.png) · [Modo Ambiente](06-ambiente.png) · [Estação](06-estacao.png) · [Biblioteca](06-biblioteca.png) · [Fila](06-fila.png) · [Inicialização musical](06-inicializacao-musical.png) | Regressão das superfícies e recursos existentes. |
| [Órbita do Arduino](07-arduino-orbita.png) · [Alternativa sem WebGL](07-arduino-sem-webgl.png) | **Vistas → Órbita 3D** no Arduino. A alternativa mantém a vista selecionada. |

## Componentes

Selecione um ponto da bancada ou use **Detalhes**. A captura mostra a interface. As três imagens de cada peça estão no formato entregue com o aplicativo e permitem examinar os materiais sem HUD.

| Peça | Interface | Imagens |
| --- | --- | --- |
| Arduino | [Captura](04-arduino.png) | [Principal](../../recursos/experiencia/arduino-0.webp) · [Funcional](../../recursos/experiencia/arduino-1.webp) · [Superior](../../recursos/experiencia/arduino-2.webp) |
| Boia | [Captura](04-boia.png) | [Principal](../../recursos/experiencia/boia-0.webp) · [Funcional](../../recursos/experiencia/boia-1.webp) · [Superior](../../recursos/experiencia/boia-2.webp) |
| Relé | [Captura](04-rele.png) | [Principal](../../recursos/experiencia/rele-0.webp) · [Funcional](../../recursos/experiencia/rele-1.webp) · [Superior](../../recursos/experiencia/rele-2.webp) |
| Bomba | [Captura](04-bomba.png) | [Principal](../../recursos/experiencia/bomba-0.webp) · [Funcional](../../recursos/experiencia/bomba-1.webp) · [Superior](../../recursos/experiencia/bomba-2.webp) |
| LCD | [Captura](04-lcd.png) | [Principal](../../recursos/experiencia/lcd-0.webp) · [Funcional](../../recursos/experiencia/lcd-1.webp) · [Superior](../../recursos/experiencia/lcd-2.webp) |
| Aquário | [Captura](04-aquario.png) | [Principal](../../recursos/experiencia/aquario-0.webp) · [Funcional](../../recursos/experiencia/aquario-1.webp) · [Superior](../../recursos/experiencia/aquario-2.webp) |
| Jiboia | [Captura](04-jiboia.png) | [Principal](../../recursos/experiencia/jiboia-0.webp) · [Funcional](../../recursos/experiencia/jiboia-1.webp) · [Superior](../../recursos/experiencia/jiboia-2.webp) |
| Reservatório | [Captura](04-reservatorio.png) | [Principal](../../recursos/experiencia/reservatorio-0.webp) · [Funcional](../../recursos/experiencia/reservatorio-1.webp) · [Superior](../../recursos/experiencia/reservatorio-2.webp) |
| Mangueira | [Captura](04-mangueira.png) | [Principal](../../recursos/experiencia/mangueira-0.webp) · [Funcional](../../recursos/experiencia/mangueira-1.webp) · [Superior](../../recursos/experiencia/mangueira-2.webp) |

[Prancha dos nove componentes](04-comparativo-pecas.jpg).

## Arquivos de autoria

- [Cena da bancada](bancada.blend)
- [Cena editável de componentes](componentes.blend)
- [Exportação Cycles](../../renderizacao-santuario/experiencia/renderizar.py) e [derivação dos WebP](../../renderizacao-santuario/experiencia/otimizar.py)

A placa na inspeção deriva do CAD do Uno R3 DIP. As demais peças são modelos ilustrativos. A validação com o computador, o projetor e o Arduino do SENAC está pendente.

