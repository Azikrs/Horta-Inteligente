
# Equilíbrio visual e funcional

A entrega continua o commit `5366da2` na branch local `horta-equilibrio`. A prova usa o Electron, um perfil temporário e uma porta Serial simulada. Nas imagens, **Arduino Serial** identifica o caminho de comunicação testado com pacotes V5 injetados. **Demonstração** identifica o simulador do próprio aplicativo.

## Comparação das superfícies

| Área | Antes | Depois | Acesso |
| --- | --- | --- | --- |
| Santuário | [Antes](antes/santuario.png) | [Depois](01-santuario.png) | Área inicial. **Explorar montagem** abre o dock contextual com os componentes. |
| Estação | [Antes](antes/estacao.png) | [Depois](02-estacao-sem-biblioteca.png) · [Reprodução](17-estacao-reproduzindo.png) | **Estação** no dock. **Biblioteca** e **Fila** abrem gavetas. |
| Painel | [Antes](antes/painel.png) | [Sem placa](05-painel-sem-arduino.png) · [Nível normal](03-painel-normal.png) | **Painel** no dock. Inclui seleção da fonte, pausa, diagnóstico, sessão e atividade. |
| Ambiente | [Antes](antes/ambiente.png) | [Depois](04-ambiente.png) | **Ambiente** no dock. **Voltar**, **Esc** ou outra área do dock encerra a vista. |
| Configurações | [Antes](antes/configuracoes.png) | [Geral](13-configuracoes-geral.png) · [Acessibilidade](15-configuracoes-acessibilidade-estreito.png) | **Mais → Configurações**. As categorias ficam na mesma janela. |

## Estados e interações

| Captura | O que observar |
| --- | --- |
| [Porta ocupada](06-diagnostico-porta-ocupada.png) | Diagnóstico do COM17 simulado com acesso negado. A UI distingue falha de acesso e telemetria ausente. |
| [Reposição](07-painel-reposicao.png) | Comando da bomba ligado e 7 s informados no pacote V5. |
| [Proteção](08-painel-protecao.png) | Automação em proteção com comunicação ativa e bomba desligada. |
| [Pausa](09-painel-pausado.png) | A última observação permanece identificada, com contagem oculta. |
| [Dados antigos](10-painel-dados-antigos.png) | A porta permanece aberta e o pacote perde atualidade. |
| [Desconexão](11-painel-desconectado.png) | Último estado observado e horário preservados após o fechamento da porta. |
| [LCD na inspeção](12-inspecao-lcd.png) | Visor reconstruído a partir de telemetria de reposição. O firmware não transmite a página física exata do visor. |
| [Tema Claro](14-painel-tema-claro.png) | Painel e moldura compartilhada em 1440 × 900, com origem Demonstração. |
| [Painel estreito](16-painel-estreito-texto-maior.png) | Janela de 400 × 810, tema Escuro, texto ampliado e alto contraste. A leitura continua por rolagem. |
| [Favoritos](18-estacao-favoritos.png) | Biblioteca com filtro de favoritas aplicado. |
| [Fila](19-estacao-fila.png) | Gaveta de reprodução da Estação. |
| [Miniplayer](20-santuario-miniplayer.png) | Controles de reprodução no Santuário, acima do dock. |

[Gravação contínua da navegação](navegacao.webm) com Estação, Santuário, Ambiente e Painel. A gravação é visual. O avanço do áudio local foi verificado pelo relógio de reprodução durante as trocas.

## Problemas reproduzidos e corrigidos

- O Painel ficava fora do dock e dependia de **Mais → Painel clássico**. As quatro áreas agora usam o mesmo dock e um único indicador de seleção.
- O Ambiente encerrava com movimento do ponteiro. Isso impedia a navegação estável pela barra. O Ambiente ganhou uma saída focável e aceita seleção direta pelo dock.
- A transição antiga esperava a animação de entrada terminar para comunicar a mudança de área. A troca agora publica o estado ao mostrar a página e cancela pedidos ultrapassados. A fusão de 240 ms usa as duas fotografias locais quando já decodificadas.
- O foco programático desenhava uma borda ao redor do título inteiro. O foco nos controles continua visível e os títulos ainda recebem foco na navegação por teclado.
- As primeiras capturas da revisão expuseram um cabeçalho que encobria conteúdo em 400 px com texto ampliado, um modal alto demais e texto pouco contrastado no cabeçalho Claro. Esses casos foram corrigidos e capturados novamente.
- Os atalhos duplicados de fonte, pausa e diagnóstico saíram da moldura. Os dados de automação saíram da entrada do Santuário e da Estação. O diagrama de sinal continua disponível em **Painel → Fluxo**.

## Validação e limites

- A suíte `npm.cmd test` passou com 43 testes antes e depois. A prova de interface percorreu as sete fases V5, exibiu contagens recebidas, verificou pausa e retomada, simulou COM ocupado, dados antigos, desconexão e reconexão e alternou entre Serial simulada e Demonstração.
- Foram validados o dock e a troca rápida de páginas, o retorno da inspeção pelo teclado, os temas Cultivo, Claro e Escuro, 1366 × 768, 1440 × 900, 400 × 810, texto ampliado, alto contraste, redução de movimento, foco em diálogos e confirmação de redefinição.
- O player tocou arquivos WAV locais de teste. A biblioteca, a fila, os favoritos, a saída do imersivo e o miniplayer foram exercitados. O identificador da faixa permaneceu o mesmo e o tempo de reprodução avançou durante a navegação.
- A prova bloqueou HTTP e HTTPS e desativou aceleração gráfica e APIs 3D. Foram observadas zero solicitações de contexto WebGL nas quatro áreas e na exploração padrão.
- O render da Estação usa a mesma montagem aprovada, com a câmera lateral e a profundidade de campo calculadas no Blender/Cycles. A imagem local tem 1600 × 976 e aproximadamente 217 KiB. O primeiro acesso por uma ação direta pode usar a dissolução simples se a segunda cena ainda estiver decodificando.
- A validação física de Arduino, LCD e desempenho no computador do SENAC permanece pendente. As medições locais têm como objetivo comparar as duas versões no mesmo ambiente de teste.

[Inventário das preferências](preferencias.md) · [Medições](medicoes.md) · [Resultados brutos](medicoes.json)
