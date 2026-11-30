"""Renderiza a estufa do pacote com Blender. Nenhuma dependência no Electron."""
import argparse
import math
from pathlib import Path
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

parser = argparse.ArgumentParser()
parser.add_argument("geometria", type=Path)
parser.add_argument("saida", type=Path)
parser.add_argument("--largura", type=int, default=2560)
parser.add_argument("--amostras", type=int, default=32)
parser.add_argument("--cpu", action="store_true")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.render.engine = "CYCLES"
cena.cycles.samples = args.amostras
cena.cycles.use_denoising = True
cena.cycles.max_bounces = 9
cena.cycles.transmission_bounces = 8
cena.cycles.transparent_max_bounces = 10
if not args.cpu:
    try:
        preferencias = bpy.context.preferences.addons["cycles"].preferences
        preferencias.compute_device_type = "CUDA"
        preferencias.refresh_devices()
        if any(d.type == "CUDA" for d in preferencias.devices):
            for dispositivo in preferencias.devices:
                dispositivo.use = dispositivo.type == "CUDA"
            cena.cycles.device = "GPU"
    except (RuntimeError, TypeError):
        pass
print("Dispositivo:", cena.cycles.device, flush=True)
cena.render.resolution_x = args.largura
cena.render.resolution_y = round(args.largura / 1.6)
cena.render.resolution_percentage = 100
cena.view_settings.view_transform = "AgX"
cena.view_settings.look = "AgX - Medium High Contrast"
cena.view_settings.exposure = .35
cena.world = bpy.data.worlds.new("Luz difusa da estufa")
cena.world.use_nodes = True
cena.world.node_tree.nodes["Background"].inputs[0].default_value = (.60, .73, .90, 1)
cena.world.node_tree.nodes["Background"].inputs[1].default_value = .31

# Extrai a parte declarativa da geometria original. A câmera, os grupos e seus
# parâmetros são compartilhados com o pacote que o usuário aprovou.
fonte = args.geometria.read_text(encoding="utf-8")
inicio = fonte.index("# group mesh geometry")
fim = fonte.index("# geometry assembly")
codigo = fonte[inicio:fim]
codigo = codigo.replace("segments=8", "segments=12")
codigo = codigo.replace("for side in [-1,0,1]:pts.append(tuple(mid+u*side*wid+w*abs(side)*wid*fold))",
    """for side in [-1,-.72,-.38,0,.38,.72,1]:
   curva=abs(side)**1.35*wid*fold+side*math.sin(t*math.tau)*wid*.14
   pts.append(tuple(mid+u*side*wid+w*curva))""")
codigo = codigo.replace("for i in range(2):f=(j*3+i,j*3+i+1,(j+1)*3+i+1,(j+1)*3+i);faces.append(f)",
    "for i in range(6):f=(j*7+i,j*7+i+1,(j+1)*7+i+1,(j+1)*7+i);faces.append(f)")
codigo = codigo.replace("if L>.35: line([pts[j*3+1] for j in range(segments+1)],min(.008,L*.012),'root',5)",
    """if L>.32:
  line([pts[j*7+3] for j in range(1,segments)],min(.004,L*.006),'leafvein',5)
  if L>.48 and -.9<a[0]<-.15 and -.7<a[2]<.8 and a[1]>2.2:
   for k in range(3,9,2):
    p=np.array(pts[k*7+3])+w*.002
    for edge in (0,6):
     q=np.array(pts[(k+2)*7+edge])+w*.002
     line([p,(p+q)/2+w*.003,q],.0017,'leafvein',4)""")
codigo = codigo.replace("box((ax,y+.18,az),(w-.08,.18,d-.08),'soil')",
    "box((ax,y+.13,az),(w-.08,.085,d-.08),'riverbed')")
codigo = codigo.replace("box((ax,y+.78,az),(w-.06,.018,d-.06),'water')",
    "box((ax,y+.508,az),(w-.057,.55,d-.057),'water')")
codigo = codigo.replace("for k in range(8):\n t=k*.07+.1;pts=", "for k in range(0):\n t=k*.07+.1;pts=")
codigo = codigo.replace("blob((xx,yy,zz),(R.uniform(.35,.7),R.uniform(.3,.6),R.uniform(.4,.75)),'leaf'+str(R.randrange(8)),12,7)",
    """volume=(R.uniform(.35,.7),R.uniform(.3,.6),R.uniform(.4,.75)); tom=R.randrange(8)
  for ramo in range(8):
   phi=ramo*2.399963+j*.57
   alterna=(-1)**ramo
   base=np.array((xx+volume[0]*.32*math.cos(phi),yy+volume[1]*alterna*.4,zz+volume[2]*.28*math.sin(phi)))
   ponta=base+np.array((volume[0]*math.cos(phi),volume[1]*(.46+.4*alterna),volume[2]*math.sin(phi)))
   leaf(base,ponta,volume[0]*(.26+.075*(ramo%3)),'leaf'+str((tom+ramo)%16))""")
codigo = codigo.replace("box((qx,ey+.51,qz),(1.22,1.02,1.28),'glass');box((qx,ey+.51,qz),(1.12,.03,1.18),'water');",
    "box((qx,ey+.285,qz),(1.15,.49,1.21),'water');")
codigo = codigo.replace("for dx in [-.60,.60]:\n for dz in [-.63,.63]:",
    """for dx in [-.60,.60]: box((qx+dx,ey+.51,qz),(.025,1.02,1.27),'glass')
for dz in [-.63,.63]: box((qx,ey+.51,qz+dz),(1.22,1.02,.025),'glass')
for dx in [-.60,.60]:
 for dz in [-.63,.63]:""")
codigo = codigo.replace("line([(x,ty+.086,z),(min(x+L,bx+3.53),ty+.086,z+R.uniform(-.025,.025))],.0025,R.choice(['wooddark','woodlight']),4)",
    "z+=R.uniform(-.025,.025); R.choice(['wooddark','woodlight'])")
codigo = codigo.replace("rod((x-.12,ty-.19,bz+1.41),(x+.12,ty-.19,bz+1.41),.028,'brass')",
    "rod((x-.12,ty-.19,bz+1.43),(x+.12,ty-.19,bz+1.43),.025,'brass'); rod((x-.105,ty-.19,bz+1.37),(x-.105,ty-.19,bz+1.43),.018,'brass'); rod((x+.105,ty-.19,bz+1.37),(x+.105,ty-.19,bz+1.43),.018,'brass')")
codigo += """
mat('leafvein',(.23,.32,.12),.65)
mat('riverbed',(.095,.094,.076),.93)
mat('port',(.017,.021,.020),.68)
mat('maskpcb',(.028,.115,.074),.43)
mat('quartz',(.64,.61,.52),.22,.65)
mat('lens',(.046,.13,.135),.20)
mat('cal',(.72,.70,.52),.72)
mat('darkcap',(.029,.034,.041),.28,.35)
mat('window',(.83,.93,.87),.16)
# Árvores além das janelas ocupam o fundo com copas recortadas em escalas diferentes.
for camada in range(2):
 for k in range(14):
  xx=-13+k*1.9
  zz=-10-camada*3.1
  hh=3.1+1.4*math.sin(k*2.1+camada)+camada*2
  rod((xx,0,zz),(xx+.24,hh,zz),.14,'wooddark',9,.03)
  for ramo in range(32):
   ang=ramo*2.399963
   a=np.array((xx+.34*math.cos(ang),hh*(.54+.5*(ramo%11)/11),zz+.45*math.sin(ang)))
   b=a+np.array((math.cos(ang)*1.25,.26+.48*math.sin(ang),math.sin(ang)*.85))
   leaf(a,b,.25+.04*(ramo%4),'leaf'+str((ramo+k)%12))
# A vegetação do outro lado das janelas da parede esquerda tem planos próprios.
# Amostras determinísticas mantêm intactas as posições originais da bancada.
for zona in range(10):
 zz=-6+zona*1.21
 xx=-8.85-.45*math.sin(zona*1.7)
 plant(xx,.42,zz,1.52+(.21*(zona%3)),11,zona%2==0)
 if zona%3!=1:
  hh=3.2+.5*math.sin(zona)
  rod((xx,0,zz),(xx+.20,hh,zz),.103,'wooddark',9,.03)
  for i in range(19):
   ang=i*2.399963
   a=np.array((xx+.2,1.55+1.45*(i%9)/8,zz))
   b=a+np.array((math.cos(ang)*.81,.52,math.sin(ang)*1.04))
   leaf(a,b,.19+.058*(i%3),'leaf'+str((i+zona)%12))
for k in range(6):
 for yy in (1.81,3.29,4.79):
  box((-7.50,yy,-4.28+k*1.45),(.009,1.38,1.35),'window')
# USB frontal com tomada e língua; moldura, flange e duas aberturas laterais.
box((ex-.56,ey+.232,ez+.306),(.246,.133,.008),'port')
box((ex-.56,ey+.209,ez+.311),(.169,.037,.028),'cal')
for dx in (-.080,-.043,.043,.080):
 box((ex-.56+dx,ey+.222,ez+.321),(.012,.008,.035),'gold')
# Regulador, cristal, capacitores, marcas de solda e trilhas expostas.
box((ex-.31,ey+.152,ez+.18),(.15,.045,.1),'port')
box((ex-.12,ey+.153,ez-.21),(.22,.057,.072),'quartz')
for dx,dz in [(-.22,-.28),(-.31,-.25),(-.43,-.22)]:
 rod((ex+dx,ey+.14,ez+dz),(ex+dx,ey+.26,ez+dz),.045,'darkcap',18)
 rod((ex+dx,ey+.259,ez+dz),(ex+dx,ey+.266,ez+dz),.028,'silver',16)
for j in range(12):
 x=ex-.18+j*.046
 line([(x,ey+.139,ez+.305),(x,ey+.139,ez+.238),(x+.039,ey+.139,ez+.182)],.006,'maskpcb',4)
for dx in [-.58,.58]:
 for dz in [-.34,.34]:
  box((ex+dx,ey+.195,ez+dz),(.067,.006,.013),'port')
# Frente do LCD com janela óptica e fixadores. O visor não tem texto fictício.
box((lx,ey+.50,lz+.166),(.887,.231,.008),'lens')
for dx in (-.53,.53):
 for dy in (-.23,.23):
  rod((lx+dx,ey+.49+dy,lz+.149),(lx+dx,ey+.49+dy,lz+.166),.022,'silver',14)
# Terminais de relé, parafusos e entradas de cabo.
for offset in (-.11,0,.11):
 box((rx+.32,ey+.218,rz+offset),(.129,.139,.080),'maskpcb')
 rod((rx+.32,ey+.29,rz+offset),(rx+.32,ey+.305,rz+offset),.027,'silver',14)
 box((rx+.318,ey+.307,rz+offset),(.037,.008,.010),'port')
for j in range(7):
 rod((px-.21+j*.054,ey+.408,pz-.16),(px-.21+j*.054,ey+.408,pz+.17),.012,'iron',8)
for dx in (-.24,.24):
 for dz in (-.20,.20):
  rod((px+dx,ey+.421,pz+dz),(px+dx,ey+.434,pz+dz),.022,'silver',12)
"""
import numpy as np
import random
escopo = {"np": np, "math": math, "R": random.Random(47), "rng": np.random.default_rng(47)}
exec(compile(codigo, str(args.geometria), "exec"), escopo)

def tex(nodes, links, tipo, escala, coord):
    textura = nodes.new(tipo)
    textura.inputs["Scale"].default_value = escala
    links.new(coord, textura.inputs["Vector"])
    return textura

def material(nome, dados):
    cor, rough, metal, opacidade = dados
    mat = bpy.data.materials.new(nome)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bs = nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*cor, 1)
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metal
    obj = nodes.new("ShaderNodeTexCoord").outputs["Object"]
    if nome == "window":
        bs.inputs["Base Color"].default_value=(.58,.76,.66,1)
        bs.inputs["Roughness"].default_value=.17
        bs.inputs["Metallic"].default_value=.52
        mistura=nodes.new("ShaderNodeMixShader")
        mistura.inputs[0].default_value=.073
        links.new(nodes.new("ShaderNodeBsdfTransparent").outputs[0],mistura.inputs[1])
        links.new(bs.outputs[0],mistura.inputs[2])
        links.new(mistura.outputs[0],nodes.get("Material Output").inputs["Surface"])
        return mat
    if nome in {"glass", "water", "tube"}:
        bs.inputs["Base Color"].default_value = ( .94,.99,.965,1) if nome != "tube" else (.38,.49,.42,1)
        bs.inputs["Transmission Weight"].default_value = 1 if nome != "tube" else .42
        bs.inputs["IOR"].default_value = {"glass":1.46,"water":1.333,"tube":1.46}[nome]
        bs.inputs["Roughness"].default_value = {"glass":.035,"water":.07,"tube":.27}[nome]
        if nome != "water":
            return mat
        volume = nodes.new("ShaderNodeVolumeAbsorption")
        volume.inputs["Color"].default_value = (.60,.83,.72,1)
        volume.inputs["Density"].default_value = .13
        links.new(volume.outputs[0],nodes.get("Material Output").inputs["Volume"])
        n = tex(nodes,links,"ShaderNodeTexNoise",8,obj)
        n.inputs["Detail"].default_value = 2.3
        força, distância = .10,.018
    elif nome.startswith("wood"):
        vet = nodes.new("ShaderNodeVectorMath")
        vet.operation = "MULTIPLY"
        vet.inputs[1].default_value = (.48,10,16)
        links.new(obj,vet.inputs[0])
        n = tex(nodes,links,"ShaderNodeTexNoise",5,vet.outputs["Vector"])
        n.inputs["Detail"].default_value = 3.5
        força, distância = .25,.014
    elif nome.startswith(("leaf","moss")):
        n = tex(nodes,links,"ShaderNodeTexNoise",18,obj)
        n.inputs["Detail"].default_value = 3
        bs.inputs["Subsurface Weight"].default_value = .09
        bs.inputs["Subsurface Radius"].default_value = (.6,1.0,.32)
        bs.inputs["Coat Weight"].default_value = .15
        força, distância = .13,.004
    elif nome in {"edge","lcd","lens"}:
        bs.inputs["Base Color"].default_value = (.13,.24,.23,1) if nome=="edge" else (.026,.115,.11,1)
        bs.inputs["Roughness"].default_value = .21
        bs.inputs["Coat Weight"].default_value = .65
        return mat
    else:
        n = tex(nodes,links,"ShaderNodeTexNoise",27 if nome in {"floor","stone","stone2","ceramic","riverbed"} else 73,obj)
        n.inputs["Detail"].default_value = 3.2
        força, distância = .30,.023 if nome in {"floor","stone","stone2","ceramic","riverbed"} else .006
    if nome != "water":
        rampa=nodes.new("ShaderNodeValToRGB")
        baixo,alto=rampa.color_ramp.elements
        baixo.position=.23
        alto.position=.79
        saturação = .91 if nome.startswith("leaf") else .82
        cor = tuple(v*saturação+sum(cor)/3*(1-saturação) for v in cor)
        if nome.startswith("leaf"):
            cor=tuple(v*.86 for v in cor)
        if nome in {"floor","stone","stone2"}:
            cor=tuple(x*.49 for x in cor)
        if nome.startswith("wood"):
            cor=tuple(x*.73 for x in cor)
        baixo.color=(*(min(v*.49,1) for v in cor),1)
        alto.color=(*(min(v*1.20,1) for v in cor),1)
        links.new(n.outputs["Fac"],rampa.inputs[0])
        links.new(rampa.outputs[0],bs.inputs["Base Color"])
        if nome.startswith("wood"):
            r=nodes.new("ShaderNodeMapRange")
            r.inputs["To Min"].default_value=.40
            r.inputs["To Max"].default_value=.69
            links.new(n.outputs["Fac"],r.inputs[0])
            links.new(r.outputs[0],bs.inputs["Roughness"])
    bump=nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value=força
    bump.inputs["Distance"].default_value=distância
    links.new(n.outputs["Fac"],bump.inputs["Height"])
    links.new(bump.outputs[0],bs.inputs["Normal"])
    return mat

def ponto(p):
    return (p[0],-p[2],p[1])

for nome,(vertices,faces) in escopo["batches"].items():
    if not faces:
        continue
    malha=bpy.data.meshes.new(nome)
    malha.from_pydata([ponto(p) for p in vertices],[],faces)
    malha.validate()
    malha.update()
    obj=bpy.data.objects.new(nome,malha)
    cena.collection.objects.link(obj)
    obj.data.materials.append(material(nome,escopo["materials"][nome]))
    if nome.startswith(("leaf","moss")):
        for pol in malha.polygons:
            pol.use_smooth=True
    if nome.startswith("wood") or nome in {"floor","stone","pcb","chip","silver","black","maskpcb","cal","port","lens"}:
        bevel=obj.modifiers.new("Arestas físicas","BEVEL")
        bevel.width=.015 if nome.startswith("wood") else .005
        bevel.segments=2
        bevel.limit_method="ANGLE"

pos=Vector(ponto((6,4.9,11.7)))
alvo=Vector(ponto((.65,2.23,-.25)))
frente=(alvo-pos).normalized()
direita=frente.cross(Vector((0,0,1))).normalized()
cima=direita.cross(frente).normalized()
cam=bpy.data.objects.new("Câmera do protótipo",bpy.data.cameras.new("Câmera do protótipo"))
cena.collection.objects.link(cam)
cam.location=pos
cam.rotation_euler=Matrix((direita,cima,-frente)).transposed().to_euler()
cam.data.sensor_fit="VERTICAL"
cam.data.sensor_height=32
cam.data.lens=32/(2*math.tan(math.radians(33)/2))
cam.data.shift_x=-.27*1.6/2
cam.data.shift_y=.06/2
cam.data.clip_start=.1
cam.data.clip_end=60
cena.camera=cam
bpy.context.view_layer.update()
for nome,p in {
        "aquario": (-.65,1.65+1.15,.65), "arduino":(1.40,1.68+.25,.54),
        "lcd":(1.70,1.68+.56,-.23), "bomba":(3.35,1.68+.4,.89),
        "reservatorio":(3.62,1.68+.8,-.29)}.items():
    ref=world_to_camera_view(cena,cam,Vector(ponto(p)))
    print(nome, round(ref.x*100,2),round((1-ref.y)*100,2), flush=True)

def luz(nome,tipo,posicao,alvo,energia,cor,abertura):
    data=bpy.data.lights.new(nome,tipo)
    data.energy=energia
    data.color=cor
    if tipo=="AREA":
        data.shape="DISK"
        data.size=abertura
    else:
        data.angle=abertura
    obj=bpy.data.objects.new(nome,data)
    cena.collection.objects.link(obj)
    obj.location=ponto(posicao)
    obj.rotation_euler=(Vector(ponto(alvo))-obj.location).to_track_quat("-Z","Y").to_euler()

luz("Sol filtrado","SUN",(-4,8,-1),(.3,1.6,.7),2.6,(1,.72,.43),.069)
luz("Janela alta","AREA",(-1.5,6.7,1.5),(.5,1.5,.3),780,(1,.73,.48),4.2)
luz("Reflexo de claraboia","AREA",(3,5.2,-2),(0,2,0),440,(.94,.97,1),3.8)
luz("Preenchimento frio","AREA",(2,4.5,6),(.1,1.8,0),280,(.68,.81,1),5)
luz("Janela lateral longa","AREA",(-4,3.5,2),(.4,1.9,0),220,(.80,.87,.95),3)

# O plano externo recebe apenas uma névoa curta. Não há pós-processamento
# sobre a bancada, nem mancha colorida aplicada sobre o JPEG.
bpy.ops.mesh.primitive_cube_add(size=1, location=(0,9,3.5))
exterior=bpy.context.object
exterior.name="Atmosfera além do vidro"
exterior.scale=(27,7.8,7.4)
nevoa=bpy.data.materials.new("Ar exterior")
nevoa.use_nodes=True
nos=nevoa.node_tree.nodes
nos.remove(nos.get("Principled BSDF"))
volume=nos.new("ShaderNodeVolumeScatter")
volume.inputs["Color"].default_value=(.84,.88,.75,1)
volume.inputs["Density"].default_value=.022
volume.inputs["Anisotropy"].default_value=.23
nevoa.node_tree.links.new(volume.outputs[0],nos.get("Material Output").inputs["Volume"])
exterior.data.materials.append(nevoa)

cena.render.image_settings.file_format="JPEG"
cena.render.image_settings.quality=92
args.saida.parent.mkdir(parents=True,exist_ok=True)
cena.render.filepath=str(args.saida.resolve())
bpy.ops.render.render(write_still=True)
