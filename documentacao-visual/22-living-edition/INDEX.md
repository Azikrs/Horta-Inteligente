# Botanical Sanctuary · Living Edition

A edição parte de `aa4fb3a` na branch local `horta-living-edition`. As provas de interface usam o Electron sem aceleração gráfica, com acesso HTTP e HTTPS bloqueado, perfil temporário e Serial simulada. A indicação **Demonstração** pertence ao simulador interno. Onde consta **Arduino Serial**, os pacotes foram injetados pela porta de teste.

## As quatro áreas

| Área | Versão equilibrada | Living Edition |
| --- | --- | --- |
| Santuário | [Entrada anterior](../21-equilibrio/01-santuario.png) | [Entrada e ação de exploração](01-santuario.png) · [Dia](26-santuario-dia.png) · [Entardecer](26-santuario-entardecer.png) · [Noite](26-santuario-noite.png) |
| Estação | [Player anterior](../21-equilibrio/17-estacao-reproduzindo.png) | [Estação tocando](17-estacao-reproduzindo.png) · [1920 × 1080](24-estacao-1920.png) · [Imersivo](25-estacao-imersiva.png) · [Entardecer](27-estacao-entardecer.png) · [Noite](27-estacao-noite.png) |
| Painel | [Painel anterior](../21-equilibrio/03-painel-normal.png) | [Normal](03-painel-normal.png) · [Tema Claro](14-painel-tema-claro.png) · [400 px e texto ampliado](16-painel-estreito-texto-maior.png) |
| Ambiente | [Ambiente anterior](../21-equilibrio/04-ambiente.png) | [Relógio e estufa](04-ambiente.png) |

O vídeo acompanha a troca de áreas pelo dock, a entrada na bancada e a inspeção do LCD, com faixa em reprodução no aplicativo. A gravação principal é visual. [Navegação contínua](navegacao.webm)

## Montagem, estados e controles

- [Bancada](22-bancada.png) e capítulos [Aquário](23-peca-aquario.png), [Boia](23-peca-boia.png), [Arduino](23-peca-arduino.png), [Relé](23-peca-rele.png), [Bomba](23-peca-bomba.png), [Reservatório](23-peca-reservatorio.png) e [LCD](12-inspecao-lcd.png).
- Comparativos de [chicote da boia](comparativo-boia.jpg), [encaixe da mangueira](comparativo-bomba.jpg) e [câmera e material da Estação](comparativo-estacao.jpg).
- [LCD na Estação](21-estacao-lcd.png) durante reposição. Nos dois ângulos e na inspeção, o texto vem da mesma formatação de telemetria. Em operação normal, a tela reconstrói a página de ciclos. O firmware V5 não informa em qual página o LCD físico está.
- Painel [sem Arduino](05-painel-sem-arduino.png), [porta ocupada](06-diagnostico-porta-ocupada.png), [reposição](07-painel-reposicao.png), [proteção](08-painel-protecao.png), [pausa](09-painel-pausado.png), [dados antigos](10-painel-dados-antigos.png) e [desconexão](11-painel-desconectado.png).
- [Configurações gerais](13-configuracoes-geral.png) e [Acessibilidade em janela estreita](15-configuracoes-acessibilidade-estreito.png). Na Estação, [Biblioteca e favoritos](18-estacao-favoritos.png), [Fila](19-estacao-fila.png) e [Miniplayer no Santuário](20-santuario-miniplayer.png).

## Áudio

Em **Mais → Configurações → Música e som**, ligue **Acústica da estufa** para experimentar a ambiência. A faixa ganha reflexões suaves na Estação e no imersivo. As outras áreas usam o caminho seco. A preferência vem desligada.

Para comparar, ouça os dois arquivos no mesmo volume. O material musical e a resposta acústica foram produzidos localmente para o ensaio. A escuta em fones e caixas do SENAC permanece pendente. [A · direto](audio-A-direto.wav) · [B · Estação](audio-B-estufa.wav) · [Dados A/B](audio-medicoes.jsonl)

## Validação e procedência

- `npm.cmd test` passou com 48 testes. A automação percorreu as sete fases V5 e confirmou pausa, desconexão, reconexão, troca de fonte, informações antigas e LCD indisponível. [Prova de cenografia](cenografia.jsonl) · [Prova final](regressao-final.jsonl)
- As três condições de luz foram ativadas no renderer por hora controlada. A prova de navegação rápida confirmou uma única área ativa e a remoção das camadas terminadas. [Prova das luzes](luzes.jsonl)
- O áudio preservou faixa e posição em dez ciclos. A medição A/B verificou pico, nível e downmix mono. A prova de interface incluiu 400 × 810, 1366 × 768, 1440 × 900, 1920 × 1080, contraste, movimento reduzido, teclado e tema Claro e Escuro.
- O percurso padrão usa fotografias locais. A validação física de circuito, áudio, projeção e desempenho no PC do SENAC permanece pendente. As provas de usabilidade foram instrumentadas no aplicativo. Um teste com visitantes ainda não foi feito.

[Medições e método](medicoes.md) · [Matriz de referências](referencias.md) · [Ativos e reprodução dos renders](ATIVOS.md) · [Checkpoints e continuidade](../../PROGRESSO.md)
