# Inspection Studio · Procedência e reprodução

| Recurso | Origem | Licença e adaptações |
| --- | --- | --- |
| Placa Uno R3 DIP, Rev3e | Arduino S.r.l., [pacote CAD A000066](https://docs.arduino.cc/hardware/uno-rev3/) | O `License.txt` incluído no pacote identifica CC BY-SA 4.0. Os derivados do CAD desta entrega estão sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Incluem o GLB, os mapas, o modelo editável e as imagens renderizadas. |
| Fotos do Uno R3 | [Loja oficial Arduino](https://store.arduino.cc/products/arduino-uno-rev3) | Consulta visual de conectores, volumes e serigrafia. Os PNGs da placa foram gerados a partir do CAD e de tipografia local. |
| Studio Small 02, 1K | [Poly Haven](https://polyhaven.com/a/studio_small_02) | [CC0](https://polyhaven.com/license). Guardado localmente com compactação sem perdas, usado pelo perfil Leve. |
| Studio Wizja 02, 2K | [Poly Haven](https://polyhaven.com/a/studio_wizja_02) | [CC0](https://polyhaven.com/license). Guardado localmente com compactação sem perdas, usado pelo perfil Completo e na cena Blender. |
| Three.js, GLTFLoader e HDRLoader | [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) | MIT, conforme `santuario-3d/LICENSE-THREE.txt`. O bundle existente ganhou suporte local a HDR e PMREM. |
| Concreto WebGL e sombra de contato | Horta Inteligente | Ruído determinístico e queda luminosa local. O piso e as sombras de estúdio são gerados pela aplicação. |

Arduino® é marca da Arduino S.r.l. O nome identifica a placa representada. A geometria ilustra a variante R3 DIP conforme o CAD. A placa montada no projeto ainda precisa ser conferida fisicamente.

A imagem fornecida de Need for Speed Payback guiou o recorte lateral, a sombra de contato, os reflexos compridos e a transição do concreto para o fundo. O cenário, o modelo, a tipografia e os controles foram produzidos para a Horta.

## Gerar novamente

Use Blender 4.3.2, Pillow 11.3.0 no Python usado pelo Blender e Node.js. O diretório passado a `--pylib` é opcional e pode conter o Pillow instalado em uma pasta isolada. A produção atual usou a fonte local Consolas para rasterizar a serigrafia.

Baixe o CAD oficial no link acima e use `UNO-TH_Rev3e.brd`. O ZIP contém Eagle e esquema. O exportador lê posições, pads, vias, trilhas e legendas, e constrói a geometria a partir desses dados. Obtenha as resoluções indicadas dos dois HDRIs de Poly Haven antes de gerar.

```powershell
blender -b --python-exit-code 2 --python renderizacao-santuario/inspection/exportar.py -- UNO-TH_Rev3e.brd C:/Windows/Fonts/consola.ttf studio_wizja_02_2k.hdr saida --pylib pylib --render --amostras 48
node renderizacao-santuario/inspection/empacotar.cjs santuario-3d/studio saida/uno-r3.glb studio_small_02_1k.hdr studio_wizja_02_2k.hdr
Copy-Item saida/tres-quartos.jpg,saida/conectores.jpg,saida/pinos.jpg recursos/inspection
node node_modules/esbuild/bin/esbuild santuario-3d/vendor-fonte.js --bundle --format=esm --minify --legal-comments=inline --outfile=santuario-3d/vendor.js
```

O Blender grava a cena editável com os mapas e o HDRI empacotados. O GLB contém as peças nomeadas e os mapas PBR. Em execução, os binários chegam por módulos JS locais. Os atlases do GLB são decodificados como imagens internas usando a CSP existente. A carga independe dos arquivos CAD, do Blender e da internet.
