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
parser.add_argument("--apenas-hero", action="store_true")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
args.saida.mkdir(parents=True, exist_ok=True)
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
# Mantém o arranjo da bancada. As duas mangueiras têm encaixes visíveis para
# explicar o trajeto ilustrativo sem estabelecer ligações elétricas.
codigo = escopo["codigo"].replace(
    "line([(px+.07,ey+.55,pz),(px+.07,ey+1.35,pz),(qx,ey+1.39,qz),(qx,ey+1.08,qz)],.043,'tube',10)",
    "pass"
).replace(
    "line([(qx-.13,ey+1.08,qz),(qx-.13,ey+1.78,qz),(ax+.30,y+2.00,az-.7),(ax+.30,y+1.78,az-.7)],.045,'tube',10)",
    "pass"
)
codigo += """
mat('elastomero',(.021,.025,.023),.65)
mat('latonado',(.29,.20,.09),.33,.82)
mat('aluminio',(.29,.32,.33),.37,.78)
mat('parafuso',(.24,.25,.24),.31,.83)
mat('rele_azul',(.024,.074,.125),.42)
mat('isolador',(.038,.20,.17),.44)
mat('tampa_pom',(.032,.039,.035),.35)
grupo="bancada"
for x in (bx-3.35,bx+3.35):
 for z in (bz-1.10,bz+1.10):
  box((x,.046,z),(.290,.100,.29),'elastomero')
  rod((x-.16,.19,z),(x-.135,.19,z),.034,'parafuso',12)
grupo="mangueira"
rota = [((px+.07,ey+.49,pz),(px+.07,ey+.73,pz),(px+.01,ey+1.25,.41),(2.91,ey+1.56,-.32),(1.88,ey+1.76,-.70),(.46,ey+1.89,-.64),(ax+.30,y+2.10,az-.68),(ax+.30,y+1.71,az-.68)),
        ((qx+.16,ey+1.06,qz),(qx+.16,ey+1.26,qz),(qx+.60,ey+1.29,.13),(qx+.69,ey+.66,.43),(qx+.53,ey+.28,.82),(px+.33,ey+.22,pz))]
curvas_mangueiras=[]
for caminho in rota:
 pontos=np.array([caminho[0],*caminho,caminho[-1]])
 curva=[]
 for k in range(1,len(pontos)-2):
  a,b,c,d=pontos[k-1:k+3]
  for t in np.linspace(0,1,9,endpoint=False):
   curva.append(.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t))
 curva.append(pontos[-1])
 curvas_mangueiras.append(curva)
for a,b in [((qx+.16,ey+1.04,qz),(qx+.16,ey+1.17,qz)),((px+.07,ey+.46,pz),(px+.07,ey+.59,pz)),
            ((px+.32,ey+.22,pz),(px+.45,ey+.225,pz)),((ax+.30,y+1.80,az-.68),(ax+.30,y+1.925,az-.68))]:
 rod(a,b,.061,'aluminio',18)
grupo="boia"
box((fx,y+1.74,fz),(.43,.085,.37),'elastomero')
for x in (fx-.14,fx+.14):
 rod((x,y+1.74,fz),(x,y+1.80,fz),.037,'parafuso',16)
rod((fx,y+.69,fz),(fx,y+.77,fz),.107,'tampa_pom',22)
rod((fx,y+.93,fz),(fx,y+.96,fz),.136,'tampa_pom',26)
grupo="rele"
box((rx,ey+.391,rz),(.443,.036,.33),'rele_azul')
for k,offset in enumerate((-.12,0,.12)):
 x=rx+.361
 box((x,ey+.23,rz+offset),(.16,.172,.105),'isolador')
 rod((x,ey+.318,rz+offset),(x,ey+.328,rz+offset),.032,'parafuso',18)
 box((x,ey+.33,rz+offset),(.041,.003,.008),'port')
grupo="bomba"
for k in range(7):
 box((px-.21+k*.068,ey+.206,pz+.264),(.024,.118,.010),'port')
grupo="lcd"
for k in range(16):
 for j in range(2):
  box((lx-.399+k*.053,ey+.503+(j-.5)*.091,lz+.171),(.039,.06,.0019),'maskpcb')
for dx in (-.49,.49):
 box((lx+dx,ey+.049,lz+.10),(.15,.082,.30),'elastomero')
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
        if nome == "tube":
            bs = mat.node_tree.nodes.get("Principled BSDF")
            bs.inputs["Base Color"].default_value = (.235,.28,.254,1)
            bs.inputs["Transmission Weight"].default_value = .23
            bs.inputs["Roughness"].default_value = .34
        materiais[nome] = mat
    return materiais[nome]


for (secao,nome),(vertices,faces) in escopo["batches"].items():
    if secao not in partes or not faces or (secao == "arduino" and nome != "wooddark"):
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
    elif nome.startswith("wood") or nome in {"black","pcb","iron","elastomero","rele_azul","isolador","lens"}:
        bisel=objeto.modifiers.new("Bisel de material","BEVEL")
        bisel.width=.018 if nome.startswith("wood") else .009
        bisel.segments=3
        bisel.limit_method="ANGLE"

for i,pontos in enumerate(escopo["curvas_mangueiras"]):
    curva = bpy.data.curves.new(f"Mangueira {i+1}","CURVE")
    curva.dimensions = "3D"
    curva.bevel_depth = .044
    curva.bevel_resolution = 5
    curva.use_fill_caps = True
    spline = curva.splines.new("POLY")
    spline.points.add(len(pontos)-1)
    for no,p in zip(spline.points,pontos):
        no.co = (*ponto(p),1)
    obj = bpy.data.objects.new(curva.name,curva)
    cena.collection.objects.link(obj)
    obj.parent = grupo("mangueira")
    curva.materials.append(preparar_material("tube"))

antes=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=str(args.arduino.resolve()))
importados=set(bpy.data.objects)-antes
escala=Matrix.Scale(.019,4)
deslocamento=Matrix.Translation(ponto((1.40,1.715,.54)))
for obj in importados:
    if obj.parent not in importados:
        obj.matrix_world=deslocamento @ escala @ obj.matrix_world
        obj.parent=grupo("arduino")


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
    bs.inputs["Roughness"].default_value=.61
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
    rampa.color_ramp.elements[1].color=(.026,.029,.032,1)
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
    relevo.inputs["Strength"].default_value=.27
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


mundo()
chao=piso()
key=luz("Softbox principal",(-3.9,-4.5,7.1),(0,0,1.5),1350,6.7,3.4,(1,.92,.78))
fill=luz("Preenchimento",(6.9,-2.4,4.1),(1,0,1.8),340,4.5,4.1,(.78,.88,1))
rim=luz("Recorte e vidro",(1.7,3.75,6.0),(1.0,0,2.1),1770,6.2,1.45,(.81,.91,1))
cam=bpy.data.objects.new("Câmera de produto",bpy.data.cameras.new("Câmera de produto"))
cena.collection.objects.link(cam)
cena.camera=cam
cam.data.sensor_fit="VERTICAL"
cam.data.sensor_height=32
cam.data.clip_start=.03
cam.data.clip_end=275

ancoras = {
    "aquario":(-1.53,2.43,.76),"jiboia":(-.71,3.84,.14),"boia":(.078,3.27,.723),
    "arduino":(1.39,1.98,.63),"rele":(2.59,2.105,.79),"bomba":(3.35,1.96,1.11),
    "mangueira":(1.92,3.43,-.72),"lcd":(1.63,2.27,-.244),"reservatorio":(3.66,2.68,-.32),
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
    uv=world_to_camera_view(cena,cam,ponto(p))
    return [round(uv.x,4),round(1-uv.y,4)]


mapa=[]
for i,vista in enumerate(vistas):
    camera(*vista)
    mapa.append({nome:projecao(p) for nome,p in ancoras.items()})
    if not args.pecas:
        fotografar(f"bancada-{i}")
    if args.apenas_hero:
        break
(args.saida/"ancoras.json").write_text(json.dumps(mapa,indent=2),encoding="utf-8")
camera(*vistas[0])
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str((args.saida/"bancada.blend").resolve()),compress=True)
