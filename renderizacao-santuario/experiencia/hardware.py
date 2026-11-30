"""Peças redesenhadas a partir das fotografias do projeto, em unidades da bancada."""
import math

import bpy
from mathutils import Vector


def material(nome, cor, aspereza=.4, metal=0, transmissao=0, ior=1.46):
    mat=bpy.data.materials.new(nome)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=(*cor,1)
    bs.inputs["Roughness"].default_value=aspereza
    bs.inputs["Metallic"].default_value=metal
    bs.inputs["Transmission Weight"].default_value=transmissao
    bs.inputs["IOR"].default_value=ior
    return mat


def camada_lucida(nome, cor, ior, aspereza):
    """Uma trajetória transparente por superfície, com reflexo nas bordas."""
    mat=bpy.data.materials.new(nome)
    mat.use_nodes=True
    nodes,links=mat.node_tree.nodes,mat.node_tree.links
    nodes.remove(nodes.get("Principled BSDF"))
    transparencia=nodes.new("ShaderNodeBsdfTransparent")
    transparencia.inputs["Color"].default_value=(*cor,1)
    reflexo=nodes.new("ShaderNodeBsdfGlossy")
    reflexo.inputs["Roughness"].default_value=aspereza
    fresnel=nodes.new("ShaderNodeFresnel")
    fresnel.inputs["IOR"].default_value=ior
    reflexos=nodes.new("ShaderNodeMath")
    reflexos.operation="MULTIPLY"
    reflexos.inputs[1].default_value=.25
    mistura=nodes.new("ShaderNodeMixShader")
    links.new(fresnel.outputs[0],reflexos.inputs[0])
    links.new(reflexos.outputs[0],mistura.inputs[0])
    links.new(transparencia.outputs[0],mistura.inputs[1])
    links.new(reflexo.outputs[0],mistura.inputs[2])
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


def furo(obj, centro, raio, profundidade, eixo=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=raio,depth=profundidade,location=centro,rotation=eixo)
    corte=bpy.context.object
    bpy.context.view_layer.objects.active=obj
    mod=obj.modifiers.new("Passagem","BOOLEAN")
    mod.operation="DIFFERENCE"
    mod.object=corte
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(corte,do_unlink=True)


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
    vidro=camada_lucida("Plástico transparente do pote",(.986,.991,.995),1.42,.055)
    tampa=material("Tampa cinza translúcida",(.19,.215,.235),.34,transmissao=.27)
    agua=camada_lucida("Água ilustrativa",(.89,.949,.982),1.333,.048)
    visor=material("Vidro azul do LCD sem backlight",(.019,.055,.113),.25)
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
    curva(b,"Cabo de alimentação",[(-.39,0,.278),(-.48,.04,.248),(-.56,.16,.224),(-.60,.26,.28)],.023,cabo)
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
        curva(f,"Fio amarelo",[(x,0,.791),(x,.035,.91),(x+.028,.16,.98),(x+.11,.29,.97)],.012,amarelo)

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
            furo(pcb,(x,0,z),.028,.17,(math.pi/2,0,0))
    caixa(l,"Módulo traseiro",(0,.024,.399),(1.13,.036,.50),aco)
    caixa(l,"Moldura preta",(0,-.055,.401),(1.18,.090,.47),plastico,.023)
    caixa(l,"Janela do LCD",(0,-.102,.40),(1.034,.017,.298),visor,.011)
    caixa(l,"Backpack I2C",(.15,.079,.35),(.655,.038,.304),placa_azul,.006)
    caixa(l,"Controlador do backpack",(.15,.114,.357),(.232,.041,.114),plastico)
    caixa(l,"Ajuste de contraste",(.347,.119,.408),(.121,.057,.127),borne)
    disco(l,"Parafuso de ajuste",(.347,.152,.408),(.347,.161,.408),.023,aco)
    for i in range(16):
        x=-.495+i*.050
        disco(l,"Solda do módulo",(x,.022,.683),(x,.039,.683),.015,estanho,lados=16)
        disco(l,"Ilha do conector",(x,-.029,.683),(x,-.024,.683),.013,estanho,lados=12)
    for z in (.255,.31,.365,.42):
        disco(l,"Pino I2C",(-.177,.106,z),(-.177,.195,z),.012,latão,lados=8)

    q=grupo("reservatorio")
    moldado(q,"Parede do pote",[(1.02,1.04,.11,.021),(1.07,1.08,.121,.05),(1.19,1.20,.142,1.22),
        (1.184,1.194,.136,1.255),(1.135,1.145,.120,1.255),(1.016,1.03,.091,.071)],vidro)
    moldado(q,"Água ilustrativa",[(.979,.99,.08,.077),(1.063,1.075,.103,.73),(1.067,1.079,.107,.743)],agua)
    borda=perfil_retangular(1.067,1.079,.107,.743)
    reflexo_agua=material("Menisco junto à parede",(.38,.53,.64),.14,transmissao=.73,ior=1.333)
    curva(q,"Menisco da água",[*borda,borda[0]],.006,reflexo_agua)
    vedacao_pote=moldado(q,"Vedação escura",[(1.17,1.18,.139,1.218),(1.212,1.226,.153,1.258),(1.213,1.226,.153,1.302),
        (1.174,1.185,.139,1.312)],plastico)
    tampa_pote=moldado(q,"Tampa cinza",[(1.206,1.216,.150,1.298),(1.248,1.26,.163,1.329),(1.248,1.26,.163,1.367),
        (1.216,1.229,.160,1.39)],tampa)
    caixa(q,"Aba da tampa",(.24,-.638,1.343),(.34,.13,.041),tampa,.014)
    for x,y,raio in ((.22,-.01,.056),(-.23,.25,.033)):
        for camada in (tampa_pote,vedacao_pote):
            furo(camada,(x,y,1.31),raio,.31)
    passagem=disco(q,"Passagem da mangueira",(.22,-.01,1.383),(.22,-.01,1.405),.071,plastico,bisel=.003)
    furo(passagem,(.22,-.01,1.395),.050,.1)

    montagem={"bomba":(3.63,.33,1.75),"boia":(-.12,-.55,2.20),"rele":(2.38,-.55,1.656),
        "lcd":(1.70,.36,1.656),"reservatorio":(3.69,.44,1.656),"mangueira":(0,0,0)}
    for id,origem in montagem.items(): grupo(id).location=origem
    b.scale=(.72,)*3
    f.scale=(.69,)*3
    l.rotation_euler.x=-.055

    # Gancho sobre o vidro e prateleira regulável do suporte fornecido em SCAD.
    # A prateleira cruza a rosca, na altura ilustrada dentro da faixa do suporte.
    suporte=grupo("suporte_boia")
    caixa(suporte,"Gancho sobre o vidro",(.30,-.55,3.607),(.31,.32,.065),plastico,.010)
    caixa(suporte,"Aba externa do gancho",(.397,-.55,3.492),(.055,.32,.25),plastico)
    caixa(suporte,"Trilho do suporte",(.167,-.55,3.113),(.061,.32,.959),plastico)
    prateleira=caixa(suporte,"Prateleira de fixação da boia",(.04,-.55,2.662),(.375,.32,.056),plastico,0)
    furo(prateleira,(-.12,-.55,2.662),.070,.18)
    for y in (-.648,-.452):
        disco(suporte,"Parafuso de ajuste",(.13,y,2.86),(.116,y,2.86),.027,aco)

    # Um tubo contínuo: a união dos dois trechos coincide dentro da passagem.
    curva(q,"Mangueira dentro do reservatório",[(.102,-.402,.279),(.102,-.437,.279),(.156,-.474,.298),(.229,-.386,.362),
        (.253,-.11,.67),(.22,-.01,1.288),(.22,-.01,1.404)],.039,tubo)
    disco(q,"Luva sobre o bocal",(.102,-.407,.279),(.102,-.441,.279),.047,tubo,bisel=.003)
    curva(grupo("mangueira"),"Mangueira até o aquário",[(3.91,.43,3.044),(3.91,.43,3.06),
        (3.90,.434,3.24),(3.67,.458,3.53),(2.62,.52,3.72),(1.06,.53,3.83),
        (-.22,.45,3.86),(-.65,.23,3.79),(-.70,.14,3.49)],.039,tubo)
    curva(q,"Cabo interno da bomba",[(-.492,.077,.296),(-.377,.159,.34),(-.297,.243,.51),
        (-.238,.251,.87),(-.23,.25,1.402)],.016,cabo)

    ligacoes=grupo("ligacoes")
    curva(ligacoes,"Cabo da bomba rumo ao controle",[(3.46,.69,3.058),(3.447,.70,3.26),(3.24,.82,3.21),
        (2.98,.91,2.68),(2.96,.90,1.79),(2.80,.45,1.711),(2.72,-.47,1.79)],.017,cabo)
    guia=grupo("guia_boia")
    for i,x in enumerate((-.022,.022)):
        desvio=i*.025
        curva(guia,"Chicote da boia no suporte",[(-.12+(x+.11)*.69,-.55+.29*.69,2.20+.97*.69),
            (.015+desvio,-.21,2.94),(.11+desvio,-.30,3.14),(.17+desvio,-.47,3.44),
            (.29+desvio,-.54,3.67),(.51+desvio,-.63,3.63),(.56+desvio,-.65,3.53)],.009,amarelo)
        curva(ligacoes,"Continuação do fio da boia",[(.56+desvio,-.65,3.53),
            (.66+desvio,-.89,3.34),(.75+desvio,-1.10,2.28),
            (.86+desvio,-1.13,1.76),(1.26+desvio,-.86,1.79),(1.45+desvio,-.84,1.94)],.009,amarelo)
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
