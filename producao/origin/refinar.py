"""Refina a cena original aberta no Blender, preservando as malhas."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Quaternion

destino = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
cena = bpy.context.scene
fps = 116375 / 3888
cena.render.fps = 30
cena.render.fps_base = 30 / fps
cena.frame_end = 190
cena.render.border_min_x, cena.render.border_max_x = 0.43, 0.57
cena.render.border_min_y, cena.render.border_max_y = 0.385, 0.75
cena.render.filepath = "//quadros/nature-logo_"

cena.camera.data.ortho_scale /= 1.2
cena.camera.location.y = -0.33

material = bpy.data.materials["Cristal óptico | sálvia"]
material.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.055
absorcao = material.node_tree.nodes["Volume Absorption"]
absorcao.inputs["Color"].default_value = (0.65, 0.88, 0.71, 1)
absorcao.inputs["Density"].default_value = 0.52


def quadro(segundo):
    return round(segundo * fps) + 1


def animar(dados, propriedade, pontos):
    for segundo, valor in pontos:
        setattr(dados, propriedade, valor)
        dados.keyframe_insert(data_path=propriedade, frame=quadro(segundo))


marfim = bpy.data.objects["L1 | marfim"]
faixa = bpy.data.objects["L2 | faixa sálvia"]
contraluz = bpy.data.objects["L3 | contraluz"]
for luz in (marfim, faixa, contraluz):
    luz.animation_data_clear()
    luz.data.animation_data_clear()

# A luz traseira abre até que o recorte e as duas peças inferiores
# tenham transmissão visível. A fonte larga frontal segura as bordas.
marfim.data.size = 5.4
marfim.data.size_y = 3.6
animar(marfim.data, "energy", [(0, 0), (0.42, 0), (1.48, 42),
                               (2.46, 85), (3.30, 118), (4.1, 95)])
contraluz.data.exposure = -2.8
contraluz.data.color = (0.84, 0.98, 0.87)
contraluz.data.node_tree.nodes["Map Range"].inputs["From Max"].default_value = 0.44
animar(contraluz.data, "size_y", [(0, 2.7), (0.78, 2.9), (1.48, 3.6),
                                 (2.46, 4.85), (3.3, 6.55), (4.1, 6.65)])
animar(contraluz.data, "energy", [(0, 0), (0.70, 42), (1.48, 60),
                                 (2.46, 105), (3.30, 154), (4.1, 128)])

# A reflexão atravessa o cristal porque a fonte cruza o eixo óptico.
# A faixa leva um pequeno giro no próprio eixo para ler como uma diagonal.
faixa.data.size, faixa.data.size_y = 0.18, 2.15
faixa.data.color = (0.63, 0.86, 0.69)
animar(faixa.data, "energy", [(0, 0), (1.43, 0), (1.85, 36),
                            (2.45, 48), (2.82, 26), (3.30, 46),
                            (3.75, 32), (4.44, 19)])
faixa.rotation_mode = "QUATERNION"
rotacao_anterior = None
for segundo, angulo, altura in [
    (0, 47, 0.52), (1.43, 47, 0.52), (1.86, 35, 0.42),
    (2.45, 19, 0.25), (2.82, 7, 0.13), (3.30, -12, -0.035),
    (3.75, -28, -0.17), (4.44, -37, -0.20),
]:
    a = math.radians(angulo)
    faixa.location = (2.12 * math.sin(a), altura, 2.12 * math.cos(a))
    rotacao = (-faixa.location).to_track_quat("-Z", "Y")
    rotacao @= Quaternion((0, 0, 1), math.radians(-21))
    if rotacao_anterior is not None:
        rotacao.make_compatible(rotacao_anterior)
    faixa.rotation_quaternion = rotacao
    rotacao_anterior = rotacao.copy()
    faixa.keyframe_insert(data_path="location", frame=quadro(segundo))
    faixa.keyframe_insert(data_path="rotation_quaternion", frame=quadro(segundo))

cena.timeline_markers.clear()
for segundo, nome in [(0, "Início"), (0.42, "Primeiro contorno"), (1.48, "Varredura"),
                     (3.30, "Acento | Living Leaf"), (3.74, "Resolução | ÉDEN"),
                     (4.44, "Repouso e cauda")]:
    cena.timeline_markers.new(nome, frame=quadro(segundo))

cena.frame_set(cena.frame_end)
bpy.ops.wm.save_as_mainfile(filepath=str(destino))
