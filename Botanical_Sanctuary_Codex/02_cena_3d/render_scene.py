import vtk, numpy as np, math, random, os
from vtk.util.numpy_support import numpy_to_vtk
from PIL import Image, ImageFilter
R=random.Random(47); rng=np.random.default_rng(47)
OUT=os.path.dirname(__file__)
ren=vtk.vtkRenderer(); ren.SetBackground(.035,.072,.062);ren.SetBackground2(.28,.39,.31);ren.GradientBackgroundOn();ren.AutomaticLightCreationOff();ren.SetUseDepthPeeling(True);ren.SetMaximumNumberOfPeels(8);ren.SetOcclusionRatio(.05)
win=vtk.vtkRenderWindow();win.SetOffScreenRendering(1);win.SetAlphaBitPlanes(1);win.SetMultiSamples(0);win.SetSize(1600,1000);win.AddRenderer(ren)
# group mesh geometry by material for low draw count
batches={}; materials={}; actors=[]
def mat(name,c,rough=.65,metal=0,opacity=1):materials[name]=(c,rough,metal,opacity);return name
mat('floor',(.31,.32,.25));mat('stone',(.33,.35,.29));mat('stone2',(.23,.28,.23));mat('wood',(.24,.145,.075));mat('woodlight',(.35,.23,.12));mat('wooddark',(.13,.08,.045));mat('iron',(.13,.19,.15),.38,.6);mat('brass',(.55,.40,.19),.4,.65);mat('soil',(.14,.115,.065));mat('ceramic',(.38,.36,.26),.6);mat('terra',(.48,.23,.12),.62);mat('black',(.045,.063,.058),.45);mat('pcb',(.055,.30,.23),.55);mat('chip',(.055,.057,.05));mat('silver',(.66,.71,.65),.35,.55);mat('gold',(.72,.51,.21),.45,.5);mat('wire',(.62,.37,.12));mat('water',(.19,.50,.44),.22,0,.34);mat('glass',(.65,.86,.79),.16,0,.10);mat('edge',(.49,.75,.66),.28,0,1);mat('lcd',(.08,.38,.42),.38);mat('white',(.78,.84,.68));mat('root',(.29,.24,.12));mat('tube',(.18,.28,.23),.3,0,.72)
for k in range(18):
 h=k/17;mat('leaf'+str(k),(.105+.14*h,.23+.19*h,.10+.10*h),.55)
for k in range(7): mat('moss'+str(k),(.09+.018*k,.15+.026*k,.055+.01*k),.92)
def add(name,pts,faces):
 p,f=batches.setdefault(name,([],[]));start=len(p);p.extend(pts);f.extend([tuple(start+i for i in t) for t in faces])
def box(p,s,m):
 x,y,z=p;a,b,c=[v/2 for v in s];pts=[(x+i*a,y+j*b,z+k*c) for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]];add(m,pts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)])
def rod(a,b,r,m,n=9,r2=None):
 a=np.array(a);b=np.array(b);v=b-a;v=v/np.linalg.norm(v);u=np.cross(v,[0,0,1] if abs(v[2])<.9 else [0,1,0]);u=u/np.linalg.norm(u);w=np.cross(v,u);r2=r if r2 is None else r2;pts=[]
 for p,rad in [(a,r),(b,r2)]:
  for i in range(n): t=2*math.pi*i/n;pts.append(tuple(p+rad*(math.cos(t)*u+math.sin(t)*w)))
 add(m,pts,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))])
def line(pts,r,m,n=8):
 for a,b in zip(pts[:-1],pts[1:]):rod(a,b,r,m,n)
def blob(p,s,m,n=9,k=5):
 x,y,z=p;pts=[]
 for j in range(k+1):
  a=math.pi*j/k
  for i in range(n):
   t=2*math.pi*i/n;fac=R.uniform(.91,1.09);pts.append((x+s[0]*math.sin(a)*math.cos(t)*fac,y+s[1]*math.cos(a)*fac,z+s[2]*math.sin(a)*math.sin(t)*fac))
 add(m,pts,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(k) for i in range(n)])
def leaf(a,b,width,m,fold=.19):
 a=np.array(a);b=np.array(b);v=b-a;L=np.linalg.norm(v);v=v/L;u=np.cross(v,[0,1,0]);u=u/(np.linalg.norm(u)+1e-9);w=np.cross(u,v);pts=[];segments=8
 for j in range(segments+1):
  t=j/segments;mid=a+(b-a)*t+w*(math.sin(math.pi*t)*L*.13);wid=width*math.sin(math.pi*t)**.72*(1-.23*t)
  for side in [-1,0,1]:pts.append(tuple(mid+u*side*wid+w*abs(side)*wid*fold))
 faces=[]
 for j in range(segments):
  for i in range(2):f=(j*3+i,j*3+i+1,(j+1)*3+i+1,(j+1)*3+i);faces.append(f)
 add(m,pts,faces)
 # fine vein
 if L>.35: line([pts[j*3+1] for j in range(segments+1)],min(.008,L*.012),'root',5)
def plant(x,y,z,scale=1,count=12,fern=False):
 for k in range(count):
  ang=R.random()*math.tau;length=scale*R.uniform(.48,1.2);h=R.uniform(.38,.94)*length;spread=length*R.uniform(.28,.75);a=np.array([x,y,z]);b=a+np.array([math.cos(ang)*spread,h,math.sin(ang)*spread]);c=a+(b-a)*.52+np.array([0,.12*length,0]);line([a,c,b],.013*scale,'root',5)
  if fern:
   for j in range(2,10):
    t=j/10;pos=a+(b-a)*t+np.array([0,math.sin(t*math.pi)*length*.15,0]);wid=length*.19*math.sin(t*math.pi)**.8
    for side in [-1,1]:leaf(pos,pos+np.array([math.cos(ang+side*1.25)*wid,length*.08,math.sin(ang+side*1.25)*wid]),wid*.19,'leaf'+str(R.randrange(18)))
  else:
   leaf(c,b+np.array([math.cos(ang)*length*.25,.05*length,math.sin(ang)*length*.25]),length*R.uniform(.15,.28),'leaf'+str(R.randrange(18)))
def pot(x,y,z,r,h,kind='terra',sc=1):
 rod((x,y,z),(x,y+h,z),r*.7,kind,22,r);rod((x,y+h*.91,z),(x,y+h*1.04,z),r*1.07,kind,24);rod((x,y+h*1.045,z),(x,y+h*1.06,z),r*.90,'soil',24);plant(x,y+h*1.06,z,sc,R.randint(8,15),R.random()<.45)
# greenhouse floor tiles, rear windows and ribs; world y up, front z positive
for i in range(-8,9):
 for j in range(-7,6):
  m=R.choice(['floor','stone','stone','stone2']);box((i*1.25,-.08,j*1.25),(1.225,.15,1.225),m)
# rear brick base, iron/glass panes with outdoor foliage
box((0,.52,-5.3),(16,1.05,.37),'stone2')
for j in range(3):
 for i in range(-11,12):box((i*.72+(j%2)*.36,.18+j*.35,-5.08),(.70,.32,.18),R.choice(['stone','stone2']))
for x in np.arange(-7.5,8,1.5):
 rod((x,1.04,-5.0),(x,5.6,-5.0),.06,'iron',8)
 rod((x,1.04,-5.05),(x,5.6,-5.05),.022,'brass',6)
for y in [1.08,2.55,4.02,5.55]:rod((-8,y,-5),(8,y,-5),.075,'iron')
# roof framing and crossbeams
for x in np.arange(-7.5,8,2.5):
 pts=[(x,5.55,-5),(x,6.45,-3.5),(x,7.1,-1),(x,6.65,1.5),(x,5.55,4.5)];line(pts,.085,'iron')
for y,z in [(5.55,-5),(6.45,-3.5),(7.1,-1),(6.65,1.5),(5.55,4.5)]:rod((-8,y,z),(8,y,z),.064,'iron')
# distant garden, layered trunks/leaf canopy
for i in range(24):
 x=R.uniform(-11,11);z=R.uniform(-10.5,-5.8);h=R.uniform(3,8);rod((x,-.2,z),(x+R.uniform(-.3,.3),h,z),R.uniform(.10,.25),'wooddark',8,.055)
 for j in range(14):
  yy=R.uniform(1.4,h);xx=x+R.uniform(-1.4,1.4);zz=z+R.uniform(-.65,.65);blob((xx,yy,zz),(R.uniform(.35,.7),R.uniform(.3,.6),R.uniform(.4,.75)),'leaf'+str(R.randrange(8)),12,7)
  for k in range(12):
   a=np.array([xx+R.uniform(-.65,.65),yy+R.uniform(-.3,.4),zz+R.uniform(-.5,.5)]);ang=R.random()*math.tau;L=R.uniform(.28,.67);b=a+np.array([math.cos(ang)*L,R.uniform(-.22,.27),math.sin(ang)*L]);leaf(a,b,L*.25,'leaf'+str(R.randrange(18)))
# architecture extends to the left and right sides
for zz in np.arange(-5,5,1.45):
 for x in [-7.5,7.5]:
  rod((x,1.04,zz),(x,5.55,zz),.075,'iron');box((x,.51,zz),(.32,1.0,1.42),'stone2')
for x in [-7.5,7.5]:
 for y in [1.07,2.55,4.05,5.55]:rod((x,y,-5),(x,y,4.5),.07,'iron')
# hanging climbing plants along rear window and beam
for i in range(15):
 x=-7.0+i;z=-4.65; yy=5.5-R.uniform(0,.35);length=R.uniform(.65,2.4); pts=[]
 for j in range(11):
  t=j/10;pos=np.array([x+math.sin(t*5+i)*.19,yy-t*length,z+.12*math.sin(t*5)]);pts.append(pos)
  if j>0:
   for sign in [-1,1]:
    end=pos+np.array([sign*R.uniform(.12,.35),-R.uniform(.12,.28),R.uniform(.04,.22)]);leaf(pos,end,.09,'leaf'+str(R.randrange(8,18)))
 line(pts,.011,'root',6)
# side benches and potted foliage
for x,z in [(-5.8,-2.7),(5.4,-2.9),(2.4,-3.9),(-2.8,-3.9)]:
 box((x,.85,z),(2.0,.14,1.1),'wooddark');
 for dx in [-.78,.78]:
  for dz in [-.42,.42]:box((x+dx,.40,z+dz),(.12,.82,.12),'iron')
 for j in range(3):pot(x-.65+j*.65,.94,z,R.uniform(.16,.26),R.uniform(.25,.40),R.choice(['terra','ceramic']),R.uniform(.55,1.1))
# hero workbench broad top, front legs and apron
bx=.85; bz=.25; ty=1.53
for j in range(8):box((bx,ty,bz-1.1+j*.31),(7.15,.17,.302),R.choice(['wood','woodlight','wood']))
box((bx,ty-.21,bz+1.28),(7.17,.27,.12),'wooddark');box((bx,ty-.21,bz-1.28),(7.17,.27,.12),'wooddark')
for x in [bx-3.35,bx+3.35]:
 for z in [bz-1.10,bz+1.10]:box((x,.68,z),(.22,1.38,.22),'wooddark');box((x,.14,z),(.27,.15,.27),'iron')
 rod((x,.39,bz-1.06),(x,.39,bz+1.06),.065,'iron')
# shallow front trim
for z in [bz-1.25,bz+1.25]:rod((bx-3.57,ty+.09,z),(bx+3.57,ty+.09,z),.026,'woodlight')
# small grain streaks, brass handles and bench finishing
for j in range(8):
 zz=bz-1.1+j*.31
 for k in range(18):
  x=R.uniform(bx-3.4,bx+3.3);L=R.uniform(.12,.8);z=zz+R.uniform(-.12,.12)
  line([(x,ty+.086,z),(min(x+L,bx+3.53),ty+.086,z+R.uniform(-.025,.025))],.0025,R.choice(['wooddark','woodlight']),4)
for x in [-.55,1.25,3.05]:
 box((x,ty-.20,bz+1.35),(1.57,.24,.055),'wood');rod((x-.12,ty-.19,bz+1.41),(x+.12,ty-.19,bz+1.41),.028,'brass')
# hero aquarium x=0 z=.1
ax=-.65;az=.10;y=ty+.12;w=2.0;d=1.75;h=1.95
box((ax,y+.055,az),(w+.08,.11,d+.08),'black');box((ax,y+.18,az),(w-.08,.18,d-.08),'soil')
for j in range(52):
 x=ax+R.uniform(-.84,.84);z=az+R.uniform(-.72,.72);sz=R.uniform(.055,.18);blob((x,y+.23,z),(sz,sz*.6,sz*.78),R.choice(['stone','stone2','ceramic']),9,4)
for j in range(12):
 x=ax+R.uniform(-.75,.75);z=az+R.uniform(-.64,.64);blob((x,y+.26,z),(.15,.075,.13),'moss'+str(R.randrange(7)),8,4)
# roots and exuberant pothos rising from water
for j in range(10):
 a=np.array([ax+R.uniform(-.24,.24),y+.27,az+R.uniform(-.25,.25)]);b=np.array([ax+R.uniform(-.58,.58),y+1.48+R.uniform(0,.33),az+R.uniform(-.38,.38)]);c=a+(b-a)*.6+np.array([R.uniform(-.25,.25),0,R.uniform(-.22,.22)]);line([a,c,b],.022,'root',7)
 for k in range(2,5):
  t=k/4;pos=a+(b-a)*t;ang=R.uniform(0,math.tau);L=R.uniform(.28,.58);end=pos+np.array([math.cos(ang)*L,R.uniform(.08,.3),math.sin(ang)*L]);leaf(pos,end,L*.38,'leaf'+str(R.randrange(7,18)))
plant(ax,y+1.52,az,1.25,15)
# tiny pebbles and moss along the root clusters
for j in range(90):
 x=ax+R.uniform(-.83,.83);z=az+R.uniform(-.74,.74);r=R.uniform(.012,.055);blob((x,y+.28,z),(r,r*.45,r*.6),'moss'+str(R.randrange(7)),6,3)
# glass faces using transparent panes, dark top frame
for x in [ax-w/2,ax+w/2]:
 box((x,y+h/2,az),(.026,h,d),'glass');rod((x,y+.03,az-d/2),(x,y+h,az-d/2),.018,'edge');rod((x,y+.03,az+d/2),(x,y+h,az+d/2),.018,'edge');rod((x,y+h,az-d/2),(x,y+h,az+d/2),.04,'black')
for z in [az-d/2,az+d/2]:box((ax,y+h/2,z),(w,h,.024),'glass');rod((ax-w/2,y+h,z),(ax+w/2,y+h,z),.04,'black')
# water plane, no implied actual level
box((ax,y+.78,az),(w-.06,.018,d-.06),'water')
for k in range(8):
 t=k*.07+.1;pts=[(ax+.28+t*math.cos(i*math.tau/36),y+.793,az-.22+t*math.sin(i*math.tau/36)) for i in range(37)];line(pts,.003,'edge',4)
# float switch on side
fx=ax+.73;fz=az+.50;rod((fx,y+.34,fz),(fx,y+1.62,fz),.034,'silver',12);rod((fx,y+.74,fz),(fx,y+.96,fz),.13,'ceramic',18);box((fx,y+1.65,fz),(.25,.13,.24),'black');line([(fx,y+1.65,fz),(fx,y+2.06,fz),(fx+.5,y+2.06,fz-.3),(1.23,y+.22,.40)],.018,'wire')
# electronics on wood tray to right
ex=1.40;ez=.54;ey=ty+.15
box((ex,ey-.015,ez),(1.75,.10,1.12),'wooddark');box((ex,ey+.09,ez),(1.38,.095,.88),'pcb')
for dx in [-.58,.58]:
 for dz in [-.34,.34]:rod((ex+dx,ey+.09,ez+dz),(ex+dx,ey+.19,ez+dz),.043,'brass',12)
box((ex+.07,ey+.18,ez),(.48,.12,.25),'chip');box((ex-.56,ey+.22,ez+.14),(.29,.20,.33),'silver');box((ex-.56,ey+.21,ez-.24),(.22,.18,.19),'black')
for j in range(15):
 for z in [ez-.36,ez+.36]:box((ex-.35+j*.052,ey+.19,z),(.046,.08,.10),'black');rod((ex-.35+j*.052,ey+.20,z),(ex-.35+j*.052,ey+.25,z),.011,'gold',6)
for j in range(9):
 x=ex-.24+j*.055
 for z in [ez-.16,ez+.16]:box((x,ey+.163,z),(.025,.026,.065),'silver')
for j in range(10):
 x=ex+R.uniform(-.42,.60);z=ez+R.uniform(-.28,.28);box((x,ey+.15,z),(.075,.045,.035),'gold')
# relay and LCD angled upright on stand
rx=2.55;rz=.72;box((rx,ey+.08,rz),(.65,.11,.53),'pcb');box((rx,ey+.25,rz),(.45,.28,.34),'lcd');box((rx+.31,ey+.16,rz),(.12,.17,.42),'black')
lx=1.70;lz=-.43;box((lx,ey+.48,lz),(1.32,.72,.15),'pcb');box((lx,ey+.49,lz+.09),(1.13,.48,.10),'black');box((lx,ey+.50,lz+.15),(.94,.27,.026),'lcd')
for dx in [-.59,.59]:
 for dy in [-.28,.28]:rod((lx+dx,ey+.48+dy,lz+.05),(lx+dx,ey+.48+dy,lz+.11),.03,'gold')
# reservoir and pump at far right, distinct from aquarium
qx=3.62;qz=-.29;box((qx,ey+.51,qz),(1.22,1.02,1.28),'glass');box((qx,ey+.51,qz),(1.12,.03,1.18),'water');box((qx,ey+1.05,qz),(1.26,.11,1.30),'black');
for dx in [-.60,.60]:
 for dz in [-.63,.63]:rod((qx+dx,ey,qz+dz),(qx+dx,ey+1.02,qz+dz),.018,'edge')
px=3.35;pz=.89;box((px,ey+.22,pz),(.62,.40,.51),'black');rod((px-.30,ey+.22,pz),(px+.30,ey+.22,pz),.23,'iron',16);rod((px+.07,ey+.29,pz),(px+.07,ey+.55,pz),.085,'silver');line([(px+.07,ey+.55,pz),(px+.07,ey+1.35,pz),(qx,ey+1.39,qz),(qx,ey+1.08,qz)],.043,'tube',10)
line([(qx-.13,ey+1.08,qz),(qx-.13,ey+1.78,qz),(ax+.30,y+2.00,az-.7),(ax+.30,y+1.78,az-.7)],.045,'tube',10)
line([(ex+.55,ey+.18,ez+.15),(rx,ey+.16,rz+.18),(px-.24,ey+.22,pz)],.017,'wire',7)
# bench objects and moss around edges (not over electronics)
pot(-2.85,ty+.10,-.35,.38,.44,'terra',1.14);pot(-2.65,ty+.1,.85,.22,.26,'ceramic',.58)
# loose foreground plants, framing edges and background
for i in range(18):
 x=R.choice([R.uniform(-6,-3.8),R.uniform(4.9,7.7)]);z=R.uniform(.8,4.3);pot(x,0,z,R.uniform(.22,.43),R.uniform(.34,.70),R.choice(['terra','ceramic']),R.uniform(.7,1.7))
for i in range(22):
 x=R.uniform(-7,7);z=R.uniform(-4.8,-4.2);plant(x,.05,z,R.uniform(.5,1.3),R.randint(6,10),True)
# geometry assembly
for m,(pts,faces) in batches.items():
 points=vtk.vtkPoints();points.SetData(numpy_to_vtk(np.asarray(pts,dtype=np.float32),deep=True));cells=vtk.vtkCellArray()
 for f in faces: cells.InsertNextCell(len(f));[cells.InsertCellPoint(i) for i in f]
 poly=vtk.vtkPolyData();poly.SetPoints(points);poly.SetPolys(cells);norm=vtk.vtkPolyDataNormals();norm.SetInputData(poly);norm.SetFeatureAngle(52);norm.ConsistencyOn();norm.SplittingOn();norm.Update();mapper=vtk.vtkPolyDataMapper();mapper.SetInputConnection(norm.GetOutputPort());act=vtk.vtkActor();act.SetMapper(mapper);c,rough,metal,opacity=materials[m];pr=act.GetProperty();pr.SetColor(*c);pr.SetOpacity(opacity);pr.SetAmbient(.36);pr.SetDiffuse(.78);pr.SetSpecular((1-rough)*.65);pr.SetSpecularPower(8+(1-rough)*42);ren.AddActor(act);actors.append(act)
# camera and cinematic lighting
cam=ren.GetActiveCamera();cam.SetPosition(6.0,4.9,11.7);cam.SetFocalPoint(.65,2.23,-.25);cam.SetViewUp(0,1,0);cam.SetViewAngle(33);cam.SetClippingRange(.1,60)
# shift subject to right to reserve left HUD
cam.SetWindowCenter(-.27,.06)
def light(pos,col,intens,focus=(.7,1.8,0),positional=False):
 l=vtk.vtkLight();l.SetLightTypeToSceneLight();l.SetPosition(*pos);l.SetFocalPoint(*focus);l.SetColor(*col);l.SetIntensity(intens);l.SetPositional(positional);ren.AddLight(l)
light((-5,9,0),(1,.86,.65),1.65);light((4,5,8),(.82,.91,.85),.88);light((5,6,-5),(.78,.89,.72),.70);light((-3,3,6),(.74,.82,.90),.4)
# shadows via VTK render passes, switch off if unavailable
try:
 shadows=vtk.vtkShadowMapPass(); seq=vtk.vtkSequencePass(); passes=vtk.vtkRenderPassCollection();passes.AddItem(shadows.GetShadowMapBakerPass());passes.AddItem(shadows);passes.AddItem(vtk.vtkTranslucentPass());seq.SetPasses(passes);cp=vtk.vtkCameraPass();cp.SetDelegatePass(seq);ren.SetPass(cp)
except Exception:pass
win.Render();w2i=vtk.vtkWindowToImageFilter();w2i.SetInput(win);w2i.ReadFrontBufferOff();w2i.Update();writer=vtk.vtkPNGWriter();writer.SetFileName(OUT+'/scene_raw.png');writer.SetInputConnection(w2i.GetOutputPort());writer.Write()
ren.SetPass(None);win.Render();w2i.Modified();w2i.Update();writer.SetFileName(OUT+'/scene_lit.png');writer.Write()
depth=vtk.vtkWindowToImageFilter();depth.SetInput(win);depth.SetInputBufferTypeToZBuffer();depth.ReadFrontBufferOff();depth.Update();from vtk.util.numpy_support import vtk_to_numpy
np.save(OUT+'/depth.npy',vtk_to_numpy(depth.GetOutput().GetPointData().GetScalars()).reshape(1000,1600)[::-1])
# export screen anchor locations for HUD, computed from actual camera
import json
anchors={}
for key,p in {'aquario':(ax,y+1.15,az+.55),'arduino':(ex,ey+.25,ez),'lcd':(lx,ey+.56,lz+.20),'bomba':(px,ey+.40,pz),'reservatorio':(qx,ey+.8,qz)}.items():
 ren.SetWorldPoint(*p,1);ren.WorldToDisplay();xx,yy,zz=ren.GetDisplayPoint();anchors[key]=[round(xx/1600*100,2),round((1-yy/1000)*100,2)]
open(OUT+'/anchors.json','w').write(json.dumps(anchors));print(anchors)
