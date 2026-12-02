# Core Solidification

## Responsabilidades

| Área | Responsabilidade e ciclo de vida |
| --- | --- |
| `aplicativo.js` | Possui a janela, os serviços, o protocolo local e os handlers IPC. Fecha os serviços ao sair e arbitra uma instância por perfil. |
| `precarregamento.js` | Expõe chamadas específicas e devolve funções para remover listeners. A janela tem sandbox, isolamento de contexto e Node desativado. |
| `serial-arduino.js`, `parser-v6.js`, `telemetria-v5.js` | Abrem uma porta por vez. Delimitam e validam a linha antes de enviar dados. Separam estado USB, atualidade e a fase física. O contrato V5 é mantido explicitamente para o parque existente. |
| `fonte-serial.js`, `principal.js` | Entregam eventos ao renderer, descartam gerações antigas e recebem estado sem depender da demonstração. O Painel e as outras rotas derivam do mesmo evento normalizado. |
| `configuracoes-aplicativo.js`, `configuracoes.js` | Validam versão e preferências. O processo principal grava com arquivo temporário e rename. A recuperação preserva o arquivo corrompido quando o SO permite. |
| `biblioteca-musical.js`, `estacao.js`, `sons.js` | Indexação local serializada. As capas e faixas são resolvidas por ID, com verificação de caminho real abaixo da pasta autorizada. Estação, miniplayer e Ambiente partilham um elemento de mídia. |
| `interface-sistema.js`, `santuario-3d/experiencia`, `recursos` | Navegação, foco, temas e temporizadores no renderer. O caminho padrão usa renders locais, com cache de vistas limitado. O LCD exibe as linhas recebidas. |
| `forge.config.js`, `ferramentas/portatil` | Forge empacota Electron e dependências de produção. O módulo SerialPort usa Node-API e fica fora do ASAR. O inicializador extrai por versão no perfil do Windows. |

## Achados e correções

| Prioridade | Evidência e causa | Correção e prova |
| --- | --- | --- |
| P0 | O SENAC observou COM aberta sem atualização. Um pacote `HORTA_V6` é recusado pelo parser V5 anterior, independentemente de o transporte ter entregado bytes. A causa da ocorrência física ainda precisa ser verificada no laboratório. | Parser V6, reconstrução de fragmentos, medição separada de bytes/linhas/pacotes e diagnóstico da rejeição. Testes de todas as fases, divisão em cada byte de um pacote, linhas longas, espaços do LCD, duplicatas, recuperação e troca de COM. |
| P1 | Abrir Ambiente disparava uma exceção do `ResizeObserver` no portátil. A folha já havia sido retirada do Ambiente e continuava observada pelo Santuário. | Retirado o registro residual do Ambiente. Reteste no mesmo executável, com rede bloqueada. |
| P1 | Duas instâncias no mesmo perfil podiam disputar a porta e salvar preferências diferentes. Uma troca manual pendente podia reabrir a COM após um pedido de encerramento. | Trava de instância Electron e invalidação das trocas pendentes. Teste de fechamento e troca manual concorrente. |
| P1 | O Electron 43.4.1 incluído no portátil e o leitor de metadados 11.15.0 estavam em faixas sinalizadas pelo registro npm. | Atualizações direcionadas para Electron 43.8.13 e music-metadata 11.16.1. Atualizações de transitivas compatíveis. Instalação pelo lockfile, regressão de música e novo portátil. |
| P2 | O protocolo local aceitava extensões públicas em diretórios sem relação com a interface. | Restrição dos diretórios internos a recursos e módulos do Santuário, mantendo a validação de remetente IPC e as permissões recusadas. A CSP bloqueia frames e workers. |
| P3 | O mesmo redimensionamento calculava o visor duas vezes e repetia a escrita da mesma matriz. | Uma passagem por redimensionamento e escrita do transform apenas quando muda. A calibração dos visores permanece a mesma. |

O serviço do Electron aceita somente o remetente da janela principal. Argumentos com efeitos são validados e o renderer recebe apenas o contexto necessário. A seleção manual no Windows aceita a forma `COMn`. O aplicativo filtra controles da última linha bruta e mostra o texto com `textContent`. A telemetria fica em memória. A janela não concede permissões, não abre pop-ups de navegação e não expõe comandos de atuação. [Checklist Electron](https://www.electronjs.org/docs/latest/tutorial/security) · [IPC Electron](https://www.electronjs.org/docs/latest/tutorial/ipc)

O fechamento aguarda por tempo limitado as escritas já iniciadas. Uma leitura individual de metadados em disco lento pode continuar até a saída do processo. Solicitou-se uma janela curta de encerramento para que uma biblioteca indisponível não impeça fechar o aplicativo. As preferências e o índice já gravados usam substituição atômica.

## Dependências e arquivos preservados

O levantamento antes do ajuste contou 796 caminhos rastreados. A documentação visual ocupa cerca de 748 MiB, seguida pelo código e modelos de Santuário, pelo pacote de referências e pelos recursos visuais. Esses materiais têm valor histórico e de autoria. Permanecem no Git, fora do ASAR quando são pastas de documentação, pacote criativo ou renderização. O lockfile não inclui versões alternativas do Arduino ou dados de usuário. As faixas pessoais e arquivos locais `.7z` ficaram fora dos commits da etapa.

O percurso padrão importa `santuario-3d/experiencia/interface.js`. Os módulos do estúdio e da cena 3D têm referências em testes, entradas históricas e importações dinâmicas. Permanecem para preservar a exploração e as fontes. Os arquivos de render e bibliotecas de modelos mantêm as atribuições existentes. O runtime não inclui músicas comerciais nem fontes remotas. Nenhum arquivo histórico foi excluído, pois a auditoria não confirmou uma duplicação que pudesse ser retirada com segurança.

`npm audit --omit=dev` passou de um alerta moderado para zero após o ajuste do leitor de metadados. O Electron é declarado como dependência de desenvolvimento, mas as suas atualizações contam para a segurança do portátil. A auditoria completa passou de 39 alertas para 32; os restantes estão na cadeia de desenvolvimento/build do Forge 7 e não aparecem na produção. O Forge permanece na versão do processo portátil comprovado. A troca principal de Forge requer nova certificação dos makers e da cadeia de empacotamento. Use o lockfile e as origens oficiais do toolchain. [Parser e delimitação](https://serialport.io/docs/api-parsers-overview/)

## Validação física pendente

O sketch oficial compilou para Uno com 9.932 bytes de Flash e 979 bytes de SRAM global. O computador de teste listou COM1, sem Arduino confirmado. Para certificar no SENAC, a equipe do laboratório deve confirmar a revisão gravada, registrar pacotes V6 reais e verificar as fases, o LCD e a retomada. Valide primeiro com a bomba desconectada e prosseguimento supervisionado. A prova no hardware é o que falta para classificar a edição como Beyond Beta.
