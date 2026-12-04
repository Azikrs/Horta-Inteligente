# Telemetria Serial

O sketch oficial desta edição é [Horta_V6_Revisado.ino](Horta_V6_Revisado/Horta_V6_Revisado.ino), SHA-256 `9985a51801543f33aa61d12dc02721f1cd926e907b9806f3b8fea393b2a24a61`. A versão V5 permanece em [Horta_Codigo.ino](Horta_Codigo/Horta_Codigo.ino) para placas já preparadas e para retorno à SENAC Ready.

Compilação confirmada para `arduino:avr:uno` com Arduino AVR Boards 1.8.8 e LiquidCrystal I2C 1.1.2 de Frank de Brabander. `Wire` acompanha o core. A boia usa D2 e GND com `INPUT_PULLUP` e nível baixo em `LOW`. O relé usa D13, ativo em `HIGH`. O LCD 16 × 2 usa o endereço I²C `0x27` (A4/SDA, A5/SCL no Uno). A automação espera 2 s, aciona por até 10 s por pulso e, se o nível continuar baixo, alterna espera/acionamento até o limite de 60 s, seguido de 60 s de proteção.

## V6

9600 baud. Linha ASCII iniciada por `HORTA_V6;`, com campos separados por ponto e vírgula e terminador LF ou CRLF. O acumulador recebe fragmentos e descarta até o próximo LF quando a linha ultrapassa 383 bytes de conteúdo. Campos extras, ausentes ou duplicados são rejeitados. Espaços em ambas as linhas do LCD são parte do conteúdo.

| Campos | Interpretação |
| --- | --- |
| `NIVEL_AGUA`, `BOMBA` | Boia e comando do relé. O programa não mede passagem de água. |
| `FASE_AUTOMACAO` | NORMAL, AGUARDANDO, REPONDO, PAUSA ou PROTECAO. PROTECAO pode coexistir com nível normal. |
| `TEMPO_RESTANTE_SEG`, `TEMPO_CICLO_SEG` | Contagem recebida e tempo na janela, de 0 a 60 s. A primeira contagem também é limitada pela fase. |
| `TOTAL_REPOSICOES`, `ULTIMA_REPOSICAO_SEG` | Inícios de acionamento desde o boot e segundos desde o último início. `-1` indica que a bomba nunca acionou. |
| `TEMPO_LIGADO_SEG`, `TEMPO_BOMBA_SEG` | Segundos de funcionamento e segundos acumulados com relé acionado. Queda do primeiro contador sinaliza um possível reinício na mesma porta. |
| `LCD_LINHA_1`, `LCD_LINHA_2` | Duas linhas de 16 bytes ASCII para o visor virtual. Funcionam mesmo se o LCD físico estiver ausente. |

O V6 revisado mantém o comando desligado quando normaliza o nível e exige 2 s de estabilidade para rearmar a janela. A integração exibe as cinco fases e os contadores recebidos. O desktop não envia comandos ao Arduino.

## Transporte e diagnóstico

O serviço principal mantém uma porta ativa, aguarda até 12 s por pacote válido na abertura e marca a observação antiga após 3 s sem dados válidos. Erros de contrato não atualizam a observação. O diálogo exibe a última linha sanitizada, as contagens da tentativa atual e o motivo de rejeição. Esses dados ficam em memória. A seleção manual de COM vale até fechar o aplicativo.

O parser também detecta o contrato V5 com seus campos próprios, para usar as placas das instalações SENAC Ready sem regravar. O modo Demonstração continua usando o cenário simulado histórico do V5. A página de identificação antiga do LCD é exibida como `EDEN` no visor virtual. A placa e o diagnóstico Serial conservam o texto do pacote original.
