"""Exporta a bancada ou a estufa navegável a partir da geometria do render aprovado."""
import argparse
import math
from pathlib import Path
import random
import sys

import bpy
import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument("geometria", type=Path)
parser.add_argument("saida", type=Path)
parser.add_argument("--prova", action="store_true")
parser.add_argument("--blend", type=Path, help="Opcional: grava a cena editável para revisão no Blender.")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
bpy.ops.wm.read_factory_settings(use_empty=True)

# Reutiliza a preparação da geometria, sem acionar o Cycles e sem tentar
# exportar seus shaders procedurais como se fossem materiais glTF.
fonte = args.geometria.read_text(encoding="utf-8")
codigo = fonte[fonte.index("# group mesh geometry"):fonte.index("# geometry assembly")]
refino = Path(__file__).with_name("renderizar.py").read_text(encoding="utf-8")
preparacao = refino[refino.index('codigo = codigo.replace("segments=8"'):refino.index("import numpy as np")]
escopo = {"codigo": codigo, "np": np, "math": math, "R": random.Random(47), "rng": np.random.default_rng(47)}
exec(compile(preparacao, "preparação compartilhada", "exec"), escopo)
codigo = escopo["codigo"].replace("batches.setdefault(name,", "batches.setdefault((grupo,name),")
secoes = [
    ("# greenhouse floor", "estufa"),
    ("# rear brick base", "estufa"),
    ("# distant garden", "jardim"),
    ("# architecture extends", "estufa"),
    ("# hanging climbing", "jardim"),
    ("# side benches", "estufa"),
    ("# hero workbench", "bancada"),
    ("# hero aquarium", "aquario"),
    ("# roots and exuberant pothos", "jiboia"),
    ("# tiny pebbles", "aquario"),
    ("# float switch", "boia"),
    ("# electronics on wood", "arduino"),
    ("# relay and LCD", "rele"),
    ("\nlx=1.70", "lcd"),
    ("# reservoir and pump", "reservatorio"),
    ("\npx=3.35", "bomba"),
    ("\nline([(qx-.13", "mangueira"),
    ("# bench objects", "jardim"),
    ("# Árvores além das janelas", "jardim"),
    ("# USB frontal", "arduino"),
    ("# Frente do LCD", "lcd"),
    ("# Terminais de relé", "rele"),
    ("\nfor j in range(7):\n rod((px", "bomba"),
]
for marcador, grupo in secoes:
    if marcador not in codigo:
        raise RuntimeError(f"Seção de geometria ausente: {marcador}")
    codigo = codigo.replace(marcador, f'\ngrupo = "{grupo}"\n' + marcador, 1)
# A ligação alta pertence à mangueira. O bocal curto permanece com a bomba.
codigo = codigo.replace(";line([(px+.07,ey+.55", '\ngrupo="mangueira"\nline([(px+.07,ey+.55')
codigo = codigo.replace("\nfor k in range(6):\n for yy", '\ngrupo="estufa"\nfor k in range(6):\n for yy')
codigo = codigo.replace("box((ex,ey+.09,ez),(1.38,.095,.88),'pcb')",
    "box((ex,ey+.122,ez),(1.38,.029,.88),'pcb')")
codigo = codigo.replace("(.29,.20,.33),'silver'", "(.285,.176,.318),'silver'")
codigo += """
grupo="arduino"
# Chanfro visual, contorno útil da placa, conectores e impressão genérica.
mat('silkscreen',(.79,.82,.67),.73)
mat('maskdark',(.016,.056,.037),.52)
mat('chipmark',(.24,.26,.23),.58)
for dx,dz in [(-.46,.38),(-.42,-.42),(.46,-.42)]:
 line([(ex+dx,ey+.141,ez+dz),(ex+dx+.16,ey+.141,ez+dz)],.004,'silkscreen',4)
for j in range(10):
 x=ex-.38+j*.081
 line([(x,ey+.141,ez-.416),(x,ey+.141,ez-.388)],.0035,'silkscreen',4)
for dx,dz in [(-.58,-.34),(-.58,.34),(.58,-.34),(.58,.34)]:
 rod((ex+dx,ey+.038,ez+dz),(ex+dx,ey+.108,ez+dz),.037,'brass',12)
 rod((ex+dx,ey+.138,ez+dz),(ex+dx,ey+.142,ez+dz),.056,'gold',18)
for j in range(6):
 x=ex-.10+j*.054
 line([(x,ey+.243,ez-.046),(x+.025,ey+.243,ez-.046)],.0022,'chipmark',4)
for j in range(8):
 x=ex-.28+j*.083
 line([(x,ey+.139,ez+.27),(x,ey+.139,ez+.23),(x+.028,ey+.139,ez+.194)],.0032,'maskdark',4)
# Entrada de alimentação distinguível da USB.
rod((ex-.63,ey+.207,ez-.292),(ex-.69,ey+.207,ez-.292),.083,'darkcap',18)
rod((ex-.692,ey+.207,ez-.292),(ex-.699,ey+.207,ez-.292),.056,'port',18)
grupo="rele"
for j in range(4):
 rod((rx-.20+j*.098,ey+.33,rz+.16),(rx-.20+j*.098,ey+.348,rz+.16),.013,'silver',9)
grupo="bomba"
for j in range(5):
 line([(px-.19+j*.08,ey+.18,pz+.265),(px-.19+j*.08,ey+.32,pz+.265)],.012,'darkcap',5)
grupo="aquario"
for xx in (ax-w/2,ax+w/2):
 for zz in (az-d/2,az+d/2):
  rod((xx,y+.045,zz),(xx,y+h-.06,zz),.012,'black',6)
"""
escopo["grupo"] = "estufa"
exec(compile(codigo, "estufa navegável", "exec"), escopo)

colecao = bpy.context.scene.collection
grupos = {}
materiais = {}
def obter_grupo(nome):
    if nome not in grupos:
        objeto = bpy.data.objects.new(nome, None)
        colecao.objects.link(objeto)
        grupos[nome] = objeto
    return grupos[nome]

def obter_material(nome):
    if nome in materiais:
        return materiais[nome]
    cor, rugosidade, metal, _ = escopo["materials"][nome]
    mat = bpy.data.materials.new(nome)
    mat.use_nodes = True
    mat.diffuse_color = (*cor,1)
    bs = mat.node_tree.nodes.get("Principled BSDF")
    pigmentos = {
        "wood": (.235,.145,.091), "woodlight": (.31,.211,.14), "wooddark": (.12,.075,.044),
        "floor": (.27,.246,.192), "stone": (.33,.30,.231), "stone2": (.208,.211,.154),
        "pcb": (.028,.19,.118), "lcd": (.042,.20,.195), "lens": (.024,.13,.127),
        "iron": (.128,.178,.151), "port": (.013,.021,.019), "tube": (.119,.165,.14),
    }
    cor = pigmentos.get(nome, cor)
    bs.inputs["Base Color"].default_value = (*cor,1)
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = max(.16,rugosidade)
    if nome in {"glass","water","window"}:
        cor, alpha = {"glass": ((.70,.91,.86),.17), "water": ((.30,.63,.56),.28),
                      "window": ((.58,.74,.67),.07)}[nome]
        bs.inputs["Base Color"].default_value = (*cor,alpha)
        bs.inputs["Alpha"].default_value = alpha
        bs.inputs["Roughness"].default_value = .19
        mat.surface_render_method = "DITHERED"
    materiais[nome] = mat
    return mat

for (grupo,nome),(vertices,faces) in escopo["batches"].items():
    if not faces or args.prova and grupo not in {"bancada","aquario","arduino","jiboia"}:
        continue
    if grupo == "jardim" and nome == "leafvein":
        continue
    malha = bpy.data.meshes.new(f"{grupo}_{nome}")
    # O exportador glTF converte Z-up para Y-up ao gravar. Resultado = (x,y,z)
    # na base do pacote, permitindo reutilizar as posições da câmera e âncoras.
    malha.from_pydata([(x,-z,y) for x,y,z in vertices],[],faces)
    malha.validate()
    malha.update()
    if nome.startswith("wood") or nome in {"floor","stone","stone2","riverbed","water"}:
        uv = malha.uv_layers.new(name="Material")
        for poligono in malha.polygons:
            face_frontal = abs(poligono.normal.y) > abs(poligono.normal.z)
            for indice in poligono.loop_indices:
                co = malha.vertices[malha.loops[indice].vertex_index].co
                u = co.x * (.24 if nome.startswith("wood") else .8)
                v = (co.z if face_frontal else co.y) * (1.4 if nome.startswith("wood") else .8)
                uv.data[indice].uv = u,v
    objeto = bpy.data.objects.new(f"{grupo}_{nome}", malha)
    colecao.objects.link(objeto)
    objeto.parent = obter_grupo(grupo)
    malha.materials.append(obter_material(nome))
    if nome.startswith(("leaf","moss")) or nome in {"tube","wire","edge"}:
        for p in malha.polygons:
            p.use_smooth = True
    if grupo=="jardim" and len(faces)>3000:
        decimar=objeto.modifiers.new("Orçamento visual do plano distante","DECIMATE")
        decimar.ratio=.13
    # Bevel nas peças focais apenas. A vegetação e a estrutura permanecem
    # agrupadas por material para limitar as chamadas de desenho.
    if grupo in {"bancada","arduino","rele","bomba","lcd"} and nome in {
        "wood","woodlight","wooddark","pcb","chip","silver","black","maskpcb","cal","port","lens"
    }:
        bevel=objeto.modifiers.new("Arestas","BEVEL")
        bevel.width=.016 if grupo=="bancada" else .005
        bevel.segments=2
        bevel.limit_method="ANGLE"

args.saida.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(args.saida.resolve()), export_format="GLB", export_apply=True,
                         export_cameras=False, export_lights=False, export_image_format="NONE")
if args.blend:
    args.blend.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()), compress=True)
