"""Gera o GLB, o Blender editável e três fotografias Cycles da edição."""
import argparse
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
for nome in ("eagle","fonte","hdri","saida"):
    parser.add_argument(nome,type=Path)
parser.add_argument("--pylib",type=Path)
parser.add_argument("--render",action="store_true")
parser.add_argument("--amostras",type=int,default=40)
args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
if args.pylib:
    sys.path.insert(0,str(args.pylib))
sys.path.insert(0,str(Path(__file__).parent))
sys.dont_write_bytecode=True
from placa import Placa, Malhas, componentes, linear, material, texturas

bpy.ops.wm.read_factory_settings(use_empty=True)
destino = args.saida.resolve()
atlas = destino/"atlas"
atlas.mkdir(parents=True,exist_ok=True)
placa = Placa(args.eagle)
texturas(placa,atlas,args.fonte)
aleacoes = {
    "topo":((35,111,119),.38,0), "verso":((29,94,105),.42,0),
    "fibra":((159,145,105),.62,0), "cobre":((189,152,71),.29,.78),
    "contato":((189,193,188),.29,.87), "latão":((186,144,60),.32,.86),
    "aço":((172,179,180),.31,.86), "alumínio":((175,179,179),.33,.82),
    "costura":((78,81,78),.4,.63), "conector":((36,36,39),.38,0),
    "poço":((18,18,21),.63,0), "soquete":((41,42,42),.51,0),
    "encapsulamento":((45,47,47),.48,0),"marca":((30,33,34),.55,0),
    "atuador":((124,86,62),.45,0),"isolante":((211,209,188),.38,0),
    "resina":((210,177,110),.31,0),"ceramica":((140,117,93),.44,0),
    "dip":((40,41,42),.53,0),"cap":((170,182,181),.32,.47),"legendas":((38,39,42),.46,0),
}
superficies = {id:material(id,cor,r,m,atlas/f"{id}.png" if id in {"topo","verso","dip","cap","legendas"} else None,
                           id in {"topo","verso"}) for id,(cor,r,m) in aleacoes.items()}
malhas=Malhas(superficies)
componentes(placa,malhas)
malhas.objetos()
bpy.ops.export_scene.gltf(filepath=str(destino/"uno-r3.glb"),export_format="GLB",
                         export_cameras=False,export_lights=False,export_image_format="AUTO")


def mirar(objeto, ponto):
    objeto.rotation_euler = (Vector(ponto)-objeto.location).to_track_quat("-Z","Y").to_euler()


def area(nome, posicao, energia, w,d,cor, alvo=(0,0,0)):
    data=bpy.data.lights.new(nome,"AREA")
    data.shape="RECTANGLE"
    data.energy=energia
    data.size=w
    data.size_y=d
    data.color=cor
    obj=bpy.data.objects.new(nome,data)
    bpy.context.collection.objects.link(obj)
    obj.location=posicao
    mirar(obj,alvo)


def estudio():
    cena=bpy.context.scene
    cena.render.engine="CYCLES"
    cena.cycles.samples=args.amostras
    cena.cycles.use_denoising=True
    cena.cycles.max_bounces=5
    try:
        prefs=bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type="CUDA"
        prefs.refresh_devices()
        for device in prefs.devices:
            device.use=device.type=="CUDA"
        if any(device.use for device in prefs.devices):
            cena.cycles.device="GPU"
    except (AttributeError,TypeError,ValueError):
        pass
    cena.render.resolution_x=1440
    cena.render.resolution_y=900
    cena.render.resolution_percentage=100
    cena.render.image_settings.file_format="JPEG"
    cena.render.image_settings.quality=92
    cena.view_settings.view_transform="AgX"
    cena.view_settings.look="AgX - Medium High Contrast"

    mundo=bpy.data.worlds.new("Ambiente de estúdio")
    cena.world=mundo
    mundo.use_nodes=True
    nos=mundo.node_tree.nodes
    nos.clear()
    ligar=mundo.node_tree.links.new
    ambiente=nos.new("ShaderNodeTexEnvironment")
    ambiente.image=bpy.data.images.load(str(args.hdri.resolve()),check_existing=True)
    ambiente.image.pack()
    hdr=nos.new("ShaderNodeBackground")
    hdr.inputs["Strength"].default_value=.31
    ligar(ambiente.outputs["Color"],hdr.inputs["Color"])
    escuro=nos.new("ShaderNodeBackground")
    escuro.inputs["Color"].default_value=(*linear((5,6,7)),1)
    mistura=nos.new("ShaderNodeMixShader")
    ligar(nos.new("ShaderNodeLightPath").outputs["Is Camera Ray"],mistura.inputs[0])
    ligar(hdr.outputs[0],mistura.inputs[1])
    ligar(escuro.outputs[0],mistura.inputs[2])
    ligar(mistura.outputs[0],nos.new("ShaderNodeOutputWorld").inputs[0])

    piso=material("Concreto grafite",(27,30,31),.81)
    nos=piso.node_tree.nodes
    ligar=piso.node_tree.links.new
    bs=nos.get("Principled BSDF")
    uv=nos.new("ShaderNodeTexCoord")
    granito=nos.new("ShaderNodeTexNoise")
    granito.inputs["Scale"].default_value=.24
    granito.inputs["Detail"].default_value=6
    ligar(uv.outputs["Object"],granito.inputs["Vector"])
    rampa=nos.new("ShaderNodeValToRGB")
    rampa.color_ramp.elements[0].color=(*linear((13,15,16)),1)
    rampa.color_ramp.elements[1].color=(*linear((45,47,47)),1)
    ligar(granito.outputs["Fac"],rampa.inputs[0])
    distancia=nos.new("ShaderNodeVectorMath")
    distancia.operation="LENGTH"
    ligar(uv.outputs["Object"],distancia.inputs[0])
    queda=nos.new("ShaderNodeMapRange")
    queda.interpolation_type="SMOOTHSTEP"
    queda.inputs["From Min"].default_value=40
    queda.inputs["From Max"].default_value=220
    ligar(distancia.outputs["Value"],queda.inputs["Value"])
    misturar=nos.new("ShaderNodeMixRGB")
    misturar.inputs[2].default_value=(*linear((4,5,6)),1)
    ligar(queda.outputs[0],misturar.inputs[0])
    ligar(rampa.outputs["Color"],misturar.inputs[1])
    ligar(misturar.outputs[0],bs.inputs["Base Color"])
    rugosidade=nos.new("ShaderNodeBump")
    rugosidade.inputs["Strength"].default_value=.23
    rugosidade.inputs["Distance"].default_value=.23
    ligar(granito.outputs["Fac"],rugosidade.inputs["Height"])
    ligar(rugosidade.outputs["Normal"],bs.inputs["Normal"])
    bpy.ops.mesh.primitive_plane_add(size=1600,location=(0,0,0))
    bpy.context.object.name="Piso de concreto"
    bpy.context.object.data.materials.append(piso)

    area("Key larga",(-68,-48,108),55000,125,68,(1,.935,.84))
    area("Preenchimento",(61,-43,60),9000,76,65,(.80,.89,1))
    area("Recorte da placa",(19,74,63),29000,116,28,(.86,.94,1))
    bpy.ops.object.camera_add()
    cena.camera=bpy.context.object
    cena.camera.data.lens=37
    cena.camera.data.clip_end=4000
    return cena


cena = estudio()
poses = [("tres-quartos",(-92,-115,76),(1,0,3)),
         ("conectores",(-98,94,68),(-5,1,3)),
         ("pinos",(27,-58,46),(14,-14,5))]
for nome,pos,alvo in poses:
    cena.camera.location=pos
    mirar(cena.camera,alvo)
    bpy.context.view_layer.update()
    if args.render:
        cena.render.filepath=str(destino/f"{nome}.jpg")
        bpy.ops.render.render(write_still=True)
cena.camera.location=poses[0][1]
mirar(cena.camera,poses[0][2])
cena.render.filepath="//tres-quartos.jpg"
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(destino/"uno-estudio.blend"),compress=True)
