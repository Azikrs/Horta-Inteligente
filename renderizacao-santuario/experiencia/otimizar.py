"""Exporta fotografias RGB como WebP sem carregar arquivos Blender no aplicativo."""
import argparse
from pathlib import Path
from PIL import Image, ImageChops

parser=argparse.ArgumentParser()
parser.add_argument("origem",type=Path)
parser.add_argument("destino",type=Path)
parser.add_argument("--qualidade",type=int,default=88)
parser.add_argument("--largura",type=int)
parser.add_argument("--preservar",nargs="*",default=[])
parser.add_argument("--fundo-preto",action="store_true")
args=parser.parse_args()
args.destino.mkdir(parents=True,exist_ok=True)


def borda_preta(imagem):
    """Fecha a queda do piso nas bordas sem transparência no Electron."""
    w,h=imagem.size
    def rampa(distancia,faixa):
        t=min(1,distancia/faixa)
        return round(255*t*t*(3-2*t))
    # A queda é mais longa no lado do texto e na parte baixa do piso.
    # Perto da peça preservamos a silhueta no lado direito.
    esquerda=Image.frombytes("L",(w,1),bytes(rampa(x,w*.29) for x in range(w))).resize((w,h))
    faixas=84
    direita=Image.frombytes("L",(w,faixas),b"".join(
        bytes(rampa(w-1-x,w*(.067+.28*max(0,y/(faixas-1)-.68))) for x in range(w))
        for y in range(faixas))).resize((w,h),Image.Resampling.BILINEAR)
    horizontal=ImageChops.multiply(esquerda,direita)
    vertical=Image.frombytes("L",(1,h),bytes(min(rampa(y,h*.055),rampa(h-1-y,h*.135)) for y in range(h))).resize((w,h))
    máscara=ImageChops.multiply(horizontal,vertical)
    return Image.composite(imagem,Image.new("RGB",imagem.size),máscara)


for entrada in sorted(args.origem.glob("*.png")):
    with Image.open(entrada) as imagem:
        imagem=imagem.convert("RGB")
        if args.largura and imagem.width>args.largura and not any(entrada.stem.startswith(prefixo) for prefixo in args.preservar):
            altura=round(imagem.height*args.largura/imagem.width)
            imagem=imagem.resize((args.largura,altura),Image.Resampling.LANCZOS)
        if args.fundo_preto:
            imagem=borda_preta(imagem)
        imagem.save(args.destino/(entrada.stem+".webp"),"WEBP",quality=args.qualidade,method=5)
