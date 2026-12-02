# Validação no Electron

## Desempenho

Três aberturas com perfis descartáveis por versão, 20 ciclos Santuário → Estação → Santuário por execução, Windows 11, Electron 43.4.1, 1366 × 768, tema Cultivo e cena diurna. A aceleração estava desativada, a rede externa bloqueada e a Serial simulada. A coluna final usa a repetição em que não estavam rodando outras provas visuais do projeto. [Amostras completas](desempenho.jsonl)

| Medida | SENAC Ready | Experience Refinement |
| --- | ---: | ---: |
| Abertura, mediana | 2.786 ms | 2.665 ms |
| Navegação a quente, mediana | 328 ms | 328 ms |
| Navegação a quente, p95 | 331 ms | 332 ms |
| Pico agregado de memória | 671,7 MiB | 672,2 MiB |
| Memória no 20º ciclo, mediana | 564,9 MiB | 566,6 MiB |
| CPU em repouso, mediana | 117,4% de um núcleo | 117,2% de um núcleo |
| CPU durante a entrada na Estação, mediana | 112,1% de um núcleo | 103,0% de um núcleo |

A duração da navegação usa a abertura da Estação em 57 trocas a quente por versão e encerra quando estabiliza a animação da página. A memória soma os *working sets* dos processos Electron. O primeiro conjunto de três execuções finais teve um pico de 841,2 MiB durante a rodada com outras provas. Esse pico foi preservado nas amostras e não se repetiu no conjunto isolado. A causa exata não foi determinada. As janelas de CPU duram cerca de 850 ms em repouso e 410 ms na entrada da Estação e somam o uso de todos os processos Electron.

## Comportamento

- 48 testes passaram. A prova Electron percorreu as quatro rotas, as sete fases do V5, pausa, perda e retomada de dados, diagnóstico, LCD, sete peças, temas e acessibilidade. A captura padrão operou offline com zero tentativas de WebGL. O ensaio de desempenho observou zero solicitações HTTP ou HTTPS nas rotas medidas.
- No Ambiente, foram verificados capa, ausência de faixa, reprodução, pausa, busca na faixa, anterior e próxima, saída por Escape e uma única sessão de áudio. Faixa, fila e volume foram comparados nas quatro rotas. A regressão também conferiu dez trocas mantendo a faixa em reprodução e verificou material fosco e movimento reduzido. Nenhum equipamento físico fez parte dessa prova. [Sessão do player](sessao.jsonl)
- A opção de 1 minuto persistiu pelo IPC. A inatividade disparou em **60,05 s** após a última interação. Expirações simuladas foram exercitadas com as Configurações e com o Diagnóstico abertos. O Ambiente permaneceu fechado nos dois casos.
- A montagem foi aberta, interrompida por Escape e abandonada com uma navegação rápida. A regressão conferiu que as camadas transitórias são removidas e que as imagens da inspeção não são selecionáveis nem arrastáveis.
- A revisão visual usou 1366 × 768 e 1920 × 1080, além de 1440 × 900 e 400 px nas verificações de ajustes e acessibilidade. A taxa de quadros e a legibilidade no projetor do SENAC ainda dependem de validação presencial. O vídeo tem cerca de 32 s e a trilha foi adicionada na exportação a partir do áudio sintético do ensaio.
