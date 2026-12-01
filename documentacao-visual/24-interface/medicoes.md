# Validação e desempenho

A mesma máquina, Intel Core i5-11400F com 16 GB, rodou ambas as versões em Electron a 1366 × 768, tema Cultivo e cenário diurno na navegação. A hora da cena foi fixada em 12h. O roteiro usou fonte Arduino com porta simulada, perfil descartável, aceleração desativada e requisições HTTP/HTTPS bloqueadas. O mesmo navegador e os mesmos eventos CDP foram usados a partir da cópia de referência e do workspace.

Foram iniciados cinco processos por versão. A abertura vai da espera pela janela à primeira interface acessível. A entrada na Estação termina quando a transição do conteúdo acaba. O primeiro acesso é separado das 45 trocas quentes. O pico é o maior conjunto residente agregado amostrado em intervalos de 100 ms.

| Medida | Landscape | Interface | Meta |
| --- | ---: | ---: | ---: |
| Abertura mediana | 2,65 s | 2,63 s | ≤ 3,00 s |
| Primeira Estação, mediana | 399 ms | 320 ms | ≤ 450 ms |
| Troca quente, p95 | 330 ms | 330 ms | ≤ 400 ms |
| Pico agregado máximo | 662,6 MiB | 657,6 MiB | ≤ 680 MiB |
| Memória no fim do décimo ciclo, mediana | 558,2 MiB | 554,2 MiB | — |
| Memória após restante do roteiro, mediana | 590,0 MiB | 590,7 MiB | — |
| CPU somada em repouso, % de um núcleo | 89,7% | 86,6% | — |
| CPU somada na janela da troca, % de um núcleo | 79,8% | 76,4% | — |
| Trabalho na thread do renderer por janela de troca | 34,6 ms | 37,7 ms | — |

O ensaio usou uma janela de aprox. 850 ms para repouso e uma de 410 ms para troca. CPU inclui todos os processos Electron e é normalizada em um núcleo lógico. O trabalho do renderer vem de TaskDuration no CDP. Em cada execução final, a décima amostra ficou abaixo do máximo dos ciclos anteriores.

## Regressão e acessibilidade

- Os 48 testes existentes passaram antes e depois. As provas Electron cobriram sete fases, dados antigos, pausa, reconexão, porta ocupada, sete capítulos de inspeção, LCD, três temas, ações do player e preferências.
- As dez trocas com áudio verificaram o mesmo identificador de faixa e avanço de tempo no elemento de música. O teste do Painel verificou ausência de interseção entre miniplayer, dock e atividade a 1366 × 768.
- A interface foi fotografada a 1366 × 768, 1440 × 900, 1920 × 1080 e 400 × 810. Foram exercitados foco, setas, Esc, texto ampliado, alto contraste e movimento reduzido.
- Os pares opacos amostrados nos três temas ficaram entre 6,15:1 e 14,40:1 nas legendas e valores do cabeçalho. Nos estados NORMAL, REPOSICAO, REARME e PROTECAO, entre 4,55:1 e 10,87:1. A medição cobre esses pares e não constitui auditoria integral WCAG.
- As amostras do dock em dia, entardecer, noite e material fosco deram de 8,27:1 a 9,93:1, incluindo item ativo e inativo. [Amostras RGB e razões](contraste-dock.json).
- Zero requisições externas e zero contextos WebGL no percurso padrão. O renderer preservou a foto válida quando a variante de entardecer foi bloqueada.
- O [vídeo](08-navegacao.webm) foi decodificado a 1240 × 697 com áudio estéreo de aproximadamente 14 s. A trilha do acervo sintético foi sincronizada na exportação. A reprodução contínua foi verificada separadamente no aplicativo.

A validação no computador, projetor e Arduino do SENAC segue pendente.

[Medição da base](base-medicoes.jsonl) · [Medição final](final-medicoes.jsonl) · [Regressão](final-regressao.jsonl) · [Cenários e contraste](cenarios-e-contraste.jsonl) · [Verificação do vídeo](video-verificacao.json)
