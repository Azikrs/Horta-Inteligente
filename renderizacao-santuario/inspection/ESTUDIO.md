# Inspection Studio · Prova do Arduino Uno

Na branch `horta-sanctuary-inspection-studio`, execute `npm start`. Abra o marcador **Arduino Uno** no Santuário e escolha **Inspecionar Arduino**. No Explorador, a mesma ação fica na ficha do Arduino. Arraste para orbitar, use a roda para variar a distância e **Home** para voltar ao enquadramento de três quartos. **H** alterna a HUD. **Esc** sai da inspeção e restaura a câmera e a seleção anteriores no Explorador.

A área editorial informa a fase e a validade da leitura. O cabeçalho compartilhado conserva a identificação da fonte, a comunicação, o som e a pausa. A seleção visual das peças localiza o componente escolhido. A telemetria descreve o estado do sistema, sem atribuir leituras elétricas aos pinos ou LEDs incluídos no modelo.

## Direção de arte

Do enquadramento de Need for Speed Payback, a prova usa fundo escuro sem horizonte marcado, concreto com textura de baixa amplitude, sombra sob o objeto e reflexos alongados. O contraste deixa a máscara da placa, os plásticos e os metais aparecerem em três quartos. As peças em relevo ganharam oclusão local no atlas. O Uno continua visível com a HUD oculta e pode ser girado com a mesma iluminação.

O CAD Eagle Rev3e oferece o contorno, as furações e as posições de pinos. A reconstrução acrescenta aberturas dos conectores, cavidades dos headers, solda, componentes de superfície e acabamento de materiais. Foram comparados os dois HDRIs no WebGL com iluminação de cena separada do fundo. O Leve usa Small 02 para contraste. O Completo usa a luz mais ampla do Wizja 02. [Procedência, licenças e reprodução](ASSETS.md).

A barra contextual segue a ideia de manter os controles periféricos ao objeto. A versão final usa uma faixa única, com a seleção de vista e os ajustes de qualidade junto da câmera. [Apple HIG · Ornaments](https://developer.apple.com/design/human-interface-guidelines/ornaments.md).

## Engenharia e recuperação

O Explorador pausa a renderização enquanto o estúdio está aberto. O estúdio desenha sob demanda, limita o DPR, ajusta a resolução quando há quedas sustentadas e libera o contexto, os recursos da GPU e os ouvintes na saída. Uma cópia decodificada do modelo e dos HDRIs é reutilizada na CPU. A música e a troca de fonte continuam no aplicativo.

Se a cena falhar, o Santuário Cycles fica ativo e a inspeção oferece três imagens renderizadas. A alternativa também aparece na opção **Imagens** no seletor de qualidade. A abertura pode ser cancelada enquanto a placa está sendo preparada.

O modelo é uma referência visual R3 DIP. O concreto WebGL usa iluminação e sombra de contato aproximadas, com metal e máscara em PBR. O Blender usa luzes de área e sombra calculada pela própria cena. A variante montada, a impressão sonora e o computador do SENAC continuam pendentes de avaliação.

## Validação local

`npm test` passou com os 29 testes da base e os quatro testes do estúdio. Com HTTP e HTTPS bloqueados e Serial simulada, o Electron confirmou navegação pelas duas entradas, retorno à mesma câmera e seleção, as sete fases V5, pausa, troca para Demonstração e continuidade da mesma faixa de música. O fallback foi acionado tanto antes da criação do contexto quanto com a extensão `WEBGL_lose_context`. Também foram verificadas as três fotos, o cancelamento durante a carga e uma janela de 400 px, com movimento reduzido.

O GLB tem **6,93 MB**. O estúdio renderiza **44.174 triângulos e 38 chamadas de desenho**. Os mapas da placa têm até 2K. O perfil Leve usa HDRI 1K, sem passes de pós-processamento. Os números medem o estúdio ativo, com o Explorador suspenso.

| Perfil e ambiente, 1366 × 768 | Duração | FPS | Intervalo p50/p95 | DPR ao fim | Memória residente do renderer ao fim |
| --- | ---: | ---: | --- | ---: | ---: |
| Leve, RTX 2060 | 60,0 s | 30,0 | 30,6/36,5 ms | 1,0 | 249,7 MiB |
| Completo, RTX 2060 | 60,0 s | 60,0 | 18,2/18,3 ms | 1,5 | 290,1 MiB |
| Leve, SwiftShader | 16,8 s | 3,8 | 272,8/303,0 ms | 0,75 | 298,1 MiB |

A janela de desempenho acompanha órbita e zoom. O intervalo conta quadros emitidos durante gestos contínuos, com movimento alimentado a cada quadro na RTX 2060. A abertura fria no perfil Leve levou **1,09 s** da seleção até a cena disponível. Em dez entradas subsequentes, a abertura ficou entre **215 e 303 ms**. Nos ciclos, a memória residente do renderer foi de **233 MiB** antes para **270 MiB** logo após o último retorno e **232 MiB** depois de oito segundos sem interação. A renderização por software ficou abaixo da meta de fluidez. Nesse ambiente é possível usar **Imagens**.
