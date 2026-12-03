"""Constrói a tomada Origin a partir do SVG. Executar com Blender -b -P."""
import math
import re
import sys
from pathlib import Path
from xml.etree import ElementTree

import bpy
from mathutils import Vector

ARQUIVOS = Path(__file__).resolve().parent
DESTINO = Path(sys.argv[sys.argv.index("--") + 1]).resolve()


def cruz(a, b):
    return a.x * b.y - a.y * b.x


def contorno(d):
    """Amostra os segmentos do Potrace sem alterar a silhueta."""
    pontos = []
    atual = None
    for comando, dados in re.findall(r"([MCLZ])([^MCLZ]*)", d):
        valores = list(map(float, re.findall(r"[-+]?\d+(?:\.\d+)?", dados)))
        pares = [Vector((x, -y)) for x, y in zip(valores[::2], valores[1::2])]
        if comando == "C":
            for a, b, c in zip(pares[::3], pares[1::3], pares[2::3]):
                comprimento = (a - atual).length + (b - a).length + (c - b).length
                passos = max(4, math.ceil(comprimento / 2.4))
                for i in range(1, passos + 1):
                    t = i / passos
                    u = 1 - t
                    pontos.append(u**3 * atual + 3*u*u*t*a + 3*u*t*t*b + t**3*c)
                atual = c
        elif pares:
            pontos.extend(pares)
            atual = pares[-1]
    if (pontos[-1] - pontos[0]).length < 0.05:
        pontos.pop()
    if sum(cruz(a, b) for a, b in zip(pontos, pontos[1:] + pontos[:1])) < 0:
        pontos.reverse()
    return pontos


def perfil_interno(pontos):
    """Bevel para dentro. Encurta o raio onde as pontas se estreitam."""
    resultado = []
    segmentos = list(zip(pontos, pontos[1:] + pontos[:1]))
    for i, ponto in enumerate(pontos):
        a = (ponto - pontos[i - 1]).normalized()
        b = (pontos[(i + 1) % len(pontos)] - ponto).normalized()
        interior = Vector((-a.y - b.y, a.x + b.x)).normalized()
        largura = 0.008 / max(0.30, interior.dot(Vector((-a.y, a.x))))
        for inicio, fim in segmentos:
            lado = fim - inicio
            divisor = cruz(interior, lado)
            if abs(divisor) < 1e-9:
                continue
            distancia = cruz(inicio - ponto, lado) / divisor
            posicao = cruz(inicio - ponto, interior) / divisor
            if distancia > 1e-6 and 0 <= posicao <= 1:
                largura = min(largura, distancia * 0.43)
        resultado.append(interior * largura)
    return resultado


def vidro_solido(nome, pontos, material):
    n = len(pontos)
    recuos = perfil_interno(pontos)
    vertices, faces = [], []
    arco = [i * math.pi / 16 for i in range(9)]
    aneis = [(1 - math.cos(a), -0.032 - 0.008 * math.sin(a)) for a in reversed(arco)]
    aneis += [(1 - math.cos(a), 0.032 + 0.008 * math.sin(a)) for a in arco]
    for recuo, z in aneis:
        vertices.extend((*xy, z) for xy in (p + d * recuo for p, d in zip(pontos, recuos)))
    for nivel in range(len(aneis) - 1):
        for i in range(n):
            a, b = nivel * n + i, nivel * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    faces.extend((tuple(reversed(range(n))), tuple(range(len(vertices) - n, len(vertices)))))
    mesh = bpy.data.meshes.new(nome)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for face in mesh.polygons[:-2]:
        face.use_smooth = True
    objeto = bpy.data.objects.new(nome, mesh)
    bpy.context.scene.collection.objects.link(objeto)
    objeto.data.materials.append(material)


def mirar(objeto):
    objeto.rotation_euler = (-objeto.location).to_track_quat("-Z", "Y").to_euler()


def fonte(nome, posicao, tamanho, cor, potencias, temperatura=None):
    dados = bpy.data.lights.new(nome, "AREA")
    dados.shape = "RECTANGLE"
    dados.size, dados.size_y = tamanho
    dados.color = cor
    if temperatura:
        dados.use_temperature = True
        dados.temperature = temperatura
    objeto = bpy.data.objects.new(nome, dados)
    bpy.context.scene.collection.objects.link(objeto)
    objeto.location = posicao
    mirar(objeto)
    for quadro, energia in potencias:
        dados.energy = energia
        dados.keyframe_insert(data_path="energy", frame=quadro)
    return objeto


bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.name = "Origin | Light & Matter"
cena.render.engine = "CYCLES"
cena.cycles.samples = 48
cena.cycles.adaptive_threshold = 0.022
cena.cycles.use_denoising = True
cena.cycles.denoiser = "OPENIMAGEDENOISE"
cena.cycles.denoising_use_gpu = True
cena.cycles.max_bounces = 10
cena.cycles.transmission_bounces = 8
cena.cycles.use_light_tree = False
preferencias = bpy.context.preferences.addons["cycles"].preferences
for tipo in ("OPTIX", "CUDA"):
    try:
        preferencias.compute_device_type = tipo
        preferencias.refresh_devices()
        dispositivos = [d for d in preferencias.devices if d.type == tipo]
        if dispositivos:
            for dispositivo in preferencias.devices:
                dispositivo.use = dispositivo in dispositivos
            cena.cycles.device = "GPU"
            print("Cycles:", tipo, [d.name for d in dispositivos], flush=True)
            break
    except RuntimeError:
        continue

cena.world = bpy.data.worlds.new("Estúdio preto")
cena.world.use_nodes = True
cena.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0
cena.render.film_transparent = True
cena.view_settings.view_transform = "AgX"
cena.render.resolution_x = 1920
cena.render.resolution_y = 1080
cena.render.resolution_percentage = 100
cena.render.image_settings.file_format = "PNG"
cena.render.image_settings.color_mode = "RGBA"
cena.render.use_border = True
cena.render.border_min_x, cena.render.border_max_x = 0.44, 0.56
cena.render.border_min_y, cena.render.border_max_y = 0.44, 0.72
cena.render.fps = 30
cena.frame_end = 108

material = bpy.data.materials.new("Cristal óptico | sálvia")
material.use_nodes = True
nos = material.node_tree.nodes
principled = nos.get("Principled BSDF")
for entrada, valor in {
    "Metallic": 0, "Transmission Weight": 1, "IOR": 1.46,
    "Roughness": 0.075, "Coat Weight": 0, "Emission Strength": 0,
    "Alpha": 1, "Base Color": (1, 1, 1, 1),
}.items():
    principled.inputs[entrada].default_value = valor
absorcao = nos.new("ShaderNodeVolumeAbsorption")
absorcao.location = principled.location + Vector((0, -420))
absorcao.inputs["Color"].default_value = (0.76, 0.91, 0.79, 1)
absorcao.inputs["Density"].default_value = 0.36
material.node_tree.links.new(absorcao.outputs["Volume"], nos.get("Material Output").inputs["Volume"])

svg = ElementTree.parse(ARQUIVOS / "living-leaf.svg")
formas = [contorno(e.get("d")) for e in svg.getroot() if e.tag.endswith("}path")]
total = [v for forma in formas for v in forma]
x0, x1 = min(v.x for v in total), max(v.x for v in total)
y0, y1 = min(v.y for v in total), max(v.y for v in total)
centro = Vector(((x0 + x1) / 2, (y0 + y1) / 2))
for i, forma in enumerate(formas, 1):
    vidro_solido(f"Living Leaf | {i}", [(v - centro) / (y1 - y0) for v in forma], material)

camera = bpy.data.cameras.new("Frontal ortográfica")
camera.type = "ORTHO"
camera.ortho_scale = 1920 / 250
camera_obj = bpy.data.objects.new("Câmera fixa", camera)
cena.collection.objects.link(camera_obj)
camera_obj.location = (0, -90 / 250, 8)
cena.camera = camera_obj

fonte("L1 | marfim", (-1.4, 1.1, 2), (4.8, 3.3), (1, 1, 1),
      [(1, 0), (18, 0), (45, 148), (72, 198), (108, 198)], 4800)
movel = fonte("L2 | faixa sálvia", (1.5, 0.2, 1.4), (0.25, 2.0), (0.57, 0.71, 0.59),
              [(1, 0), (18, 0), (45, 57), (72, 73), (96, 79.2), (108, 79.2)])
contorno_luz = fonte("L3 | contraluz", (0, 1.2, -0.8), (1.55, 2.65), (1, 1, 1),
                     [(1, 0), (18, 71.28), (45, 85), (72, 118.8), (108, 118.8)])
contorno_luz.data.exposure = -2.3
contorno_luz.data.use_nodes = True
difusor = contorno_luz.data.node_tree
geometria = difusor.nodes.new("ShaderNodeNewGeometry")
geometria.location = (-640, 0)
eixos = difusor.nodes.new("ShaderNodeSeparateXYZ")
eixos.location = (-430, 0)
borda = difusor.nodes.new("ShaderNodeMapRange")
borda.label = "Difusão na borda do painel"
borda.location = (-220, 0)
borda.interpolation_type = "SMOOTHSTEP"
borda.inputs["From Max"].default_value = 0.26
difusor.links.new(geometria.outputs["Parametric"], eixos.inputs["Vector"])
difusor.links.new(eixos.outputs["Y"], borda.inputs["Value"])
difusor.links.new(borda.outputs["Result"], difusor.nodes.get("Emission").inputs["Color"])
for quadro, abertura in [(1, 2.65), (18, 2.65), (45, 3.22), (72, 4.82), (108, 4.82)]:
    contorno_luz.data.size_y = abertura
    contorno_luz.data.keyframe_insert(data_path="size_y", frame=quadro)
for quadro, graus in [(1, 35), (18, 35), (45, 0), (72, -35), (108, -35)]:
    angulo = math.radians(graus) + math.atan2(0.2, 1.5)
    raio = math.hypot(1.5, 0.2)
    movel.location = (raio * math.cos(angulo), raio * math.sin(angulo), 1.4)
    mirar(movel)
    movel.keyframe_insert(data_path="location", frame=quadro)
    movel.keyframe_insert(data_path="rotation_euler", frame=quadro)
for quadro, nome in [(1, "Preto"), (18, "Contorno"), (45, "Primeiro recorte"),
                     (72, "Símbolo"), (73, "Entrada ÉDEN"), (96, "Repouso")]:
    cena.timeline_markers.new(nome, frame=quadro)

cena.render.filepath = "//quadros/master_"
cena.frame_set(108)
bpy.ops.wm.save_as_mainfile(filepath=str(DESTINO / "Origin-Light-and-Matter.blend"))
