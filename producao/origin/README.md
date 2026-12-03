# Origin — Light & Matter

A tomada e os arquivos de avaliação ficam em `../Eden-Origin`, ao lado do repositório. O Blender contém os três sólidos, a câmera, o material óptico e o rig de iluminação com keyframes. A tipografia e o fundo entram na composição 2D.

- Símbolo Living Leaf extraído de `Eden_Origin_01_Producao_Audiovisual.docx`. O SVG foi confrontado com o raster de 650 × 800 px. As máscaras têm sobreposição de 99,51% (interseção sobre união). A abertura entre os dois sólidos na ponta central separa o contato de pixels no original.
- Manrope Regular de Mikhail Sharanda, peso 400, sob SIL Open Font License 1.1. [Fonte e licença](https://github.com/google/fonts/tree/main/ofl/manrope)
- O filme e os bastidores da Optical Arts orientaram a revelação pelas bordas e a leitura de um sólido de vidro mediante o movimento de luzes. [Apple TV — Optical Arts](https://opticalarts.studio/work/appletv)
- A entrevista de Takafumi Fujisawa orienta a estrutura sonora de ataque, sustentação e resolução. Candidato especificado para a sessão local de montagem, ainda pendente de obtenção e audição: **Elegant Logo Reveal**, Universfield. Alternativa pré-selecionada na direção artística: **Ambient Logo Reveal**, do mesmo autor. [Entrevista PlayStation](https://blog.br.playstation.com/2019/12/05/como-takafumi-fujisawa-criou-o-som-de-abertura-do-playstation-original/) · [Candidato](https://pixabay.com/sound-effects/musical-elegant-logo-reveal-133358/) · [Alternativa](https://pixabay.com/sound-effects/musical-ambient-logo-reveal-149633/) · [Pixabay Content License](https://pixabay.com/service/license-summary/)

## Reprodução local

Na raiz do repositório, com Blender e FFmpeg no PATH, use os comandos abaixo. A pasta de trabalho externa precisa conter `Manrope.ttf`, a fonte variável original. Os módulos de composição podem ser instalados em uma pasta de ferramentas separada e apontados por `NODE_PATH`.

```powershell
node producao/origin/titulo.cjs ../Eden-Origin/Manrope.ttf producao/origin/titulo.svg ../Eden-Origin
blender -b -P producao/origin/cena.py -- ../Eden-Origin
blender -b ../Eden-Origin/Origin-Light-and-Matter.blend -o '//quadros/master_' -a -- --cycles-device OPTIX
powershell -File producao/origin/finalizar.ps1 -Pasta ../Eden-Origin -FFmpeg ffmpeg
```

Composição tipográfica usa `opentype.js@2.0.0` e `@resvg/resvg-js@2.6.2`. O SVG da logo já está versionado. Sua vetorização usa `potrace@2.1.8` e a versão de Jimp que acompanha o Potrace.
