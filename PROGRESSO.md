# Progresso da Interface Edition

## A · Base

Base `4b5e24d`, branch `horta-interface-edition`. Inventário, referências e medidas em [24-interface](documentacao-visual/24-interface/INDEX.md). Os 48 testes passaram. Uma cópia temporária dos arquivos de execução permitiu fotografar a base independentemente da edição.

Retomada da próxima etapa: revisar o material em três períodos e com transparência desativada. Depois aplicar a gramática editorial às quatro áreas e à inspeção.
## B · Sistema

Base do lote `457e1b8`. Entraram os tokens, o cabeçalho, o dock com realce interno e o menu Mais. A inspeção das primeiras capturas revelou uma regra de maior especificidade que escurecia o dock. O ajuste foi verificado nos três horários e com transparência desativada. [Prova do material](documentacao-visual/24-interface/01-material.jpg).

Retomada: implementar a entrada editorial, as regiões de leitura do Painel e a aplicação do sistema à Estação, ao Ambiente, à inspeção e aos diálogos.
## C · Quatro áreas

Base `9c3eb0f`. Entrada editorial, relógio deslocado para liberar a bancada, Painel com duas regiões e Estação com material comum. Ajustes organizados em Aparência, Áudio e Sistema. A fonte foi para Sistema, mantendo o controle original e a identificação no cabeçalho. O diagnóstico conserva o acesso pelo Painel e pode ser aberto em Sistema, fechando o diálogo anterior.

[Provas das superfícies](documentacao-visual/24-interface/02-superficies.jpg) e [regressão](documentacao-visual/24-interface/areas-regressao.jsonl). Os 48 testes passaram. A inspeção visual verificou que o cabeçalho estreito ainda perde espaço pelas regras herdadas de margem e quebra de linha. Próxima ação: corrigir alinhamento, validar teclado e transições com dez trocas de rota.
## D · Interação

Base `f8eb370`. Corrigidos cabeçalho estreito, navegação por setas no Mais, decodificação antes da transição, Esc e apresentação do título longo no miniplayer. A inspeção do vídeo revelou que o miniplayer encobria parte da atividade. Em desktop largo ele passou para a faixa inferior ao lado do dock, com a lista rolável.

A [regressão](documentacao-visual/24-interface/final-regressao.jsonl) confirma dez trocas com a mesma faixa, sete capítulos, configuração e diagnóstico em sequência. A [captura do Painel](documentacao-visual/24-interface/04-painel-e-miniplayer.png) e a interseção medida nos retângulos verificam a separação do dock, miniplayer e atividade. [Fases, períodos, fallback e contraste](documentacao-visual/24-interface/cenarios-e-contraste.jsonl).

Retomada: terminar a rodada de cinco medições, gerar comparativos e validar a gravação final.
## E · Fechamento

Base da etapa `4150a4a`. Foram preservadas as cinco execuções finais do benchmark. Abertura mediana de 2,63 s, primeira entrada na Estação de 320 ms, p95 quente de 330 ms e pico de 657,6 MiB. Os 48 testes passaram. A validação do vídeo decodificou imagem e a faixa de teste. O [índice final](documentacao-visual/24-interface/INDEX.md) reúne os quatro comparativos, foco, configurações, inspeção, estados V5, períodos, temas e gravação. Os [dados e o método](documentacao-visual/24-interface/medicoes.md) registram o orçamento e as condições.

A etapa de interface está fechada. O PC, o projetor e o Arduino do SENAC ainda aguardam a verificação presencial. O checkpoint da Landscape permanece em `4b5e24d` no histórico e os ajustes do sketch e README continuam locais. O roteiro de automação desta máquina foi mantido em `Temp/horta-interface` para reprodução.
---

# Progresso · Botanical Sanctuary Living Edition

Base local `aa4fb3a` da branch `horta-equilibrio`. Branch de trabalho `horta-living-edition`. O arquivo local não rastreado `documentacao-visual/21-equilibrio.7z` pertence à árvore original.

## Lote 0 · Baseline

- Documento mestre lido integralmente, com quatro imagens e matriz de referências. A [matriz](documentacao-visual/22-living-edition/referencias.md) registra as seções consultadas e as decisões.
- `npm.cmd test` passou com 43 testes. Roteiro existente repetido cinco vezes em janela 1366 × 768, com 10 ciclos, perfil temporário, rede bloqueada e compositor por software. Resultados em [baseline.jsonl](documentacao-visual/22-living-edition/baseline.jsonl).
- A [prova visual anterior](documentacao-visual/21-equilibrio/INDEX.md) cobre as quatro páginas, estados V5, os acessos por teclado e o LCD. Inclui controles Ctrl+K e Esc, dock contextual com Anterior/Próxima e Vistas, imersivo, três grupos de preferências e pausa exclusiva do Painel.
- O firmware V5 do pacote confirma boia D2/GND, relé D13 ativo em HIGH, I2C no Uno, segurança de 10 s e rearme de 5 s. A conexão física e o circuito de potência ainda precisam de conferência no SENAC.
- As cenas usam [recursos do projeto, CAD CC BY-SA e texturas CC0](renderizacao-santuario/experiencia/ASSETS.md). Nenhum asset das referências externas será usado na interface.

## Lote 1 · Fundação

- `living-edition.css`, `index.html` e `interface-sistema.js` aplicam a moldura, as superfícies sólidas de leitura, a família sans e a fusão curta sem filtros animados.
- `npm.cmd test` passou com 43 testes. A [prova do Electron](documentacao-visual/22-living-edition/fundacao.jsonl) cobriu as sete fases, reconexão, pausa, reprodução contínua, temas, cancelamento de navegação e teclado. Inspeção visual em 1366 × 768, 1440 × 900 e 400 × 810.
- A próxima etapa deve corrigir o encaixe da mangueira e o chicote no Blender, exportar as duas câmeras e integrar o visor da Estação.

## Lote 2 · Cenografia diurna e LCD

- `hardware.py` liga o chicote amarelo ao suporte e reposiciona a união da mangueira com a luva sobre o bocal. A prova isolada do aquário mostra a saída pelo suporte. A bancada mostra a continuação até a eletrônica.
- `paisagem.py`, `renderizar.py` e `manifestos.py` geram as vistas e as projeções calibradas. A Estação usa lente de 48 mm e profundidade de campo do Cycles. Os primeiros ensaios revelaram discos de luz refletidos sobre a planta. A versão exportada elimina o reflexo especular das luzes auxiliares e mantém a iluminação difusa e as bordas do vidro.
- `lcd.js`, `matriz-lcd.js`, `visor-estufa.js` e `interface.js` usam as mesmas linhas V5, bitmap de duas linhas e quatro pontos por câmera. A [prova do Electron](documentacao-visual/22-living-edition/cenografia.jsonl) exibiu 06 s na Estação e 07 s no Santuário e na inspeção, com a tela oculta quando indisponível. A bancada e seis capítulos adicionais também foram percorridos.
- `npm.cmd test` passou com 46 testes. Os novos casos cobrem os limites horários, as duas projeções e as 16 colunas do visor.
- O render final do entardecer e da noite ainda estava em execução neste checkpoint. Enquanto a variante solicitada não está disponível, usa-se o diurno. A etapa seguinte valida as três luzes e finaliza a experiência das duas áreas.

### Luz local

- Exportados seis WebP, cada um de um master 2560 × 1600. Composição e projeção do visor iguais nos três períodos por câmera. `cenarios.js` usa o horário do computador e retorna ao diurno se a variante falhar.
- A prova de interface percorreu as três luzes, a mudança de horário com a Estação aberta e a sequência de navegação cancelada. Fontes Blender e masters em `Documents/Horta-Living-Edition-Autoria`.

## Lote 3 · Experiência

- `index.html` e `living-edition.css` dão à entrada o convite e a ação única. A Estação ganhou escala, controles agrupados e capa maior no imersivo. O miniplayer tem capa de 46 px e permanece acima do dock.
- `estacao.js` reaproveita o player. A cor da capa é calculada no carregamento e armazenada por faixa, com cache limitado. A troca visual mantém uma única camada de saída temporária e respeita movimento reduzido.
- 46 testes passaram. A prova Electron offline importou WAVs próprios para exercitar capa, biblioteca, favoritos, fila, modo imersivo, miniplayer, troca rápida e reprodução contínua. Incluiu 1920 × 1080. A inspeção das capturas levou ao ajuste de contraste da área do imersivo.
- A próxima etapa valida o protótipo de acústica, o bypass, o nível e a linha do tempo.

## Lote 4 · Áudio

- `ambiente-musical.js` guarda um caminho seco permanente e cria a convolução quando a preferência é ativada. A resposta ao impulso estéreo de 720 ms é sintética, local e determinística. O ganho transita em 460 ms. Usa o analisador, o elemento de mídia e a saída já existentes.
- Música e som oferece **Acústica da estufa**, desligada por padrão. A proporção é 14% na Estação e 19% no imersivo. Nas outras áreas ou com bypass, o ramo seco fica em ganho unitário.
- `npm.cmd test` passou com 48 testes. O Electron conferiu play/pause, seek, anterior/próxima, embaralhamento, repetição, volume, mute, miniplayer e dez idas e voltas com a mesma faixa. A posição avançou 8,26 s em 8,22 s de relógio, sem criação de uma segunda fonte durante o percurso.
- A prova A/B usou som próprio. O pico ficou abaixo de −9 dBFS e a diferença de nível RMS foi de −1,37 dB. O downmix mono da variante B ficou a −0,03 dB do próprio RMS estéreo. As amostras e os dados de medição estão em `documentacao-visual/22-living-edition`. A escuta em fones e caixas do SENAC continua pendente.

## Lote 5 · Validação e fechamento

- A entrada na bancada usa fusão de 460 ms, com o poster pronto. A transição contextual cancela a camada anterior quando chega um pedido novo. O imersivo mantém a origem dos dados legível. A folhagem contemplativa já existente foi conservada. O reflexo animado contínuo da água foi retirado. Fluxo ilustrativo e clipes adicionais foram reservados para manter o percurso simples e porque a vazão física segue sem medição.
- 48 testes passaram. A [regressão final](documentacao-visual/22-living-edition/regressao-final.jsonl) cobriu as sete fases, os sete capítulos, os dois visores durante reposição, teclado, movimento reduzido, largura de 400 px, temas e música contínua. O vídeo inclui a entrada na bancada e o LCD.
- Cinco aberturas frias por versão. A Living Edition atingiu mediana de 2,64 s, navegação quente de 327 ms, p95 de 330 ms e pico agregado de 656,6 MiB. A instrumentação observou zero pedidos de WebGL e zero pedidos HTTP ou HTTPS no percurso padrão. [Medições e método](documentacao-visual/22-living-edition/medicoes.md)
- Evidências e referências estão no [índice](documentacao-visual/22-living-edition/INDEX.md). As fontes Blender e os masters completos estão fora do runtime, em `Documents/Horta-Living-Edition-Autoria`.
- A próxima ação é a validação física no SENAC com Arduino, bomba e boia montados, projeção, fones e caixas. A apresentação interativa maior pertence a uma etapa posterior.

## Liquid Glass + Motion · A

Branch `horta-liquid-motion` a partir de `dd1d367`. Documento Liquid Glass + Motion lido e protótipo executado. [Auditoria, referência e cinco ensaios](documentacao-visual/25-liquid-motion/INDEX.md). 48 testes passaram. Próxima ação: reproduzir a composição aprovada e provar a transmissão do dock com e sem blur antes do movimento.

## Liquid Glass + Motion · B

Base do lote `ab0b50c`. `liquid-motion.css` e `index.html` reproduzem hero, ação óptica, dock de 490 × 62 e cabeçalho do estudo. Corrigida a especificidade que mantinha os rótulos inativos escuros. Confirmadas as duas vistas, os três horários e o fallback no Electron. Os ensaios com 12 px e com filtro desligado tiveram mediana rAF de 6,1 ms. Adotado o dock com 11 px, mantendo o material fosco quando a preferência solicitar.

Próxima ação: validar lente móvel, press e popover em vídeo e testar cancelamento e foco antes de propagar.

## Liquid Glass + Motion · C

Base `bde12ce`. A lente segue aria-current com transform e as medidas permanecem constantes. Press, hover e foco foram capturados no Electron. O popover usa âncora nativa com fallback de posição e fechamento discreto. O piloto mediu rAF, tarefas longas, cancelamento e redução de movimento em [movimento.json](documentacao-visual/25-liquid-motion/movimento.json).

Próxima ação: propagar aos comandos do Painel, Estação, Ambiente, miniplayer e inspeção e gravar a navegação completa.

## Liquid Glass + Motion · D

Base `4cf12fe`. O vidro compartilhado chegou aos comandos da Estação, da montagem, do Ambiente e do miniplayer. O Painel mantém suas superfícies de leitura sobre o cenário local. O shell usa o mesmo tratamento de contraste em Claro e Escuro. A navegação troca o conteúdo pela mesma curva de revelação e as inspeções usam fusões entre quadros já decodificados.

A integração expôs colisão entre atividade e miniplayer quando o aviso V5 aparecia. A margem inferior foi verificada novamente em NORMAL, REPOSICAO, REARME_PROTECAO e PROTECAO a 1366 × 768. O menor intervalo medido ficou acima de 13 px. [Geometria do Painel](documentacao-visual/25-liquid-motion/colisao-painel.json). A [prova das vistas](documentacao-visual/25-liquid-motion/v5-cenarios.jsonl) verificou os três horários, as sete fases, desconexão e a largura de 400 px.

Próxima ação: concluir a regressão com música, a gravação longa e os cinco ensaios finais com 20 ciclos.

## Liquid Glass + Motion · E

Base `ddc3114`. As quatro rotas foram comparadas com a Interface Edition, e o Santuário também foi conferido lado a lado com o Estudo Visual 01. As evidências incluem menus, ajustes, inspeção, miniplayer e vídeo contínuo com música de teste. [Índice das evidências](documentacao-visual/25-liquid-motion/INDEX.md).

Os 48 testes passaram antes e depois. A regressão no Electron manteve a mesma faixa em dez trocas, percorreu as sete fases V5 e verificou teclado, movimento reduzido, temas e quatro tamanhos de janela. A medição com aceleração desativada registrou abertura mediana de 2,67 s, p95 quente de 331 ms e pico de 671,8 MiB. A primeira entrada na Estação ficou 81 ms mais lenta e a CPU agregada subiu nas janelas curtas do ensaio. [Resultados e limitações](documentacao-visual/25-liquid-motion/medicoes.md).

Etapa concluída em checkpoint local. A próxima validação é presencial no computador, projetor e Arduino do SENAC.

## Experience Refinement · A

Base `58abe1a`, branch `horta-experience-refinement`. As oito figuras do documento e as referências de Sonoma, Tahoe e Needle foram conferidas. Dois arranjos foram executados no Electron. O relógio e o player ficaram agrupados na margem esquerda para preservar a bancada e a relação entre os dois módulos.

O widget usa a mesma sessão e o mesmo controle de posição da Estação. A prova offline verificou estado vazio, capa, pausa, busca na faixa, retorno por Escape e continuidade da sessão. Foram capturadas as três condições de luz. Próximo lote: reconstruir o Fluxo.

## Experience Refinement · B

O Fluxo reúne três trajetos separados: comando elétrico, telemetria e caminho da água. Os quatro renders de peças são locais. Somente dados atuais realçam o trajeto; sem leitura recente o comando fica indeterminado. O seletor identifica a aba por forma e sublinhado.

O Electron verificou reposição pela COM simulada, dados antigos, desconexão, demonstração e troca por seta. Próximo lote: Configurações e inatividade.

## Experience Refinement · C

Sistema agrupa origem, descrição e diagnóstico. A ajuda de atalhos fica abaixo do grupo. O rodapé mantém a confirmação de redefinição e diferencia suas ações pelo preenchimento. O intervalo de 1 minuto passa pelas validações do renderer e do processo principal. O temporizador existente continua respeitando diálogos e reinicia após fechar o diagnóstico. Próximo lote: corrigir a troca da bancada e da inspeção.

## Experience Refinement · D

A imagem da próxima vista é decodificada antes da troca. A transição deixa de inserir uma segunda cópia do render sobre os controles antigos. A vista, os textos e a navegação são trocados juntos. O mesmo enquadramento serve do primeiro quadro ao repouso. As imagens de cenário e de inspeção não entram em seleção ou arraste. O botão Explorar montagem preserva posição e proporções com contraste reforçado. Próximo lote: regressão, comparativos, vídeo e medições.

## Experience Refinement · E

Base do lote `d9e0552`. A revisão das capturas evitou que o painel de métricas se estendesse junto com o Fluxo aberto. A regressão passou com 48 testes, transições interrompidas, áudio compartilhado, sete fases V5 e inatividade real de 60,05 s. A versão foi comparada com `58abe1a` em software. O p95 quente passou de 331 para 332 ms. O pico de memória da repetição isolada foi de 672,2 MiB. A primeira rodada e seu pico isolado de 841,2 MiB também foram mantidos nas amostras.

[Comparativos, vídeo e resultados](documentacao-visual/26-experience-refinement/INDEX.md). A validação presencial do computador, projetor e Arduino ficou pendente. O checkpoint é local.

## Core Solidification · A

Base Experience Refinement `2979bad`, com retirada local da opção Contemplar incluída neste checkpoint. SENAC Ready remota preservada em `58abe1a` (tag `v1.1.0-senac.2`). Os cinco arquivos .7z locais estão fora do índice. A suíte inicial passou com 48 testes.

O documento pede o Horta_V6_Revisado.ino de SHA-256 9985a51801543f33aa61d12dc02721f1cd926e907b9806f3b8fea393b2a24a61. A cópia localizada em Downloads chama-se Horta_V6.ino, SHA-256 b6cd71d66058be5263a954214f07a390a19a1a46be320291cdd961d2890718d4. Seu contrato Serial é verificável, mas ela rearma imediatamente após nível normal fora da proteção, sem os 2 s normais contínuos descritos no documento. A integração desktop parte apenas do formato confirmado na cópia local e no documento. A revisão correta, a compilação do firmware e qualquer gravação em hardware ficam pendentes. A enumeração Windows local só encontrou COM1, sem evidência de Arduino conectado.

Próxima ação: validar o contrato V6 byte a byte, manter suporte explícito ao V5 da release anterior, conectar o diagnóstico e gerar a candidata de uso no SENAC. A medição da base ocorrerá em worktree separado.

## Core Solidification · B1

O arquivo revisado entregue na retomada confere com o SHA-256 do documento e foi preservado byte a byte em `arduino/Horta_V6_Revisado`. Corrige o rearme, os contadores durante a volta de millis() e o tratamento de LCD ausente. Os campos do protocolo são os mesmos da cópia anterior. Acrescentados parser V6, recuperação de linhas grandes, diagnóstico de transporte, seleção manual e visor pelas linhas reais recebidas. A compatibilidade V5 foi mantida para o portátil anterior e placas já preparadas. A suíte passou com 52 testes. O Electron de desenvolvimento passou as cinco fases, rejeitou linha inválida sem atualizar o estado, mostrou as linhas do LCD e reconectou COM22 → COM23, com transporte simulado.

Ação seguinte: gerar e provar o executável Windows desta referência, confirmar o commit embutido e publicar a candidata `v1.2.0-beta.1`. A compilação AVR corre separadamente. COM1 é a única porta encontrada localmente e a validação física segue pendente.

## Core Solidification · B2

Base publicada `66f4951`. O V6 oficial compilou para Uno com Arduino CLI 1.6.0, arduino:avr 1.8.8 e LiquidCrystal I2C 1.1.2: 9.932 bytes de Flash e 979 bytes de SRAM global. Nenhuma placa foi gravada. A prova do primeiro pacote encontrou erro no Ambiente: um ResizeObserver do Santuário ainda esperava a camada de folhagem removida do Ambiente. Retirado o registro residual. O artefato com esse erro não foi publicado.

Próxima ação: repetir a validação offline do portátil desta revisão, publicar a candidata e iniciar o ensaio prolongado. A auditoria técnica continua após o primeiro marco.

## Core Solidification · C

Primeira candidata publicada em `v1.2.0-beta.1` (`049d79d`), incluindo o portátil verificado a partir da extração, as quatro rotas offline, diagnóstico IPC, commit embutido e enumeração nativa de COM1. A placa física segue pendente. O pacote inicial pesa 181.437.440 bytes e tem SHA-256 da912eec32e1fd96d9b4e44a828786670d3627a7f39bf4a92028232e8bffbdc9.

A auditoria está em `CORE_AUDITORIA.md`. Este lote traz Electron 43.8.13, music-metadata 11.16.1, restrições de diretórios no protocolo e instância única por perfil. Não houve exclusão de material histórico. O ensaio curto com música, V6 fragmentado e fechamento passou. A avaliação comparável faz cinco aberturas por versão antes do ensaio de 60 min.

Próxima ação: validar uma clonagem remota limpa e publicar o próximo portátil após confirmar as provas deste lote. Preservar a série de desempenho e esperar a duração real do ensaio longo antes de fechar o gate técnico.

## Core Solidification · D1

Portátil `v1.2.0-beta.2` publicado a partir de `1f748e7`. Clone remoto limpo em caminho com espaços, npm ci, suíte, build e extração em outro diretório passaram. Hash do sketch oficial também conferiu no clone. O pacote passou pelas quatro rotas offline, diagnóstico, instância única e enumeração nativa. Os novos testes de persistência elevam a suíte de fonte a 54. As duas integrações V5 e V6 passaram com Serial simulada. [Evidências](documentacao-visual/27-core-solidification/INDEX.md).

Ensaio real de 3.600 s em execução no Electron. Log local em AppData\Local\Temp\horta-core\sessao-60min.jsonl e PID em sessao-60min.pid. Não reiniciar a prova se esse processo estiver ativo. Se for preciso executá-la em outro computador, abra Electron com `ferramentas/validar-sessao.cjs`, passando o caminho do JSONL e 3600. O procedimento usa perfil isolado e não toca na porta física.

Próxima ação: recolher a série final e conferir duração, contagens, evolução de CPU e memória e fechamento da porta simulada. A validação física no laboratório segue pendente. A autorização de desligamento foi revogada e o computador fica ligado.

## Core Solidification · D2

A regressão do player confirmou erro de arquivo inválido, troca para a próxima faixa válida, pausa, volume e busca. Validação adicional mediu primeiras entradas por rota e confirmou composição acelerada nesta máquina. O ensaio sem aceleração segue sendo a referência para o SENAC. Nenhuma alteração de runtime após o build da beta.2. Próxima ação é aguardar as 60 amostras e registrar o fechamento. A certificação física permanece pendente.

## Core Solidification · D3

Encerrada a validação de software. O ensaio completou 60 minutos e 60 trocas de rota, aceitou 3.570 de 3.570 pacotes simulados e liberou a porta simulada ao fechar. A música permaneceu ativa e não houve requisições externas. A memória terminou em 514,9 MiB. Os 54 testes passaram no workspace e no clone separado atualizado pelo GitHub. [Resultados e série](documentacao-visual/27-core-solidification/INDEX.md)

O portátil publicado é a candidata `v1.2.0-beta.2`, com runtime `1f748e7`. Os commits posteriores reúnem evidências e testes. A próxima ação é a validação presencial com o Arduino no laboratório, seguindo o [guia SENAC](GUIA_SENAC.md). O marco Beyond Beta permanece aberto. O computador fica ligado conforme a instrução atual.

## Music Experience — lote A
- Branch local: horta-music-experience, a partir de b40c1ed (Core Solidification / beta.3). Suíte inicial: 54 testes aprovados com Node 22.16.
- Baseline em Electron 43.8.13, GPU desativada: três execuções × 20 ciclos, com 0 pedidos externos. Inicialização 2,666–2,753 s e pico das somas de memória 641–681 MiB. Capturas e dados brutos fora do Git, em %LOCALAPPDATA%/Temp/horta-music.
- Reprodução confirmada: V6 atual e sem camada de LCD na rota Ambiente. A foto calibrada e o visor compartilhado agora usam a mesma geometria. O teste no Electron confirmou V6 com linhas íntegras e V5 com reconstrução, além de desconexão e reconexão simuladas.
- Próxima ação: implementar e comparar duas composições da Estação e validar a paleta local.

## Music Experience — lote B
- Duas composições executadas no Electron a 1366×768: uma mesa de escuta com arte e controles lado a lado e uma composição vertical integrada diretamente à estufa. Escolhida a mesa de escuta: mantém a bancada íntegra, encurta o movimento entre capa e transporte e oferece contraste mesmo com cenas claras. A primeira captura detectou um recorte no limite da cena, corrigido antes de selecionar a composição.
- Apple Music e Liquid Glass orientam a hierarquia e a camada de controles; Needle, a escala da arte. Nenhum recurso de terceiros é utilizado em execução. As capas preservam proporções e a leitura cromática usa uma miniatura 24×24, 32 registros e descarte de pedidos obsoletos.
- Próxima ação: completar coleção e fila, testar navegação por teclado e preservar a sessão de áudio.

## Music Experience — lote C
- Álbuns e artistas abrem um índice visual da coleção local, com detalhe em faixas e retorno ao último grupo. Busca com debounce de 120 ms, filtros por teclado, favoritos e recentes mantidos. Metadados e formatos continuam sob o índice autorizado da Core.
- A fila contextual distingue a faixa atual das próximas, permite tocar a seguir, remover, arrastar e mover por Alt + setas. O limite visual anterior de 30 próximas é indicado quando aplicável. Abrir a gaveta ou pesquisar mantém a reprodução.
- Suíte: 54 aprovados. Smoke do Electron: importação local, Estação, biblioteca, fila, retorno ao Ambiente e miniplayer, sem erros de console.
- Próxima ação: finalizar as duas superfícies compactas e conferir os limites do dock, painel e LCD.

## Music Experience — lote D
- Widget musical localizado e adaptativo no Ambiente. Relógio, iluminação, paisagismo e perspectivas preservados. Miniplayer compacto com reprodução direta e expansão horizontal por teclado ou clique, mantendo a âncora e reusando a fila da Estação.
- A verificação em 1366×768 detectou sobreposição do modo expandido com o dock. Foi restaurado o limite da faixa livre; a segunda execução conferiu os retângulos do dock e aviso, o retorno de foco, 12 trocas de rota e um único elemento de áudio. A revisão comparou dia, entardecer, noite e três cores de arte e limitou as tintas claras para proteger o texto auxiliar.
- Próxima ação: concluir a rodada final de evidências, validar a extração e a execução do portátil fora da árvore de desenvolvimento e conferir o log do ensaio de 30 minutos.


## Music Experience — lote E, validação local
- Reteste final do Electron: 12 trocas entre Estação, Santuário, Painel e Ambiente, passagem pela inspeção, busca, filtros, favoritos, remoção, ordem da fila, clique duplo, troca rápida, fim da faixa, duração, seek, volume e repouso. Mover uma faixa para tocar a seguir e acrescentar ao fim são duas ações distintas. Uma faixa movida ou inválida não impede recuperar a reprodução.
- Ambiente automático comprovado em 60,15 s com a mesma instância de áudio. Reabertura do perfil de teste manteve a posição em 60 s e a sessão pausada. V6/V5 simulados testados separadamente, incluindo caracteres e espaços do V6, horários da cena, estados e retomada do LCD.
- Suíte final do código: 54/54. Nas medições com aceleração desativada, três amostras por versão, medianas Core → Music: 2.762 → 2.667 ms até abrir a interface, 328 → 328 ms por troca quente, pico de 809 → 792 MiB, memória retida de 756 → 756 MiB. CPU de 6,3% → 6,5% de um núcleo em repouso e 14,8% → 13,3% em reprodução (amostras curtas); 0 pedidos HTTP.
- A primeira validação do portátil Music passou fora da árvore de desenvolvimento, com PATH sem Node, npm ou Git. Serial nativa enumerou COM1, sem Arduino conectado. O executável definitivo será reconstruído para incluir ambas as operações de fila. Os testes com comunicação física e com o computador do SENAC continuam pendentes.
- Evidências serão centralizadas em %USERPROFILE%/Documents/Horta-Inteligente-Evidencias/Music-Experience. Próxima ação: confirmar o pacote no checkpoint de código final e o término do ensaio de 30 minutos; registrar os dois resultados.


### Fechamento do lote E
- Ensaio contínuo com música e Serial V6 simulada completou 30 min e 30 trocas programadas. Foram aceitos 1.786 de 1.786 pacotes, com zero rejeições, zero pedidos HTTP/HTTPS e liberação da porta ao fechar. O ensaio longo começou antes do ajuste final das duas ações da fila; o Electron e o portátil de 7f2925b foram validados separadamente após esse ajuste.
- Revisão 7f2925b empacotada em Windows x64. Extração e execução com PATH sem as ferramentas de desenvolvimento, navegação offline, reprodução WAV local, fila, demonstração com LCD e enumeração Serial nativa da COM1 interna aprovadas. SHA-256: 5e8f0de80994efc2ab9a2119586a1bc5f7498ab756fbe82c5664078c9eff5ddd.
- Entrega local em %USERPROFILE%/Documents/Horta-Inteligente-Evidencias/Music-Experience/INDEX.md. Inclui cinco comparações, cenas LCD e vídeo contínuo de aproximadamente 24 s. Próxima ação quando autorizada: validação independente com Arduino e no computador do SENAC. Nenhuma etapa posterior foi iniciada.

## Acoustic Experience — lote A
- Branch local horta-acoustic-experience, base Music Experience ee64cda com árvore limpa. A suíte de base passou 54/54 (Node 22.16). Uma cópia destacada da base sustenta as comparações.
- O áudio atual tem um AudioContext e um MediaElementAudioSource para a Estação. Os SFX, o ar da abertura e a resposta de impulso atuais são sintéticos. O ambiente anterior só existe na abertura. A revisão substitui essas fontes, mantém a sessão musical e consome telemetria somente pelo evento de leitura consolidada.
- Próxima ação: concluir a triagem com licenças por gravação, medir a base e preparar a captura da saída real do mixer.

## Acoustic Experience — lote B
- Curadoria com páginas individuais e licenças verificadas. Seleção de Melia Roger (Mata Atlântica, dia e noite), Hear_it_use_it (vento/folhas, CC BY 4.0), samwd (fauna de entardecer), madeira, vidro, água de PDSounds e uma resposta de impulso real. A avaliação técnica usou duração, forma de onda, nível estéreo e potencial de repetição. A audição crítica humana permanece pendente.
- A aquisição usou WAV/OGG aberto quando disponível e o áudio de audição público para Freesound. Os recortes e hashes estão em audio-assets.json. Ferramentas de preparação ficaram fora do repositório e não são dependências do aplicativo.
- Próxima ação: testar o motor dos gestos, da paisagem e das perspectivas no mesmo AudioContext da Music Experience.

## Acoustic Experience — lotes C, D e E
- Foley sem síntese, ligado a ações semânticas, prévia explícita, limite de vozes e invalidação de pedidos antigos. Paisagem estéreo com três leitos transmitidos de arquivos locais, sobreposição na junção, crossfade de oito segundos conforme o horário da cena e detalhes espaçados. Água segue reposição atual e comando ligado, com fade de saída. Mudança de fonte descarta a proteção pendente.
- A acústica usa a mesma sessão musical, filtro, ganho relativo, resposta de impulso gravada e bypass. O Electron confirmou os quatro espaços, inspeção, proteção, reposição, pausa, desconexão e reconexão. No primeiro teste, Ogg e WAV retornavam 404 no protocolo local. A lista explícita do manifesto agora os serve com MIME e Range, sem expor outros arquivos.
- Preferências existentes preservadas. Instalações novas têm 32% de efeitos e 16% de ambiente. A prova real de áudio do Electron e o A/B passaram. A suíte em Node 22.16 passou 60/60.
- Próxima ação: medir desempenho comparável, terminar os ensaios longos e comprovar o portátil e os arquivos de entrega. Os ensaios estão em %LOCALAPPDATA%/Temp/horta-acoustic.

## Acoustic Experience — lote F
- Revisão do áudio gravado no Electron: a demonstração tem pico verdadeiro de −17,9 dBTP. O A/B manteve os picos próximos, −25,4 e −25,3 dBTP, sem normalização do mixer. A sessão de prova comprovou 12 trocas de área sem reiniciar faixa ou perder fila e volume. Um teste separado confirmou pausa em dados V6 antigos, identificação da Demonstração, V5 e retomada após mute mestre.
- Sem aceleração gráfica, a mediana de abertura foi 2.764 → 2.878 ms, p95 de navegação 345 → 357 ms e pico de memória 820 → 847 MiB. A primeira amostra curta sugeriu crescimento do working set nas trocas. O reteste com 60 trocas e ambiência ligada não mostrou crescimento sustentado. Em janelas de 11 s na mesma área, CPU total em música +7,3% e em repouso +9,1%, valores locais.
- Portátil 203ae07 validado com ficheiros locais, música de Donald Betts disponibilizada pela Musopen, LCD de demonstração, módulo Serial nativo e Range restrito ao manifesto. Binário de 191.054.848 bytes (+4,7% sobre a Music Experience). Software, placa e saída real no SENAC requerem verificação local.
- Próxima ação: anexar as capturas de 3 min por horário, sessão de 10 min e log completo de 30 min. Vídeo e biblioteca já estão na pasta Acoustic-Experience em Documents/Horta-Inteligente-Evidencias.

### Lote F — revisão de memória sob troca de horários
- A alternância acelerada de rotas e horários revelou crescimento do working set e acúmulo de nós/listeners associados à recriação dos leitores. Cada horário agora reaproveita seu elemento de áudio e fonte, pausando após o fade. O encerramento remove os três leitores, seus listeners e formatos.
- A suíte subiu para 61 testes aprovados. Foram iniciados o reteste de memória, um novo ensaio de 30 min e o reempacotamento. O ensaio original fica preservado para comparação.
- Próxima ação: comparar o working set e os contadores de DOM com o checkpoint-base e com a ambiência desligada, revalidar o portátil e registrar as medições finais.

## Acoustic Experience — lote G
- O Electron decodificou os 19 recortes de gravações existentes. Biblioteca de escuta individual com licenças, demonstração contínua de 72 s com áudio real do aplicativo, A/B, três atmosferas de 3 min, sessão musical de 10 min e comparativos de perspectiva estão em Documents/Horta-Inteligente-Evidencias/Acoustic-Experience. O vídeo usa telemetria simulada identificada na imagem. Pico verdadeiro de −18,2 dBTP, sem normalização da captura.
- Validação final com Node 22.16: 61/61 testes. Ensaio de 30 min do código 3515480: 1.789 de 1.789 pacotes simulados aceitos, nenhuma rejeição ou solicitação externa, música ativa nas 30 amostras. A captura registra de 684 a 776 MiB de working set agregado a partir do segundo minuto. O teste intensivo também reproduziu crescimento do renderer na Music Experience e com a ambiência desligada. Após reusar os leitores, os listeners ficaram em 193 durante 36 trocas intensivas.
- Sem aceleração gráfica, abertura mediana de 2.738 → 2.677 ms, p95 de troca de área 344 → 333 ms e pico mediano de 824 → 800 MiB. CPU em repouso nas janelas curtas de 6,8% → 13,8% de um núcleo, acima da meta relativa. A validação de desempenho no SENAC segue pendente.
- Portátil x64 de 3515480, 191.056.384 bytes, validado offline fora do repositório, incluindo Serial nativa, streaming local, ambiência e convolução. SHA-256 149b7676569b3715e0ddabaee56c7606397b6f5da0a2788e7760ec012ae74c93. Firmware, parser, transportador Serial e preload permanecem iguais à base.
- Limites: a audição crítica com fones e caixas e a validação com placa física continuam pendentes. O desenho acústico de NFS Payback não foi confirmado por audição. Motor e relé ficaram em silêncio por falta de gravações aprovadas. A água corresponde ao comando de reposição atual.
- Próxima ação: revisão auditiva dos comparativos e validação no computador do SENAC. Checkpoint local, com artefatos fora do Git e sem publicação.

## Acoustic Experience — refinamento de perspectiva e Foley
- A partir de e6508e2, a Estação e o bypass usam o sinal direto. As áreas ambientais usam a mesma faixa em uma caixa localizada, com filtragem em duas etapas e reflexões estéreo gravadas, com transições de 880 ms.
- Montagem: sete recortes de Foley CC0 e o mesmo fecho curto da interface no seletor. Interface: substituídos somente toque, navegação, abertura e fechamento. Ambiência natural e água preservadas byte a byte.
- 62 testes passaram. A captura no Electron confirmou bypass, continuidade da faixa e oito gestos da montagem. Comparativo de 38 s com o áudio interno e pico de −21,3 dBTP em Documents/Horta-Inteligente-Evidencias/Acoustic-Experience/01-Audiovisual/refino-acustico-ab.mp4.
- Próxima ação: avaliação auditiva do comparativo. A semelhança sonora com os jogos e a acústica física da estufa seguem sem confirmação.

## Liquid Glass — Fidelity Pass
- Base 508e913. Refração do fundo por mapa SVG nas lentes do dock e dos botões principais, seleção contínua no dock e nos segmentos, reflexo no ponto de contato e menu ancorado ao botão. O modo com transparência desativada usa acabamento fosco.
- Cinco recortes CC0 de vidro integrados ao barramento de efeitos. O som do dock permanece navegacao.wav na mixagem anterior. A revisão direcionada no Electron verificou a lente em renderização por software, foco e Esc, toggle por teclado, silenciamento, tema Claro, movimento reduzido e continuidade da sessão musical. A escuta comparativa em equipamento físico permanece pendente.

## Station Experience — Listening Gallery, Passe 01
- Base 86cc339. Capa livre e ficha alinhada à régua, transporte em cápsula e ações abaixo, com a bancada em plano aberto. Visualizador permanece no modo imersivo.
- Electron: 1366 × 768 e 1920 × 1080 sem rolagem no palco, capa de 288 e 405 px, estado vazio, play/pause, fila e continuidade da faixa na ida e volta. Comparativo em Documents/Horta-Inteligente-Evidencias/station-experience-passe-01.png.
- Próximo passo após aprovação: Passe 02, materialidade da capa e iluminação localizada.

## Station Experience — Revisão 03, Passe 01 · Visual Unity
- Base `76b7686`. A Estação mantém o enquadramento da estufa. O transporte usa a refração do Liquid Glass, e Biblioteca e Fila compartilham uma gaveta com listas ilustradas, busca, filtros e navegação por teclado. O detalhe de álbum conserva a busca e a rolagem ao voltar.
- Electron com biblioteca de teste e Serial simulado em 1366 × 768, 1920 × 1080 e janela estreita. Verificados reprodução, pausa, favoritos, busca, álbum, ações de fila, reordenação por teclado, continuidade e movimento reduzido. Os 62 testes passaram. Capturas fora do Git em `Documents/Horta-Inteligente-Evidencias/Station-Experience-Rev03`.
- Próxima ação: aguardar a avaliação do Passe 01. Os demais passes dependem de autorização.

## Dock Experience
- Base `948e76c`. Dock Padrão de 588 × 74 px, com magnificação por proximidade, lente sincronizada, menus contextuais, prévias e ocultação opcional. Os quatro ajustes ficam no armazenamento local da interface.
- Electron em 1366 × 768 e 1920 × 1080 com Arduino simulado. Conferidos cancelamento do clique, menus e foco, atalhos para diagnóstico e biblioteca, reprodução contínua, ocultação e movimento reduzido. Os 62 testes passaram.
- Próxima ação: aguardar avaliação do comparativo e do vídeo em `Documents/Horta-Inteligente-Evidencias`.

## Dock Experience — Precision Pass
- Base `224cefa`. Cápsula estável de 588 × 74 px. Medidos até 8% de ampliação no item central e 2,5% no vizinho. Uma única superfície de vidro muda de posição e tamanho em 115 ms. A Estação usa o progresso do player, e o Painel adapta a prévia à disponibilidade de telemetria.
- Revisão no Electron em 1366 × 768 e 1920 × 1080, com música local de teste e Arduino simulado. Conferidos ponteiro, teclado, foco, reprodução, conexão e movimento reduzido. Os 62 testes passaram. Captura local em `Documents/Horta-Inteligente-Evidencias/dock-precision-pass.png`.
- Próxima ação: aguardar avaliação do refinamento.

## Dock Experience — Motion & Identity
- Base `409944c`. Ícones nas abas inativas e nome na lente ativa. O dock continua centrado enquanto as abas mudam de largura. Magnetismo medido de 14% no item central e 4,9% no vizinho no modo Intensa.
- Legendas e prévias compartilham o vidro, com transição de geometria de 285 ms. Revisão no Electron com música local e Arduino simulado, incluindo trocas rápidas, teclado, menus e movimento reduzido. Os 62 testes passaram.
- Próxima ação: aguardar avaliação do movimento. Vídeo local em `Documents/Horta-Inteligente-Evidencias/dock-motion-identity.mp4`.

## Notification & Lock Screen Experience — Revisão 02
- Passe 01. Eventos nascem das leituras validadas pelo Painel e são gravados no serviço atômico de configurações. O histórico distingue leitura e dispensa, retém até 300 registros por 30 dias e identifica a demonstração. Os 65 testes passaram.
- Passe 02. Banner único com gota, queda, expansão, overshoot e saída reversa. O som usa gravações licenciadas da biblioteca existente, com ganho próprio e respeito ao Não Perturbe. A gravação no Electron mostrou a sequência com telemetria de demonstração e dois banners próximos.
- Passe 03. Data, relógio, player e central no mesmo eixo. Contagem, pilha e lista compartilham o histórico. Conferidos no Electron em 1440 × 810, 1366 × 768 e 820 × 590, com teclado, dispensa por arraste, Não Perturbe, continuidade musical e reabertura sem replay. Os 65 testes passaram. Arduino físico permanece pendente.
- Próxima ação: avaliar as capturas e o vídeo em `Documents/Horta-Inteligente-Evidencias`.

## Lock Screen — Crystal Fidelity Pass
- Base `561511c`. A largura útil permanece fixa ao entrar e sair do Ambiente. Player e central cresceram de 520 para 608 px em desktop. O relógio refrata o próprio cenário pelos algarismos, com recorte de folha limitado a pequenas interseções. O banner usa 850 ms na entrada e 310 ms no recolhimento.
- Electron em 1440 × 810, 1366 × 768 e 820 × 590, com música local e Arduino simulado. Conferidos eixo, rolagem interna, indicador e tempos do player, pilha, lista e expansão da gota. Os 65 testes passaram.
- Próxima ação: avaliar as capturas e o vídeo `lock-screen-crystal-pass` em `Documents/Horta-Inteligente-Evidencias`. A captura nova mencionada não estava disponível. O acabamento usou o recorte da Revisão 02 e a referência oficial do iOS 26.

## Ambiente — Refinamento óptico e notificações
- Base `77c7b7c`. Relógio com pigmento e bisel mais suaves. Lista permanente em ordem cronológica inversa, com rolagem interna, máscara inferior e limpeza escalonada. O banner cresceu para 444 px em desktop e evolui de 7 px de desfoque até o foco em 1120 ms.
- Revisão no Electron com simulação e reprodução local. Conferidos rolagem, inserções consecutivas, dispensa, leitura por teclado, limpeza e movimento reduzido. Os 65 testes passaram. Próxima ação: aguardar avaliação.

## Ambiente — Adaptive Lock Screen
- Base `334f7db`. Relógio branco sólido com as proporções existentes. Depois de 10 s sem interação, o dock recolhe em 980 ms, o gradiente inferior se dissolve em 1160 ms e o cursor some. Mouse e teclado restauram o estado interativo.
- Revisão no Electron com música local e notificações simuladas. Confirmados os widgets na mesma posição, a proteção durante o uso dos controles e a chegada de notificações sem sair da contemplação. Os 65 testes passaram. Próxima ação: aguardar avaliação.

### Centralização na contemplação
- Base `58639cf`. A espera caiu para 5 s. O recolhimento do dock libera a margem inferior e o relógio desliza para o centro, com espaço para o player e a lista rolável. Em telas baixas, o espaço dos controles tem prioridade.
- Conferido no Electron em 1440 × 810 e 820 × 590, com e sem notificações. Os 65 testes passaram.

### Descida sutil do Ambiente
- Base `8a2fcff`. Ao recolher o dock, a composição desce de forma proporcional à altura da janela e se acomoda acima do centro visual. A espera permanece em 5 s e a lista conserva a rolagem interna.

### Ambient Acoustic Transition
- Base `060ec7b`. O dock e o efeito musical compartilham o disparo após 10 s. O Ambiente interativo usa sinal direto. Na contemplação, a rampa de 2,5 s combina cortes de 470 Hz e 7,55 kHz, presença nos médios, estéreo estreito e reflexões da estufa.
- Calibração por espectro e largura estéreo do vídeo de referência. O Electron confirmou a continuidade da faixa e o retorno ao sinal direto ao inverter a transição. Os 66 testes passaram.
- Refinamento sobre `84a7511`. Curva de 2,8 s com começo e acomodação graduais, preservando o ajuste do efeito em repouso. A renderização no Electron confirmou o retorno ao sinal direto após uma inversão antecipada. Os 66 testes passaram.

## Crystal Dynamics — Revisão 02

1. Elastic Dock. Base `4b6e2f7`. No Electron, a ampliação Suave foi de 13% no centro e 2,58% nos vizinhos. A cápsula e o centro dos ícones mantiveram suas coordenadas. Próximo capítulo: Crystal Labels.
2. Crystal Labels. Cápsula fina com seta incorporada à silhueta. Conferidos o alinhamento, o foco e a coexistência com as prévias em 1440 × 810 e 540 × 570. Próximo capítulo: Notification Indicator.
3. Notification Indicator. Bolinha original de 4 px do Ambiente ligada às notificações não lidas, com reação única à chegada. Conferidos pulso, visibilidade com outra área selecionada e desaparecimento ao abrir o registro. Próximo capítulo: Crystal Player.
4. Crystal Player. Uma capa e uma superfície interpolam entre os dois layouts. O encaixe usa a área livre da janela e persiste no canto escolhido. No Electron, foram conferidos alternância rápida, troca de faixa durante a expansão, navegação, volume, posição, favoritos, fila, arraste e redimensionamento em 1440 × 810 e 540 × 570. Os 66 testes passaram. Revisão 02 concluída, aguardando avaliação.

## Crystal Player 2.0

1. Art Direction. Base `979b200`. Conferidos no Electron o vão de 24 px, a base comum, a altura de 74 px, a capa de 54 px no compacto e de 282 px no expandido. A face e a sombra usam os valores do dock. Próximo passe: Fluid Motion.
2. Fluid Motion. Expansão em 520 ms, recolhimento em 405 ms e cobertura com raio interpolado. O Electron confirmou a base fixa e reversões sem salto na superfície ou na capa, inclusive com uma troca de faixa no movimento. Próximo passe: Interaction & Stability.
3. Interaction & Stability. Encaixe na mesma linha do dock, com margem externa de 24 px, redução para capa e play/pause e ocultação quando não há espaço livre. No Electron, conferidos 1440 × 810, 1366 × 768, 720 × 630 e 540 × 570, além de arraste, fila, favoritos, volume, busca na faixa e preservação da pausa e da posição ao navegar. Os 66 testes passaram. Crystal Player 2.0 concluído, aguardando avaliação visual.
- Refinamento do Crystal Player 2.0. Encaixe fixo à direita do dock, hover sem seta e controles secundários agrupados abaixo do transporte. O Electron confirmou a mesma base, vão de 24 px e reversões sem salto durante o movimento. Em 720 × 630 o compacto reduz, em 540 × 570 ele é recolhido. Volume, fila, favoritos e posição musical validados. Os 66 testes passaram.
- Ajuste pontual. Player ancorado a 24 px da borda direita na mesma altura do dock. Expansão e recolhimento com curvas contínuas de 580 e 480 ms. No Electron, conferidos encaixe, reversão sem salto, modo reduzido e continuidade musical. Os 66 testes passaram.

## Stability & Polish

**Lote 01 concluído** no checkpoint `611ba61`.

- 01 corrigido. Fade superior apenas durante a rolagem, com primeiro cartão legível no início e Limpar fora da máscara.
- 02 corrigido. Biblioteca abre no mesmo eixo e conserva aba funcional, filtro e rolagem ao reabrir. 03 corrigido. Seleção e ações da coleção ganharam SFX, além dos sons de abrir e fechar já existentes.
- 04 corrigido. Prévia de efeitos retirada. 05 corrigido. Ponto verde retirado do rodapé de Configurações.
- 06 corrigido. Um efeito por limpeza. 07 corrigido. Chegada usa gravações existentes com licença CC0. 08 corrigido. Ganhos direcionados aos efeitos mais discretos da montagem.
- 09 corrigido. Assentamento da gota mais amortecido. 10 corrigido. Acrílico mais leve no banner. 11 corrigido. Foco inicial de 3,4 px a zero.
- 12 corrigido. O Painel é ativado antes de sair da camada Ambiente. 13 corrigido. Ícone, texto, colunas, divisória e origem do preview foram alinhados.
- Electron com dados simulados. Capturas da lista rolada, biblioteca, banner e preview. Reabertura rápida, rolagem preservada, rota direta e áudio Web Audio conferidos. Amostras isoladas abaixo de −4,9 dBFS com ganho do efeito. Os 66 testes passaram.

**Lote 02 concluído.** Próxima ação depende da avaliação do usuário.

- 14 corrigido. Clicar novamente em Ambiente mantém a rota. 15 corrigido. Só Ambiente exibe a bolinha, com leitura e dispensa preservadas ao navegar.
- 16 corrigido. Ganho medido de 20% no ícone e 3,9–4% nos vizinhos, com a geometria do dock e as áreas de clique estáveis. 17 corrigido. Margem de 12 px abaixo das legendas em 1440 × 810 e 540 × 570, com o Crystal Player alinhado ao dock. 18 corrigido. Legendas em cristal com texto de 12,48 px, seta integrada e previews mantidos.
- 19 corrigido. Configurações de 15 e 30 s persistidas. 20 corrigido. Entrada contemplativa em 15,03 s desde o fechamento das Configurações no teste, com filtro de 7,55 kHz aplicado ao perfil musical de imediato e recuperação do áudio direto ao interagir.
- Electron com dados simulados e 66 testes aprovados. Evidências dos dois lotes em `Horta-Inteligente-Evidencias/Stability-Polish`, fora do repositório. A avaliação do áudio foi feita no Web Audio e por medição de picos.

## Acoustic Experience II — Spatial Continuity

- Santuário: envio de 23% para a resposta estéreo de um apartamento vazio, com janela de 1,25 s e pré-atraso de 12 ms. Painel: envio de 13% para a resposta de uma câmara, com 0,78 s e pré-atraso de 8 ms. Montagem: envio de 41% para a resposta de uma igreja pequena, com 2,85 s e pré-atraso de 24 ms. São aproximações de espaços, com edição, fontes e licenças CC0 registradas em `audio-assets.json`.
- Rampas via AudioContext e caudas preservadas pelo retorno contínuo de cada sala. Painel ↔ Santuário em 480 ms. Estação em 580 ms na entrada e 650 ms na saída. Montagem em 920 ms na entrada e 780 ms na saída. Estação e Ambiente interativo em sinal direto; perfil contemplativo de celular e rampa de 2,8 s preservados.
- Electron offline com Serial simulada confirmou navegação rápida na mesma faixa, sem pausa, reinício ou mudança de posição forçada. Renderização do grafo Web Audio com voz, baixo/bateria e instrumental teve pico máximo de cerca de −1,4 dBFS. Foi possível entregar as três amostras de 22 s em `Horta-Inteligente-Evidencias/Acoustic-Experience-II`. Audição subjetiva e medição no PC do SENAC ficam pendentes. Nenhum pacote Windows foi gerado nesta etapa.
- Revisão solicitada após `1c35fbf`. Painel, Santuário, Estação e Ambiente retornaram à acústica anterior. Permanecem as rampas suaves, as caudas naturais e o reverb longo da Montagem, com envio de 41% para a resposta de 2,85 s.

## Origin — Light & Matter

- Produção independente na branch local `eden-origin-light-matter`. Fontes e créditos em `producao/origin`. Arquivos de avaliação e cena editável em `../Eden-Origin`.
- Living Leaf vetorizada em três formas, com sobreposição de máscaras de 99,51% frente à referência. Cena com câmera ortográfica fixa, cristal físico no Cycles e três fontes de área. Animatic em 960 × 540 e master em 1920 × 1080, com 108 quadros a 30 fps, 48 samples e denoise. ÉDEN composto em 2D em Manrope Regular.
- Revisão Nature Logo. Assinatura oficial aprovada: **Nature Logo**, de BreakzStudios, com o MP3 fornecido pelo usuário. Tomada original preservada. A revisão usa 190 quadros alinhados a 279936 amostras de áudio a 44,1 kHz, com 6,347755 s. O contraste e a escala da marca aumentaram. O destaque da Living Leaf coincide com o acento perto de 3,30 s e a leitura do nome se completa perto de 3,74 s.
- Arquivos da revisão em `../Eden-Origin/Nature-Logo`. Próxima ação: aguardar avaliação do vídeo antes de tratar integração.
- Produção final para aprovação em `../Eden-Origin/Nature-Logo-Wordmark`. O SVG oficial define o wordmark marfim, e a câmera ortográfica recua de 108% a 100% até o quadro 113. O áudio Nature Logo é copiado do master anterior. A aprovação da integração permanece em aberto.

## Origin — Refraction

- Revisão independente em `../Eden-Origin/Refraction`, preservando as malhas, o wordmark e a trilha aprovados. Câmera de 85 mm faz a passagem contínua de 167% no macro a 73% durante o recuo e 34% no enquadramento frontal. No repouso a câmera fica estática, com variação suave dos reflexos.
- Apple TV e bastidores orientaram os painéis de luz. Os quadros de desenvolvimento, filme e animatic do Studio Gobo informaram a progressão do macro à marca. Os clipes e testes publicados pela Found Studio orientaram transparência, refração e leitura de espessura. O corte do diretor de The Corner no Vimeo não disponibilizou o vídeo.
- Prévia em 960 × 540 com Nature Logo copiado do master anterior. Próxima ação: aguardar avaliação para autorizar um render maior. Abertura ainda independente do aplicativo.

## Origin — Native Edition

- Abertura do aplicativo com Living Leaf, wordmark Éden e Nature Logo, de BreakzStudios, a partir do MP3 original fornecido pelo usuário. Os arquivos e checkpoints da produção em Blender foram preservados.
- O Santuário é preparado em segundo plano. A entrada automática requer telemetria válida. A ação manual fica disponível após o carregamento essencial e preserva a busca Serial. A música opcional da Estação começa depois da abertura.
- A especificação disponível foi o pedido da Native Edition. O documento 02 não foi localizado. Validação no Electron com Arduino V6 simulado e com ausência de placa seguida de reconexão simulada. A placa física não estava disponível.

## Origin — Arrival Polish

- Revelação escalonada das três formas, máscara suave no wordmark e chegada em camadas ao Santuário. A busca confirma conexão somente após telemetria válida.
- O crossfade usa a faixa já selecionada na sessão da Estação e entra pelo perfil acústico do Santuário, respeitando o volume e o silêncio configurados.
- Demonstrações com áudio em `../Eden-Origin/Arrival-Polish`. Entrada automática com V6 simulado e entrada manual sem placa, seguida de reconexão simulada. Faixa de teste usada apenas nos vídeos.

## Origin — Through Nature

- A Living Leaf ganha preenchimento por máscaras animadas nos três paths originais. A mesma geometria recorta o cenário na entrada automática e manual a partir da espera. Só a máscara cresce, com escala final calculada para a janela.
- O fim de Nature Logo inicia uma única vez a faixa restaurada pela Estação, com fade de 600 ms e o perfil acústico do Santuário. O clique e a telemetria autorizam a navegação independentemente.
- 70 testes aprovados. Electron com V6 simulado e com ausência de placa. A segunda gravação confirmou pelo menos cinco segundos de música durante a espera e continuidade da posição após o clique. Vídeos com áudio em `../Eden-Origin/Through-Nature`. Validação com Arduino físico pendente.

## Origin — Quiet Prestige

- Alternativa em branch local a partir de `7f1f25f`. Semente, dois eixos, contornos reparametrizados, uma máscara oblíqua de preenchimento e redução para a assinatura. A chegada revela o Santuário por uma abertura circular. O clique antecipado fica registrado até o fim da introdução. O áudio da Estação continua independente da entrada.
- Consultei os quatro trechos de Refreshed no filme do Studio Dumbar e os quadros oficiais de 0–8 s e 83–89 s de Introducing GPT-5. O player contínuo do segundo filme não ficou disponível.
- 70 testes passaram. No Electron, o símbolo final ocupou 28% da altura com centro em 43% e coincidiu com a silhueta original na sobreposição. Validei a espera com música, a entrada antecipada e a dissolução de 500 ms com movimento reduzido, em 390 px, no mudo e sem faixa. As duas gravações estão em `../Eden-Origin/Quiet-Prestige`, com V6 simulado quando conectado. Hardware físico pendente.

## Origin — Abertura tipográfica

- Revisão isolada após `173e3ba`. Preto por 180 ms, subida de “Apresentando” por 700 ms, pausa de 530 ms, fade de 320 ms e entrada da marca por 630 ms a partir de 1,79 s. A abertura libera a próxima etapa em 2,92 s, conforme disponibilidade da cena e da fonte.
- SFX exclusivo da subida em `recursos/origin/entrada-texto.wav`, uma edição de `recursos/acustica/vidro-ligar.wav`. A origem registrada em `audio-assets.json` é a gravação CC0 de CJspellsfish, Freesound 668383. Consultei o quadro oficial de 0:06. O áudio do vídeo de referência não ficou disponível.
- Prévia com áudio, gravada no Electron com V6 simulado, em `../Eden-Origin/Abertura-Tipografica/Origin-Abertura-Tipografica.mp4`. O fluxo de chegada e a busca do Arduino continuam a partir da nova abertura.

### Boas-vindas

- “Olá” e “seja bem-vindo ao” sobem e desaparecem em sequência antes da marca Éden. A chegada pode começar após 6,42 s. O SFX saiu da abertura.
- A faixa selecionada da Estação começa durante a abertura, inicialmente com passa-baixas a 420 Hz. A frequência de corte sobe até o limite audível do grafo, e o ganho converge ao volume configurado. A chegada mantém a faixa na mesma sessão.

## Origin — Seamless Arrival

- Base visual aprovada em `3d9144d`, na branch `eden-origin-opening-type`. A abertura restaurada usa a ambientação do Santuário durante a marca. A janela abre enquanto as configurações e o índice musical são restaurados. A busca Serial e a decodificação do cenário acontecem durante a Origin.
- A entrada automática em modo Arduino exige telemetria V6 recebida nos últimos 3 segundos. A entrada manual mantém a busca ativa. As duas usam a transição existente. A faixa selecionada, quando habilitada, começa ao fim da introdução com fade de aproximadamente 650 ms e pode tocar durante a espera.
- `npm.cmd test`: 72 testes passaram. No Electron com Serial simulado, confirmei V6 presente desde a abertura, V6 chegando durante a abertura e entrada manual com V6 posterior. No último caso, o tempo da faixa avançou antes do clique e continuou após a entrada e a conexão.
- Próxima ação: validar com a placa V6, inclusive reconexão em outra USB e recuperação após fechar o Monitor Serial. Nenhum pacote Windows gerado nesta etapa.

## Éden — Origin Final Polish

- Base `f85332f`. A Living Leaf do cabeçalho perdeu a superfície verde. O ícone Windows mantém a folha branca sobre preto. A faixa restaurada inicia ao fim da introdução com curva contínua de 1,8 s. A Estação fica fora da abertura automática do Ambiente por inatividade.
- A Origin prepara o cenário, fontes, sessão e efeitos já carregados pelo motor de áudio. O dock e o Crystal Player passam pelo layout e pelas animações reais entre frames, com aquecimento opcional limitado à janela da introdução. Se um recurso essencial atrasar, a mensagem de preparo permanece até liberar a sequência.
- Comparação no Electron com composição por software, em uma rodada de 20 frames por interação: o pior intervalo inicial do dock passou de 60,6 para 42,4 ms. Intervalos acima de 25 ms na mesma janela passaram de 3 para 5. O Crystal Player ficou em 30,3 ms no primeiro uso. O computador do SENAC ainda precisa ser medido.
- `npm.cmd test`: 73 testes aprovados. Firmware e transporte Serial preservados. A validação elétrica e USB permanece pendente no Arduino físico.

## Éden — Anatomy

- Branch `eden-anatomy`, base `3e468f9`. Visão geral, nove peças, miniaturas de ângulos, zoom ancorado, navegação local com a mola do dock e roteiro manual de 12 etapas. A bancada usa renders existentes e áreas vetoriais. Mangueira e jiboia usam enquadramentos de renders da montagem e do aquário.
- Flow didático funciona offline e segue cinco etapas. O Flow ao vivo usa telemetria V6 atual, distingue estados de espera, pausa e proteção e remove trajetos ativos ao desconectar. SFX originais da Montagem receberam aproximadamente +3 dB.
- Validação em Electron com composição por software. Conferi seleção, ângulos, zoom, roteiro e Flow em 1366 × 768, layout estreito e os estados V6 simulados de reposição, proteção e desconexão. Capturas e vídeo com a saída de áudio do app em `../Eden-Anatomy`. Arduino físico e desempenho no computador da apresentação permanecem pendentes.

## Éden — Anatomy Inspection, etapas 01–03

- Base local `e63e9a3`, branch `eden-anatomy-inspection`. A bancada e as duas vistas da boia foram fotografadas novamente no Blender a partir da cena aprovada. O script está em `renderizacao-santuario/experiencia/inspection.py`. A aplicação lê três WebPs locais. A posição dos pontos interativos e do LCD foi recalibrada para a nova câmera.
- A composição ocupa o palco inteiro. A travessia entre Santuário e bancada mantém a origem até o destino estar pronto. A aproximação da boia usa a própria região selecionada e a HUD chega depois. O dock tem rótulos contextuais, e as perspectivas da bancada e da boia ficam num seletor lateral. O Flow e o roteiro anterior continuam disponíveis.
- Consultei a galeria e quadros do trailer de The Room, as capturas Gear e Game Menu e os clipes de AmirSalar Solimani. O reel de Emilio Serrano Garcia estava identificado no portfólio, mas a reprodução não ficou disponível. [The Room](https://store.steampowered.com/app/288160/The_Room/) · [Clipes de Hogwarts Legacy](https://amirsalarsoley.artstation.com/projects/dy4AEX) · [Reel](https://milio_serrano.artstation.com/projects/Ge6kPB)
- Electron com composição por software e resolução de 1366 × 768. Validei o percurso, hover de Arduino, LCD e boia, duas vistas, zoom, retorno rápido, tela estreita, movimento reduzido e continuidade com faixa de ensaio e V6 simulado. Vídeo com a saída de áudio do aplicativo e três capturas em `../Eden-Anatomy-Inspection`. Próxima ação é avaliar a prova com o usuário. Validação física pendente.

## Éden — Restauração da Montagem

- Branch `eden-montagem-restaurada`. A Montagem voltou ao código, recursos e comportamento do checkpoint `3e468f9`. Anatomy e Anatomy Inspection seguem preservadas em `b4dae4c` e `aa5e01c`. As alterações posteriores do acrílico da Estação e do cabeçalho principal foram mantidas.
- Suíte executada com 73 testes aprovados. Validação física do Arduino fica pendente.

## Éden — Refinamento final da Montagem

- Textos dos sete componentes revisados para leitura em sala. Marcadores circulares, menus e estrutura da Montagem original preservados. Tooltips usam o material Liquid Glass, e a entrada e a saída do Santuário usam dissolução de 440 ms quando o movimento está habilitado.
- Os SFX da Montagem mantêm os arquivos originais e recebem aproximadamente +3 dB na saída de efeitos com o limitador existente. Firmware e transporte Serial preservados.

## Éden — Consistência da Montagem

- Base `b8f0299`. Comparação no Electron com Santuário e Estação em 1366 × 768, seguida de revisão de tipografia, contraste do cenário, controles Liquid Glass e dos textos dos sete componentes. Capturas em `../Eden-Montagem-Comparativo`.
- Os 73 testes passaram. No Electron, o roteiro sem Arduino percorreu as sete peças, menus, zoom, foco, ocultação da interface, retorno ao Santuário e dock da Montagem a 400 px. A faixa de teste permaneceu em reprodução. Validação física fora deste refinamento visual.

## Éden — Final Release 1.2.0

- Branch `eden-final-release` a partir de `3bdeb74`. O V6 oficial mantém o hash de [PROTOCOLO.md](arduino/PROTOCOLO.md). Compilação para Uno com AVR 1.8.8 e LiquidCrystal I2C 1.1.2 aprovada com 9.932 bytes de flash e 979 bytes de SRAM global. A máquina só enumerou a COM1 interna. Nenhuma placa foi gravada.
- Foram ajustados a prioridade da mesma placa em uma nova COM, o fechamento sem resposta do renderer, a marca no LCD virtual e a recuperação da extração portátil incompleta. O instalador portátil mantém seu formato e separa os materiais históricos do pacote.
- A faixa preta no retorno da Montagem foi corrigida em `f1799ec`. O fundo do cabeçalho e a bancada compartilham o mesmo fade de 480 ms. Os títulos e controles têm entradas e saídas em momentos distintos. Em 42 quadros amostrados no Electron, a diferença de opacidade entre o fundo do cabeçalho e a bancada ficou abaixo de 0,023.
- **Simulação e regressão.** `npm.cmd test` passou com 75 testes. O Electron validou V6 antes, durante e depois da abertura, recuperação após silêncio e troca de COM, rejeição de linha inválida, descarte de dados antigos, as áreas principais, música contínua e fechamento da porta simulada. `npm audit --omit=dev` retornou zero vulnerabilidades reportadas nas dependências de produção.
- **Pacote Windows.** Clone independente com `npm.cmd ci`, testes e build do commit `f1799ec`. O portátil de 159,8 MiB abriu de uma pasta com espaços e acento, reextraiu um módulo SerialPort ausente e encerrou a janela. No runtime extraído, os renders, a faixa de teste e o SFX local responderam com a rede bloqueada. A [release v1.2.0](https://github.com/Azikrs/Horta-Inteligente/releases/tag/v1.2.0) foi publicada. O arquivo local `Éden.exe` aparece como `Eden.exe` no download do GitHub, com SHA-256 `b7cc4576cd9f11102605e444d021156f6f6f8ffa51f349a1a5f07840009fd25e` confirmado pelo serviço.
- **Desempenho observado.** Em 1366 × 768 com composição por software, a rodada comparável levou cerca de 6,2 s para a chegada automática antes e depois. O quadro inicial mais longo do dock passou de 42,4 para 30,3 ms nessa rodada. O pico de memória passou de 723 para 718 MiB no percurso curto. O carregamento inicial deixou de buscar um render oculto de 82.930 bytes. São amostras desta máquina, sem conclusão sobre a fluidez do computador do SENAC.
- **Validação física pendente.** A próxima ação é testar com o Arduino e o projetor no SENAC, conforme o [guia](GUIA_SENAC.md). Conferir a COM ao conectar, a telemetria V6, a reconexão em outra USB e os estados da boia, do relé e do LCD.
