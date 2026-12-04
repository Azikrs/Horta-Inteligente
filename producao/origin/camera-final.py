"""Aplica o recuo frontal na cena Nature Logo já aberta no Blender."""
import sys
from pathlib import Path

import bpy

destino = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
cena = bpy.context.scene
cena.render.border_max_y = 0.77
cena.render.filepath = "//quadros/origin-final_"

lente = cena.camera.data
definitivo = lente.ortho_scale
inicio, resolucao = 1, 113
for quadro, escala in [(inicio, definitivo / 1.08), (resolucao, definitivo)]:
    lente.ortho_scale = escala
    lente.keyframe_insert(data_path="ortho_scale", frame=quadro)

curva = lente.animation_data.action.fcurves.find("ortho_scale")
primeiro, ultimo = curva.keyframe_points
primeiro.handle_right_type = "FREE"
primeiro.handle_right = (inicio + 28, primeiro.co.y)
ultimo.handle_left_type = "FREE"
ultimo.handle_left = (resolucao - 39, ultimo.co.y)
cena.frame_set(cena.frame_end)
bpy.ops.wm.save_as_mainfile(filepath=str(destino))
