import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
import time
start=time.time()
rng=np.random.default_rng(71147)
def save(a,name,scale=255):
    Image.fromarray(np.clip(a*scale+.5,0,255).astype('uint8')).save(name+'.png',compress_level=3)
    print(name, time.time()-start,flush=True)
def noise(h,w,xx,yy,oct=6,f=.6):
    out=0
    for i in range(oct):
        m=rng.standard_normal((h,w),dtype='f')
        out=out+f**i*map_coordinates(m,[yy*h,xx*w],mode='grid-wrap',order=1 if i>=5 else 3,prefilter=i<5)
        h*=2;w*=2
    return (out-out.mean())/out.std()
def plasma():
    h,w=1024,4096
    y,x=np.mgrid[0:h,0:w].astype('f')
    x/=w;y/=h
    n=noise(9,12,x,y,7,.52)
    v=noise(6,16,x,y,6,.52)
    a=x+.012*n;b=y+.017*v
    q=noise(12,22,a,b,7,.65)
    s=noise(23,12,a,b,6,.58)
    e=noise(32,16,x+.006*s,b+.012*q,6,.63)
    f=noise(75,23,x+.009*q,b+.017*s+.004*q+.002*e,5,.69)
    g=noise(213,54,x+.003*v,b+.01*s+.006*q+.0025*e+.001*f,4,.72)
    r=.24*q+.4*s+.55*e+.46*f+.38*g
    ridges=np.exp(-(.2*e+.45*f+.3*g)**2*18)
    save(np.stack([.49+.18*r,.42+.17*f+.09*g+.16*ridges,.5+.185*(.64*n+.6*q+.5*e+.27*g)],-1),'flow')
def stars(img,n,base,spread,scatter=0,prob=None):
    h,w=img.shape[:2]
    if prob is None:
        y=rng.integers(h,size=n); x=rng.integers(w,size=n)
    else:
        y,x=np.divmod(rng.choice(w*h,n,p=(prob/prob.sum()).ravel()),w)
    temp=rng.choice(np.array([[.64,.8,1],[.45,.63,1],[1,.74,.5],[1,.9,.8],[.87,.92,1],[.78,.98,1]],'f'),n,p=[.23,.1,.14,.19,.24,.1])
    mag=base*(.22+rng.random(n)**spread)
    layer=np.zeros_like(img);np.add.at(layer,(y,x),temp*mag[:,None])
    img+=gaussian_filter(layer,[scatter,scatter,0],mode='wrap')
    if base>=1:
        img+=gaussian_filter(layer,[scatter*3.1,scatter*3.1,0],mode='wrap')*.33
        img+=gaussian_filter(layer,[scatter*9,scatter*9,0],mode='wrap')*.31
def galaxy():
    h=w=1536
    y,x=np.mgrid[0:h,0:w].astype('f')
    x=x/w-.5;y=y/h-.5
    n=noise(9,9,x,y,8,.72)
    dust=noise(11,11,x,y,8,.72)
    cl=noise(28,28,x,y,6,.72)
    X=(x+.006*n);Y=(y+.004*dust)*1.62
    r=np.sqrt(X*X+Y*Y); a=np.arctan2(Y,X)
    phase=2*a-6.7*np.log(r+.052)+.36*n+.24*np.sin(4*a)+.37*dust
    arms=(.5+.5*np.sin(phase))**3
    spurs=(.5+.5*np.cos(phase*2-1.95*n+1.1*dust))**3
    fall=np.exp(-r*7)*np.clip((.51-np.hypot(x,y))*12,0,1)
    lum=(.16+1.41*arms+.47*spurs)*fall*np.exp(.53*cl+.31*n)
    core=np.hypot(x,y*1.32)
    img=np.zeros((h,w,3),'f')
    img+=lum[...,None]*np.array([.36,.62,1.25],'f')
    img+=((.95*np.exp(-core*16)+1.15*np.exp(-core*41)+6.2*np.exp(-core*169))*(1+.11*n))[...,None]*np.array([1,.82,.58],'f')
    lanes=(.5+.5*np.cos(phase+.4*n))**4*np.clip(dust*.24+.74,.12,1)
    img*=np.exp(-(lanes*2.6+.62*np.maximum(dust,0))*np.clip(r*14,0,1))[...,None]
    img+=np.clip(lum*cl*cl*.07,0,1)[...,None]*[1,.38,.39]
    stars(img,88000,2.5,4,.54,lum)
    stars(img,700,7,3,.93,lum)
    save(np.sqrt(img/4),'island')
def sky():
    h,w=2048,4096
    y,x=np.mgrid[0:h,0:w].astype('f')
    x/=w;y/=h
    lat=(y-.5)*np.pi
    lon=(x-.5)*2*np.pi
    a=noise(12,25,x,y,7,.63)
    b=noise(9,17,x+.009*a,y+.008*a,7,.7)
    c=noise(33,55,x+.004*b,y+.013*a,6,.67)
    d=noise(26,53,x+.005*a,y+.006*b,6,.69)
    line=lat-.13+.44*np.sin(lon+.55)+.098*a+.035*b
    band=.52*np.exp(-abs(line*5.1))+.6*np.exp(-(line*2.8)**2)+.14
    lane=np.exp(-abs(line+.095*b+.038*c)*12)
    lum=band*np.exp(.66*b+.19*a+.38*c+.29*d-1.54*lane-.68*np.maximum(c-.15,0))
    lum*=np.maximum(.01,np.cos(lat))**.6
    img=np.zeros((h,w,3),'f')
    img+=np.array([.00033,.00048,.00092],'f')
    img+=lum[...,None]*[.0028,.005,.0108]
    img+=((.008*lane+.0018*band)*np.exp(.64*d+.24*a)*np.clip(b+.35,0,1))[...,None]*[1,.55,.33]
    stars(img,540000,.014,4,.67)
    stars(img,330000,.021,3,.62,band)
    stars(img,71000,.062,4,.57)
    
    
    save(np.sqrt(img/2.25),'firmament')
if __name__=="__main__":
    import sys
    if "sky" in sys.argv: sky()
    else: plasma();galaxy()
