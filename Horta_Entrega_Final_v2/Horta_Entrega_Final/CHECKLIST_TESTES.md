# Checklist compacto de aprovação — não substituir teste real

Use em P0 e repita os itens afetados a cada lote P1. Marque PASSOU / FALHOU / NÃO TESTADO, com evidência. A versão só é considerada validada no hardware após teste físico pelo responsável.

## P0 — testes automatizados / smoke em perfil isolado
- Baseline: `npm test`, SHA, alterações locais preservadas, sem dependências novas.
- Parser: pacote V5 válido; ordem/espaços; fragmentação; múltiplas linhas; campos faltantes/duplicados; valores inválidos; NA versus 0; diagnósticos LCD/I2C; mensagens antigas não confundidas com V5.
- Todas as sete fases; contagem 10/5 conforme telemetria; sem contador em CONFIRMACAO, PROTECAO e AGUARDA_NIVEL; perda durante reposição ou rearme remove contador e marca dados antigos.
- Abertura sem placa, porta ocupada, reconexão, reinício, idade do pacote, LCD indisponível sem confundir proteção ou perda USB; simulação sempre identificada, sem eventos falsos em modo real.
- Comunicação ponta a ponta: bytes → parser → serviço → IPC → painel e resumos; teste com pacotes reais do formato V5 e simulados, sem placa física. Confirmar que uma linha válida posterior recupera o fluxo após ruído, linha muito longa ou diagnóstico; buffer limitado e fragmentos não atravessam sessões.
- Transporte: placa plugada depois da abertura; porta ocupada e liberada; mudança de COM; desconexão durante abertura/recepção; reconexões sucessivas e reinício; callbacks antigos ignorados; sem tentativas concorrentes nem listeners/timers duplicados. Testar timeout e tolerância com relógio controlado quando viável. Verificar ausência de falsa conexão por bytes/diagnóstico isolado; orientação legível em caso de incompatibilidade provável ou porta ocupada. Preservar resultados dos testes antigos ainda pertinentes.
- Atividade: transições recebidas em lote preservadas, sem evento por pacote, sem horários inferidos durante lacuna; pausa não controla hardware; retorno mostra último pacote válido. Ambiente/Imersivo/Apresentação coerentes.
- Estação: pasta/indexação se possível, biblioteca, busca, reprodução, pausa, seek, anterior/próxima, shuffle, repetição, favoritas, fila, recent, miniplayer, imersivo, música na abertura; preferências e retorno entre sessões em perfil de teste; não apagar originais.
- Configurações: oito categorias, busca, atalhos, reset com cancelamento, temas e acentos, áudio, acessibilidade, modo foco/ambiente/apresentação; opções de hardware extinto removidas sem perder dados pessoais.
- `npm test` novamente. Relatar baseline falho separadamente; nenhuma falha nova ignorada.

## P1 — regressão visual por lote
- Capturas antes/depois das superfícies afetadas em 1440×900 e 1366×768; compacto (900×820/390×844) onde a mudança afeta layout. Tema Cultivo, escuro, claro, foco, contraste e movimento reduzido onde aplicável.
- Nenhum corte de alertas, textos, menus, foco ou botões; nenhuma sobreposição miniplayer/dock. Cores oficiais, contraste, tipografia e espaçamentos conforme guia. Origem demo/idade dos dados nunca oculta.
- Comparar somente com referência aprovada, protótipo e captura anterior; sem novo design arbitrário. Testes P0 afetados repetidos. Checkpoint local separado; se falhar, preservar anterior.

## Bancada — responsável pelo projeto, não Codex
1. Confirmar Arduino Uno, firmware V5, polaridades D2/GND e D13/relé, fonte da bomba e montagem. Antes de alimentar a bomba, testar boia/relé/LCD e painel com bomba sem alimentação, longe do computador e da água.
2. Verificar fases NORMAL, CONFIRMACAO, REPOSICAO, REARME, AGUARDA_NIVEL, PROTECAO e REARME_PROTECAO; observar corte de 10 s e rearme 5 s de nível normal contínuo. Não interpretar timeout como abastecimento concluído. Fechar Monitor Serial antes de abrir aplicativo.
3. Desconectar USB e testar a interface; se Arduino perder alimentação ele não continuará automatizando. Nunca presumir que continua ligado sem fonte independente.
4. Só depois testar reposição real com supervisão, em montagem segura e longe de eletrônicos. Calibrar limite de 10 s pela vazão e margem de segurança, em procedimento separado; não alterar firmware por este pacote.
5. No computador do SENAC, identificar versão local e eventual correção não publicada antes de substituir arquivos. Testar partida sem placa, conectar depois, fechar Monitor Serial caso esteja usando a COM, reconectar em outra porta, reiniciar a placa e confirmar atualização do painel. Registrar problema observado e logs sem dados pessoais.
6. Conferir música e controles no computador do SENAC, abrir sem placa, reiniciar, demonstrar estados com simulação sem misturar dados reais. Guardar versão P0 funcional antes de qualquer polimento.
