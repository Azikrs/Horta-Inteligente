# Autoria e ativos

| Ativo | Fonte e licença |
| --- | --- |
| Paisagem, terreno, trilha, samambaias, folhagens largas, palmeiras e árvores | Geometria e materiais produzidos para a Horta Inteligente em [landscape.py](../../renderizacao-santuario/experiencia/landscape.py), sem modelos ou imagens de terceiros incorporados. |
| Estufa, bancada, jiboia, aquário, boia, bomba, LCD, relé, reservatório e ligação | Cena Living Edition `bd45822`. Foram preservados os grupos, as malhas e suas transformações. A versão paisagística usa materiais ajustados no vidro, na água e na jiboia. |
| Arduino Uno R3 DIP | Derivado do CAD A000066 Arduino, CC BY-SA 4.0. [Créditos, origem e descrição](../../renderizacao-santuario/experiencia/ASSETS.md). |
| Materiais das inspeções isoladas | Os mapas Story Studio 02 e Concrete Floor 02 da Poly Haven mantêm sua atribuição CC0. [Inventário da Living Edition](../22-living-edition/ATIVOS.md). |
| Céu, iluminação, foco e sombra | Procedurais do Blender/Cycles. Os três períodos mantêm a mesma estufa, sem simulação meteorológica. |

## Reproduzir

Da raiz do repositório com Blender 4.3.2 e Python com Pillow. A fonte Blender final inclui as câmeras, o hardware e as coleções de arquitetura, jardim interior, exterior, bancada e luz.

```powershell
blender -b documentacao-visual/23-paisagismo/landscape.blend --python-exit-code 14 --python renderizacao-santuario/experiencia/landscape.py -- --saida saida/landscape --amostras 44 --periodos dia entardecer noite
python renderizacao-santuario/experiencia/otimizar.py saida/landscape saida/webp --largura 1600 --qualidade 92
```

Para reconstruir o paisagismo, substitua o arquivo Blender final pelo `living.blend` original. O script grava a fonte final, os seis PNG de 2560 × 1600 e os quadriláteros projetados do visor, estes independentes da hora. O Electron lê somente os WebP correspondentes de 1600 × 1000. O Forge exclui os arquivos de autoria e as evidências do pacote.

As miniaturas da pesquisa não integram a cena ou o pacote. A [matriz](referencias.md) identifica exatamente os quadros e trechos consultados.
