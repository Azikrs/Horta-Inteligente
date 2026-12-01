"""Paisagismo offline para a cena preservada da Living Edition.

blender -b living.blend --python landscape.py -- --saida CAMINHO --previa
blender -b landscape.blend --python landscape.py -- --saida CAMINHO --periodos dia entardecer noite
"""
import argparse
import json
import sys
from math import cos, exp, pi, sin
from pathlib import Path
from random import Random

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from paisagem import camera_estacao, iluminar


def colecao(nome):
    camada = bpy.data.collections.new(nome)
    bpy.context.scene.collection.children.link(camada)
    return camada


def mover(objeto, camada):
    for antiga in list(objeto.users_collection):
        antiga.objects.unlink(objeto)
    camada.objects.link(objeto)


def material(nome, cor, escuro=None, escala=2, rugosidade=.7, folha=False, relevo=.045):
    mat = bpy.data.materials.new(nome)
    mat.diffuse_color = (*cor, 1)
    mat.use_nodes = True
    nos, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nos.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = rugosidade
    bsdf.inputs["Base Color"].default_value = (*cor, 1)
    if folha:
        bsdf.inputs["Subsurface Weight"].default_value = .11
        bsdf.inputs["Subsurface Scale"].default_value = .065
        bsdf.inputs["Specular IOR Level"].default_value = .28
        translucido = nos.new("ShaderNodeBsdfTranslucent")
        translucido.inputs["Color"].default_value = (*cor, 1)
        mistura = nos.new("ShaderNodeMixShader")
        mistura.inputs[0].default_value = .22
        links.new(bsdf.outputs[0], mistura.inputs[1])
        links.new(translucido.outputs[0], mistura.inputs[2])
        links.new(mistura.outputs[0], nos.get("Material Output").inputs["Surface"])
    if escuro:
        ruido = nos.new("ShaderNodeTexNoise")
        ruido.inputs["Scale"].default_value = escala
        ruido.inputs["Detail"].default_value = 3
        links.new(nos.new("ShaderNodeTexCoord").outputs["Object"], ruido.inputs["Vector"])
        rampa = nos.new("ShaderNodeValToRGB")
        rampa.color_ramp.elements[0].color = (*escuro, 1)
        rampa.color_ramp.elements[0].position = .19
        rampa.color_ramp.elements[1].color = (*cor, 1)
        rampa.color_ramp.elements[1].position = .82
        links.new(ruido.outputs["Fac"], rampa.inputs[0])
        links.new(rampa.outputs[0], bsdf.inputs["Base Color"])
        bump = nos.new("ShaderNodeBump")
        bump.inputs["Distance"].default_value = relevo
        bump.inputs["Strength"].default_value = .28
        links.new(ruido.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs[0], bsdf.inputs["Normal"])
    return mat


class Malha:
    def __init__(self):
        self.vertices, self.faces, self.indices = [], [], []

    def adicionar(self, vertices, faces, indice=0):
        inicio = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(inicio+i for i in face) for face in faces)
        self.indices.extend([indice] * len(faces))

    def criar(self, nome, materiais, camada):
        mesh = bpy.data.meshes.new(nome)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        for mat in materiais:
            mesh.materials.append(mat)
        mesh.polygons.foreach_set("material_index", self.indices)
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
        obj = bpy.data.objects.new(nome, mesh)
        camada.objects.link(obj)
        return obj

    def haste(self, pontos, raios, lados=6):
        direcao = (pontos[-1]-pontos[0]).normalized()
        u = direcao.cross(Vector((.44, .57, .17))).normalized()
        v = direcao.cross(u).normalized()
        vertices = [p + (u*cos(a*2*pi/lados)+v*sin(a*2*pi/lados))*raio
                    for p, raio in zip(pontos, raios) for a in range(lados)]
        faces = [(i*lados+j, i*lados+(j+1)%lados, (i+1)*lados+(j+1)%lados, (i+1)*lados+j)
                 for i in range(len(pontos)-1) for j in range(lados)]
        self.adicionar(vertices, faces)

    def folha(self, base, eixo, largura, cor, curvatura=.22, nervura=False):
        comprimento = eixo.length
        lateral = Vector((-eixo.y, eixo.x, 0)).normalized()
        crista = Vector((0, 0, 1))
        vertices = [base]
        perfil = ((.15,.61),(.3,.91),(.46,1),(.62,.93),(.77,.71),(.89,.40)) if nervura else ((.25,.70),(.51,1),(.77,.66))
        for t, w in perfil:
            centro = base + eixo*t + crista*sin(pi*t)*comprimento*curvatura
            torcao = sin(t*8.1+base.x)*largura*.23
            vertices.extend([centro-lateral*largura*w-crista*w*(largura*.16+torcao), centro,
                             centro+lateral*largura*w*.94-crista*w*(largura*.22-torcao)])
        vertices.append(base+eixo)
        faces = [(0,1,2),(0,2,3)]
        for j in range(1,len(vertices)-4,3):
            faces.extend([(j,j+3,j+4,j+1),(j+1,j+4,j+5,j+2)])
        fim=len(vertices)-1
        faces.extend([(fim-3,fim,fim-2),(fim-2,fim,fim-1)])
        self.adicionar(vertices, faces, cor)
        if nervura:
            centros=[0,*range(2,fim,3),fim]
            fio=[]
            for k,j in enumerate(centros):
                w=comprimento*.015*sin(pi*k/(len(centros)-1))
                p=vertices[j]+crista*.005
                fio.extend((p-lateral*w,p+lateral*w))
            self.adicionar(fio,[(i,i+2,i+3,i+1) for i in range(0,len(fio)-2,2)],0)


def terreno(x, y):
    # O piso da estufa permanece plano; a encosta começa depois da clareira.
    margem = max(0, min(1, max(y-8, -x-10, x-11)/6))
    colinas = (4.8*exp(-((x+32)**2/450+(y-29)**2/150))
               +9.8*exp(-((x+24)**2/430+(y-62)**2/250))
               +6.5*exp(-((x-19)**2/320+(y-49)**2/450)))
    return -.32+margem*(colinas+.76*sin(y*.32+x*.13)+.52*cos(x*.35-y*.07))


def eixo_trilha(y):
    return -6.2-(y-7)*.47+1.7*sin((y-7)*.23)


def jardim_exterior(camada, materiais):
    rng = Random(32011)
    chao, trilha, tronco, folhas, longe = materiais
    malha = Malha()
    largura, altura = 195, 141
    coords = [(i-129, j-33, terreno(i-129, j-33)) for j in range(altura) for i in range(largura)]
    faces = [(j*largura+i, j*largura+i+1, (j+1)*largura+i+1, (j+1)*largura+i)
             for j in range(altura-1) for i in range(largura-1)]
    malha.adicionar(coords, faces)
    malha.criar("Solo e colinas do jardim", [chao], camada)

    caminho = Malha()
    verts = []
    for i in range(90):
        y = 7+i*.27
        centro = eixo_trilha(y)
        for s in (-1, -.55, 0, .55, 1):
            x = centro+s*(1.25+.20*sin(y*.8)+rng.uniform(-.07,.07))
            verts.append((x, y, terreno(x,y)+.027))
    caminho.adicionar(verts, [(5*j+i,5*j+i+1,5*(j+1)+i+1,5*(j+1)+i)
                               for j in range(89) for i in range(4)])
    caminho.criar("Trilha exterior de saibro", [trilha], camada)

    arvores = [(-12,7.8,6.8,2.8),(-5.6,10.5,6.9,3),(.2,12.9,5.8,2.2),
               (6.3,9.7,7.1,2.85),(-17,12,8.3,3.8),(-13,18,7.0,3.8),
               (-1.4,18,7.6,3.1),(8.6,16,7.0,2.4),(-19,5,7.1,2.8),
               (13,13,8.1,3.9),(-23,18,7.3,3.4),(-19,22,5.9,2.9)]
    for _ in range(58):
        y = rng.uniform(13,76)
        x = rng.uniform(-78,40)
        if y < 20 and x > -27:
            continue
        if abs(x-eixo_trilha(y)) > 2.2 or y > 29:
            arvores.append((x,y,rng.uniform(3.3,8.2),rng.uniform(1.8,3.9)))
    for i, (x,y,h,raio) in enumerate(arvores):
        arvore(camada, rng, i, Vector((x,y,terreno(x,y))), h, raio, tronco,
               folhas if i < 12 else longe, i>=12)

    for x,y,h in [(-10.9,9.8,4.6),(-4.1,12,5.1),(2.5,10.7,5.8),(10.8,7.2,5.4),(-12.5,4.7,4.3)]:
        palmeira(camada, rng, Vector((x,y,terreno(x,y))), h, 2.25, tronco, folhas)
    sub_bosque = [(-23,5,3.5,3.1),(-29,11,4.6,3.7),(-33,7,4.6,3.9),(-46,14,4.4,3.1),
                  (-13,11.5,2.7,1.6),(-4.7,15.1,2.4,1.45),(.3,11.2,2.9,1.85),
                  (4.5,11.4,3.6,2.3),(7.1,16,3.2,2.0)]
    for i, (x,y,h,raio) in enumerate(sub_bosque,len(arvores)):
        arvore(camada,rng,i,Vector((x,y,terreno(x,y))),h,raio,tronco,folhas,False)
    baixas = Malha()
    for i in range(840):
        x, y = rng.uniform(-38,21), rng.uniform(5.6,34)
        if abs(x-eixo_trilha(y)) < 1.32 or (x > -9.2 and y < 8):
            continue
        x += .4*sin(i*1.7)
        z = terreno(x,y)
        escala = rng.uniform(.28,.98)
        for _ in range(rng.randrange(9,22)):
            a = rng.uniform(0,2*pi)
            base = Vector((x+rng.uniform(-.31,.31),y+rng.uniform(-.31,.31),z+rng.uniform(.02,.19)))
            ponta = Vector((cos(a)*escala*rng.uniform(.3,1),sin(a)*escala*rng.uniform(.3,1),escala*rng.uniform(.3,1.4)))
            baixas.folha(base,ponta,escala*rng.uniform(.023,.14),rng.randrange(len(folhas)))
    baixas.criar("Estrato baixo · ervas e bordas da trilha", folhas, camada)


def arvore(camada, rng, i, base, altura, largura, tronco, folhas, distante):
    madeira, copa = Malha(), Malha()
    topo = base + Vector((rng.uniform(-.65,.65),rng.uniform(-.55,.55),altura*.86))
    joelho = base.lerp(topo,.39) + Vector((rng.uniform(-.22,.22),rng.uniform(-.22,.22),0))
    madeira.haste([base-Vector((0,0,.22)), joelho, topo], [altura*.032, altura*.022,.018], 9)
    for b in range(11):
        angulo = rng.uniform(0,2*pi)+b*2.4
        alcance = largura*rng.uniform(.38,1.1)
        centro = topo+Vector((cos(angulo)*alcance,sin(angulo)*alcance*.84,
                              altura*rng.uniform(-.23,.21)-alcance*.1))
        engate = joelho.lerp(topo,rng.uniform(.13,.82))
        dobra = engate.lerp(centro,.62)+Vector((0,0,-.20))
        madeira.haste([engate,dobra,centro], [altura*.011, altura*.006,.007])
        for r in range(4 if distante else 7):
            a = r*2.399+rng.uniform(-.3,.3)
            ponta = centro+Vector((cos(a)*largura*.25,sin(a)*largura*.24,rng.uniform(-.25,.45)))
            if not distante:
                madeira.haste([dobra.lerp(centro,.68), ponta], [.02,.005])
            folga = largura*(.18 if distante else .16)
            for _ in range(32 if distante else 63):
                pos = ponta+Vector((rng.gauss(0,folga),rng.gauss(0,folga),rng.gauss(0,folga*.53)))
                a = rng.uniform(0,2*pi)
                tam = rng.uniform(.13,.33)*(1.65 if distante else 1)
                copa.folha(pos, Vector((cos(a)*tam,sin(a)*tam,rng.uniform(-.13,.18))),
                           tam*rng.uniform(.16,.42),rng.randrange(len(folhas)),.21)
    madeira.criar(f"Árvore enraizada {i+1:02d} · madeira", [tronco], camada)
    copa.criar(f"Árvore enraizada {i+1:02d} · copa", folhas, camada)


def palmeira(camada, rng, base, altura, alcance, tronco, materiais, nome="Palmeira"):
    madeira, laminas = Malha(), Malha()
    copa = base+Vector((.30,-.22,altura))
    madeira.haste([base,base.lerp(copa,.38)+Vector((-.12,.08,0)),copa],
                  [altura*.04,altura*.03,altura*.025], 12)
    for i in range(13):
        a = i*2.399+rng.uniform(-.18,.18)
        u, v, z = Vector((cos(a),sin(a),0)),Vector((-sin(a),cos(a),0)),Vector((0,0,1))
        comprimento = alcance*rng.uniform(.62,1.16)
        subida = rng.uniform(.66,1.7)
        pontos = [copa+(u*t+z*(subida*sin(pi*t*.88)-t*t*.65))*comprimento
                  for t in [j/24 for j in range(25)]]
        madeira.haste(pontos,[.055*(1-j/25) for j in range(25)])
        for j,p in enumerate(pontos[3:-1],3):
            t=j/24
            largo=comprimento*(.10+.34*sin(pi*t)**.82)*(1-.32*t)
            for s in (-1,1):
                e=(u*largo*.54+v*largo*s+z*(-.11-largo*.29))*rng.uniform(.80,1.15)
                laminas.folha(p,e,largo*.122,rng.randrange(len(materiais)),.18)
    madeira.criar(f"{nome} · estipe e ráquis", [tronco], camada)
    laminas.criar(f"{nome} · folíolos", materiais, camada)


def vaso(camada, x, y, altura, raio, ceramica, terra):
    malha = Malha()
    aneis = [(0,.70),(.035,.79),(.92,1),(1,1.014),(1,.93),(.84,.90)]
    vertices = [(x+raio*r*cos(i*pi/18),y+raio*r*sin(i*pi/18),z*altura)
                for z,r in aneis for i in range(36)]
    faces = [(j*36+i,j*36+(i+1)%36,(j+1)*36+(i+1)%36,(j+1)*36+i)
             for j in range(len(aneis)-1) for i in range(36)]
    malha.adicionar(vertices,faces)
    malha.adicionar(vertices[-36:],[tuple(range(36))],1)
    malha.criar("Vaso com borda e substrato", [ceramica,terra], camada)
    return Vector((x,y,altura*.85))


def herbaceas(camada, rng, base, tamanho, folhas, tipo):
    laminas, talos = Malha(), Malha()
    n = 17 if tipo == "samambaia" else 13
    for i in range(n):
        a=i*2.399+rng.uniform(-.25,.25)
        u,v,z=Vector((cos(a),sin(a),0)),Vector((-sin(a),cos(a),0)),Vector((0,0,1))
        l = rng.uniform(.55,1.2)*tamanho
        altura = rng.uniform(.52,1.12)*tamanho
        if tipo == "samambaia":
            pontos=[base+u*t*l+z*(sin(t*pi*.76)*altura) for t in [j/18 for j in range(19)]]
            talos.haste(pontos,[.019*(1-j/19) for j in range(19)])
            for j,p in enumerate(pontos[2:-1],2):
                w = (.16+.18*sin(pi*j/18))*(1-j/22)*l
                for s in (-1,1):
                    laminas.folha(p,u*w*.39+v*w*s-z*w*.19,w*.18,2+i%3,.24)
        else:
            comeco=base+u*l*.54+z*altura
            talos.haste([base,base.lerp(comeco,.56)-u*.11,comeco],[.028,.021,.010])
            laminas.folha(comeco, u*l+z*rng.uniform(-.23,.57)*l, l*rng.uniform(.22,.42),
                          1+i%4,.28,True)
    laminas.criar(tipo.capitalize()+" · lâminas",folhas,camada)
    talos.criar(tipo.capitalize()+" · pecíolos",[folhas[0]],camada)


def podar_trepadeiras():
    for obj in bpy.data.objects["jardim"].children:
        if obj.type != "MESH":
            continue
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        # Mantém a vegetação lateral existente; a parede traseira dá lugar aos vãos e às novas espécies.
        tirar=[v for v in bm.verts if (obj.matrix_world @ v.co).y>4.68]
        bmesh.ops.delete(bm,geom=tirar,context="VERTS")
        bm.to_mesh(obj.data)
        bm.free()


def acabamento():
    vidro=bpy.data.materials["glass"]
    nos, links=vidro.node_tree.nodes, vidro.node_tree.links
    camadas=nos.get("Mix Shader")
    translucido=nos.get("Principled BSDF")
    translucido.inputs["Base Color"].default_value=(.989,.996,.994,1)
    translucido.inputs["Roughness"].default_value=.011
    translucido.inputs["Specular IOR Level"].default_value=.21
    mistura=nos.new("ShaderNodeMixShader")
    mistura.label="Refração do painel com transmissão de sombra preservada"
    sombra=nos.new("ShaderNodeLightPath")
    links.new(sombra.outputs["Is Shadow Ray"],mistura.inputs[0])
    links.new(translucido.outputs[0],mistura.inputs[1])
    links.new(camadas.outputs[0],mistura.inputs[2])
    links.new(mistura.outputs[0],nos.get("Material Output").inputs["Surface"])

    agua=bpy.data.materials["water"]
    nos=agua.node_tree.nodes
    shader=nos.get("Principled BSDF")
    shader.inputs["Base Color"].default_value=(.975,.995,.987,1)
    shader.inputs["Roughness"].default_value=.047
    shader.inputs["Specular IOR Level"].default_value=.24
    nos.get("Bump").inputs["Distance"].default_value=.009

    # Varia o acabamento da jiboia sem modificar a malha ou a planta original.
    for ramo in bpy.data.objects["jiboia"].children:
        if ramo.type!="MESH" or not ramo.name.removeprefix("jiboia_leaf").isdigit():
            continue
        folha=ramo.data.materials[0].copy()
        folha.name="Jiboia · "+ramo.data.materials[0].name
        ramo.data.materials[0]=folha
        nos,links=folha.node_tree.nodes,folha.node_tree.links
        bsdf=nos.get("Principled BSDF")
        bsdf.inputs["Roughness"].default_value=.46+int(ramo.name.removeprefix("jiboia_leaf"))*.007
        bsdf.inputs["Subsurface Weight"].default_value=.085
        bsdf.inputs["Subsurface Scale"].default_value=.065
        bsdf.inputs["Coat Weight"].default_value=.12
        bsdf.inputs["Coat Roughness"].default_value=.38
        luz=nos.new("ShaderNodeBsdfTranslucent")
        links.new(nos.get("Color Ramp").outputs["Color"],luz.inputs["Color"])
        mix=nos.new("ShaderNodeMixShader")
        mix.inputs[0].default_value=.16
        links.new(bsdf.outputs[0],mix.inputs[1])
        links.new(luz.outputs[0],mix.inputs[2])
        links.new(mix.outputs[0],nos.get("Material Output").inputs["Surface"])


def construir(cena):
    arquitetura = colecao("01 · Arquitetura da estufa")
    interior = colecao("02 · Jardim interior")
    exterior = colecao("03 · Jardim além do vidro")
    bancada = colecao("04 · Bancada e circuito preservados")
    cameras = colecao("05 · Câmeras e luz")
    for obj in list(cena.objects):
        if obj.name == "Copas do jardim":
            obj.hide_render = True
            mover(obj, exterior)
            continue
        raiz=obj
        while raiz.parent: raiz=raiz.parent
        if raiz.name=="estufa":
            destino=arquitetura
        elif raiz.name=="jardim":
            destino=interior
        elif obj.type in {"CAMERA","LIGHT"}:
            destino=cameras
        elif obj.name=="Atmosfera além do vidro":
            destino=exterior
        else:
            destino=bancada
        mover(obj,destino)
    podar_trepadeiras()

    cores=[(.15,.24,.055),(.068,.164,.047),(.11,.22,.044),(.19,.30,.071),
           (.075,.19,.10),(.24,.33,.11),(.046,.118,.059)]
    folhas=[material(f"Folha · {i+1}",c,tuple(v*.50 for v in c),9,.66,True,.019)
            for i,c in enumerate(cores)]
    longe=[material(f"Copa distante · {i+1}",tuple(v*.7+b for v,b in zip(c,(.047,.082,.063))),
                    tuple(v*.49+b for v,b in zip(c,(.031,.059,.048))),2,.94,True,.015)
           for i,c in enumerate(cores)]
    terra=material("Solo · manta verde",(.178,.229,.092),(.082,.107,.037),.77,.94,relevo=.19)
    trilha=material("Saibro · quartzo e terra",(.38,.33,.218),(.20,.164,.103),14,.91,relevo=.08)
    tronco=material("Casca · cortiça e líquen",(.165,.13,.078),(.058,.045,.028),9,.86,relevo=.12)
    jardinagem=material("Vasos · terracota fosca",(.28,.14,.088),(.126,.068,.045),11,.76)
    ceramica=material("Vasos · cerâmica verde acinzentada",(.18,.236,.197),(.09,.12,.10),12,.63)
    canteiro=material("Vasos · substrato",(.076,.05,.027),(.031,.026,.017),19,.98)
    jardim_exterior(exterior,(terra,trilha,tronco,folhas,longe))
    rng=Random(9007)
    for x,y,h,r,a,t,m in [
        (-5.8,3.55,.80,.63,2.7,"largas",ceramica),
        (-4.12,4.07,.54,.55,1.58,"samambaia",jardinagem),
        (1.3,4.34,.56,.34,1.17,"samambaia",ceramica),
        (5.8,3.75,.82,.63,2.3,"largas",jardinagem),
        (6.65,2.92,.44,.45,1.24,"samambaia",ceramica),
        (-7,1.48,.41,.39,1.23,"samambaia",jardinagem),
        (-3.05,-4.72,.55,.51,1.36,"largas",ceramica),
        (7.28,-3.52,.57,.48,1.56,"samambaia",jardinagem),
    ]:
        base=vaso(interior,x,y,h,r,m,canteiro)
        herbaceas(interior,rng,base,a,folhas,t)
    for x,y,h,r,altura,alcance in [(-6.68,4.0,.87,.66,2.65,1.88),(6.62,4.02,.76,.53,2.88,1.51)]:
        base=vaso(interior,x,y,h,r,ceramica,canteiro)
        palmeira(interior,rng,base,altura,alcance,tronco,folhas,"Palmeira da estufa")

    principal=cena.camera
    principal.name="Santuário"
    lateral=principal.copy()
    lateral.data=principal.data.copy()
    lateral.name="Estação"
    cameras.objects.link(lateral)
    camera_estacao(lateral)
    lateral.location=(8.92,-8.18,2.97)
    lateral.data.lens=47
    lateral.data.shift_x=-.245
    alvo=Vector((.56,.16,2.15))
    lateral.rotation_euler=(alvo-lateral.location).to_track_quat("-Z","Y").to_euler()
    lateral.data.dof.focus_distance=(Vector((.65,-.15,2.20))-lateral.location).length
    lateral.data.dof.aperture_fstop=4.2
    principal.data.dof.use_dof=True
    principal.data.dof.focus_distance=(Vector((.75,.02,2.23))-principal.location).length
    principal.data.dof.aperture_fstop=7
    acabamento()


def fotografar(cena, periodo):
    iluminar(cena,periodo)
    # Painéis de preenchimento fora do enquadramento não aparecem através do vidro.
    for objeto in cena.objects:
        if objeto.type=="LIGHT" and objeto.data.type=="AREA":
            objeto.visible_camera=False
            objeto.visible_transmission=False
    sol=bpy.data.objects["Sol filtrado"]
    pos,alvo,angulo,energia={
        "dia":((-7.5,-4.1,10.5),(.5,1,1.5),.085,2.85),
        "entardecer":((-13,-4,5),(.5,1,1.5),.073,2.22),
        "noite":((6,7,9),(0,0,1.5),.20,.47),
    }[periodo]
    sol.location=pos
    sol.rotation_euler=(Vector(alvo)-sol.location).to_track_quat("-Z","Y").to_euler()
    sol.data.angle=angulo
    sol.data.energy=energia
    if periodo=="noite":
        bpy.data.lights["Janela alta"].energy=205
        bpy.data.lights["Janela alta"].color=(1,.79,.54)
        bpy.data.lights["Janela lateral longa"].energy=80
    elif periodo=="entardecer":
        bpy.data.lights["Janela alta"].energy=295
        bpy.data.lights["Janela alta"].color=(1,.86,.66)
    cena.view_settings.exposure=.35 if periodo=="dia" else .17


def calibrar(cena, camera):
    matriz=bpy.data.objects["lcd"].matrix_world
    area=[(-.498,.535),(.498,.535),(.498,.265),(-.498,.265)]
    pontos=[world_to_camera_view(cena,camera,matriz @ Vector((x,-.112,z))) for x,z in area]
    return [[round(p.x,5),round(1-p.y,5)] for p in pontos]


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--saida",type=Path,required=True)
    parser.add_argument("--previa",action="store_true")
    parser.add_argument("--silhuetas",action="store_true")
    parser.add_argument("--amostras",type=int,default=40)
    parser.add_argument("--periodos",nargs="+",choices=["dia","entardecer","noite"],default=["dia"])
    args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    args.saida.mkdir(parents=True,exist_ok=True)
    cena=bpy.context.scene
    primeiro=bpy.data.objects.get("Santuário") is None
    if primeiro:
        construir(cena)

    cena.render.engine="CYCLES"
    prefs=bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type="CUDA"
        prefs.refresh_devices()
    except (RuntimeError, TypeError):
        cena.cycles.device="CPU"
    else:
        for dispositivo in prefs.devices:
            dispositivo.use=dispositivo.type=="CUDA"
        cena.cycles.device="GPU" if any(d.use for d in prefs.devices) else "CPU"
    cena.cycles.samples=12 if args.previa else args.amostras
    cena.cycles.use_denoising=True
    cena.render.resolution_x=2560
    cena.render.resolution_y=1600
    cena.render.resolution_percentage=38 if args.previa else 100
    cena.render.image_settings.file_format="PNG"
    cena.render.image_settings.color_mode="RGB"
    cena.render.use_persistent_data=True
    if primeiro:
        fotografar(cena,"dia")
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str((args.saida/"landscape.blend").resolve()),compress=True)

    if args.silhuetas:
        argila=material("Estudo de massas · argila",(.42,.44,.40),rugosidade=.9)
        bpy.context.view_layer.material_override=argila
        # A transparência precisa continuar visível no estudo da massa externa.
        for objeto in cena.objects:
            if objeto.type=="MESH" and any(m and m.name in {"glass","window","glass_edge","water","Plástico transparente do pote","Água ilustrativa"} for m in objeto.data.materials):
                objeto.hide_render=True

    quadros={}
    for periodo in args.periodos:
        fotografar(cena,periodo)
        for arquivo, nome in [("santuario","Santuário"),("estacao","Estação")]:
            cena.camera=bpy.data.objects[nome]
            bpy.context.view_layer.update()
            quadros[arquivo]=calibrar(cena,cena.camera)
            sufixo="" if periodo=="dia" else "-"+periodo
            prefixo="silhueta-" if args.silhuetas else "previa-" if args.previa else ""
            cena.render.filepath=str((args.saida/f"{prefixo}{arquivo}{sufixo}.png").resolve())
            bpy.ops.render.render(write_still=True)
    (args.saida/"cameras.json").write_text(json.dumps(quadros,indent=2),encoding="utf-8")


if __name__=="__main__":
    main()
