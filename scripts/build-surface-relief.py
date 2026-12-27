"""Compile opt-in material maps from the shipped RGBA atlases. ImageMagick 7, Python 3.
R/G: meso height and grain; B: cavity; A: roughness. Do not gamma-correct data.
Preserves four material classes, 16-px wrapped cell gutters and original atlas dimensions.
Run from repo root: python3 scripts/build-surface-relief.py
"""
import math
import subprocess
from pathlib import Path
root = Path(__file__).resolve().parent.parent / 'public/assets/buildings'
def h(x,y):
    v=((x*73856093)^(y*19349663)^0x3fb92147)&0xffffffff
    v=((v^(v>>16))*0x7feb352d)&0xffffffff
    return ((v^(v>>15))&0xffff)/65535
def smooth(a,b,t):
    t=min(1,max(0,(t-a)/(b-a)))
    return t*t*(3-2*t)
def byte(x): return min(255,max(0,round(x)))
for group in ['wall','roof-tile']:
    f=root/(group+'-pbr.webp')
    source=subprocess.check_output(['magick',str(f),'-depth','8','rgba:-'])
    assert len(source)==1024**2*4
    out=bytearray(source)
    for iy in range(1024):
        for ix in range(1024):
            q=(ix>>9)+2*(iy>>9); x=((ix%512-16)%480+.5)/480; y=((iy%512-16)%480+.5)/480
            j=4*(iy*1024+ix); r,g,b,a=source[j:j+4]
            if group=='wall':
                if q==0: # fair-faced concrete: formwork joint, tie cup, shallow exposed aggregate
                    ux=x*2; uy=y*2; px=ux%1; py=uy%1
                    ln=1-smooth(.002,.016,min(px,1-px,py,1-py))
                    tie=1-smooth(.017,.032,math.hypot(abs(px-.5)-.31,abs(py-.5)-.31))
                    dx=-35*ln-36*tie; dg=-6*ln; db=-37*ln-35*tie; da=13*ln+6*tie
                elif q==1: # 12 courses of running bond; slightly chipped arris and rough light mortar
                    row=int(y*12); ux=x*6+.5*(row%2); px=ux%1; py=(y*12)%1
                    mortar=1-smooth(.022,.055,min(px,1-px,py*.61,(1-py)*.61))
                    fired=h(int(ux)%6,row)-.5
                    dx=-39*mortar+11*fired; dg=7*fired; db=-33*mortar; da=18*mortar+12*fired
                elif q==2: # enamel-coated cassette: return, not brick-like pores or oxidized paint
                    gap=1-smooth(.002,.011,min(x,1-x,y,1-y))
                    bend=1-smooth(.012,.034,min(x,1-x,y,1-y))
                    dx=-41*gap+9*(bend-gap); dg=-3*gap; db=-39*gap; da=16*gap
                else: # trowelled render with localized peeling around an old skim repair
                    radius=((x-.54)/.37)**2+((y-.46)/.28)**2
                    rag=.014*((g-128)/16)+.045*math.sin(37*x+21*y)+.047*math.sin(63*y)
                    skim=1-smooth(.92+rag,1.01+rag,radius); peel=(1-smooth(.0,.12,abs(radius-1-rag)))*(1-smooth(.42,.78,b/255))
                    dx=15*skim-58*peel; dg=6*skim-8*peel; db=-39*peel; da=-16*skim+33*peel
            else:
                if q==0: # six interlocking pantiles across, eight overlapping courses; chipped noses
                    row=int(y*8); v=(y*8)%1; u=(x*6+.5*(row%2))%1
                    pan=(.5+.5*math.cos(math.tau*u))**2
                    lip=smooth(.64,.97,v); toe=1-smooth(.012,.09,v); nib=(1-smooth(.0,.095,abs(u-.53)))*smooth(.88,.97,v)
                    fired=h(int(x*6)%6,row)-.5
                    dx=38*(pan-.38)+21*lip-39*toe-22*nib; dg=7*fired; db=-31*toe-11*(1-pan)*lip-22*nib; da=18*toe+15*fired
                elif q==1: # flat tiles with thinner, offset lapped edges
                    row=int(y*8); u=(x*5+.5*(row%2))%1; v=(y*8)%1
                    seam=1-smooth(.0,.033,min(u,1-u)); lap=1-smooth(.01,.09,v)
                    dx=-26*seam-34*lap+8*v; dg=-2*seam; db=-23*seam-28*lap; da=9*seam+12*lap
                elif q==2:
                    u=(x*12)%1; rib=1-smooth(.035,.19,abs(u-.5)); fold=1-smooth(.04,.13,abs(u-.36))
                    dx=43*rib-14*fold; dg=4*rib; db=-20*fold; da=5*fold-6*rib
                else: # concrete deck: contraction cut through the baked membrane
                    seam=1-smooth(.002,.014,min(x,1-x,y,1-y))
                    dx=-31*seam; dg=-3*seam; db=-31*seam; da=9*seam
            out[j:j+4]=bytes((byte(r+dx),byte(g+dg),byte(b+db),byte(a+da)))
    dest=root/(group+'-pbr-surface.webp')
    subprocess.run(['magick','-size','1024x1024','-depth','8','rgba:-','-define','webp:lossless=true','-define','webp:exact=true',str(dest)],input=out,check=True)
    print(dest.name,dest.stat().st_size)

