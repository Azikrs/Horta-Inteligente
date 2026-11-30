# Contrato de apresentação V5 — confirmar na branch local

Cópia de referência do firmware: `Horta_V5_REFERENCIA_NAO_GRAVAR.ino`. Não modificar ou gravar automaticamente. O firmware local pode ter sido atualizado: confirmar a versão e os limites reais antes de representar proporções.

`NIVEL=NORMAL; BOMBA=DESLIGADA; ESTADO=AGUARDANDO; ACIONAMENTOS=12; TEMPO_LIGADO_S=108; DESDE_ULTIMO_S=5; FASE=NORMAL; RESTANTE_S=NA; LCD=OK`

| Fase | Representação | Tempo |
|---|---|---|
| NORMAL | Nível normal, sistema tranquilo, bomba conforme comando recebido | Sem arco de progresso |
| CONFIRMACAO | Nível baixo, aguardando confirmação; destaque localizado na boia | Sem contagem: V5 de referência não envia RESTANTE_S aqui |
| REPOSICAO | Comando de reposição, bomba comandada ligada; sinal localizado | RESTANTE_S, até corte de segurança (10 s na cópia) |
| REARME | Aguardando rearme, estado âmbar | RESTANTE_S, 5 s na cópia |
| AGUARDA_NIVEL | Aguardando nível normal, não tentar novamente | Sem contagem |
| PROTECAO | Proteção ativa, comando desligado, indicação inequívoca | Sem contagem |
| REARME_PROTECAO | Proteção ainda ativa, normal contínuo até liberar | RESTANTE_S, 5 s na cópia |
| Dados ausentes/desatualizados/pausados | Último estado observado, horário, origem e condição atuais; parar efeitos operacionais | Ocultar contagem |

NIVEL é binário; BOMBA é estado comandado, não medição de fluxo. ACIONAMENTOS conta inícios, incluindo tentativas que atingem proteção. TEMPO_LIGADO_S = tempo desde início do Arduino, não tempo de funcionamento da bomba. DESDE_ULTIMO_S é tempo desde o início do último acionamento (NA se nenhum). LCD OK/INDISPONIVEL; diagnósticos ERRO I2C e ERRO LCD podem ser separados. Reinício da placa reinicia contadores. Sem RTC. Use timestamp da última telemetria válida do software; não criar relógio no Arduino.

No P0 relatado, dados sem pacote válido por ~3s ficam antigos e a reavaliação da conexão ocorre após ~12s. Não mudar tempos: conferir a implementação atual. Os testes anteriores foram com Serial simulada; integração física segue pendente. UI apenas consome os estados existentes, nunca envia comando para a bomba.
