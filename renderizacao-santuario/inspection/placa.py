"""Reconstrução visual do Uno R3 DIP a partir do arquivo Eagle oficial A000066."""
import math
import re
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, D = 68.58, 53.34
BASE, TOPO = 1.3, 2.9
HEADERS = {
    "IOH": ("DIGITAL",("SCL","SDA","AREF","GND","13","12","~11","~10","~9","8"),1),
    "IOL": ("DIGITAL",("7","~6","~5","4","~3","2","TX 1","RX 0"),1),
    "POWER": ("POWER",("","IOREF","RESET","3V3","5V","GND","GND","VIN"),-1),
    "AD": ("ANALOG IN",("A0","A1","A2","A3","A4","A5"),-1),
}
OUTLINE = [(1,0),(65.04,0),(65.75,.29),(66.04,1),(66.04,2.54),(68.58,5.08),
           (68.58,37.846),(66.04,40.386),(66.04,51.816),(64.516,53.34),
           (1,53.34),(.29,53.05),(0,52.34),(0,1),(.29,.29)]


def numero(no, chave, padrao=0):
    return float(no.get(chave, padrao))


def rotacao(no):
    valor = re.search(r"R(-?[\d.]+)", no.get("rot", "R0"))
    return math.radians(float(valor[1])) if valor else 0


def girar(x, y, angulo):
    seno, cosseno = math.sin(angulo), math.cos(angulo)
    return cosseno*x-seno*y, seno*x+cosseno*y


class Placa:
    def __init__(self, caminho):
        self.dados = ET.parse(caminho).find(".//board")
        self.elementos = {e.get("name"): e for e in self.dados.findall("elements/element")}
        self.pacotes = {(lib.get("name"), p.get("name")): p
                        for lib in self.dados.findall("libraries/library") for p in lib.findall("packages/package")}
        self.furos = [(numero(h,"x"), numero(h,"y"), numero(h,"drill")/2)
                      for h in self.dados.findall("plain/hole")]

    def pads(self, nome, tipo="pad"):
        e = self.elementos[nome]
        for pad in self.pacotes[e.get("library"),e.get("package")].findall(tipo):
            x, y = girar(numero(pad,"x"), numero(pad,"y"), rotacao(e))
            yield pad, numero(e,"x")+x, numero(e,"y")+y


def texturas(placa, pasta, fonte):
    """Atlas da máscara, cobre sob a máscara e serigrafia sem o logotipo."""
    sx, sy = 2048, 1600
    rng = np.random.default_rng(1976)
    px, py = sx/W, sy/D
    xy = lambda x,y: (x*px,(D-y)*py)
    oclusao = mapa_contato(placa,sx,sy,xy)
    tintas = [(35,111,119),(29,94,105)]
    for lado, cor in zip(("topo","verso"), tintas):
        camada = "1" if lado == "topo" else "16"
        ruido = rng.normal(0, 0.92, (sy,sx)).astype(np.float32)
        base = Image.fromarray(np.clip(np.asarray(cor)[None,None,:]+ruido[:,:,None],0,255).astype("uint8"))
        pincel = ImageDraw.Draw(base)
        mascara = Image.new("L",(sx,sy),128)
        altura = ImageDraw.Draw(mascara)
        for trilha in placa.dados.findall("signals/signal/wire"):
            if trilha.get("layer") != camada:
                continue
            p = [xy(numero(trilha,"x1"),numero(trilha,"y1")),xy(numero(trilha,"x2"),numero(trilha,"y2"))]
            largura = max(2,round(numero(trilha,"width")*px))
            pincel.line(p,tuple(c+17 for c in cor),largura)
            altura.line(p,155,largura)
        for via in placa.dados.findall("signals/signal/via"):
            x,y = xy(numero(via,"x"),numero(via,"y"))
            pincel.ellipse((x-8,y-8,x+8,y+8),fill=(128,155,146))
            pincel.ellipse((x-3,y-3,x+3,y+3),fill=(16,31,34))
        for nome in placa.elementos:
            for pad,x,y in placa.pads(nome):
                x,y = xy(x,y)
                r = max(0.56,numero(pad,"diameter")/2)*px
                pincel.ellipse((x-r,y-r,x+r,y+r),fill=(167,149,97))
            if lado == "topo":
                for pad,x,y in placa.pads(nome,"smd"):
                    if pad.get("layer") != "1":
                        continue
                    x,y = xy(x,y)
                    r = max(.19,min(numero(pad,"dx"),numero(pad,"dy"))*.44)*px
                    pincel.rectangle((x-r,y-r,x+r,y+r),fill=(149,146,123))
        if lado == "topo":
            # A contribuição sutil no albedo mantém o contato sob a luz direta.
            modulado = np.asarray(base,dtype=np.float32)*(0.55+0.45*oclusao[:,:,None]/255)
            base = Image.fromarray(modulado.astype("uint8"))
            pincel = ImageDraw.Draw(base)
            for traco in placa.dados.findall("plain/wire"):
                if traco.get("layer") not in {"21","25"} or traco.get("curve"):
                    continue
                p = [xy(numero(traco,"x1"),numero(traco,"y1")),xy(numero(traco,"x2"),numero(traco,"y2"))]
                if all(0 < x < sx and 0 < y < sy for x,y in p) and math.dist(*p) < 580:
                    pincel.line(p,(206,217,193),width=max(2,round(numero(traco,"width")*px*.7)))
            proibidas = {"Arduino","TM","www.arduino.cc","UNO","[#=PWM]","SDA","SCL"}
            for linha in placa.dados.findall("plain/text"):
                texto = (linha.text or "").strip()
                x,y = numero(linha,"x"),numero(linha,"y")
                if linha.get("layer") not in {"21","25","49"} or texto in proibidas or not 0 < x < W or not 0 < y < D:
                    continue
                etiqueta(base,xy(x,y),texto,fonte,numero(linha,"size")*px*.78,math.degrees(rotacao(linha)))
            for x,y,texto,tamanho,giro in [(37,37.6,"UNO R3",3.65,0),(37.15,33.55,"ATmega328P · DIP",1.46,0),
                                            (38.2,42.0,"PWM ~",1.12,0),(35,7.85,"POWER",1.42,0),
                                            (17.95,48.3,"SCL",.90,-90),(20.45,48.3,"SDA",.90,-90),
                                            (51.8,31.6,"ICSP",1.09,0)]:
                etiqueta(base,xy(x,y),texto,fonte,tamanho*px,giro)
        else:
            etiqueta(base,xy(36,37),"UNO · REV3 / TH",fonte,2.1*px,0)
        base.save(pasta/f"{lado}.png",optimize=True)
        mapa = np.asarray(mascara,dtype=np.float32)
        dy, dx = np.gradient(mapa/255)
        normal = np.dstack((-.63*dx,.63*dy,np.ones_like(dx)))
        normal /= np.linalg.norm(normal,axis=-1,keepdims=True)
        Image.fromarray(np.clip(127.5+normal*127.5,0,255).astype("uint8")).save(pasta/f"{lado}-normal.png")
        ao = oclusao if lado == "topo" else np.full_like(ruido,255)
        orm = np.dstack((ao,np.clip(133+ruido*3,120,142),np.zeros_like(ruido)))
        Image.fromarray(orm.astype("uint8")).resize((1024,800)).save(pasta/f"{lado}-orm.png")

    for nome, cor, linhas in [
        ("dip",(40,41,42),["ATMEGA328P-PU","MICROCHIP   8-BIT AVR"]),
        ("cap",(178,183,182),["47","25V"]),
    ]:
        imagem = Image.new("RGB",(512,192),cor)
        for i,linha in enumerate(linhas):
            etiqueta(imagem,(76,79+i*65),linha,fonte,34 if nome=="dip" else 55,0,
                     (117,120,119) if nome=="dip" else (66,77,78))
        imagem.save(pasta/f"{nome}.png")
    legendas = Image.new("RGB",(1024,512),(38,39,42))
    for i,(titulo,pinos,lado) in enumerate(HEADERS.values()):
        y=128*i
        texto = pinos if lado < 0 else list(reversed(pinos))
        passo = 1024/len(pinos)
        for j,pino in enumerate(texto):
            if pino:
                etiqueta(legendas,((j+.37)*passo,y+79),pino,fonte,28,90,(200,205,192))
        ImageDraw.Draw(legendas).rectangle((0,y+95,1023,y+116), fill=(151,164,153))
        etiqueta(legendas,(30,y+115),titulo,fonte,20,0,(30,42,44))
    legendas.save(pasta/"legendas.png")


def mapa_contato(placa,sx,sy,xy):
    perto = Image.new("L",(sx,sy),255)
    pincel = ImageDraw.Draw(perto)
    volumes = {"ZU4":(36,10.6), "X2":(16.3,12.9), "X1":(13.9,9.4),
               "ICSP":(8.0,5), "ICSP1":(8.0,5), "RESET":(5.7,4.4),
               "PC1":(6.6,6.6), "PC2":(6.6,6.6), "Y1":(7.6,3.5)}
    for nome,elemento in placa.elementos.items():
        x,y=numero(elemento,"x"),numero(elemento,"y")
        if nome in HEADERS:
            w,d=len(HEADERS[nome][1])*2.54,2.75
        elif nome in volumes:
            w,d=volumes[nome]
        else:
            pads=list(placa.pads(nome,"smd"))
            if not pads:
                continue
            w=max(abs(a-x)+numero(pad,"dx")/2 for pad,a,b in pads)*2+.16
            d=max(abs(b-y)+numero(pad,"dy")/2 for pad,a,b in pads)*2+.16
        xa, ya = xy(x-w/2,y+d/2)
        xb, yb = xy(x+w/2,y-d/2)
        pincel.rounded_rectangle((xa,ya,xb,yb),radius=11,fill=116 if nome in volumes or nome in HEADERS else 155)
    # Duas escalas preservam a borda de contato e a queda além da peça.
    borde=np.asarray(perto.filter(ImageFilter.GaussianBlur(9)),dtype=np.float32)
    penumbra=np.asarray(perto.filter(ImageFilter.GaussianBlur(28)),dtype=np.float32)
    return np.clip(.75*borde+.25*penumbra,0,255).astype("uint8")


def etiqueta(imagem, posicao, texto, fonte, tamanho, angulo, cor=(220,229,210)):
    tipo = ImageFont.truetype(str(fonte),max(8,round(tamanho)))
    r = tipo.getbbox(texto)
    marca = Image.new("L",(r[2]+3,r[3]-r[1]+3))
    ImageDraw.Draw(marca).text((1,1-r[1]),texto,font=tipo,fill=235)
    marca = marca.rotate(angulo,expand=True,resample=Image.Resampling.BICUBIC)
    imagem.paste(cor,(round(posicao[0]),round(posicao[1]-marca.height)),marca)


def linear(rgb):
    return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in (x/255 for x in rgb))


def material(nome, cor, aspereza, metal=0, atlas=None, mapas=False):
    mat = bpy.data.materials.new(nome)
    mat.use_nodes = True
    nos = mat.node_tree.nodes
    ligar = mat.node_tree.links.new
    bs = nos.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*linear(cor),1)
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = aspereza
    if atlas:
        def carregar(caminho,dados=False):
            no=nos.new("ShaderNodeTexImage")
            no.image=bpy.data.images.load(str(caminho),check_existing=True)
            no.image.colorspace_settings.name = "Non-Color" if dados else "sRGB"
            no.image.pack()
            return no
        ligar(carregar(atlas).outputs["Color"],bs.inputs["Base Color"])
        if mapas:
            bs.inputs["Specular IOR Level"].default_value=.27
            normal=nos.new("ShaderNodeNormalMap")
            normal.inputs["Strength"].default_value=.43
            ligar(carregar(atlas.with_stem(atlas.stem+"-normal"),True).outputs["Color"],normal.inputs["Color"])
            ligar(normal.outputs["Normal"],bs.inputs["Normal"])
            orm=nos.new("ShaderNodeSeparateColor")
            mapa=carregar(atlas.with_stem(atlas.stem+"-orm"),True)
            ligar(mapa.outputs["Color"],orm.inputs["Color"])
            ligar(orm.outputs["Green"],bs.inputs["Roughness"])
            ligar(orm.outputs["Blue"],bs.inputs["Metallic"])
            if nome=="topo":
                grupo=bpy.data.node_groups.get("glTF Material Output")
                if not grupo:
                    grupo=bpy.data.node_groups.new("glTF Material Output","ShaderNodeTree")
                    grupo.interface.new_socket(name="Occlusion",in_out="INPUT",socket_type="NodeSocketFloat")
                gltf=nos.new("ShaderNodeGroup")
                gltf.node_tree=grupo
                ligar(orm.outputs["Red"],gltf.inputs["Occlusion"])
    return mat


class Malhas:
    def __init__(self, materiais):
        self.batches = defaultdict(lambda: [[],[],[],[]])
        self.materiais = materiais

    def juntar(self, grupo, mat, vertices, faces, uvs=None, suave=False):
        v,f,t,s = self.batches[grupo,mat]
        f.extend(tuple(len(v)+i for i in p) for p in faces)
        v.extend((x-W/2,y-D/2,z) for x,y,z in vertices)
        t.extend(uvs or [(0,0)]*len(vertices))
        s.extend(suave if isinstance(suave,list) else [suave]*len(faces))

    def caixa(self, g,m,x,y,z,w,d,h,b=.09,ang=0,tampa=None):
        # Quatro anéis independentes mantêm as faces planas e as quinas legíveis.
        b = min(b,w*.22,d*.22,h*.24)
        def anel(meia_w,meia_d,c):
            return [(-meia_w+c,-meia_d),(meia_w-c,-meia_d),(meia_w,-meia_d+c),(meia_w,meia_d-c),
                    (meia_w-c,meia_d),(-meia_w+c,meia_d),(-meia_w,meia_d-c),(-meia_w,-meia_d+c)]
        vertices=[]
        for altura,recuo in [(z,b),(z+b,0),(z+h-b,0),(z+h,b)]:
            for a,c in anel(w/2-recuo,d/2-recuo,max(b*.65,.008)):
                u,v = girar(a,c,ang)
                vertices.append((x+u,y+v,altura))
        faces=[tuple(reversed(range(8)))]
        for i in range(24):
            j=(i//8)*8+(i+1)%8
            faces.append((i,j,j+8,i+8))
        topo=tuple(range(24,32))
        self.juntar(g,m,vertices,faces if tampa else [*faces,topo])
        if tampa:
            uv=[(max(0,min(1,a/w+.5)),max(0,min(1,c/d+.5))) for a,c in anel(w/2-b,d/2-b,max(b*.65,.008))]
            self.juntar(g,tampa,vertices[-8:],[tuple(range(8))],uv)

    def tubo(self,g,m,x,y,z,raio,h,interno=0,axis="Z",n=24,tampa=None):
        vertices=[]
        for r,prof in [(raio,0),(raio,h),*( [(interno,h),(interno,0)] if interno else [])]:
            for i in range(n):
                a=math.tau*i/n
                u,v=r*math.cos(a),r*math.sin(a)
                vertices.append((x+u,y+v,z+prof) if axis=="Z" else (x+prof,y+u,z+v))
        f=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        suaves=[True]*n
        if interno:
            for base in range(n,4*n,n):
                prox=(base+n)%(4*n)
                f.extend((base+i,base+(i+1)%n,prox+(i+1)%n,prox+i) for i in range(n))
                suaves.extend([base==2*n]*n)
        else:
            f.append(tuple(reversed(range(n))))
            suaves.append(False)
            if not tampa:
                f.append(tuple(range(n,2*n)))
                suaves.append(False)
        self.juntar(g,m,vertices,f,suave=suaves)
        if tampa:
            uv=[(.5+.5*math.cos(math.tau*i/n),.5+.5*math.sin(math.tau*i/n)) for i in range(n)]
            self.juntar(g,tampa,vertices[n:2*n],[tuple(range(n))],uv)

    def objetos(self):
        grupos={}
        for (grupo,mat),(verts,faces,uv,suave) in self.batches.items():
            if grupo not in grupos:
                raiz=bpy.data.objects.new(grupo,None)
                bpy.context.collection.objects.link(raiz)
                grupos[grupo]=raiz
            mesh=bpy.data.meshes.new(f"{grupo}_{mat}")
            mesh.from_pydata(verts,[],faces)
            mesh.update()
            camada=mesh.uv_layers.new(name="UV")
            for poligono in mesh.polygons:
                poligono.use_smooth=suave[poligono.index]
                for i in poligono.loop_indices:
                    camada.data[i].uv=uv[mesh.loops[i].vertex_index]
            obj=bpy.data.objects.new(mesh.name,mesh)
            bpy.context.collection.objects.link(obj)
            obj.parent=grupos[grupo]
            mesh.materials.append(self.materiais[mat])


def substrato(placa,m):
    aneis=[OUTLINE]
    for x,y,r in placa.furos:
        aneis.append([(x+r*math.cos(-math.tau*i/32),y+r*math.sin(-math.tau*i/32)) for i in range(32)])
    verts,edges=[],[]
    for anel in aneis:
        edges.extend((len(verts)+i,len(verts)+(i+1)%len(anel)) for i in range(len(anel)))
        verts.extend(map(Vector,anel))
    v,_,f,*_=delaunay_2d_cdt(verts,edges,[list(range(len(OUTLINE)))],1,1e-5)
    faces=[]
    for tr in f:
        x,y=np.mean([v[i] for i in tr],axis=0)
        if all(math.hypot(x-a,y-b)>r*.985 for a,b,r in placa.furos):
            faces.append(tr)
    uv=[(x/W,y/D) for x,y in v]
    m.juntar("pcb","topo",[(x,y,TOPO) for x,y in v],faces,uv)
    m.juntar("pcb","verso",[(x,y,BASE) for x,y in v],[list(reversed(f)) for f in faces],uv)
    for anel in aneis:
        n=len(anel)
        m.juntar("pcb","fibra",[(x,y,z) for z in (BASE,TOPO) for x,y in anel],
                 [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
    for x,y,r in placa.furos:
        m.tubo("pcb","cobre",x,y,TOPO-.015,r+.36,.04,r,n=32)


def receptaculos(placa,m):
    for faixa,(nome,(_,_,lado)) in enumerate(HEADERS.items()):
        pinos = list(placa.pads(nome))
        for p,x,y in pinos:
            # O poço é aberto. As lâminas metálicas ficam na parede interna.
            h=8.35
            for sinal in (-1,1):
                m.caixa("headers","conector",x+sinal*.91,y,TOPO, .70,2.54,h,.045)
                m.caixa("headers","conector",x,y+sinal*.91,TOPO,1.13,.72,h,.055)
                m.caixa("headers","contato",x+sinal*.49,y,TOPO+5.15,.16,.54,2.6,.035)
            m.caixa("headers","poço",x,y,TOPO+.25,1.24,1.25,4.8)
        xs=sorted(x for _,x,y in pinos)
        y=pinos[0][2]+lado*1.277
        esquerda,direita=(xs[0]-1.18,xs[-1]+1.18) if lado<0 else (xs[-1]+1.18,xs[0]-1.18)
        piso,teto=TOPO+.11,TOPO+8.24
        m.juntar("headers","legendas",[(esquerda,y,piso),(direita,y,piso),(direita,y,teto),(esquerda,y,teto)],
                 [(0,1,2,3)],[(0,1-(faixa+1)/4),(1,1-(faixa+1)/4),(1,1-faixa/4),(0,1-faixa/4)])
    for nome in ("ICSP","ICSP1"):
        pts=list(placa.pads(nome))
        x=sum(x for _,x,y in pts)/len(pts)
        y=sum(y for _,x,y in pts)/len(pts)
        w=max(x for _,x,y in pts)-min(x for _,x,y in pts)+2.1
        d=max(y for _,x,y in pts)-min(y for _,x,y in pts)+2.1
        m.caixa("headers","conector",x,y,TOPO,w,d,2.05,.18)
        for _,x,y in pts:
            m.caixa("headers","latão",x,y,TOPO+1.9,.64,.64,5.7,.13)


def componentes(placa,m):
    substrato(placa,m)
    receptaculos(placa,m)
    z=TOPO
    m.caixa("chip","soquete",46.355,16.383,z,35.5,10.25,3.05,.40)
    m.caixa("chip","encapsulamento",46.355,16.383,z+3.35,34.7,7.48,3.20,.44,tampa="dip")
    m.tubo("chip","marca",30.5,16.38,z+6.54,.79,.025,n=18)
    for _,x,y in placa.pads("ZU4"):
        s=1 if y>16.383 else -1
        m.caixa("chip","contato",x,y+s*.53,z+.95,.53,.34,3.7,.10)
        m.caixa("chip","contato",x,y+s*.12,z+4.42,.55,2.0,.43,.115)

    for y in (32.1,44.1):
        m.caixa("usb","aço",4.4,y,z+.27,15.65,.68,10.9,.17)
    for aa in (0,10.5):
        m.caixa("usb","aço",4.4,38.1,z+aa,15.65,12.5,.68,.18)
    m.caixa("usb","poço",5.5,38.1,z+.74,8.3,11.2,9.5,.94)
    m.caixa("usb","isolante",-1.7,38.1,z+1.25,2.10,9.55,3.02,.44)
    for y in (35.25,37.15,39.05,40.95):
        m.caixa("usb","latão",-.8,y,z+4.2,2.30,.54,.22,.045)
    for y in (32.7,43.5):
        m.caixa("usb","isolante",-1.2,y,z+1.2,3.7,.87,8.1,.23)
    m.caixa("usb","isolante",-1.1,38.1,z+9.05,3.75,9.2,.78,.14)
    for y in (31.7,44.5):
        m.caixa("usb","contato",8.45,y,z,2.85,1.35,.38,.08)
        m.caixa("usb","costura",4.95,y+(1.2 if y<38 else -1.2),z+11.18,4.0,.34,.06,.014)

    m.caixa("alimentacao","conector",3.65,8.382,z,12.6,8.95,7.35,.59)
    m.tubo("alimentacao","soquete",-2.86,8.382,z+5.48,4.52,10.7,3.18,"X")
    m.tubo("alimentacao","poço",-.3,8.382,z+5.48,3.05,3.9,0,"X")
    m.tubo("alimentacao","contato",-1.83,8.382,z+5.48,.76,3.6,0,"X",16)
    for y in (3.78,13):
        m.caixa("alimentacao","contato",5.93,y,z,3.65,1.37,.39,.1)
    m.caixa("reset","soquete",6.35,49.403,z,5.6,4.2,2.12,.24)
    m.caixa("reset","aço",6.35,49.403,z+1.85,5.35,4.05,.52,.21)
    m.tubo("reset","ceramica",6.35,49.403,z+2.25,1.13,.65,n=20)
    m.tubo("reset","atuador",6.35,49.403,z+2.8,.83,.39,n=20)

    for nome,e in placa.elementos.items():
        x,y=numero(e,"x"),numero(e,"y")
        a=rotacao(e)
        pacote=e.get("package")
        if pacote=="PANASONIC_D":
            m.caixa("passivos","soquete",x,y,z,6.25,6.25,.92,.51)
            m.tubo("passivos","alumínio",x,y,z+.82,3.06,4.88,n=36,tampa="cap")
            m.tubo("passivos","contato",x,y,z+5.45,3.12,.28,2.79,n=36)
        elif pacote in {"MLF32","MSOP08","SOT223","SOT-23","SOT23-DBV","CAY16"}:
            largura,prof,altura={"MLF32":(4.85,4.85,.93),"MSOP08":(3.25,3.10,1.02),
                                  "SOT223":(6.5,3.2,1.55),"SOT-23":(2.8,1.52,.9),
                                  "SOT23-DBV":(2.8,1.52,.9),"CAY16":(3.15,1.52,.53)}[pacote]
            m.caixa("passivos","encapsulamento",x,y,z+.16,largura,prof,altura,.14,a)
            for p,u,v in placa.pads(nome,"smd"):
                m.caixa("passivos","contato",u,v,z+.036,numero(p,"dx",.5)*.87,numero(p,"dy",.42)*.87,.23,.048,a)
        elif pacote in {"QS","RESONATOR"}:
            w,d,h=(7.3,3.3,1.9) if pacote=="QS" else (3.15,1.28,1)
            m.caixa("passivos","poço",x,y,z,w+.42,d+.4,.28,.14,a)
            m.caixa("passivos","alumínio",x,y,z+.19,w,d,h,.66,a)
        elif pacote.startswith(("C0603","R0603","CHIP-LED","L1812","0805","CT/CN","MINIMELF","SMB")):
            w,d,h=(1.59,.86,.57) if "1812" not in pacote and pacote!="SMB" else (3.7,2.68,.99)
            cor="resina" if "LED" in pacote else "ceramica" if pacote.startswith(("C0603","CT/CN")) else "poço"
            m.caixa("passivos",cor,x,y,z+.11,w,d,h,.12,a)
            for p,u,v in placa.pads(nome,"smd"):
                m.caixa("passivos","contato",u,v,z+.035,numero(p,"dx",.52)*.84,numero(p,"dy",.52)*.84,.18,.052,a)

    for nome in ("ZU4","IOH","IOL","POWER","AD","X1","X2","ICSP","ICSP1"):
        for pad,x,y in placa.pads(nome):
            r=max(.34,numero(pad,"drill")*.59)
            m.tubo("pcb","cobre",x,y,BASE-.07,r+.24,.09,r*.64,n=12)
            m.tubo("pcb","contato",x,y,.46 if nome in {"X1","X2"} else .09,r*.70,BASE-.23,n=10)
