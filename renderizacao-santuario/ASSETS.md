# Assets do Botanical Sanctuary Interactive

| Recurso | Procedência | Alterações e distribuição |
| --- | --- | --- |
| Render Cycles e render original | Equipe Horta Inteligente e protótipo `Botanical_Sanctuary_Codex`, fornecido pelo usuário | Os JPEGs existentes em `recursos` continuam locais. A versão interativa reaproveita a composição e a câmera. |
| Estufa e equipamento em GLB | Gerados localmente a partir de `02_cena_3d/render_scene.py` do pacote e de `renderizar.py` | O exportador cria grupos nomeados, UVs, acabamentos, madeira, guarnições, placa e conectores. Reduz a geometria da folhagem distante, preservando o detalhe da jiboia principal. Modelo ilustrativo da montagem. |
| Madeira, pedra, água e sombras de contato | Gerados com Canvas 2D pela Horta Inteligente | Texturas procedurais em `santuario-3d/cena.js`. A água usa normal map. O perfil Completo adiciona sombras direcionais. |
| Three.js 0.180.0 e GLTFLoader | [Three.js Authors](https://github.com/mrdoob/three.js/tree/r180) | MIT, cópia em `santuario-3d/LICENSE-THREE.txt`. Código distribuído no bundle local. `esbuild` é ferramenta de geração. |
| Símbolos, tipografia e música | Recursos que já integram a Horta Inteligente | A montagem e a interface reutilizam os recursos do projeto. Os WAVs e a capa de teste usados nas evidências são artificiais. |

Os trabalhos de referência foram consultados para composição, interação e materiais. Nenhum modelo, textura, shader ou áudio desses projetos foi incorporado. O repositório After Rain declara `UNLICENSED`. Nenhum recurso foi importado de Poly Haven.

## Regerar localmente

Execute com Blender 4.3.2 e Node.js a partir da raiz. A pasta do protótipo fornecido precisa estar disponível para a etapa de exportação. O aplicativo usa o GLB compactado já incluído no repositório.

```powershell
blender -b --python renderizacao-santuario/exportar-interativo.py -- Botanical_Sanctuary_Codex/02_cena_3d/render_scene.py estufa-interativa.glb --blend estufa-editavel.blend
node renderizacao-santuario/compactar-modelo.cjs estufa-interativa.glb santuario-3d/modelo.js
node node_modules/esbuild/bin/esbuild santuario-3d/vendor-fonte.js --bundle --format=esm --minify --legal-comments=inline --outfile=santuario-3d/vendor.js
```

O GLB tem 13.698.132 bytes e 10.070.377 bytes após gzip. O módulo JS carrega essa mesma geometria e materiais glTF sem acesso à rede. A versão editável em Blender está na pasta de evidências.
