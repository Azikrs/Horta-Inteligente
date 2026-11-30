"""Renderiza o enquadramento da Estação a partir da estufa aprovada.

Uso: blender -b estufa.blend --python estacao.py -- 1600 estacao.png
"""
import sys

import bpy
from mathutils import Vector

largura, destino = sys.argv[-2:]
cena = bpy.context.scene
camera = cena.camera
camera.location = (7.65, -5.8, 3.08)
alvo = Vector((0.8, 0.12, 2.14))
camera.rotation_euler = (alvo - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.lens = 33
camera.data.shift_x = -0.22
camera.data.shift_y = 0.008
camera.data.dof.use_dof = True
camera.data.dof.focus_distance = (Vector((-0.53, -0.12, 2.60)) - camera.location).length
camera.data.dof.aperture_fstop = 1.9

atmosfera = bpy.data.objects.get("Atmosfera além do vidro")
if atmosfera:
    atmosfera.hide_render = True

try:
    preferencias = bpy.context.preferences.addons["cycles"].preferences
    preferencias.compute_device_type = "CUDA"
    preferencias.refresh_devices()
    for dispositivo in preferencias.devices:
        dispositivo.use = dispositivo.type == "CUDA"
    if any(dispositivo.use for dispositivo in preferencias.devices):
        cena.cycles.device = "GPU"
except (RuntimeError, TypeError):
    cena.cycles.device = "CPU"

cena.render.resolution_x = int(largura)
cena.render.resolution_y = round(cena.render.resolution_x / 1.64)
cena.cycles.samples = 22 if cena.render.resolution_x < 1200 else 40
cena.render.image_settings.file_format = "PNG"
cena.render.filepath = destino
bpy.ops.render.render(write_still=True)
