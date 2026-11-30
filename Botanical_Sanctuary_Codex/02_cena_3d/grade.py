import cv2,numpy as np
from PIL import Image
from pathlib import Path
p=Path(__file__).parent
s=np.array(Image.open(p/'scene_raw.png').convert('RGB')).astype(np.float32)/255
l=np.array(Image.open(p/'scene_lit.png').convert('RGB')).astype(np.float32)/255
h,w=s.shape[:2]; y,x=np.mgrid[:h,:w]; x=x/w;y=y/h
# retain projected shadows, lift the black point and soften distant foliage
c=.78*s+.22*l
c=np.power(np.clip(c,0,1),.78)
d=np.load(p/'depth.npy'); dist=.1*60/(60-d*(60-.1)); f=np.clip((dist-15)/12,0,1)*.65
blur=cv2.GaussianBlur(c,(0,0),3.5);c=c*(1-f[...,None])+blur*f[...,None]
haze=np.clip((dist-13)/16,0,.35); c=c*(1-haze[...,None])+np.array([.39,.48,.36])*haze[...,None]
# warm afternoon light with coherent, diffuse rays from roof
light=np.exp(-(((x-.57)/.43)**2+((y-.08)/.46)**2)*1.1)*.21
rays=np.zeros_like(x)
for offset,amp,wd in [(.01,.048,.018),(.105,.055,.028),(.20,.035,.038),(-.06,.028,.014)]:
 rays+=amp*np.exp(-((x-(.38+offset+.38*y))/wd)**2)*np.exp(-((y-.2)/.58)**2)
c+= (light+rays)[...,None]*np.array([1.0,.83,.47])
# soft highlights, shadow grade and grain
v=1-.20*((x-.57)**2*2+(y-.45)**2*1.8);c*=v[...,None];c=np.clip(c,0,1)
hi=np.maximum(c.max(2)-.65,0);b=cv2.GaussianBlur(hi,(0,0),10);c+=b[...,None]*np.array([.12,.09,.045]); c+=np.random.default_rng(18).normal(0,.006,(h,w,1));
Image.fromarray(np.uint8(np.clip(c,0,1)*255)).save(p/'sanctuary.jpg',quality=92)
