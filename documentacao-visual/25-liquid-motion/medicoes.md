# Medições de Liquid Glass + Motion

## Método

Interface Edition `dd1d367` e Liquid Glass + Motion `ddc3114` foram executadas no mesmo computador, com Windows 11 Pro, Intel Core i5-11400F e Electron 43.4.1. Cada versão teve cinco aberturas com perfil descartável e 20 ciclos Santuário → Estação → Santuário por execução. A abertura mede do início da espera pela janela até a interface estar acessível. A navegação mede do acionamento da rota até a estabilização do conteúdo, com checagem por sondagem. Foram usados 1366 × 768, tema Cultivo, cena diurna, aceleração desativada, rede externa bloqueada e Serial simulada. [Amostras da base](base-medicoes.jsonl) e [amostras finais](final-medicoes.jsonl).

| Medida | Interface Edition | Liquid Glass + Motion | Variação |
| --- | ---: | ---: | ---: |
| Abertura, mediana de cinco execuções | 2.639 ms | 2.669 ms | +1,1% |
| Primeira entrada na Estação, mediana | 318 ms | 399 ms | +25,5% |
| Navegação quente, mediana | 326 ms | 328 ms | +0,6% |
| Navegação quente, p95 | 329 ms | 331 ms | +0,6% |
| Pico agregado de memória residente | 662,2 MiB | 671,8 MiB | +1,5% |
| Memória no 20º ciclo, mediana | 558,6 MiB | 567,2 MiB | +1,5% |

O p95 usa 95 entradas na Estação, excluindo a primeira de cada execução. A memória é a soma das amostras simultâneas de *working set* dos processos Electron, coletadas a cada 100 ms. Na versão final, a mediana caiu de 624,6 MiB no primeiro ciclo para 567,2 MiB no vigésimo. Em cada uma das cinco execuções, o 20º ciclo ficou abaixo do pico anterior da própria execução. Abertura, p95 e pico de memória ficaram abaixo do teto de +10%. A primeira entrada na Estação ficou 81 ms mais lenta neste ensaio.

## Movimento e CPU

| Amostra | Interface Edition | Liquid Glass + Motion |
| --- | ---: | ---: |
| CPU agregada do Electron em repouso | 86,3% de um núcleo | 115,0% de um núcleo |
| CPU agregada durante a entrada na Estação | 77,0% de um núcleo | 100,5% de um núcleo |
| Tempo de tarefas do renderer em repouso | 0,26% do intervalo | 0,29% do intervalo |
| Tempo de tarefas do renderer durante a interação | 7,87% do intervalo | 8,53% do intervalo |
| Cadência mediana de callbacks rAF na rota | 165,0/s | 155,3/s |

CPU e tempo de tarefas são medianas das cinco execuções, em janelas de aproximadamente 850 ms em repouso e 410 ms em interação. A CPU agregada soma processos e pode superar 100% de um núcleo. São amostras curtas, com custo de composição em software. O maior consumo observado merece conferência no SENAC, com uma janela de medição mais longa.

O piloto mediu p95 de 18,2 ms entre callbacks rAF no dock, 6,2 ms no menu e 12,2 ms na troca de rota. O maior intervalo observado foi 24,3 ms no dock. O observador registrou zero tarefas longas nas três amostras. rAF mede a cadência dos callbacks do navegador. A taxa de quadros efetivamente apresentados no projetor depende do equipamento e permanece pendente. [Amostras do movimento](movimento.json).

Os ensaios com 12 px de blur localizado e com o filtro desligado tiveram mediana de 6,1 ms nas janelas do piloto. O acabamento final usa 11 px apenas no dock. O modo fosco usa a preferência existente e mantém o contorno, a lente e a leitura. [Dados do piloto](material.jsonl).

## Contraste e regressão visual

A 1366 × 768, as razões a seguir usam a cor CSS dos rótulos e a luminância sRGB de pixels do fundo já composto, em duas faixas junto aos rótulos. A tabela mostra a menor razão de cada amostra. O alvo desta verificação localizada foi 4,5:1.

| Cena | Rótulo selecionado | Rótulos inativos |
| --- | ---: | ---: |
| Santuário diurno | 6,03:1 | 7,77:1 |
| Santuário ao entardecer | 6,52:1 | 9,17:1 |
| Santuário noturno | 6,46:1 | 9,07:1 |
| Santuário com material fosco | 5,60:1 | 7,32:1 |
| Bancada escura | — | 10,90:1 nos rótulos do dock da bancada |

A revisão visual usou as capturas lado a lado, os estados de foco e pressão, o vídeo contínuo e quadros decodificados do vídeo. O cabeçalho mantém a origem e a comunicação sobre a cena, e o Painel conserva superfícies densas para a leitura. O acabamento simula volumes e transmissão com CSS. A refração e a resposta física à luz do material nativo da Apple ficam fora desta aproximação.

A suíte `npm.cmd test` passou com 48 testes antes e depois. No Electron, a regressão cobriu as sete fases V5, contagens, pausa, dados antigos, desconexão, recuperação, diagnóstico, LCD nas duas vistas, sete capítulos de inspeção, temas, modo fosco, movimento reduzido, teclado, texto ampliado e reprodução contínua durante dez trocas. Foram verificadas as resoluções 1366 × 768, 1440 × 900 e 1920 × 1080, além da largura de 400 px. No percurso instrumentado foram observados zero pedidos HTTP/HTTPS e zero tentativas de criar contexto WebGL. [Regressão final](regressao-final.jsonl), [cenários simulados](v5-cenarios.jsonl) e [prova de geometria](colisao-painel.json).

O vídeo de 1120 × 630 foi decodificado com áudio estéreo do acervo sintético de teste. O aplicativo manteve a mesma faixa ativa durante a navegação. A conferência no computador e no projetor do SENAC e com o Arduino físico permanece pendente. [Vídeo](06-navegacao.webm) e [verificação de decodificação](video-verificacao.json).
