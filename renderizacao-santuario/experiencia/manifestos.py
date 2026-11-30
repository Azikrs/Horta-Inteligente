"""Gera os módulos de vistas a partir das projeções do render Cycles."""
import argparse
import json
from pathlib import Path

parser=argparse.ArgumentParser()
parser.add_argument("ancoras",type=Path)
parser.add_argument("pecas",type=Path)
parser.add_argument("destino",type=Path)
parser.add_argument("--visor-estufa",type=Path)
args=parser.parse_args()

def ler(arquivo):
    return json.loads(arquivo.read_text(encoding="utf-8"))

def exportar(arquivo,variavel,linhas):
    texto="\n".join((f"export const {variavel} = Object.freeze({linhas});", ""))
    (args.destino/arquivo).write_text(texto,encoding="utf-8")

nomes=("Três quartos","Ângulo da estufa","Lateral esquerda","Vista elevada")
bancada=[dict(nome=nomes[i],arquivo=f"bancada-{i}.webp",**vista) for i,vista in enumerate(ler(args.ancoras))]
exportar("bancada.js","vistasBancada",json.dumps(bancada,ensure_ascii=False,indent=2))
exportar("pecas-vistas.js","vistasPecas",json.dumps(ler(args.pecas),ensure_ascii=False,indent=2))
if args.visor_estufa:
    exportar("visor-estufa.js","visorEstufa",json.dumps(ler(args.visor_estufa)))
