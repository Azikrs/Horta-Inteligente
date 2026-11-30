"""Exporta fotografias RGB como WebP sem carregar arquivos Blender no aplicativo."""
import argparse
from pathlib import Path
from PIL import Image

parser=argparse.ArgumentParser()
parser.add_argument("origem",type=Path)
parser.add_argument("destino",type=Path)
parser.add_argument("--qualidade",type=int,default=88)
args=parser.parse_args()
args.destino.mkdir(parents=True,exist_ok=True)
for entrada in sorted(args.origem.glob("*.png")):
    with Image.open(entrada) as imagem:
        imagem.convert("RGB").save(args.destino/(entrada.stem+".webp"),"WEBP",quality=args.qualidade,method=5)
