"""Produção independente Origin: Refraction. Usa a cena Nature Logo como base."""
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Quaternion, Vector


cena = bpy.context.scene
fps = 116375 / 3888
destino = Path(sys.argv[sys.argv.index("--") + 1]).resolve()


def quadro(segundo):
    return round(segundo * fps) + 1


def animar(objeto, propriedade, pontos):
    for segundo, valor in pontos:
        setattr(objeto, propriedade, valor)
        objeto.keyframe_insert(data_path=propriedade, frame=quadro(segundo))


def novo_alvo(nome):
    objeto = bpy.data.objects.new(nome, None)
    cena.collection.objects.link(objeto)
    objeto.empty_display_type = "PLAIN_AXES"
    objeto.empty_display_size = 0.12
    return objeto


camera = cena.camera
camera.name = "Câmera | macro ao frontal"
camera.animation_data_clear()
camera.data.animation_data_clear()
camera.data.type = "PERSP"
camera.data.lens = 85
camera.data.sensor_fit = "HORIZONTAL"
camera.data.sensor_width = 36
camera.data.clip_start = 0.03
camera.data.dof.use_dof = True
camera.data.dof.aperture_blades = 9

alvo = novo_alvo("Enquadramento")
alvo.rotation_euler.x = -math.pi / 2
orientacao = camera.constraints.new("TRACK_TO")
orientacao.target = alvo
orientacao.track_axis = "TRACK_NEGATIVE_Z"
orientacao.up_axis = "UP_Y"
orientacao.use_target_z = True

# O primeiro trecho desliza pela borda superior. O recuo acelera
# durante o crescimento sonoro, antes de pousar no eixo frontal.
for segundo, centro, distancia, azimute, elevacao, foco, abertura in [
    (0.00, (0.105, 0.352, 0.015), 2.20, 30, 10, 2.15, 0.58),
    (0.55, (0.055, 0.33, 0.015), 2.42, 31, 10, 2.44, 0.66),
    (1.38, (-0.16, 0.32, 0.010), 2.95, 25, 7, 2.92, 0.90),
    (2.05, (-0.05, 0.12, 0.005), 5.67, 17, 6, 5.66, 1.80),
    (2.49, (-0.025, -0.04, 0), 7.15, 12, 5, 7.12, 3.90),
    (2.95, (-0.005, -0.22, 0), 10.65, 4, 1.8, 10.65, 7.10),
    (3.33, (0, -0.30, 0), 12.16, 0, 0, 12.16, 12),
    (3.74, (0, -0.30, 0), 12.28, 0, 0, 12.28, 16),
]:
    a, e = map(math.radians, (azimute, elevacao))
    direcao = Vector((math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)))
    animar(alvo, "location", [(segundo, centro)])
    animar(camera, "location", [(segundo, Vector(centro) + distancia * direcao)])
    animar(camera.data.dof, "focus_distance", [(segundo, foco)])
    animar(camera.data.dof, "aperture_fstop", [(segundo, abertura)])

for objeto in list(cena.objects):
    if objeto.type == "LIGHT":
        bpy.data.objects.remove(objeto, do_unlink=True)

material = next(o.data.materials[0] for o in cena.objects if o.name.startswith("Living Leaf"))
principled = material.node_tree.nodes["Principled BSDF"]
principled.inputs["Roughness"].default_value = 0.048
absorcao = material.node_tree.nodes["Volume Absorption"]
absorcao.inputs["Color"].default_value = (0.64, 0.87, 0.71, 1)
absorcao.inputs["Density"].default_value = 0.54


def painel(nome, posicao, tamanho, cor, energia, difusao):
    dados = bpy.data.lights.new(nome, "AREA")
    dados.shape = "RECTANGLE"
    dados.size, dados.size_y = tamanho
    dados.use_nodes = True
    objeto = bpy.data.objects.new(nome, dados)
    cena.collection.objects.link(objeto)
    objeto.location = posicao
    objeto.rotation_euler = (-objeto.location).to_track_quat("-Z", "Y").to_euler()

    arvore = dados.node_tree
    geometria = arvore.nodes.new("ShaderNodeNewGeometry")
    geometria.location = (-650, 0)
    eixos = arvore.nodes.new("ShaderNodeSeparateXYZ")
    eixos.location = (-475, 0)
    rampa = arvore.nodes.new("ShaderNodeValToRGB")
    rampa.location = (-295, 0)
    rampa.color_ramp.interpolation = "EASE"
    for i, (pos, ganho) in enumerate(difusao):
        ponto = rampa.color_ramp.elements[i] if i == 0 else None
        if i == len(difusao) - 1:
            ponto = rampa.color_ramp.elements[-1]
        if ponto is None:
            ponto = rampa.color_ramp.elements.new(pos)
        ponto.position = pos
        ponto.color = tuple(c * ganho for c in cor) + (1,)
    arvore.links.new(geometria.outputs["Parametric"], eixos.inputs[0])
    arvore.links.new(eixos.outputs["Y"], rampa.inputs[0])
    arvore.links.new(rampa.outputs["Color"], arvore.nodes["Emission"].inputs["Color"])
    animar(dados, "energy", energia)
    return objeto


painel("L1 | softbox marfim", (-1.45, 0.84, 0.83), (2.30, 2.80), (1, 0.91, 0.80),
       [(0, 66), (0.55, 85), (1.40, 110), (2.50, 140), (3.30, 161), (4.2, 146)],
       [(0, 0), (.27, .30), (.58, .97), (.89, .58), (1, .03)])
painel("L3 | difusão traseira", (0.10, 0.59, -1.30), (1.65, 3.44), (.71, .89, .76),
       [(0, 22), (0.60, 30), (1.42, 40), (2.50, 26), (3.30, 17),
        (3.80, 14), (6.35, 15.5)],
       [(0, 0), (.23, .12), (.43, .32), (.62, .84), (.79, .77), (1, .03)])
varredura = painel("L2 | régua de luz", (1.00, 0.22, 1.45), (.31, 1.95), (.89, 1, .91),
                  [(0, 17), (.60, 26), (1.40, 41), (2.45, 32), (3.30, 35),
                   (3.80, 20), (6.35, 16)],
                  [(0, 0), (.28, .51), (.49, 1), (.77, .63), (1, 0)])
for segundo, pos, roll in [
    (0, (1.22, 0.34, 1.42), -52), (.65, (1.14, .52, 1.42), -43),
    (1.40, (.82, .63, 1.58), -34), (2.50, (.33, .26, 1.81), -28),
    (3.30, (-.33, .13, 1.83), -26), (3.74, (-.60, .14, 1.69), -24),
    (6.35, (-.70, .17, 1.65), -20),
]:
    varredura.location = pos
    rotacao = (-varredura.location).to_track_quat("-Z", "Y")
    rotacao @= Quaternion((0, 0, 1), math.radians(roll))
    varredura.rotation_euler = rotacao.to_euler()
    varredura.keyframe_insert(data_path="location", frame=quadro(segundo))
    varredura.keyframe_insert(data_path="rotation_euler", frame=quadro(segundo))


def cartao(nome, posicao, largura, altura, cor):
    vertices = [(-largura/2, -altura/2, 0), (largura/2, -altura/2, 0),
                (largura/2, altura/2, 0), (-largura/2, altura/2, 0)]
    mesh = bpy.data.meshes.new(nome)
    mesh.from_pydata(vertices, [], [(0, 1, 2, 3)])
    objeto = bpy.data.objects.new(nome, mesh)
    cena.collection.objects.link(objeto)
    objeto.location = posicao
    objeto.rotation_euler = (-objeto.location).to_track_quat("Z", "Y").to_euler()
    objeto.visible_camera = False
    material_cartao = bpy.data.materials.new(nome)
    material_cartao.use_nodes = True
    bsdf = material_cartao.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*cor, 1)
    bsdf.inputs["Roughness"].default_value = 0.83
    mesh.materials.append(material_cartao)


cartao("Rebatedor | marfim", (-.77, .08, -.47), .41, 1.40, (.77, .72, .64))
cartao("Rebatedor | sálvia", (.68, -.20, -.66), .38, 1.40, (.35, .52, .40))

cena.name = "Origin | Refraction"
cena.render.resolution_x, cena.render.resolution_y = 960, 540
cena.render.resolution_percentage = 100
cena.render.use_border = False
cena.render.filepath = "//quadros/refraction_"
cena.cycles.samples = 48
cena.cycles.adaptive_threshold = .032
cena.timeline_markers.clear()
for segundo, nome in [(0, "Macro"), (.60, "Deslize"), (1.4, "Recuo"),
                     (2.5, "Assentamento"), (3.30, "Acento | símbolo"),
                     (3.74, "Wordmark | tela de espera")]:
    cena.timeline_markers.new(nome, frame=quadro(segundo))

folhas = [o for o in cena.objects if o.name.startswith("Living Leaf")]
for segundo in (0, .6, 1.4, 2.05, 2.5, 3.3, 3.74, 6.30):
    cena.frame_set(quadro(segundo))
    pontos = [world_to_camera_view(cena, camera, o.matrix_world @ v.co)
              for o in folhas for v in o.data.vertices]
    print(f"{segundo:.2f}s | altura projetada {(max(v.y for v in pontos)-min(v.y for v in pontos)):.1%}")
bpy.ops.wm.save_as_mainfile(filepath=str(destino))
