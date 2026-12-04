"""Render the Anatomy Inspection proof from the approved bench .blend."""
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

saida = Path(sys.argv[sys.argv.index("--") + 1])
saida.mkdir(parents=True, exist_ok=True)
cena = bpy.context.scene
cam = cena.camera
marcos = [
    Vector((-2, 0, 2)), Vector((2, 0, 2)),
    Vector((0, 0, 0)), Vector((0, 0, 4)),
]

def projetar():
    bpy.context.view_layer.update()
    return [(v.x, 1-v.y) for v in (world_to_camera_view(cena, cam, p) for p in marcos)]

antes = projetar()
cena.render.resolution_x = 1600
cena.render.resolution_y = 900
cena.render.resolution_percentage = 100
cena.render.image_settings.file_format = "PNG"
cena.cycles.samples = 32
cena.cycles.use_denoising = True
cena.cycles.max_bounces = 8
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.refresh_devices()
    gpus = [dispositivo for dispositivo in prefs.devices if dispositivo.type == "OPTIX"]
    if gpus:
        for dispositivo in prefs.devices:
            dispositivo.use = dispositivo in gpus
        cena.cycles.device = "GPU"
except (RuntimeError, TypeError, ValueError):
    cena.cycles.device = "CPU"

def luz(nome, posicao, alvo, energia, largura, altura, cor):
    dados = bpy.data.lights.new(nome, "AREA")
    dados.shape = "RECTANGLE"
    dados.size = largura
    dados.size_y = altura
    dados.energy = energia
    dados.color = cor
    objeto = bpy.data.objects.new(nome, dados)
    cena.collection.objects.link(objeto)
    objeto.location = posicao
    objeto.rotation_euler = (Vector(alvo) - objeto.location).to_track_quat("-Z", "Y").to_euler()
    return objeto

def renderizar(nome):
    cena.render.filepath = str((saida / (nome + ".png")).resolve())
    bpy.ops.render.render(write_still=True)

principal = bpy.data.objects["Softbox principal"]
preenchimento = bpy.data.objects["Preenchimento"]
recorte = bpy.data.objects["Recorte e vidro"]
principal.data.energy = 1350
principal.data.color = (1, .94, .82)
preenchimento.data.energy = 180
recorte.data.energy = 1270
recorte.data.color = (.77, .94, .88)
cam.data.shift_x = -.018
cam.data.shift_y = -.028
depois = projetar()
escala_x = (depois[1][0] - depois[0][0]) / (antes[1][0] - antes[0][0])
escala_y = (depois[3][1] - depois[2][1]) / (antes[3][1] - antes[2][1])
mapa = [escala_x, escala_y, depois[0][0] - antes[0][0]*escala_x, depois[0][1] - antes[0][1]*escala_y]
(saida/"mapa.json").write_text(json.dumps(mapa), encoding="utf-8")
renderizar("bancada")

boia = bpy.data.objects["boia"]
for objeto in list(cena.objects):
    if objeto.type == "EMPTY" and objeto.parent is None and objeto != boia:
        for parte in objeto.children_recursive:
            parte.hide_render = True
boia.matrix_world = Matrix.Rotation(math.radians(-66), 4, "Y")
bpy.context.view_layer.update()
pontos = [obj.matrix_world @ Vector(ponto) for obj in boia.children_recursive
          if obj.type in {"MESH", "CURVE"} for ponto in obj.bound_box]
minimo = Vector(tuple(min(p[i] for p in pontos) for i in range(3)))
maximo = Vector(tuple(max(p[i] for p in pontos) for i in range(3)))
centro = (minimo+maximo)/2
centro.z = minimo.z
dimensoes = maximo-minimo
fator = 4.8/max(dimensoes.x, dimensoes.y, dimensoes.z*1.23)
boia.matrix_world = Matrix.Scale(fator, 4) @ Matrix.Translation(-centro) @ boia.matrix_world
altura = dimensoes.z*fator
principal.data.energy = 1000
preenchimento.data.energy = 155
recorte.data.energy = 1750
luz("Reflexo da boia", (1, 3.3, 3), (0, 0, .2), 260, 6, 2, (.67, .84, .75))
cena.view_settings.exposure = .22
cam.data.dof.use_dof = False
cam.data.shift_x = -.018
cam.data.shift_y = -.086
cam.data.lens = 51
for i, posicao in enumerate(((3.9, -7.5, 3.3+altura*.14), (-4.7, -7.05, 3.35+altura*.13))):
    cam.location = posicao
    alvo = Vector((0, 0, altura*.50))
    cam.rotation_euler = (alvo-cam.location).to_track_quat("-Z", "Y").to_euler()
    renderizar(f"boia-{i}")
