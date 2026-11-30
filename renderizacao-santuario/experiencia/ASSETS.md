# Experience Edition

## Procedência

| Recurso | Origem e licença |
| --- | --- |
| Estufa, bancada, aquário, planta e componentes ilustrativos | Geometria do protótipo da Horta Inteligente. A bancada isolada mantém o arranjo aprovado. Suportes, mangueiras, acabamentos e enquadramentos receberam ajustes para a inspeção. |
| Arduino Uno R3 DIP Rev3e | Derivado do CAD A000066 da Arduino S.r.l., sob CC BY-SA 4.0. A atribuição cobre as imagens e os arquivos de autoria que incorporam a placa. Ver [procedência do Inspection Studio](../inspection/ASSETS.md). |
| Story Studio 02 e Concrete Floor 02 | HDR e relevo do piso usados localmente no Blender, sob CC0. A câmera vê o piso, enquanto o mapa HDR só contribui para iluminação e reflexos. [HDR](https://polyhaven.com/a/story_studio_02) · [Concreto](https://polyhaven.com/a/concrete_floor_02) · [Licença](https://polyhaven.com/license) |
| Modelo órbita, HDR e renderizador | Reutilização dos recursos locais do Inspection Studio. O Three.js r180 e os carregadores estão sob MIT. [Licenças e créditos](../inspection/ASSETS.md) |

As ligações e dimensões genéricas dos componentes ilustrativos seguem a montagem de referência. O texto do LCD, a vazão da bomba, o nível do reservatório e a saúde da planta ficam fora dos dados medidos. A variante física do Arduino ainda precisa ser conferida na bancada do SENAC.

## Autoria e exportação

Os arquivos `bancada.blend` e `componentes.blend` têm malhas organizadas por peça, câmeras, materiais e texturas incorporadas. Eles fazem parte da pasta local de evidências. O Electron usa apenas os WebP exportados no modo padrão. O Forge exclui o pacote de referências, as cenas de autoria e a documentação visual do aplicativo instalado.

As instruções abaixo usam Blender 4.3.2, o Pillow existente no ambiente de autoria e o GLB já exportado no Inspection Studio. Obtenha o HDR e o mapa de relevo em resolução 1K nos links acima.

```powershell
blender -b --python-exit-code 2 --python renderizacao-santuario/experiencia/renderizar.py -- Botanical_Sanctuary_Codex/02_cena_3d/render_scene.py documentacao-visual/17-inspection-studio/uno-r3.glb story_studio_02_1k.hdr concrete_floor_02_bump_1k.jpg saida/bancada --largura 2560 --amostras 48
blender -b --python-exit-code 2 --python renderizacao-santuario/experiencia/renderizar.py -- Botanical_Sanctuary_Codex/02_cena_3d/render_scene.py documentacao-visual/17-inspection-studio/uno-r3.glb story_studio_02_1k.hdr concrete_floor_02_bump_1k.jpg saida/pecas --largura 1536 --amostras 36 --pecas
python renderizacao-santuario/experiencia/otimizar.py saida/bancada recursos/experiencia --largura 1920 --preservar bancada-0
python renderizacao-santuario/experiencia/otimizar.py saida/pecas recursos/experiencia --largura 1280 --preservar arduino-
```

Se alterar a câmera ou a geometria, transfira as coordenadas normalizadas de `ancoras.json` e `pecas.json` para `bancada.js` e `pecas-vistas.js`. O redimensionamento preserva o quadro e as coordenadas. Para revisar apenas alguns componentes, use `--pecas --somente bomba lcd` apontando para o diretório de autoria existente.
