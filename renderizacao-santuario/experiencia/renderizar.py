"""Renderiza a bancada e as vistas de inspeção em Cycles, fora do Electron."""
import argparse
import json
import math
from pathlib import Path
import random
import sys

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

parser = argparse.ArgumentParser()
for nome in ("geometria", "arduino", "hdri", "concreto", "saida"):
    parser.add_argument(nome, type=Path)
parser.add_argument("--largura", type=int, default=2560)
parser.add_argument("--amostras", type=int, default=48)
parser.add_argument("--pecas", action="store_true")
parser.add_argument("--somente", nargs="+", metavar="PEÇA")
parser.add_argument("--apenas-hero", action="store_true")
parser.add_argument("--estufa", action="store_true")
parser.add_argument("--living", nargs="+", choices=["dia", "entardecer", "noite"])
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
args.saida.mkdir(parents=True, exist_ok=True)
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.dont_write_bytecode=True
from hardware import montar, ajustar_uno
from paisagem import camera_estacao, iluminar, preparar_jardim

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.render.engine = "CYCLES"
cena.cycles.samples = args.amostras
cena.cycles.use_denoising = True
cena.cycles.max_bounces = 9
cena.cycles.transmission_bounces = 8
cena.cycles.transparent_max_bounces = 8
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "CUDA"
    prefs.refresh_devices()
    for dispositivo in prefs.devices:
        dispositivo.use = dispositivo.type == "CUDA"
    if any(d.use for d in prefs.devices):
        cena.cycles.device = "GPU"
except (RuntimeError, TypeError, ValueError):
    pass
cena.render.resolution_x = args.largura
cena.render.resolution_y = round(args.largura / 1.6)
cena.render.resolution_percentage = 100
cena.render.image_settings.file_format = "PNG"
cena.render.image_settings.color_mode = "RGB"
cena.view_settings.view_transform = "AgX"
cena.view_settings.look = "AgX - Medium High Contrast"
cena.view_settings.exposure = .34

base = Path(__file__).resolve().parents[1]
fonte = args.geometria.read_text(encoding="utf-8")
codigo = fonte[fonte.index("# group mesh geometry"):fonte.index("# geometry assembly")]
refino = (base / "renderizar.py").read_text(encoding="utf-8")
exportador = (base / "exportar-interativo.py").read_text(encoding="utf-8")
escopo = {"codigo": codigo, "np": np, "math": math, "R": random.Random(47),
          "rng": np.random.default_rng(47), "bpy": bpy}
preparo = refino[refino.index('codigo = codigo.replace("segments=8"'):refino.index("import numpy as np")]
exec(compile(preparo, "Revisão das formas originais", "exec"), escopo)
segmentacao = exportador[exportador.index('codigo = escopo["codigo"]'):exportador.index('codigo += """')]
exec(compile(segmentacao.replace('escopo["codigo"]', "codigo"), "Grupos de malha aprovados", "exec"), escopo)
codigo = escopo["codigo"] + """
mat('elastomero',(.021,.025,.023),.65)
mat('parafuso',(.24,.25,.24),.31,.83)
grupo="bancada"
for x in (bx-3.35,bx+3.35):
 for z in (bz-1.10,bz+1.10):
  box((x,.046,z),(.290,.100,.29),'elastomero')
  rod((x-.16,.19,z),(x-.135,.19,z),.034,'parafuso',12)
"""
escopo["grupo"] = "estufa"
exec(compile(codigo, "Geometria da bancada", "exec"), escopo)
exec(refino[refino.index("def tex("):refino.index("\ndef ponto(")], escopo)
criar_material = escopo["material"]
grupos = {}
materiais = {}
partes = ("bancada", "aquario", "jiboia", "boia", "arduino", "rele", "bomba", "mangueira", "lcd", "reservatorio")


def ponto(p):
    return Vector((p[0], -p[2], p[1]))


def grupo(nome):
    if nome not in grupos:
        no = bpy.data.objects.new(nome, None)
        cena.collection.objects.link(no)
        grupos[nome] = no
    return grupos[nome]


def preparar_material(nome):
    if nome not in materiais:
        dados = escopo["materials"][nome]
        if nome == "wood":
            dados = ((.185,.115,.075),.48,0,1)
        elif nome == "iron":
            dados = ((.052,.063,.064),.46,.67,1)
        elif nome.startswith("leaf"):
            cor, aspereza, metal, opacidade = dados
            dados = (tuple(v*1.12 for v in cor),aspereza,metal,opacidade)
        mat = criar_material(nome,dados)
        materiais[nome] = mat
    return materiais[nome]


secoes={"bancada","aquario","jiboia","arduino"}
if args.estufa:
    secoes.update(("estufa","jardim"))
for (secao,nome),(vertices,faces) in escopo["batches"].items():
    if secao not in secoes or not faces or (secao=="arduino" and nome!="wooddark"):
        continue
    malha = bpy.data.meshes.new(secao+"_"+nome)
    malha.from_pydata([ponto(p) for p in vertices],[],faces)
    malha.validate()
    malha.update()
    objeto = bpy.data.objects.new(malha.name,malha)
    cena.collection.objects.link(objeto)
    objeto.parent=grupo(secao)
    objeto.data.materials.append(preparar_material(nome))
    if nome.startswith(("leaf","moss")) or nome in {"root","tube","wire","leafvein"}:
        for pol in malha.polygons:
            pol.use_smooth=True
    elif nome.startswith("wood") or nome in {"black","pcb","iron","elastomero","rele_azul","isolador","lens","corpo_bomba","placa_rele"}:
        bisel=objeto.modifiers.new("Bisel de material","BEVEL")
        bisel.width=.018 if nome.startswith("wood") else .009
        bisel.segments=3
        bisel.limit_method="ANGLE"

montar(grupo)

antes=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=str(args.arduino.resolve()))
importados=set(bpy.data.objects)-antes
escala=Matrix.Scale(.019,4)
deslocamento=Matrix.Translation(ponto((1.40,1.715,.54)))
for obj in importados:
    if obj.parent not in importados:
        obj.matrix_world=deslocamento @ escala @ obj.matrix_world
        obj.parent=grupo("arduino")
ajustar_uno(importados)
bpy.context.view_layer.update()
poses={id:raiz.matrix_world.copy() for id,raiz in grupos.items()}


def mundo():
    cena.world = bpy.data.worlds.new("Estúdio · Story Studio 02")
    cena.world.use_nodes = True
    nodes, links = cena.world.node_tree.nodes, cena.world.node_tree.links
    nodes.clear()
    env=nodes.new("ShaderNodeTexEnvironment")
    env.image=bpy.data.images.load(str(args.hdri.resolve()))
    env.image.pack()
    hdr=nodes.new("ShaderNodeBackground")
    hdr.inputs["Strength"].default_value=.27
    links.new(env.outputs["Color"],hdr.inputs["Color"])
    escuro=nodes.new("ShaderNodeBackground")
    escuro.inputs["Color"].default_value=(.0015,.0018,.0021,1)
    troca=nodes.new("ShaderNodeMixShader")
    links.new(nodes.new("ShaderNodeLightPath").outputs["Is Camera Ray"],troca.inputs[0])
    links.new(hdr.outputs[0],troca.inputs[1])
    links.new(escuro.outputs[0],troca.inputs[2])
    links.new(troca.outputs[0],nodes.new("ShaderNodeOutputWorld").inputs[0])


def piso():
    bpy.ops.mesh.primitive_plane_add(size=260,location=(0,0,-.008))
    obj=bpy.context.object
    obj.name="Concreto grafite"
    mat=bpy.data.materials.new(obj.name)
    mat.use_nodes=True
    obj.data.materials.append(mat)
    nodes, links=mat.node_tree.nodes, mat.node_tree.links
    bs=nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value=.69
    bs.inputs["Specular IOR Level"].default_value=.28
    coords=nodes.new("ShaderNodeTexCoord")
    mapping=nodes.new("ShaderNodeVectorMath")
    mapping.operation="SCALE"
    mapping.inputs["Scale"].default_value=.22
    links.new(coords.outputs["Object"],mapping.inputs[0])
    img=nodes.new("ShaderNodeTexImage")
    img.image=bpy.data.images.load(str(args.concreto.resolve()))
    img.image.colorspace_settings.name="Non-Color"
    img.image.pack()
    links.new(mapping.outputs[0],img.inputs["Vector"])
    rampa=nodes.new("ShaderNodeValToRGB")
    rampa.color_ramp.elements[0].position=.22
    rampa.color_ramp.elements[0].color=(.006,.007,.009,1)
    rampa.color_ramp.elements[1].position=.82
    rampa.color_ramp.elements[1].color=(.019,.022,.024,1)
    links.new(img.outputs[0],rampa.inputs[0])
    dist=nodes.new("ShaderNodeVectorMath")
    dist.operation="LENGTH"
    links.new(coords.outputs["Object"],dist.inputs[0])
    queda=nodes.new("ShaderNodeMapRange")
    queda.interpolation_type="SMOOTHSTEP"
    queda.inputs["From Min"].default_value=4.2
    queda.inputs["From Max"].default_value=17
    links.new(dist.outputs["Value"],queda.inputs[0])
    mistura=nodes.new("ShaderNodeMixRGB")
    mistura.inputs[2].default_value=(.0015,.0018,.0021,1)
    links.new(queda.outputs[0],mistura.inputs[0])
    links.new(rampa.outputs[0],mistura.inputs[1])
    links.new(mistura.outputs[0],bs.inputs["Base Color"])
    relevo=nodes.new("ShaderNodeBump")
    relevo.inputs["Strength"].default_value=.20
    relevo.inputs["Distance"].default_value=.054
    links.new(img.outputs[0],relevo.inputs["Height"])
    links.new(relevo.outputs["Normal"],bs.inputs["Normal"])
    borda=nodes.new("ShaderNodeMixShader")
    links.new(queda.outputs[0],borda.inputs[0])
    links.new(bs.outputs[0],borda.inputs[1])
    links.new(nodes.new("ShaderNodeBsdfTransparent").outputs[0],borda.inputs[2])
    links.new(borda.outputs[0],nodes.get("Material Output").inputs["Surface"])
    return obj


def luz(nome, pos, alvo, potencia, largura, altura, cor):
    data=bpy.data.lights.new(nome,"AREA")
    data.energy=potencia
    data.shape="RECTANGLE"
    data.size=largura
    data.size_y=altura
    data.color=cor
    obj=bpy.data.objects.new(nome,data)
    cena.collection.objects.link(obj)
    obj.location=Vector(pos)
    obj.rotation_euler=(Vector(alvo)-obj.location).to_track_quat("-Z","Y").to_euler()
    return obj


if args.estufa:
    cena.world=bpy.data.worlds.new("Luz difusa da estufa")
    cena.world.use_nodes=True
    fundo=cena.world.node_tree.nodes.get("Background")
    fundo.inputs[0].default_value=(.60,.73,.90,1)
    fundo.inputs[1].default_value=.31
    ini=refino.index('def luz(nome,tipo,')
    fim=refino.index('cena.render.image_settings.file_format="JPEG"',ini)
    exec(refino[ini:fim],dict(bpy=bpy,cena=cena,ponto=ponto,Vector=Vector))
else:
    mundo()
    piso()
    key=luz("Softbox principal",(-3.9,-4.5,7.1),(0,0,1.5),1350,6.7,3.4,(1,.92,.78))
    luz("Preenchimento",(6.9,-2.4,4.1),(1,0,1.8),340,4.5,4.1,(.78,.88,1))
    rim=luz("Recorte e vidro",(1.7,3.75,6.0),(1.0,0,2.1),1770,6.2,1.45,(.81,.91,1))
cam=bpy.data.objects.new("Câmera de produto",bpy.data.cameras.new("Câmera de produto"))
cena.collection.objects.link(cam)
cena.camera=cam
cam.data.sensor_fit="VERTICAL"
cam.data.sensor_height=32
cam.data.clip_start=.03
cam.data.clip_end=275

ancoras = {
    "aquario":(-1.53,2.43,.76),"jiboia":(-.71,3.84,.14),"boia":(-.12,2.44,.66),
    "arduino":(1.39,1.98,.63),"rele":(2.38,1.93,.68),"bomba":(3.67,1.93,.08),
    "mangueira":(2.72,3.71,-.52),"lcd":(2.27,2.36,-.27),"reservatorio":(3.69,2.71,.12),
}
vistas = [
    ((5.5,4.83,10.25),(.72,2.03,-.12),36,-.194,-.036),
    ((6,4.9,11.7),(.65,2.23,-.25),33,-.216,.030),
    ((-5.1,4.6,10.95),(.86,2.02,-.01),34,-.190,-.025),
    ((3.35,8.45,8.9),(.82,1.95,.04),35,-.197,-.020),
]


def camera(pos, alvo, fov, sx, sy):
    cam.location=ponto(pos)
    cam.rotation_euler=(ponto(alvo)-cam.location).to_track_quat("-Z","Y").to_euler()
    cam.data.lens=32/(2*math.tan(math.radians(fov)/2))
    cam.data.shift_x=sx
    cam.data.shift_y=sy
    bpy.context.view_layer.update()


def fotografar(nome):
    cena.render.filepath=str((args.saida/nome).resolve())+".png"
    bpy.ops.render.render(write_still=True)


def projecao(p):
    uv=world_to_camera_view(cena,cam,p)
    return [round(uv.x,4),round(1-uv.y,4)]


def descendentes(raiz):
    return [obj for obj in raiz.children_recursive if obj.type in {"MESH","CURVE"}]


def quad_visor():
    matriz=grupos["lcd"].matrix_world
    centro=matriz @ Vector((0,-.112,.40))
    normal=matriz.to_3x3() @ Vector((0,-1,0))
    if normal.normalized().dot((cam.location-centro).normalized())<.22:
        return None
    return [projecao(matriz @ Vector((x,-.112,z))) for x,z in
            [(-.498,.535),(.498,.535),(.498,.265),(-.498,.265)]]


def limites(id):
    coordenadas=[projecao(obj.matrix_world @ Vector(canto))
                 for obj in descendentes(grupos[id])
                 if not obj.name.startswith(("Fio amarelo","Cabo de alimentação","arduino_wooddark"))
                 for canto in obj.bound_box]
    margem=.009
    x,y=zip(*coordenadas)
    return [round(max(0,min(x)-margem),4),round(max(0,min(y)-margem),4),
            round(min(1,max(x)+margem),4),round(min(1,max(y)+margem),4)]


bpy.context.preferences.filepaths.save_version=0
if args.estufa and args.living:
    preparar_jardim()
    quadros = {}
    for periodo in args.living:
        iluminar(cena, periodo)
        cam.data.dof.use_dof=False
        camera(*vistas[1])
        quadros["santuario"]=quad_visor()
        fotografar("santuario" if periodo=="dia" else f"santuario-{periodo}")
        camera_estacao(cam)
        quadros["estacao"]=quad_visor()
        fotografar("estacao" if periodo=="dia" else f"estacao-{periodo}")
    (args.saida/"cameras.json").write_text(json.dumps(quadros,indent=2),encoding="utf-8")
    cam.data.dof.use_dof=False
    camera(*vistas[1])
    iluminar(cena,"dia")
    bpy.ops.wm.save_as_mainfile(filepath=str((args.saida/"living.blend").resolve()),compress=True)
    sys.exit(0)
if args.estufa:
    camera(*vistas[1])
    (args.saida/"visor.json").write_text(json.dumps(quad_visor()),encoding="utf-8")
    fotografar("santuario")
    bpy.ops.wm.save_as_mainfile(filepath=str((args.saida/"estufa.blend").resolve()),compress=True)
    sys.exit(0)

mapa=[]
for i,vista in enumerate(vistas):
    camera(*vista)
    mapa.append({"pontos":{nome:projecao(ponto(p)) for nome,p in ancoras.items()},
                "areas":{nome:limites(nome) for nome in ancoras if nome!="mangueira"},
                "visor":quad_visor()})
    if not args.pecas:
        fotografar(f"bancada-{i}")
    if args.apenas_hero:
        break
(args.saida/"ancoras.json").write_text(json.dumps(mapa,indent=2),encoding="utf-8")
camera(*vistas[0])
if not args.pecas:
    bpy.ops.wm.save_as_mainfile(filepath=str((args.saida/"bancada.blend").resolve()),compress=True)


def enquadrar_peca(nome):
    conjuntos={"aquario":{"aquario","jiboia","boia","suporte_boia","guia_boia"},"reservatorio":{"reservatorio","bomba"}}
    manter=conjuntos.get(nome,{nome})
    orientacao=Matrix.Rotation(math.radians(-66),4,"Y") if nome=="boia" else Matrix.Identity(4)
    bases={id:poses[id] if nome in conjuntos else orientacao for id in manter}
    for id,raiz in grupos.items():
        if id in manter:
            raiz.matrix_world=bases[id]
        for obj in descendentes(raiz):
            obj.hide_render=id not in manter or (nome=="arduino" and obj.name.startswith("arduino_wooddark"))
    bpy.context.view_layer.update()
    canto = [obj.matrix_world @ Vector(p)
             for id in manter for obj in descendentes(grupos[id]) if not obj.hide_render for p in obj.bound_box]
    minimo=Vector(tuple(min(p[i] for p in canto) for i in range(3)))
    maximo=Vector(tuple(max(p[i] for p in canto) for i in range(3)))
    centro=(minimo+maximo)/2
    centro.z=minimo.z
    largura,profundidade,altura=maximo-minimo
    fator=4.65/max(largura,profundidade,altura*1.25)
    matriz=Matrix.Scale(fator,4) @ Matrix.Translation(-centro)
    for id in manter:
        grupos[id].matrix_world=matriz @ bases[id]
    bpy.context.view_layer.update()
    return manter,altura*fator



if args.pecas:
    arquivo=args.saida/"pecas.json"
    pacote=json.loads(arquivo.read_text(encoding="utf-8")) if args.somente and arquivo.exists() else {}
    for nome in ("aquario","boia","arduino","rele","bomba","reservatorio","lcd"):
        if args.somente and nome not in args.somente:
            continue
        key.data.energy=1090 if nome=="arduino" else 1350
        rim.data.energy=1060 if nome=="arduino" else 1770
        manter,altura=enquadrar_peca(nome)
        alvo=(0,altura*.47,0)
        fotos=[
            ("Três quartos",(4.2,3.73+altura*.14,8.8),36,-.215,0),
            ("Outra vista",(-4.7,3.8+altura*.16,8.35),36,-.203,-.009),
        ]
        if nome=="lcd":
            fotos[1]=("Visor em perspectiva",(5.5,4.8,8.6),36,-.195,0)
        elif nome=="arduino":
            fotos[1]=("Vista superior",(2.4,9.4,5.1),38,-.20,-.016)
        elif nome=="aquario":
            fotos[1]=("Ângulo das raízes",(-5.1,3.8,9.2),36,-.20,0)
        elif nome=="bomba":
            # O bocal e o cabo aparecem juntos no primeiro enquadramento.
            frente,verso=fotos
            fotos=[(frente[0],*verso[1:]),(verso[0],*frente[1:])]
        if nome in {"boia","bomba","rele","reservatorio"}:
            alvo=(0,altura*.43,0)
        pacote[nome]=[]
        for i,(label,pos,fov,sx,sy) in enumerate(fotos):
            camera(pos,alvo,fov,sx,sy)
            foto=f"{nome}-{i}"
            dados_foto={"nome":label,"arquivo":foto+".webp"}
            if nome=="lcd":
                dados_foto["visor"]=quad_visor()
            pacote[nome].append(dados_foto)
            fotografar(foto)
        for id in manter:
            grupos[id].matrix_world=poses[id]
    for raiz in grupos.values():
        for obj in descendentes(raiz):
            obj.hide_render=False
    camera(*vistas[0])
    arquivo.write_text(json.dumps(pacote,indent=2),encoding="utf-8")
    bpy.ops.wm.save_as_mainfile(filepath=str((args.saida/"componentes.blend").resolve()),compress=True)
