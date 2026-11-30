# Renderização do Santuário

`renderizar.py` usa como entrada `Botanical_Sanctuary_Codex/02_cena_3d/render_scene.py`, fornecido no pacote do projeto. O script reutiliza a geometria e projeta os cinco pontos de ancoragem com a câmera original. Água, vidro, madeira, piso, folhas e acabamento eletrônico são gerados proceduralmente. O material do pacote não indica licença pública. A versão aprovada permanece em `recursos/santuario.jpg`.

Para gerar o render em uma máquina de trabalho com Blender 4.3 e Cycles:

```powershell
blender -b --python renderizacao-santuario/renderizar.py -- Botanical_Sanctuary_Codex/02_cena_3d/render_scene.py recursos/santuario-cycles.jpg --largura 2560 --amostras 48
```

A opção `--cpu` desativa a seleção automática de CUDA. A execução do Electron usa apenas o JPEG local. O arquivo original continua disponível para a aplicação se a variante refinada falhar ao carregar.
