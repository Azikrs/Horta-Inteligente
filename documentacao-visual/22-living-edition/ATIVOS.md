# Ativos e renderização

| Ativo | Origem |
| --- | --- |
| Estufa, bancada, jiboia e componentes | Modelos e materiais da Horta Inteligente, ajustados em `renderizacao-santuario/experiencia/hardware.py` e `paisagem.py`. O aparato usa a vedação vermelha e o chicote observado no documento, com luva acoplada ao bocal da bomba. |
| Placa Uno R3 DIP | Derivado do CAD A000066 Arduino, CC BY-SA 4.0. A atribuição e os detalhes de autoria constam no [inventário existente](../../renderizacao-santuario/experiencia/ASSETS.md). |
| HDR e concreto nos capítulos isolados | Story Studio 02 e Concrete Floor 02 da Poly Haven, CC0. [Inventário dos mapas](../../renderizacao-santuario/experiencia/ASSETS.md) |
| Céus, copas distantes e iluminação | Geometria, materiais e iluminação calculados offline no Blender/Cycles. Três horários de cena por câmera, com as mesmas âncoras do LCD. |
| Gravação da prova | Captura do aplicativo com WAVs e capas de teste derivados de material próprio. As capas entram apenas nos perfis temporários da gravação. |
| Áudio A/B e IR | Síntese local para o ensaio. O gerador da IR está em `ambiente-musical.js`. Não usa gravações do jogo ou das referências. |

## Reproduzir a cenografia

Use o Blender 4.3.2, o GLB já presente em `documentacao-visual/17-inspection-studio` e os dois mapas do inventário. Os mapas são os mesmos usados na versão anterior e estão disponíveis nas cenas Blender da bancada. O comando abaixo é executado a partir da raiz.

```powershell
blender -b --python-exit-code 2 --python renderizacao-santuario/experiencia/renderizar.py -- Botanical_Sanctuary_Codex/02_cena_3d/render_scene.py documentacao-visual/17-inspection-studio/uno-r3.glb story.hdr concreto.jpg saida/living --largura 2560 --amostras 28 --estufa --living dia entardecer noite
python renderizacao-santuario/experiencia/otimizar.py saida/living recursos/apresentacao --largura 1600 --qualidade 91
```

Os scripts também aceitam a bancada escura e os capítulos isolados. A versão inclui [os quadriláteros exportados](cameras.json). Para regenerar o módulo dos visores, use `manifestos.py` com `--cameras-living saida/living/cameras.json`, junto das âncoras da bancada e do manifesto das peças. Use o procedimento existente para as [vistas de inspeção](../../renderizacao-santuario/experiencia/APRESENTACAO.md).

Os mestres PNG de 2560 × 1600 e os três arquivos Blender foram guardados em `Documents/Horta-Living-Edition-Autoria` na máquina de trabalho. O runtime usa os WebP locais. A pasta de autoria não faz parte do pacote instalado.

O render explica a montagem de referência. A continuidade dos fios, a altura de descarga e a conexão final ao circuito de potência ainda precisam ser conferidas fisicamente. A água no cenário corresponde ao nível ilustrativo, sem estimativa de volume.
