# Evidências da Core Solidification

## Portátil e retomada

- [Executável Windows x64 v1.2.0-beta.2](https://github.com/Azikrs/Horta-Inteligente/releases/download/v1.2.0-beta.2/Horta-Inteligente-Windows-x64-Portatil.exe) · 182.453.248 bytes.
- [Metadados de publicação e SHA-256](release.json) · commit `1f748e7`, construído em clone remoto limpo e validado a partir da extração em outro diretório.
- [Branch horta-core-solidification](https://github.com/Azikrs/Horta-Inteligente/tree/horta-core-solidification) · [guia SENAC](../../GUIA_SENAC.md) · [auditoria](../../CORE_AUDITORIA.md) · [retomada](../../PROGRESSO.md)

O executável abriu as quatro rotas com requisições externas bloqueadas. O módulo nativo SerialPort enumerou COM1. O diagnóstico confirmou versão e commit, testou rejeição de uma seleção inválida e a segunda instância saiu sem iniciar outra sessão. Os recursos locais vieram do ASAR da extração. O ensaio usou o mesmo Windows onde o projeto é desenvolvido; o portátil abre sem chamar Node, npm ou Git.

## Testes

- [Regressão V6 com COM simulada](v6-simulado.jsonl) · cinco fases, rejeição do pacote, bytes, LCD e COM22 → COM23.
- [Regressão Electron V5 e interface](regressao.jsonl) · sete fases do firmware anterior, porta ocupada, pausa, desconexão, rotas, teclado, temas, inspeção e reprodução em dez trocas.
- [Recuperação do player](audio-recuperacao.jsonl) · abertura sem faixas, recuperação de arquivo inválido, busca na faixa, pausa e volume no motor de áudio.
- [Diagnóstico do V6 com dados simulados](diagnostico-v6.png). A execução automatizada desta captura carrega a aplicação por um script do Electron, por isso exibe a versão do Electron. A prova do portátil confirmou separadamente `1.2.0-beta.2` e o commit do build.

O sketch oficial confirmou o SHA-256 do documento. A compilação para Uno com Arduino CLI 1.6.0, AVR 1.8.8 e LiquidCrystal I2C 1.1.2 usou 9.932 bytes de Flash e 979 bytes de SRAM global. Arquivo gravado na placa, COM real do Arduino, LCD físico e retomada presencial permanecem pendentes.

## Desempenho

Cinco aberturas por versão, 20 ciclos Santuário → Estação → Santuário cada, Windows 11, Intel Core i5-11400F com 12 threads, 1366 × 768, perfil descartável, modo Cultivo, cena diurna, Serial simulada, rede bloqueada e aceleração gráfica desativada. A base usou Electron 43.4.1 e a edição usa 43.8.13. A mudança de versão do runtime faz parte do resultado. [Dados por execução](desempenho.jsonl)

| Mediana, exceto quando indicada | Experience Refinement | Core Solidification |
| --- | ---: | ---: |
| Abertura até interface acessível | 2.630 ms | 2.641 ms |
| Primeira entrada na Estação | 399 ms | 396 ms |
| Trocas quentes, p95 | 331 ms | 331 ms |
| Pico agregado de memória | 628,2 MiB | 682,6 MiB |
| Memória no 20º ciclo | 565,4 MiB | 576,3 MiB |
| CPU agregada em repouso | 116,3% de um núcleo | 111,3% de um núcleo |
| CPU agregada durante entrada na Estação | 100,7% de um núcleo | 89,4% de um núcleo |

O pico aumentou 8,7% e a memória no 20º ciclo subiu 1,9%. O ensaio mede a soma do *working set* dos processos, e não apenas o heap JS. As amostras curtas de CPU são da ordem de 850 ms em repouso e 410 ms durante a transição. O clone raso remoto baixou aproximadamente 703 MiB de objetos. O portátil anterior tinha 181.437.440 bytes. A diferença no portátil atual é de cerca de 1 MB.

Nas três primeiras entradas por rota com Electron 43.8.13 nas duas versões, a mediana foi de 359 → 353 ms no Painel, 282 → 280 ms no Ambiente, 343 → 344 ms no retorno ao Santuário e 344 → 359 ms na Estação. A sonda inicial a 75 ms sugeriu um atraso de cerca de um intervalo no retorno. Com amostragem de 15 ms, a diferença no mesmo percurso foi 1 ms. O ensaio suplementar ocorreu enquanto a sessão prolongada estava em execução. Uma execução adicional confirmou composição acelerada com a RTX 2060 local. Esse resultado não representa o PC do SENAC. [Sonda inicial e GPU](rotas-gpu.jsonl) · [Amostragem refinada](rotas-resolucao.jsonl)

## Sessão prolongada

O Electron completou **60 min e 0,125 s**, 60 trocas de rota e 61 amostras. A música permaneceu em reprodução nas amostras. O backend aceitou os **3.570 pacotes V6 simulados enviados**, sem rejeições. A janela fechou e a porta simulada foi liberada antes do fim do ensaio. Foram registradas zero requisições externas.

A memória terminou em **514,9 MiB**, ante 656,9 MiB na primeira amostra. Depois dos primeiros cinco minutos ficou entre 509,3 e 550,0 MiB. A CPU acumulada equivaleu a 41,2% de um núcleo, em média. [Série completa](sessao-60min.jsonl) · [Resumo](sessao-resumo.json)

A suíte final passou com **54 testes** na cópia de trabalho e no clone separado atualizado pelo GitHub. O portátil mantém o commit de runtime informado em [release.json](release.json). Os checkpoints posteriores acrescentaram testes e evidências.

**Status** · candidata para uso assistido no SENAC. A certificação Beyond Beta ainda depende da validação presencial com o Arduino, a montagem e o ambiente do laboratório.
