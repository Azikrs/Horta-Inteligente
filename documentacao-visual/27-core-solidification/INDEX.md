# Evidências da Core Solidification

## Portátil e retomada

- [Executável Windows x64 v1.2.0-beta.2](https://github.com/Azikrs/Horta-Inteligente/releases/download/v1.2.0-beta.2/Horta-Inteligente-Windows-x64-Portatil.exe) · 182.453.248 bytes.
- [Metadados de publicação e SHA-256](release.json) · commit `1f748e7`, construído em clone remoto limpo e validado a partir da extração em outro diretório.
- [Branch horta-core-solidification](https://github.com/Azikrs/Horta-Inteligente/tree/horta-core-solidification) · [guia SENAC](../../GUIA_SENAC.md) · [auditoria](../../CORE_AUDITORIA.md) · [retomada](../../PROGRESSO.md)

O executável abriu as quatro rotas com requisições externas bloqueadas. O módulo nativo SerialPort enumerou COM1. O diagnóstico confirmou versão e commit, testou rejeição de uma seleção inválida e a segunda instância saiu sem iniciar outra sessão. Os recursos locais vieram do ASAR da extração. O ensaio usou o mesmo Windows onde o projeto é desenvolvido; o portátil abre sem chamar Node, npm ou Git.

## Testes

- [Regressão V6 com COM simulada](v6-simulado.jsonl) · cinco fases, rejeição do pacote, bytes, LCD e COM22 → COM23.
- [Regressão Electron V5 e interface](regressao.jsonl) · sete fases do firmware anterior, porta ocupada, pausa, desconexão, rotas, teclado, temas, inspeção e reprodução em dez trocas.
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

## Sessão prolongada

Ensaio de 60 minutos iniciado com música sintética, Serial V6 fragmentada a cada segundo e uma troca de rota por minuto. A série de encerramento permanece pendente neste checkpoint.
