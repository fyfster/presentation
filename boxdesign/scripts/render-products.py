"""Original orthographic concept drawings. No verified manufacturing geometry."""
from pathlib import Path
import re
OUT=Path(__file__).resolve().parents[1]/'assets'
def point(x,y,z): return (300+(x-y)*.83,430+(x+y)*.32-z)
def poly(points,fill,edge=True):
 pts=' '.join(f'{a:.2f},{b:.2f}' for a,b in [point(*p) for p in points])
 return f'<polygon points="{pts}" fill="{fill}" stroke="{ "#795630" if edge else "none"}" stroke-width=".55" stroke-linejoin="round"/>'
def box(x,y,z,w,d,h):
 s=poly([(x,y,z),(x+w,y,z),(x+w,y,z+h),(x,y,z+h)],'url(#front)')
 s+=poly([(x+w,y,z),(x+w,y+d,z),(x+w,y+d,z+h),(x+w,y,z+h)],'url(#side)')
 s+=poly([(x,y,z+h),(x+w,y,z+h),(x+w,y+d,z+h),(x,y+d,z+h)],'url(#top)')
 # fine laminated edges on the cut boards
 if h<14:
  for i in range(2,int(h),2):
   a,b,c=point(x,y,z+i),point(x+w,y,z+i),point(x+w,y+d,z+i)
   s+=f'<path d="M{a[0]} {a[1]}L{b[0]} {b[1]}L{c[0]} {c[1]}" fill="none" stroke="#75532d" stroke-width=".6" opacity=".52"/>'
 if w<14:
  for i in range(2,int(w),2):
   a,b=point(x+i,y,z),point(x+i,y,z+h)
   s+=f'<path d="M{a[0]} {a[1]}L{b[0]} {b[1]}" stroke="#6e4c27" stroke-width=".55" opacity=".6"/>'
 return s
HEAD='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 560"><defs><linearGradient id="top" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e6c692"/><stop offset="1" stop-color="#cba36b"/></linearGradient><linearGradient id="front"><stop stop-color="#d1ab74"/><stop offset="1" stop-color="#bb915a"/></linearGradient><linearGradient id="side"><stop stop-color="#a67b46"/><stop offset="1" stop-color="#bd955d"/></linearGradient><filter id="blur"><feGaussianBlur stdDeviation="12"/></filter><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="4" result="n"/><feColorMatrix in="n" type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".075"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter></defs><ellipse cx="300" cy="470" rx="183" ry="28" opacity=".19" fill="#49351f" filter="url(#blur)"/><g filter="url(#grain)">'''
def save(name,s):
 pairs=[tuple(map(float,pt.split(','))) for points in re.findall(r'points="([^"]+)"',s) for pt in points.split()]
 xs,ys=zip(*pairs); scale=min(1,520/(max(xs)-min(xs)),420/(max(ys)-min(ys)))
 tx=300-scale*(min(xs)+max(xs))/2; ty=465-scale*max(ys)
 OUT.joinpath(name+'.svg').write_text(HEAD+f'<g transform="translate({tx} {ty}) scale({scale})">'+s+'</g></g></svg>')
for name in ['taburet','masa']:
 for exploded in [False,True]:
  h=230 if name=='taburet' else 210
  off=35 if exploded else 0
  s=box(-5,-92-off,10,10,184,h)
  s+=box(-92-off,-5,10,184,10,h)
  # visible slot seam
  a,b=point(0,-6,h),point(0,-6,h-56)
  s+=f'<path d="M{a[0]} {a[1]}L{b[0]} {b[1]}" stroke="#72502c" stroke-width="2"/>'
  if name=='taburet':s+=box(-110,-110,h+10+(70 if exploded else 0),220,220,11)
  else:
   s+=box(-135,-135,h+10+(70 if exploded else 0),270,270,10)
   s+=box(-82,-82,65,164,164,8)
  save(name+('-exploded' if exploded else ''),s)
for layout,cols,rows in [('raft',2,2),('raft-wide',3,1),('raft-tall',1,3)]:
 for exploded in [False,True]:
  w=300/cols if cols>1 else 145; h=130; total=cols*w; depth=102;s=''
  # open compartments with substantial laminated panels
  for r in range(rows):
   z=r*h+(r*25 if exploded else 0)
   for c in range(cols):
    x=-total/2+c*w+(c*16 if exploded else 0)
    s+=box(x,-depth/2,z,w,depth,9)
    s+=box(x,depth/2-9,z+9,w,9,h-9)
    s+=box(x,-depth/2,z+9,9,depth,h-9)
    s+=box(x+w-9,-depth/2,z+9,9,depth,h-9)
    s+=box(x,-depth/2,z+h,w,depth,9)
  save(layout+('-exploded' if exploded else ''),s)
# Purpose-made close-up rather than zooming the general drawing
s=box(-105,-16,-10,210,32,290)+box(-16,-105,-10,32,210,190)
s+=box(-120,-120,280,240,240,16)
s+='<path d="M300 176v72" stroke="#694725" stroke-width="3"/><circle cx="300" cy="248" r="49" fill="none" stroke="#ec582e" stroke-width="2"/>'
s+='<path d="M349 248h95" stroke="#ec582e" stroke-width="1.5"/>'
save('imbinare',s)
