"""Peças redesenhadas a partir das fotografias do projeto, em unidades da bancada."""
import math

import bpy
from mathutils import Vector


def material(nome, cor, aspereza=.4, metal=0, transmissao=0, ior=1.46, emissao=0, transparência=0):
    mat=bpy.data.materials.new(nome)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=(*cor,1)
    bs.inputs["Roughness"].default_value=aspereza
    bs.inputs["Metallic"].default_value=metal
    bs.inputs["Transmission Weight"].default_value=transmissao
    bs.inputs["IOR"].default_value=ior
    bs.inputs["Emission Color"].default_value=(*cor,1)
    bs.inputs["Emission Strength"].default_value=emissao
    if transparência:
        nodes,links=mat.node_tree.nodes,mat.node_tree.links
        mistura=nodes.new("ShaderNodeMixShader")
        mistura.inputs[0].default_value=transparência
        links.new(bs.outputs[0],mistura.inputs[1])
        links.new(nodes.new("ShaderNodeBsdfTransparent").outputs[0],mistura.inputs[2])
        links.new(mistura.outputs[0],nodes.get("Material Output").inputs[0])
    return mat


def acabamento(obj, nome, raiz, mat, bisel=0):
    obj.name=nome
    obj.parent=raiz
    obj.data.materials.append(mat)
    if bisel:
        mod=obj.modifiers.new("Raio de fabricação","BEVEL")
        mod.limit_method="ANGLE"
        mod.width=bisel
        mod.segments=3
        obj.modifiers.new("Normais de superfície","WEIGHTED_NORMAL")
    return obj


def caixa(raiz, nome, centro, dimensoes, mat, bisel=.006):
    bpy.ops.mesh.primitive_cube_add(size=1,location=centro)
    obj=bpy.context.object
    for v in obj.data.vertices:
        v.co=tuple(v.co[i]*dimensoes[i] for i in range(3))
    return acabamento(obj,nome,raiz,mat,bisel)


def disco(raiz, nome, a, b, raio, mat, lados=48, raio_final=None, bisel=.004):
    eixo=Vector(b)-Vector(a)
    bpy.ops.mesh.primitive_cone_add(vertices=lados,radius1=raio,radius2=raio if raio_final is None else raio_final,
        depth=eixo.length,location=(Vector(a)+Vector(b))*.5)
    obj=bpy.context.object
    obj.rotation_euler=eixo.to_track_quat("Z","Y").to_euler()
    for face in obj.data.polygons:
        face.use_smooth=len(face.vertices)==4
    return acabamento(obj,nome,raiz,mat,bisel)


def curva(raiz, nome, pontos, raio, mat):
    data=bpy.data.curves.new(nome,"CURVE")
    data.dimensions="3D"
    data.resolution_u=20
    data.bevel_depth=raio
    data.bevel_resolution=4
    data.use_fill_caps=True
    spline=data.splines.new("BEZIER")
    spline.bezier_points.add(len(pontos)-1)
    for b,p in zip(spline.bezier_points,pontos):
        b.co=p
        b.handle_left_type=b.handle_right_type="AUTO"
    obj=bpy.data.objects.new(nome,data)
    bpy.context.scene.collection.objects.link(obj)
    return acabamento(obj,nome,raiz,mat)


def perfil_retangular(largura, fundo, raio, z):
    vertices=[]
    for i,(dx,dy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for j in range(9):
            t=(i+j/8)*math.pi/2
            vertices.append((dx*(largura/2-raio)+raio*math.cos(t),dy*(fundo/2-raio)+raio*math.sin(t),z))
    return vertices


def moldado(raiz, nome, perfis, mat):
    vertices=[p for perfil in perfis for p in perfil_retangular(*perfil)]
    n=len(vertices)//len(perfis)
    faces=[]
    for i in range(len(perfis)-1):
        for j in range(n):
            k=(j+1)%n
            faces.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j))
    faces.extend((tuple(reversed(range(n))),tuple(range(len(vertices)-n,len(vertices)))))
    malha=bpy.data.meshes.new(nome)
    malha.from_pydata(vertices,[],faces)
    malha.update()
    obj=bpy.data.objects.new(nome,malha)
    bpy.context.scene.collection.objects.link(obj)
    for face in malha.polygons:
        face.use_smooth=len(face.vertices)==4
    return acabamento(obj,nome,raiz,mat)


def montar(grupo):
    branco=material("Polímero branco moldado",(.76,.74,.64),.33)
    branco_frio=material("Polímero branco da boia",(.79,.84,.85),.31)
    plastico=material("Polímero preto",(.016,.021,.022),.43)
    cabo=material("Isolamento de cabo",(.023,.025,.024),.57)
    amarelo=material("Isolamento amarelo",(.80,.49,.024),.36)
    borracha=material("Vedação vermelha",(.51,.041,.018),.5)
    aco=material("Aço de fixação",(.31,.34,.36),.28,.82)
    estanho=material("Solda",(.48,.49,.53),.32,.66)
    latão=material("Metal dos terminais",(.52,.34,.095),.28,.68)
    azul=material("Encapsulamento de relé azul",(.024,.154,.36),.36)
    borne=material("Invólucro dos bornes",(.022,.135,.26),.42)
    placa=material("Máscara de solda verde",(.018,.19,.096),.38)
    placa_azul=material("Máscara de solda azul escuro",(.022,.07,.144),.39)
    vidro=material("Plástico transparente do pote",(.96,.976,.981),.095,transmissao=1,transparência=.48)
    tampa=material("Tampa translúcida",(.75,.79,.77),.22,transmissao=.70)
    agua=material("Água ilustrativa",(.97,.99,1),.065,transmissao=1,ior=1.333,transparência=.15)
    visor=material("Área azul do LCD",(.055,.40,.66),.30,emissao=.64)
    encapsulado=material("Lente indicadora apagada",(.23,.034,.018),.24,transmissao=.35)
    tubo=material("Mangueira flexível translúcida",(.58,.65,.63),.33,transmissao=.38)

    b=grupo("bomba")
    disco(b,"Carcaça cilíndrica",(-.35,0,.253),(.29,0,.253),.239,branco,raio_final=.251,bisel=.026)
    disco(b,"Tampa encaixada",(.257,0,.253),(.335,0,.253),.253,branco,bisel=.014)
    disco(b,"Emenda da tampa",(.258,0,.253),(.272,0,.253),.255,branco,bisel=.002)
    disco(b,"Colar do bocal",(.225,-.19,.257),(.225,-.269,.257),.092,branco)
    disco(b,"Bocal lateral curto",(.225,-.258,.257),(.225,-.443,.257),.063,branco,raio_final=.052)
    disco(b,"Abertura do bocal",(.225,-.442,.257),(.225,-.444,.257),.037,plastico,bisel=0)
    disco(b,"Saída do cabo",(-.34,0,.278),(-.403,0,.278),.064,branco)
    curva(b,"Cabo de alimentação",[(-.39,0,.278),(-.62,.04,.124),(-.72,.24,.034),(-.85,.40,.025)],.024,cabo)
    disco(b,"Entrada frontal",(.333,0,.253),(.339,0,.253),.091,branco)
    disco(b,"Abertura da entrada",(.339,0,.253),(.342,0,.253),.048,plastico,bisel=0)

    f=grupo("boia")
    disco(f,"Haste",(0,0,.037),(0,0,.81),.064,branco_frio)
    disco(f,"Batente inferior",(0,0,0),(0,0,.06),.103,branco_frio)
    disco(f,"Flutuador cilíndrico",(0,0,.147),(0,0,.497),.169,branco_frio,raio_final=.163,bisel=.021)
    disco(f,"Porca hexagonal",(0,0,.514),(0,0,.621),.118,branco_frio,lados=6,bisel=.009)
    disco(f,"Anel de vedação",(0,0,.621),(0,0,.650),.111,borracha)
    disco(f,"Corpo da rosca",(0,0,.643),(0,0,.799),.089,branco_frio)
    rosca=[(.092*math.cos(t),.092*math.sin(t),.654+.131*i/95) for i in range(96) for t in [i*math.tau*5/95]]
    curva(f,"Rosca moldada",rosca,.009,branco_frio)
    for x in (-.022,.022):
        curva(f,"Fio amarelo",[(x,0,.791),(x,.065,.91),(x+.10,.29,.91),(x+.16,.51,.71),(x+.23,.59,.42)],.012,amarelo)

    r=grupo("rele")
    caixa(r,"Placa fina do módulo",(0,0,.050),(.78,.53,.026),placa_azul)
    caixa(r,"Relé de um canal",(-.09,.005,.218),(.41,.356,.295),azul,.014)
    caixa(r,"Linha de encaixe da caixa",(-.09,.005,.344),(.414,.361,.012),azul,.005)
    for y in (-.158,0,.158):
        caixa(r,"Borne de parafuso",(.263,y,.145),(.212,.143,.165),borne)
        disco(r,"Entrada do borne",(.369,y,.142),(.372,y,.142),.042,plastico,bisel=0)
        disco(r,"Parafuso do borne",(.253,y,.224),(.253,y,.242),.047,aco)
        caixa(r,"Fenda do parafuso",(.253,y,.243),(.061,.010,.002),plastico,0)
    caixa(r,"Base do conector de comando",(-.31,-.075,.083),(.109,.196,.048),plastico)
    for y in (-.14,-.075,-.01):
        disco(r,"Pino de controle",(-.31,y,.095),(-.31,y,.179),.010,latão,lados=8)
    for x,y in ((-.30,.15),(-.22,.193),(.128,.198),(.141,-.203)):
        caixa(r,"Componente de superfície",(x,y,.074),(.043,.023,.021),plastico,.002)
    for x in (.05,.12):
        disco(r,"Indicador de placa",(x,-.209,.064),(x,-.209,.103),.019,encapsulado)

    l=grupo("lcd")
    pcb=caixa(l,"PCB verde de 16 × 2",(0,0,.398),(1.32,.045,.715),placa,0)
    for x in (-.608,.608):
        for z in (.106,.69):
            bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.028,depth=.17,location=(x,0,z),rotation=(math.pi/2,0,0))
            corte=bpy.context.object
            bpy.context.view_layer.objects.active=pcb
            mod=pcb.modifiers.new("Furo de fixação","BOOLEAN")
            mod.operation="DIFFERENCE"
            mod.object=corte
            bpy.ops.object.modifier_apply(modifier=mod.name)
            bpy.data.objects.remove(corte,do_unlink=True)
    caixa(l,"Módulo traseiro",(0,.024,.399),(1.13,.036,.50),aco)
    caixa(l,"Moldura preta",(0,-.055,.401),(1.18,.090,.47),plastico,.023)
    caixa(l,"Janela azul sem leitura",(0,-.102,.40),(1.034,.017,.298),visor,.011)
    caixa(l,"Backpack I2C",(.15,.079,.35),(.655,.038,.304),placa_azul,.006)
    caixa(l,"Controlador do backpack",(.15,.114,.357),(.232,.041,.114),plastico)
    caixa(l,"Ajuste de contraste",(.347,.119,.408),(.121,.057,.127),borne)
    disco(l,"Parafuso de ajuste",(.347,.152,.408),(.347,.161,.408),.023,aco)
    for i in range(16):
        x=-.495+i*.050
        disco(l,"Solda do módulo",(x,.022,.683),(x,.039,.683),.015,estanho,lados=16)
    for z in (.255,.31,.365,.42):
        disco(l,"Pino I2C",(-.177,.106,z),(-.177,.195,z),.012,latão,lados=8)

    q=grupo("reservatorio")
    moldado(q,"Parede do pote",[(1.02,1.04,.11,.021),(1.07,1.08,.121,.05),(1.19,1.20,.142,1.22),
        (1.184,1.194,.136,1.255),(1.135,1.145,.120,1.255),(1.016,1.03,.091,.071)],vidro)
    moldado(q,"Água ilustrativa",[(.979,.99,.08,.077),(1.063,1.075,.103,.73),(1.067,1.079,.107,.743)],agua)
    moldado(q,"Vedação escura",[(1.17,1.18,.139,1.218),(1.212,1.226,.153,1.258),(1.213,1.226,.153,1.302),
        (1.174,1.185,.139,1.312)],plastico)
    moldado(q,"Tampa translúcida",[(1.206,1.216,.150,1.298),(1.248,1.26,.163,1.329),(1.248,1.26,.163,1.367),
        (1.216,1.229,.160,1.39)],tampa)
    caixa(q,"Aba da tampa",(.24,-.638,1.343),(.34,.13,.041),tampa,.014)

    montagem={"bomba":(3.34,-.94,1.656),"boia":(-1.25,-1.31,1.826),"rele":(2.35,-.77,1.656),
        "lcd":(1.70,.36,1.656),"reservatorio":(3.69,.44,1.656),"mangueira":(0,0,0)}
    for id,origem in montagem.items(): grupo(id).location=origem
    # Exposição sobre o tampo até a fixação definitiva da boia ser conferida.
    f.rotation_euler=(0,math.pi/2,math.pi)
    l.rotation_euler.x=-.055
    # Uma única linha ilustrativa sai pelo bocal. A posição definitiva da bomba
    # e a passagem pela tampa dependem da montagem física.
    curva(grupo("mangueira"),"Linha flexível da reposição",[(3.565,-1.368,1.913),(3.71,-1.62,1.95),
        (4.09,-1.45,2.11),(4.19,-.47,2.70),(3.30,.10,3.29),(1.91,.42,3.63),
        (.62,.52,3.75),(-.31,.46,3.76),(-.73,.20,3.72),(-.79,-.12,3.46)],.041,tubo)
def ajustar_uno(objetos):
    usados=set()
    for obj in objetos:
        if obj.type!="MESH":
            continue
        for mat in obj.data.materials:
            if not mat or mat in usados or not mat.use_nodes or mat.name not in {"topo","verso"}:
                continue
            usados.add(mat)
            nodes,links=mat.node_tree.nodes,mat.node_tree.links
            bs=nodes.get("Principled BSDF")
            entrada=bs.inputs["Base Color"]
            if not entrada.is_linked:
                entrada.default_value=(.025,.113,.30,1)
                continue
            origem=entrada.links[0].from_socket
            tom=nodes.new("ShaderNodeHueSaturation")
            tom.label="Azul observado na placa fotografada"
            tom.inputs["Hue"].default_value=.59
            tom.inputs["Saturation"].default_value=1.17
            tom.inputs["Value"].default_value=.86
            links.new(origem,tom.inputs["Color"])
            links.new(tom.outputs[0],entrada)
