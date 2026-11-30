# Fidelidade do circuito

A montagem coloca a boia dentro do aquário e a bomba abaixo da superfície da água no reservatório. A boia usa a forma branca com haste, flutuador, rosca, vedação vermelha e dois fios amarelos. O suporte de cena segue o desenho do `Suporte_Boia.scad` fornecido, com altura ilustrativa. O pote tem tampa cinza, passagem para a mangueira e cabo que sai em direção ao controle. Arduino Uno, LCD e relé permanecem agrupados. A geometria representa a instalação solicitada. A posição final, as furações e a fixação física precisam ser conferidas na montagem.

As vistas da estufa, da bancada e dos capítulos afetados foram exportadas da mesma biblioteca de peças. O capítulo do reservatório mostra a bomba instalada através da parede transparente, com a linha d’água visível. A inspeção da bomba e a da boia continuam disponíveis. A montagem dispensa protoboard. Portas, pinos e componentes do backpack permanecem detalhes da geometria.

## LCD pela telemetria

O render base tem o visor apagado. O Blender exporta os quatro cantos da janela por vista, incluindo a estufa. O Electron posiciona as duas linhas dentro desses limites com uma transformação de perspectiva. O visor fica ativo quando há telemetria atual e o V5 indica `LCD=OK`. Pausa, perda de telemetria ou LCD indisponível apagam o visor. O marcador da bomba indica somente o comando recebido.

As mensagens seguem `mostrarLCD` do `Horta_V5.ino`. Os segundos vêm de `RESTANTE_S`, já interpretado pelo aplicativo. Em nível normal, a representação mostra `HORTA INTELIG.` e `Ciclos`, pois o protocolo V5 informa a fase e os contadores, mas não informa qual página está visível no LCD físico. A interface identifica a reconstrução na inspeção do LCD.

O percurso usa WebP local. Para regenerar os ativos, use as instruções da [Presentation Refinement](APRESENTACAO.md) e acrescente `--visor-estufa saida/estufa/visor.json` ao comando `manifestos.py`. O arquivo `visor.json` é gerado pelo render da estufa. A fonte de referência do hardware e o crédito do CAD permanecem no [inventário de ativos](ASSETS.md).

## Validação local

A suíte passou com 43 testes. No Electron offline com compositor em software e porta simulada, foram verificadas as sete fases, o visor apagado na inicialização, a contagem recebida, a pausa, a desconexão, a indicação `LCD=INDISPONIVEL`, a vista alternativa, o zoom de 125% e a janela estreita. O percurso abriu zero contextos WebGL. O firmware, o parser, a comunicação Serial e a automação permaneceram no checkpoint anterior.
