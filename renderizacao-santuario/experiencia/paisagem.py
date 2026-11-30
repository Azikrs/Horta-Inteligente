"""Céu, iluminação e câmera lateral para os renders locais da Living Edition."""
from random import Random

import bpy
from mathutils import Vector


LUZ = {
    "dia": ((.075, .27, .61), (.20, .48, .77), (.82, .90, .96), (.65, .80, 1), 1.0, 2.05, (1, .91, .76)),
    "entardecer": ((.15, .22, .40), (.64, .35, .20), (.83, .52, .34), (.58, .63, .87), .70, 1.75, (1, .62, .31)),
    "noite": ((.017, .037, .095), (.034, .078, .17), (.10, .14, .26), (.38, .54, .92), .31, .30, (.56, .70, 1)),
}


def preparar_jardim():
    """Prolonga o jardim atrás da arquitetura com copas de espécies e escalas distintas."""
    nevoa = bpy.data.objects.get("Atmosfera além do vidro")
    if nevoa:
        nevoa.hide_render = True
    rng = Random(9071)
    cena = bpy.context.scene
    verdes = [(.036,.091,.040), (.082,.175,.063), (.12,.22,.083), (.054,.155,.11), (.18,.25,.10)]
    materiais = []
    for i, cor in enumerate(verdes):
        mat = bpy.data.materials.new(f"Jardim distante · folha {i+1}")
        mat.diffuse_color = (*cor,1)
        mat.use_nodes = True
        bs = mat.node_tree.nodes.get("Principled BSDF")
        bs.inputs["Base Color"].default_value = (*cor,1)
        bs.inputs["Roughness"].default_value = .78
        materiais.append(mat)
    vertices, faces, cores = [], [], []
    for cx, cy, cz, raio in [(-9, 13, 3.1, 3.8), (-4, 17, 4.2, 3.4), (2, 18, 4.7, 4.2),
                              (8, 15, 4.0, 3.0), (13, 11, 3.3, 4.2), (-13, 8, 2.5, 3.0)]:
        for ramo in range(26):
            x, y = cx+rng.uniform(-raio,raio), cy+rng.uniform(-raio*.7,raio*.7)
            z = cz + rng.uniform(-raio*.6,raio*.65) - .19*abs(x-cx)
            for _ in range(72):
                centro=Vector((x+rng.gauss(0,.58),y+rng.gauss(0,.48),z+rng.gauss(0,.43)))
                eixo=Vector((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-.55,.55))).normalized()*rng.uniform(.09,.27)
                lado=Vector((-eixo.y,eixo.x,rng.uniform(-.08,.08)))*rng.uniform(.32,.65)
                meio=centro+Vector((0,0,.028))
                n=len(vertices)
                vertices.extend((centro-eixo,centro-lado,centro+eixo,centro+lado,meio))
                faces.extend(((n,n+1,n+4),(n+1,n+2,n+4),(n+2,n+3,n+4),(n+3,n,n+4)))
                cores.extend((rng.randrange(len(materiais)),)*4)
    mesh=bpy.data.meshes.new("Copas do jardim")
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    for mat in materiais:
        mesh.materials.append(mat)
    for pol, cor in zip(mesh.polygons,cores):
        pol.material_index=cor
        pol.use_smooth=True
    cena.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))

    for mat in bpy.data.materials:
        if mat.name in {"glass", "glass_edge"} and mat.use_nodes:
            bs=mat.node_tree.nodes.get("Principled BSDF")
            if bs:
                bs.inputs["Specular IOR Level"].default_value=.15
                bs.inputs["Roughness"].default_value=.026
                if mat.name=="glass":
                    nos, links=mat.node_tree.nodes,mat.node_tree.links
                    saida=nos.get("Material Output")
                    vidro=nos.new("ShaderNodeBsdfTransparent")
                    vidro.inputs[0].default_value=(.975,.992,.99,1)
                    reflexo=nos.new("ShaderNodeBsdfGlossy")
                    reflexo.inputs["Roughness"].default_value=.072
                    fresnel=nos.new("ShaderNodeFresnel")
                    fresnel.inputs["IOR"].default_value=1.46
                    intensidade=nos.new("ShaderNodeMath")
                    intensidade.operation="MULTIPLY"
                    intensidade.inputs[1].default_value=.14
                    links.new(fresnel.outputs[0],intensidade.inputs[0])
                    mistura=nos.new("ShaderNodeMixShader")
                    links.new(intensidade.outputs[0],mistura.inputs[0])
                    links.new(vidro.outputs[0],mistura.inputs[1])
                    links.new(reflexo.outputs[0],mistura.inputs[2])
                    links.new(mistura.outputs[0],saida.inputs["Surface"])


def iluminar(cena, periodo):
    alto, horizonte, nuvem, ambiente, intensidade, sol, cor_sol = LUZ[periodo]
    cena.world.use_nodes=True
    n, l=cena.world.node_tree.nodes,cena.world.node_tree.links
    n.clear()
    coordenadas=n.new("ShaderNodeTexCoord")
    separar=n.new("ShaderNodeSeparateXYZ")
    l.new(coordenadas.outputs["Normal"],separar.inputs[0])
    rampa=n.new("ShaderNodeValToRGB")
    rampa.color_ramp.elements[0].position=.01
    rampa.color_ramp.elements[0].color=(*horizonte,1)
    rampa.color_ramp.elements[1].position=.62
    rampa.color_ramp.elements[1].color=(*alto,1)
    negativo=n.new("ShaderNodeMath")
    negativo.operation="MULTIPLY"
    negativo.inputs[1].default_value=-1
    l.new(separar.outputs["Z"],negativo.inputs[0])
    l.new(negativo.outputs[0],rampa.inputs[0])
    nuvens=n.new("ShaderNodeTexNoise")
    nuvens.inputs["Scale"].default_value=8.1
    nuvens.inputs["Detail"].default_value=4
    l.new(coordenadas.outputs["Normal"],nuvens.inputs["Vector"])
    cobertura=n.new("ShaderNodeMapRange")
    cobertura.interpolation_type="SMOOTHSTEP"
    cobertura.inputs["From Min"].default_value=.47
    cobertura.inputs["From Max"].default_value=.69
    cobertura.inputs["To Max"].default_value=.74
    l.new(nuvens.outputs["Fac"],cobertura.inputs["Value"])
    cor=n.new("ShaderNodeMixRGB")
    l.new(cobertura.outputs[0],cor.inputs[0])
    l.new(rampa.outputs[0],cor.inputs[1])
    cor.inputs[2].default_value=(*nuvem,1)
    fundo=n.new("ShaderNodeBackground")
    l.new(cor.outputs[0],fundo.inputs[0])
    indireta=n.new("ShaderNodeBackground")
    indireta.inputs[0].default_value=(*ambiente,1)
    indireta.inputs[1].default_value=.39*intensidade
    mistura=n.new("ShaderNodeMixShader")
    l.new(n.new("ShaderNodeLightPath").outputs["Is Camera Ray"],mistura.inputs[0])
    l.new(indireta.outputs[0],mistura.inputs[1])
    l.new(fundo.outputs[0],mistura.inputs[2])
    l.new(mistura.outputs[0],n.new("ShaderNodeOutputWorld").inputs[0])

    sun=bpy.data.objects.get("Sol filtrado")
    sun.data.energy=sol
    sun.data.color=cor_sol
    sun.data.angle=.16
    sun.location={"dia":(-5,-3,9),"entardecer":(-9,3,4.1),"noite":(6,6,7)}[periodo]
    sun.rotation_euler=(Vector((.8,0,1.9))-sun.location).to_track_quat("-Z","Y").to_euler()
    for nome, energia, cor_luz in [
        ("Janela alta",365,(1,.88,.73)), ("Reflexo de claraboia",185,(.80,.91,1)),
        ("Preenchimento frio",170,(.72,.83,1)), ("Janela lateral longa",145,(.78,.89,1)),
    ]:
        lampada=bpy.data.lights.get(nome)
        if lampada:
            objeto=bpy.data.objects[nome]
            objeto.visible_glossy=False
            lampada.specular_factor=.12
            lampada.energy=energia * (.76 if periodo=="noite" else 1)
            lampada.color=cor_luz


def camera_estacao(camera):
    camera.location=(8.65,-8.5,3.16)
    alvo=Vector((.66,.20,2.22))
    camera.rotation_euler=(alvo-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.lens=48
    camera.data.shift_x=-.23
    camera.data.shift_y=.009
    camera.data.dof.use_dof=True
    camera.data.dof.focus_distance=(Vector((.25,-.25,2.35))-camera.location).length
    camera.data.dof.aperture_fstop=2.7
    bpy.context.view_layer.update()
