"""Motion contract for Corvus / Beyond the Render. Coordinates are metres from sternum.
Pose functions are sampled into ordinary Blender actions; no Python handlers required."""
from math import sin, cos, pi, radians
from mathutils import Vector as V, Quaternion as Q

FPS = 24
GRIP = (0.0, .355, .063)
HEAD = (0.0, .235, .083)
PIVOT = (0.0, .169, .048)
EYE = (.0526,.241,.0915)
TAIL = (0,-.407,-.014)
WING = [(0.051,.051,.031), (.191,-.005,.039), (.336,.088,.048), (.493,.092,.041), (.776,.043,.021)]
def ss(x):
    x=max(0,min(1,x))
    return x*x*(3-2*x)
def ramp(t,a,b): return ss((t-a)/(b-a))
def step(t,ks):
    if t<=ks[0][0]: return ks[0][1]
    for (a,l),(b,r) in zip(ks,ks[1:]):
        if t < b: return l+(r-l)*ramp(t,a,b)
    return ks[-1][1]
def bell(t,c,w): return ss(1-abs(t-c)/w)
def mirror(v,s): return V((v[0]*s,v[1],v[2]))
def bones():
    d={'sternum':((0,-.134,.007),PIVOT,None),
       'skull': (PIVOT,(0,.318,.080),'sternum'),
       'jaw': ((0,.246,.063),(.0,.351,.058),'skull'),
       'fan': ((0,-.125,.004),TAIL,'sternum')}
    for side,s in (('R',1),('L',-1)):
        parent='sternum'
        for i,n in enumerate(('humerus','ulna','carpus','remiges')):
            n+='.'+side
            d[n]=(mirror(WING[i],s),mirror(WING[i+1],s),parent)
            parent=n
    return d
BONES=bones()
MARKERS={'beak':('skull',GRIP),'head':('skull',HEAD),'tail':('fan',TAIL)}
for side,s in (('R',1),('L',-1)):
    MARKERS['eye.'+side]=('skull',mirror(EYE,s))
    for i,(p,b) in enumerate(zip(('shoulder','elbow','wrist','knuckle','tip'),('humerus','ulna','carpus','remiges','remiges'))):
        MARKERS[p+'.'+side]=(b+'.'+side,mirror(WING[i],s))

def attitude(x=0,y=0,z=0):
    return Q((0,0,1),radians(z)) @ Q((0,1,0),radians(y)) @ Q((1,0,0),radians(x))

def live_time(t):
    return t if t<=44.5 else (44.5 if t<=47.2 else t-2.7)

def motion(t):
    """Rotations in the rest axes of each bone's parent."""
    u=live_time(t)
    release=ramp(t,47.2,47.26)
    # Pulses in the opening, long glide at the threshold, contract when fighting the rig.
    a=step(u,[(0,.85),(1.1,1),(1.55,.22),(2.8,.18),(3.1,.98),(4.3,.85),(4.6,.11),(6.1,.12),
              (6.45,.94),(8,.91),(8.6,.2),(9.25,.3),(9.65,1),(10.55,.97),(11.25,.27),
              (13,.1),(13.35,.51),(14.32,.63),(14.85,.12),(17.2,.11),(17.85,.63),
              (19.15,.55),(19.9,.09),(22.8,.13),(23.45,.62),(24.1,.72),(24.68,.13),
              (27,.1),(27.55,.65),(28.35,.85),(29.15,.14),(30,.07),(31.7,.16),
              (33.8,.15),(34.5,.84),(35.3,1),(35.85,.22),(36.9,.32),(37.3,.91),(38.1,1),
              (38.65,.12),(40.6,.1),(41.2,.42),(42,.16),(42.6,.5),(43.1,.14),(43.9,.32),(44.5,.1),
              (45.5,.1),(46,.85),(47,1),(47.65,.19),(49.2,.08),(50,.85),(51.1,.75),
              (52,.18),(54.5,.12),(55.35,.65),(56.5,.78),(57.25,.09)])
    th=2*pi*(2.48*u+.12*sin(2.9*u)+.08*sin(u*1.5)+.23)
    # Anticipation -> held arc -> the free downstroke, rather than a reset of phase.
    high=step(t, [(43.93,0),(44.5,1),(47.20,1),(47.55,-1),(47.93,.64),(48.21,-.55),(48.61,0)])
    settle=step(t,[(44.03,0),(44.5,1),(47.2,1),(47.65,0)])
    out={'sternum':Q()}
    steer=step(u,[(0,0),(1,.3),(1.95,-.33),(3.52,.16),(4.91,.44),(6.4,-.25),(7.85,-.09),(9.11,.24),
                  (11,0),(13.5,-.31),(15.4,-.04),(18.4,.25),(21,-.28),(23.5,-.07),(27,.26),(30,.03),
                  (32,.13),(34.3,-.38),(35.4,.09),(37.7,.51),(38.55,-.12),(40,0),(45.5,.01),(48.4,.3),(51,-.26),(54,0)])
    for side,s in (('R',1),('L',-1)):
        h=th+s*.033*sin(5*u)
        lift=sin(h)
        # On recovery wrist closes, hand trails and the feathers flex down.
        recovery=(.5+.5*cos(h))**1.45*a
        left=s*steer
        flap=5+4*sin(2.1*u)+37*a*lift+left*16+high*37
        sweep=-4+3*sin(1.73*u)-12*recovery+5*a*lift+2*high
        out['humerus.'+side]=attitude(5*recovery+3*a*cos(h),-s*flap,s*sweep)
        out['ulna.'+side]=attitude(-12*recovery-3*sin(h)*a,-s*(3+12*a*sin(h-.84)+left*6+high*9),s*(20*recovery+left*4))
        out['carpus.'+side]=attitude(17*recovery-5*a*cos(h)+left*3,-s*(-9+6*a*sin(h-1.21)-19*recovery+2*high),s*(-18*recovery-5*a*lift-3*left))
        out['remiges.'+side]=attitude(3*recovery+1.8*sin(4*u),-s*(-4+6*a*sin(h-1.88)-9*recovery+4*cos(2.7*u+1.1)+3*left),s*(-4*recovery+1.2*sin(8*u)))
    out['fan']=attitude(2.5+5.2*sin(h-.83)*a+6*high+1.4*sin(4*u),steer*22+2*sin(6.8*u),steer*23+2.1*sin(3*u))
    yaw=step(u,[(0,1),(1.2,5),(1.49,-7),(2.74,-8),(3,4),(6,1),(7.1,6),(8.4,2),(10,1),(11.28,2),
                (11.55,-19),(12.82,-18),(13.22,9),(14.4,11),(14.7,3),(16.63,1),(16.95,14),(18.13,11),
                (18.45,2),(20,0),(22.6,4),(23.2,-7),(24.4,-4),(26,5),(27.4,0),(29,3),
                (30.5,2),(30.94,-24),(32.38,-21),(33,20),(34,14),(34.45,0),(35.9,1),(36.35,10),
                (37,2),(38.13,6),(38.7,-8),(39.5,-6),(40.22,0),(42,0),(42.96,5),(43.32,-3),
                (44.05,4),(44.5,1),(45.5,0),(46.5,-3),(48,0),(52.14,9),(52.43,1),(55,-6),(56,2)])
    pitch=step(u,[(0,1),(2.8,-3),(4.6,2),(7,-1),(9,1),(10.85,5),(11.5,-9),(13,-10),(13.65,7),
                  (15,1),(16.66,-3),(18,4),(20,1),(23,-4),(24.5,2),(27,3),(30,-2),(31.22,-10),(32.4,-9),
                  (33.2,-6),(34.1,-4),(34.7,4),(36,-2),(37.2,1),(38.4,-4),(39,-7),(40,-5),(41.4,3),
                  (42,.2),(42.78,10),(43.24,3),(44.35,13),(44.5,8),(44.84,-2),(45.8,2),(48.5,5),(55,-1),(57,0)])
    pitch+=.9*sin(u*7.33)+1.4*a*sin(th-.15)
    out['skull']=attitude(pitch,4.2*steer+3*sin(u*2)+5*bell(u,12,.5),yaw+.40*sin(u*4.1))
    gap=step(u,[(0,0),(10.68,0),(10.93,5),(11.35,0),(34.02,0),(34.37,4),(34.88,0),
                (41.2,0),(41.79,18),(41.88,17),(42,.85),(44.4,.85),(44.5,.85),(45.1,.62),(47,.5),(50,.62),(57,.4)])
    out['jaw']=attitude(-gap)
    return out

def transforms(t):
    q=motion(t)
    mats={}
    for name,(p,_,parent) in BONES.items():
        p=V(p)
        if parent:
            m,d=mats[parent]
            r=m@q[name]
            mats[name]=(r,d+m@p-r@p)
        else: mats[name]=(q[name],p-q[name]@p)
    return mats

def landmarks(t):
    m=transforms(t)
    return {k:tuple(m[b][0]@V(p)+m[b][1]) for k,(b,p) in MARKERS.items()}
