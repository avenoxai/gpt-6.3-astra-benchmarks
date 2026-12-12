import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)

# SAYRA  /  THE BELL AFTER RAIN
# A lammergeier keeps the watch at a high pass. A bronze bell and a red
# mourning scarf are the only things she has brought from the valley.
# Blender 5.2 | All distances in metres | +Z up | the guardian faces -Y.
# No handlers, drivers, external assets, caches or render calls.
import os
import math
import wave
import random
from collections import namedtuple
from math import sin, cos, pi, radians as rad, sqrt, atan2, exp
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.realpath(__file__))
RIG = 'SAYRA | Mountain Warden'
ACTION = 'SAYRA | 01 - The bell after rain | 1-180'
FPS = 30
LAST = 180
TAU = 2*pi
V = Vector
X, Y, Z = V((1,0,0)), V((0,1,0)), V((0,0,1))
O = V((0,0,0))
rng = random.Random(76013)
sc = bpy.context.scene
sc.name = 'SAYRA   /   The bell after rain'
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x = 1920
sc.render.resolution_y = 1080
sc.render.resolution_percentage = 100
sc.render.pixel_aspect_x = sc.render.pixel_aspect_y = 1
sc.render.fps = FPS
sc.render.fps_base = 1
sc.frame_start, sc.frame_end = 1, LAST
sc.render.film_transparent = False
if hasattr(sc.render,"use_motion_blur"): sc.render.use_motion_blur = False
def option(ob, name, value):
    if ob is not None and hasattr(ob, name):
        try:
            setattr(ob, name, value)
        except (ValueError, TypeError, AttributeError):
            pass
ee = getattr(sc, 'eevee', None)
option(ee, 'taa_render_samples', 4)
option(ee, 'taa_samples', 8)
option(ee, 'use_gtao', True)
option(ee, 'use_raytracing', False)
option(ee, 'shadow_pool_size', '256')
option(ee, 'shadow_ray_count', 1)
option(ee, 'shadow_step_count', 2)
option(ee, 'use_shadows', True)
option(sc.view_settings, 'view_transform', 'AgX')
option(sc.view_settings, 'look', 'AgX - Medium High Contrast')
sc.view_settings.exposure = -0.18
sc.unit_settings.system = 'METRIC'

def collection(name):
    c = bpy.data.collections.new(name)
    sc.collection.children.link(c)
    return c
puppet = collection('01   SAYRA  /  deform rig')
skin = collection('02   SAYRA  /  skin, linen and plumage')
tower = collection('03   Seven rings observatory')
distance = collection('04   The flooded pass')
air = collection('05   Last rain, spindrift and spray')
stage = collection('06   Photography')

def link(ob, coll):
    coll.objects.link(ob)
    return ob

def clamp(x, low=0., high=1.):
    return min(max(x,low),high)
def mix(a,b,u):
    return a*(1-u)+b*u
def smooth(a,b,x):
    t = clamp((x-a)/(b-a))
    return t*t*(3-2*t)
def colour(a,b,u):
    return tuple(mix(v,w,u) for v,w in zip(a,b))
def mul(c,x):
    return tuple(x*i for i in c)
def rot(ang, axis):
    return Matrix.Rotation(rad(ang), 3, axis)
def rx(x): return rot(x, 'X')
def ry(x): return rot(x, 'Y')
def rz(x): return rot(x, 'Z')
def unit(v):
    if v.length < 1e-7:
        raise ValueError('Collapsed direction')
    return v.normalized()
def basis(d,h):
    y = unit(d)
    x = h-y*h.dot(y)
    if x.length < 1e-5:
        h = Z if abs(y.z)<.93 else X
        x = h-y*h.dot(y)
    x.normalize()
    z = x.cross(y).normalized()
    return Matrix((x,y,z)).transposed()

# Cubic Hermite interpolation with monotone tangents. Holds are exact,
# especially the flat sections of both foot trajectories.
def track(t, keys):
    if t <= keys[0][0]: return keys[0][1:]
    if t >= keys[-1][0]: return keys[-1][1:]
    i = next(i for i in range(len(keys)-1) if keys[i+1][0] >= t)
    p,a,b,q = keys[max(i-1,0)],keys[i],keys[i+1],keys[min(i+2,len(keys)-1)]
    dt = b[0]-a[0]
    u = (t-a[0])/dt
    def slope(p,a,b,j):
        if p[0]==a[0] or a[0]==b[0]: return 0
        m=(a[j]-p[j])/(a[0]-p[0])
        n=(b[j]-a[j])/(b[0]-a[0])
        return 2*m*n/(m+n) if m*n>0 else 0
    return tuple(mix(a[j],b[j],u*u*(3-2*u))+
                 dt*u*(1-u)*((1-u)*slope(p,a,b,j)-u*slope(a,b,q,j))
                 for j in range(1,len(a)))

#     frame   pelvis x, y, height, flexion, twist, bank
BODY = [
 (-6,-.106,.10,1.325,11,-16, 3),(12,-.055,.04,1.385, 6,-10, 2),
 (23,.038,.01,1.416, 3, -3,-1),(33,.074,.07,1.193,18,  6,-4),
 (42,.025,.15,.883,36,  9,-2),(46,-.016,.128,.944,31, 5, 0),
 (51,-.038,.039,1.257,15, 0, 2),(55,-.04,-.03,1.578, 2,-4, 2),
 (62,-.07,-.14,2.112,-5,-10, 4),(72,-.155,-.25,2.657,1,-13,6),
 (82,-.194,-.33,2.867,7,-11,4),(92,-.109,-.36,2.816,10,-4,0),
 (103,.034,-.34,2.673,6,7,-5),(110,.109,-.30,2.545,2,12,-6),
 (118,.175,-.23,2.202,-4,12,-4),(124,.135,-.168,1.835,0,10,-2),
 (129,.07,-.11,1.500,10,8,0),(134,.023,-.065,1.122,27,4,3),
 (139,-.018,.028,.963,33,-2,4),(143,-.039,.046,1.014,28,-5,4),
 (158,-.016,.004,1.376,6,-9,2),(168,.024,-.037,1.411,1,-12,-1),
 (184,.047,-.043,1.374,4,-13,-2)]
#     spread, humerus, forewing, hand, outer finger, quill tilt, sweep
WING = [
 (-8,.05,-28,79,-54,-79,  2,24),(18,.095,-23,74,-49,-77,  3,21),
 (30,.21,-12,66,-34,-64,  1,19),(41,.43, 4,65,-18,-45, -5,24),
 (47,.62,25,69, 13, -5,  8,27),(55,.94,59,59,45,31, 36,19),
 (60,1,46,43,39,30,44,13),(67,1,11,12,19,24,32, 4),
 (74,1,-19,-28,-25,-11, 5,-5),(79,.96,-13,-30,-39,-45,-23,-2),
 (86,.84,19,19, -9,-24,-27,14),(94,.93,48,52,31,16, 16,21),
 (99,1,39,39,39,33, 37,14),(108,1, 5, 3,10,17, 25, 4),
 (116,1,-12,-15,-14,-4,  7, 1),(121,1,-3,-3,-12,-18,-12,8),
 (130,1,16,18, 8, 3, -5, 6),(138,.98,24,31,28,21,17,1),
 (146,.81,12,27,12, 4,19, 8),(156,.55,-5,42,-9,-31, 4,19),
 (169,.17,-17,67,-39,-71, -7,25),(176,.064,-25,77,-54,-82,-1,22),
 (186,.08,-24,75,-51,-78, 2,23)]
#     side lift, forward swing, elbow flexion, wrist bend, digit curl
ARMS = [
 (-6,19, -3,25, 8,18),(19,15,3,20,4,15),(32,29,-17,35,9,26),
 (43,42,-48,22,-9,32),(49,48,-29,31,-7,25),(59,72,7,17,14,8),
 (68,58,22,20,12,5),(78,31,1,20,9,14),(91,55,-15,28,-1,11),
 (101,64,-6,22,9,7),(116,40,11,27,17,12),(127,60,5,18,3,8),
 (137,63,-18,29,-15,16),(147,43,-11,32,-3,22),(161,19,2,22,4,13),
 (174,13,6,25,7,20),(187,16,1,24,10,21)]
GAZE = [(-9,-26,19),(12,-16,7),(22,6,-5),(41,9,15),(50,3,-12),
        (62,-8,-17),(77,-17,5),(94,-5,-5),(107,13,-3),(124,13,16),
        (138,2,29),(151,-5,6),(163,-13,-7),(180,6,-2),(189,7,-3)]
# FK rest pose is deliberately open, with unrolled cloth and separated wings.
Joint = namedtuple('Joint','p q parent r')
SIDES = ((-1,'.R'),(1,'.L'))
def bonept(b,u): return mix(b.p,b.q,u)
def vane_dir(s,angle,depth):
    a,e=rad(angle),rad(depth)
    return V((s*cos(a)*cos(e),sin(e),sin(a)*cos(e)))
def vane_x(s,angle):
    a=rad(angle)
    return V((-s*sin(a),0,cos(a)))
def flight_info(i):
    if i<6:
        return 'Wing.Arm',.09+i*.153,'inner',i/6
    if i<13:
        return 'Wing.Fore',.06+(i-6)*.14,'mid',(i-6)/7
    if i<20:
        return 'Wing.Palm',.06+(i-13)*.14,'outer',(i-13)/10
    return 'Wing.Tip',.09+(i-20)*.294,'outer',(i-13)/10
def feather_len(i):
    if i<6: return 1.02+.083*i
    if i<13: return 1.46+.027*(i-6)
    return (1.625,1.66,1.70,1.76,1.815,1.87,1.90,1.88,1.79,1.63,1.46)[i-13]
def quill_angles(i,w):
    spread,upper,fore,hand,finger,tilt,sweep=w
    if i<6:
        shut=-86-i*2
        wide=-96+i*2.8+.54*upper
        depth=mix(41,21,spread)
    elif i<13:
        shut=-95-(i-6)*1.15
        wide=-80+(i-6)*2.9+.61*fore
        depth=mix(31,19,spread)
    else:
        u=(i-13)/10
        shut=-113+29*u
        wide=-60+65*u+tilt*(.62+.38*u)
        depth=mix(24-11*u,20-15*u,spread)
    return mix(shut,wide,spread),depth

def skeleton(t=None):
    rest=t is None
    t=1 if rest else t
    j={}
    def add(n,pa,p,q,h=X):
        j[n]=Joint(p,q,pa,basis(q-p,h))
        return q
    def ray(n,pa,p,d,length,h=X):
        return add(n,pa,p,p+unit(d)*length,h)
    if rest:
        x,y,z,lean,yaw,bank=0,0,1.395,0,0,0
        look,nod=0,0
    else:
        x,y,z,lean,yaw,bank=track(t,BODY)
        look,nod=track(t,GAZE)
    root=V((x,y,z))
    H=rz(yaw*.39)@ry(bank*.58)@rx(lean*.36)
    M=rz(yaw*.72)@ry(bank*.92)@rx(lean*.79)
    T=rz(yaw)@ry(bank)@rx(lean*1.14)
    N=rz(look*.74+yaw*.26)@ry(bank*.55)@rx(lean*.64+nod*.36)
    F=rz(look)@ry(bank*.35)@rx(nod)
    belly=add('Pelvis',None,root,root+H@(Z*.155),H@X)
    ribs=add('Spine','Pelvis',belly,belly+M@(Z*.353),M@X)
    clav=add('Chest','Spine',ribs,ribs+T@(Z*.401),T@X)
    chin=add('Neck','Chest',clav,clav+N@(Z*.228),N@X)
    add('Head','Neck',chin,chin+F@(Z*.48),F@X)
    gape=0 if rest else track(t,[(-2,1),(36,0),(56,8),(66,13),(76,1),(129,2),(139,5),(153,0),(185,1)])[0]
    jaw=chin+F@V((0,-.15,.145))
    ray('Mandible','Head',jaw,F@rx(gape)@(-Y),.294,F@X)
    # A blink rotates the small eyelid fans down across the amber irises.
    blink=0 if rest else sum(exp(-((t-k)/1.38)**2) for k in (16,43,136,160))
    for s,S in SIDES:
        eye=chin+F@V((s*.138,-.203,.265))
        ray('Lid'+S,'Head',eye,F@rz(s*26)@rx(76*blink)@V((0,-.079,.063)),.092,F@rz(s*26)@X)
        # Analytical two-segment knees and raised hocks. Every toe pivots
        # around its own knuckle. Planted toes have exactly zero world travel.
        hp=root+H@V((s*.218,0,0))
        lead=s==1
        lift=54 if lead else 56
        land=128 if lead else 131
        if rest:
            lift_z,pitch,hockangle,curl=0,0,28,0
            step=0
        else:
            lift_z,pitch,hockangle,curl=track(t,[
              (0,0,0,28,0),(27,0,0,25,0),(43,0,0,47,0),
              (lift-3,0,0,27,0),(lift,0,0,15,0),
              (64,.72 if lead else .51,36,19,21),
              (78,1.72 if lead else 1.37,62,38,34),
              (91,1.84 if lead else 1.56,53,43,29),
              (108,1.28 if lead else 1.46,41,27,18),
              (118,.69 if lead else .91,24,19,9),
              (land-4,.205,12,13,3),(land,0,0,14,0),
              (139,0,0,46,0),(158,0,0,27,0),(184,0,0,29,0)])
            step=smooth(lift,land,t)
        fx=s*mix(.303,.366,step)
        fy=mix(-.045-.112*s,-.111-.135*s,step)
        hang=0 if rest else smooth(56,76,t)*(1-smooth(103,127,t))
        fx+=s*hang*.071
        fy+=hang*(.054 if lead else .278)-.09*sin(pi*step)
        foot=V((fx,fy,.105+lift_z))
        A=rz(s*10)@rx(pitch)
        hock=foot+V((.032*s,.32*sin(rad(hockangle)),.32*cos(rad(hockangle))))
        # Limit airborne extension by letting the ankle follow the
        # pelvis when the rear foot trails far behind the bent knee.
        if lift_z>0:
            dx,dy=(hp.x-hock.x),(hp.y-hock.y)
            available=sqrt(max(.01,1.302**2-dx*dx-dy*dy))
            delta=max(0.,hp.z-hock.z-available)
            foot.z+=delta
            hock.z+=delta
        v=hock-hp
        d=v.length
        a,b=.655,.662
        if not abs(a-b)<d<a+b:
            raise ValueError('IK reach at frame %s, %s: %.4f'%(t,S,d))
        axis=unit(v)
        l=(d*d+a*a-b*b)/(2*d)
        fwd=V((s*.41,-1,0))
        knee=hp+axis*l+unit(fwd-axis*fwd.dot(axis))*sqrt(max(0,a*a-l*l))
        add('Thigh'+S,'Pelvis',hp,knee)
        add('Shin'+S,'Thigh'+S,knee,hock)
        add('Hock'+S,'Shin'+S,hock,foot)
        ray('Foot'+S,'Hock'+S,foot,A@(-Y),.17,A@X)
        for k in range(4):
            off=(-1,0,1,0)[k]
            C=A@rz(s*off*24)
            sg=1 if k<3 else -1
            toe=foot+A@V((s*off*.046,-.062*sg,-.009))
            tn='Toe.%02d'%k+S
            tip=ray(tn,'Foot'+S,toe,C@rx(sg*(9+curl*.56))@(-sg*Y),
                    (.186,.223,.186,.145)[k],C@X)
            ray('Claw.%02d'%k+S,tn,tip,C@rx(sg*(10+curl))@(-sg*Y),.102,C@X)
        # A mobile clavicle, independent of the wing girdle.
        armkeys=track(t+.97*s,ARMS)
        liftarm,forward,flex,wrist,grip=(37,0,21,3,12) if rest else armkeys
        if not rest:
            liftarm+=s*(4+5*sin(t*.083))
            forward+=s*(6+8*sin(t*.053))
            flex+=s*6
        shoulder=clav+T@V((s*.32,-.015,-.086))
        acrom=clav+T@V((s*.10,0,-.097))
        add('Clavicle'+S,'Chest',acrom,shoulder,T@Y)
        U=rz(yaw*.78)@rx(-forward)@ry(-s*liftarm)
        D=rz(yaw*.78)@rx(-forward-flex)@ry(-s*(liftarm*.71-4))
        P=rz(yaw*.78+s*9)@rx(-forward-flex-wrist)@ry(-s*(liftarm*.72-6))
        elbow=ray('UpperArm'+S,'Clavicle'+S,shoulder,U@(-Z),.423,U@X)
        hand=ray('Forearm'+S,'UpperArm'+S,elbow,D@(-Z),.388,D@X)
        ray('Hand'+S,'Forearm'+S,hand,P@(-Z),.174,P@X)
        for k in range(4):
            a=k-1.5
            fn='Finger.%02d'%k+S
            Q=P@ry(s*(-a*6+grip*.29))@rx(-grip*.57)
            p=hand+P@V((s*a*.043,-.012,-.151+abs(a)*.009))
            m=ray(fn,'Hand'+S,p,Q@(-Z),.106-.012*abs(a),Q@X)
            Q=Q@ry(s*grip*.49)@rx(-grip)
            ray('Nail.%02d'%k+S,fn,m,Q@(-Z),.069-.009*abs(a),Q@X)
        ray('Thumb'+S,'Hand'+S,hand+P@V((-s*.074,-.022,-.056)),
            P@V((-s*.53,-.43,-.78)),.14,P@X)
        # The four wing segments are articulated, even in the resting fan.
        w=(1,19,10,2,-5,0,7) if rest else track(t+s*1.38,WING)
        spread,upper,fore,outer,tip,_,sweep=w
        socket=clav+T@V((s*.244,.156,-.128))
        add('Scapula'+S,'Chest',clav+T@V((s*.10,.065,-.185)),socket,T@Z)
        start=socket
        parent='Scapula'+S
        for k,(nm,angle,sw,length) in enumerate((
                ('Wing.Arm',upper,sweep+16*(1-spread),.83),
                ('Wing.Fore',fore,sweep-42*(1-spread),1.01),
                ('Wing.Palm',outer,sweep+17*(1-spread),1.0),
                ('Wing.Tip',tip,sweep+10*(1-spread),.48))):
            name=nm+S
            a,e=rad(angle),rad(sw+yaw*s*.41)
            vec=V((s*cos(a)*cos(e),cos(a)*sin(e),sin(a)))
            start=ray(name,parent,start,vec,length,Y)
            parent=name
        for i in range(24):
            bone,u,zone,f=flight_info(i)
            name='Quill.%02d'%i+S
            p=bonept(j[bone+S],u)
            delay=1.05+i*.078
            a,e=quill_angles(i,w if rest else track(t+s*1.38-delay,WING))
            if not rest:
                a+=1.1*sin(t*.24+i*.51+s)
                e+=2*sin(t*.153+i*.42)+s*yaw*.31
            L=feather_len(i)
            # Folding feathers trail backwards instead of dragging their
            # tips through the slab. The train still fans in azimuth.
            b,d=quill_angles(i,w if rest else track(t+s*1.38-delay-2.38,WING))
            b=b+3.4+(0 if rest else 2.6*sin(t*.219-i*.27+s))
            reach=L*max(.001,-.68*sin(rad(a))-.32*sin(rad(b)))
            floor_e=math.degrees(math.acos(clamp((p.z-.17)/reach)))
            m=ray(name,bone+S,p,vane_dir(s,a,max(e,floor_e)),.68*L,vane_x(s,a))
            ray('Barb.%02d'%i+S,name,m,vane_dir(s,b,max(d-3,floor_e)),.32*L,vane_x(s,b))
    # Seven caudal feathers, a continuous sash and a split skirt each
    # have their own delayed FK keys. No cloth simulation or constraints.
    for i in range(7):
        v=(i-3)/3
        p=root+H@V((.17*v,.15,.055))
        side=-.63 if rest else -.68+.28*sin(t*.051)+bank*.025
        lift=.36 if rest else .34+track(t-i*.27,[(-4,.03),(38,.19),(54,-.065),(76,.29),(118,.2),(140,.31),(167,.05),(188,.13)])[0]
        a=V((side+.53*v,.79,-.94+lift))
        name='Train.%02d'%i
        m=ray(name,'Pelvis',p,a,.72-.085*abs(v),X)
        b=V((side+.58*v,.68,-.79+lift+(0 if rest else .14*sin(t*.14+v))))
        ray('TrainTip.%02d'%i,name,m,b,.78-.11*abs(v),X)
    for i in range(12):
        a=(i+.5)*TAU/12
        d=V((sin(a),-cos(a),0))
        p=root+H@V((d.x*.285,d.y*.215,.12))
        A=0 if rest else track(t-(i%3),[(-6,.08),(27,.05),(42,.49),(55,.03),
          (68,.02),(86,.29),(112,.18),(130,.32),(139,.48),(164,.05),(188,.12)])[0]
        v=d*(.38+A*(1+max(0,cos(a))))-Z
        name='Hem.%02d'%i
        m=ray(name,'Pelvis',p,H@v,.32,H@V((cos(a),sin(a),0)))
        osc=0 if rest else .1*sin(t*.23+i*1.5)
        ray('Fringe.%02d'%i,name,m,H@(v+d*(osc+A*.72)+V((-.08,0,0))),.30-.085*cos(a),H@V((cos(a),sin(a),0)))
    for k in range(2):
        pa='Chest'
        p=clav+T@V((-.16,.071+k*.041,.095-k*.055))
        for i in range(7):
            u=i/6
            tt=t-1.42*i-2*k
            flow=0 if rest else track(tt,[(-10,0),(30,-.06),(43,.33),(58,-.39),
                 (79,-.24),(100,.03),(120,.13),(137,.44),(161,-.14),(189,.0)])[0]
            wavelet=0 if rest else .21*sin(.24*tt+.41*i+1.15*k)+.135*sin(tt*.118-i*.45)
            d=V((-.91,-.088+.23*cos(i*.57+k),-.39-.25*k+.34*u+flow+wavelet))
            nm='Scarf.%d.%02d'%(k,i)
            p=ray(nm,pa,p,d,.29-.046*k,Z)
            pa=nm
    return j

rest=skeleton()
ad=bpy.data.armatures.new('SAYRA   /   deformation skeleton')
rig=link(bpy.data.objects.new(RIG,ad),puppet)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
rig.show_in_front=True
ad.display_type='OCTAHEDRAL'
ad.show_names=False
rig['Action']=ACTION
rig['Foot lock']='Both feet 1-54 and 131-180. Touchdown L 128, R 131.'
rig['Design']='Sayra counts the last drops of each storm before ringing the mountain bell.'
bpy.ops.object.mode_set(mode='EDIT')
for n,b in rest.items():
    eb=ad.edit_bones.new(n)
    eb.head=b.p
    eb.tail=b.q
    if b.parent:
        eb.parent=ad.edit_bones[b.parent]
        eb.use_connect=(eb.parent.tail-b.p).length<.00001
    eb.align_roll(b.r.col[2])
    eb.use_deform=True
bpy.ops.object.mode_set(mode='OBJECT')
sections={k:ad.collections.new(k) for k in ('01 Body','02 Hands and feet','03 Wing spars','04 Flight feathers','05 Train and cloth')}
for b in ad.bones:
    key=('04 Flight feathers' if b.name.startswith(('Barb','Quill')) else
         '03 Wing spars' if b.name.startswith(('Wing','Scapula')) else
         '05 Train and cloth' if b.name.startswith(('Hem','Fringe','Train','Scarf')) else
         '02 Hands and feet' if b.name.startswith(('Finger','Nail','Toe','Claw','Thumb')) else '01 Body')
    sections[key].assign(b)
    rig.pose.bones[b.name].rotation_mode='QUATERNION'

# Linear pigment colours. Large parts use a single editable mesh each;
# the weave, wet granite and keratin have distinct surface responses.
ink=(.009,.017,.032)
night=(.015,.045,.066)
lapis=(.024,.099,.127)
teal=(.025,.207,.212)
sea=(.063,.358,.329)
jade=(.129,.611,.496)
ivory=(.90,.783,.55)
pearl=(.996,.933,.763)
bone=(.51,.354,.18)
wheat=(.875,.517,.142)
gold=(.95,.444,.076)
brass=(.544,.211,.043)
oxide=(.304,.028,.012)
silk=(.78,.055,.012)
red=(.48,.015,.009)
brown=(.094,.031,.017)
slate=(.062,.081,.103)
white=(1,1,1)

def material(name,rough=.56,metal=0,glow=0,grain=None,flat=False):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nt=m.node_tree
    nt.nodes.clear()
    c=nt.nodes.new('ShaderNodeVertexColor')
    c.layer_name='Pigment'
    c.location=(-400,80)
    out=nt.nodes.new('ShaderNodeOutputMaterial')
    out.location=(400,80)
    if flat:
        bs=nt.nodes.new('ShaderNodeEmission')
        bs.inputs['Strength'].default_value=glow
        nt.links.new(c.outputs['Color'],bs.inputs['Color'])
    else:
        bs=nt.nodes.new('ShaderNodeBsdfPrincipled')
        bs.inputs['Roughness'].default_value=rough
        bs.inputs['Metallic'].default_value=metal
        nt.links.new(c.outputs['Color'],bs.inputs['Base Color'])
        if glow:
            nt.links.new(c.outputs['Color'],bs.inputs['Emission Color'])
            bs.inputs['Emission Strength'].default_value=glow
        if grain:
            tex=nt.nodes.new('ShaderNodeTexCoord')
            tex.location=(-810,-200)
            noise=nt.nodes.new('ShaderNodeTexNoise')
            noise.location=(-620,-200)
            noise.inputs['Scale'].default_value=grain[0]
            noise.inputs['Detail'].default_value=2.
            bump=nt.nodes.new('ShaderNodeBump')
            bump.location=(-310,-220)
            bump.inputs['Strength'].default_value=grain[1]
            bump.inputs['Distance'].default_value=grain[2]
            nt.links.new(tex.outputs['Object'],noise.inputs['Vector'])
            nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
            nt.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
    nt.links.new(bs.outputs[0],out.inputs['Surface'])
    return m

linen=material('01  |  Handwoven indigo',.78,0,.028,(151,.16,.003))
plume=material('02  |  Iridescent lamellae',.45,.13,.043)
horn=material('03  |  Polished keratin',.29,.19,.023)
metal=material('04  |  Old brass',.282,.77,.035)
glass=material('05  |  Enamel',.175,.32,.21)
gem=material('06  |  Warm amber',.22,.28,.56)
rock=material('07  |  Rain darkened basalt',.36,.145,0,(4.7,.4,.065))
wet=material('08  |  Still water',.097,.38,.068,(21,.085,.018))
distant=material('09  |  Aerial perspective',glow=1,flat=True)
bright=material('10  |  Broken light',glow=2.8,flat=True)
frost=material('11  |  Rain',.24,.18,.30)
line=material('12  |  Solstice inlay',.29,.52,.18)
fog=material('13  |  High altitude',glow=1.08,flat=True)

def weight(a,b,t):
    t=clamp(t)
    if t<1.e-5 or a==b: return a
    if t>.99999: return b
    # Quantization keeps the number of vertex-group add operations small.
    k=round(160*t)/160
    if k==0: return a
    if k==1: return b
    return ((a,1-k),(b,k))
def chain_weight(names,x,soft=.22):
    for i in range(1,len(names)):
        if x<i+soft:
            return weight(names[i-1],names[i],smooth(i-soft,i+soft,x))
    return names[-1]
bound=[]
witnesses=[]
soles={}
class Mesh:
    def __init__(self):
        self.v=[]
        self.c=[]
        self.w=[]
        self.f=[]
        self.m=[]
        self.s=[]
        self.materials=[]
    def point(self,p,c,w=None):
        self.v.append(tuple(p))
        self.c.extend((c[0],c[1],c[2],1.))
        self.w.append(w)
        return len(self.v)-1
    def face(self,v,m,s=True):
        self.f.append(tuple(v))
        if m not in self.materials: self.materials.append(m)
        self.m.append(self.materials.index(m))
        self.s.append(s)
    def bridge(self,a,b,m,loop=True,s=True,flip=False):
        for i in range(len(a)-(0 if loop else 1)):
            k=(i+1)%len(a)
            f=(a[i],a[k],b[k],b[i])
            self.face(f[::-1] if flip else f,m,s)
    def finish(self,name,coll=skin):
        me=bpy.data.meshes.new(name)
        me.from_pydata(self.v,[],self.f)
        for mat in self.materials: me.materials.append(mat)
        me.polygons.foreach_set('material_index',np.asarray(self.m,dtype=np.int32))
        me.polygons.foreach_set('use_smooth',np.asarray(self.s,dtype=bool))
        attr=me.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        attr.data.foreach_set('color',np.asarray(self.c,dtype=np.float32))
        me.update()
        ob=link(bpy.data.objects.new(name,me),coll)
        if coll==skin:
            bins={}
            blend=[]
            for i,w in enumerate(self.w):
                if not w: raise ValueError('Unweighted '+name)
                if type(w)==str: w=((w,1.),)
                if abs(sum(a for n,a in w)-1)>1e-6: raise ValueError('Normalization')
                if len(w)>1: blend.append(i)
                for n,a in w:
                    if n not in rest: raise ValueError('No bone '+n)
                    bins.setdefault(n,{}).setdefault(a,[]).append(i)
            for n,groups in bins.items():
                vg=ob.vertex_groups.new(name=n)
                for a,ids in groups.items(): vg.add(ids,a,'REPLACE')
            am=ob.modifiers.new('True skin  |  Sayra','ARMATURE')
            am.object=rig
            am.use_vertex_groups=True
            am.use_bone_envelopes=False
            am.use_deform_preserve_volume=False
            ob.parent=rig
            bound.append(ob)
            if blend:
                witnesses.extend((ob,i) for i in blend[::max(1,len(blend)//7)][:8])
        return ob

# The cross-section coordinate at angle zero is the front (-Y).
def profiles(g,rows,m,n=24,smooth_shading=True,caps=True,pleat=0):
    prev=None
    for r,row in enumerate(rows):
        p,u,v,c,w=row
        ring=[]
        for k in range(n):
            a=TAU*k/n
            co=1+pleat*cos(12*a)
            ring.append(g.point(p+(u*sin(a)-v*cos(a))*co,
                         mul(c,1+pleat*2*cos(12*a)),w))
        if prev is None:
            if caps: g.face(ring[::-1],m,False)
        else:
            g.bridge(prev,ring,m,s=smooth_shading)
        prev=ring
    if caps: g.face(prev,m,False)
    return prev
def oval(g,p,r,c,m,w=None,R=None,n=16,l=9):
    u,v,d=(X,Y,Z) if R is None else (R@X,R@Y,R@Z)
    rows=[]
    for i in range(l+1):
        a=pi*((i+.022)/(l+.044)-.5)
        rows.append((p+d*(r[2]*sin(a)),u*(r[0]*cos(a)),v*(r[1]*cos(a)),c,w))
    profiles(g,rows,m,n)
def pipe(g,pts,r,c,m,w=None,n=9,closed=False):
    pts=list(pts)
    if closed: pts.append(pts[0])
    rows=[]
    h=None
    for i,p in enumerate(pts):
        d=unit(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)])
        if h is None: h=X if abs(d.x)<.85 else Y
        h=basis(d,h).col[0].copy()
        R=r[i] if isinstance(r,(list,tuple)) else r
        C=c[i] if isinstance(c,list) else c
        W=w[i] if isinstance(w,list) else w
        rows.append((p,h*R,d.cross(h)*R,C,W))
    profiles(g,rows,m,n,caps=not closed)
def hoop(g,p,u,v,r,c,m,w=None,n=36):
    pipe(g,[p+u*cos(TAU*i/n)+v*sin(TAU*i/n) for i in range(n)],r,c,m,w,7,True)
def tube(g,bones,rows,m,n=20,soft=.25,start_link=None,end_link=None):
    # x is a continuous coordinate across all the joints in this sleeve.
    out=[]
    for x,a,b,c in rows:
        i=int(clamp(math.floor(x),0,len(bones)-1))
        joint=rest[bones[i]]
        p=bonept(joint,x-i)
        u=joint.r.col[0]
        d=joint.r.col[1]
        if i and x-i<soft:
            prev=rest[bones[i-1]]
            t=smooth(-soft,soft,x-i)
            d=unit(mix(prev.r.col[1],d,t))
            u=unit(mix(prev.r.col[0],u,t))
        elif i<len(bones)-1 and x-i>1-soft:
            nxt=rest[bones[i+1]]
            t=smooth(1-soft,1+soft,x-i)
            d=unit(mix(d,nxt.r.col[1],t))
            u=unit(mix(u,nxt.r.col[0],t))
        u=basis(d,u).col[0]
        wt=chain_weight(bones,x,soft)
        if start_link and x<.30:
            wt=weight(start_link,bones[0],smooth(-.20,.30,x))
        if end_link and x>len(bones)-.28:
            wt=weight(bones[-1],end_link,smooth(-.28,.17,x-len(bones)))
        out.append((p,u*a,d.cross(u)*b,c,wt))
    profiles(g,out,m,n)
def cuff(g,b,pos,width,r1,r2,c,m):
    d=rest[b]
    h=.5*width/(d.q-d.p).length
    tube(g,[b],[(pos+h*t,r1*k,r2*k,mul(c,shade)) for t,k,shade in
            ((-1,.94,.6),(-.78,1,1),(.78,1,1),(1,.94,.8))],m,20)
def drop(g,p,q,width,depth,h,c1,c2,m,w,n=11):
    d=unit(q-p)
    u=basis(d,h).col[0]
    rows=[]
    for t,a in [(0,.15),(.25,.9),(.45,1),(.76,.63),(.95,.15),(1,.01)]:
        rows.append((mix(p,q,t),u*(width*a),d.cross(u)*(depth*a),colour(c1,c2,t),w))
    profiles(g,rows,m,n)

# Long, cambered, notched vanes. The pale mirror band is painted into
# the surface. A raised rachis follows the very same two-bone weighting.
def feather(g,p,q,h,front,width,palette,shaft,base,tip,seed,bow=0,level=0):
    d=unit(q-p)
    u=unit(h-d*h.dot(d))
    f=unit(d.cross(u))
    if f.dot(front)<0: f=-f
    z=(q-p).length
    flip=u.cross(d).dot(f)<0
    def centre(t):
        return mix(p,q,t)+u*(bow*t*t)+f*(width*(.13*sin(t*pi)-.11*t*t))
    def wt(t): return weight(base,tip,smooth(.51,.86,t))
    path=[(0,.32),(.11,.69),(.32,.99),(.49,1),(.56,.98),(.60,.97),(.74,.89),
          (.76,.87),(.817,.82),(.837,.79),(.88,.69),(.942,.48),(.98,.22),(1,.014)]
    if level>0:
        path=[(0,.42),(.24,.96),(.57,1),(.69,.96),(.77,.88),(.92,.57),(1,.025)]
    prev=None
    for i,(t,r) in enumerate(path):
        if level==0:
            a,b,c,e=palette
            color=colour(a,b,clamp(t*1.75))
            if .60<=t<=.74: color=c
            if t>=.76: color=colour(b,e,(t-.76)/.24)
        else:
            a,b,c,e=palette
            color=colour(a,b,t)
            if t>.76: color=colour(c,e,(t-.77)/.23)
        row=[]
        for side in (-1,-.52,0,.52,1):
            split=1
            if level==0 and ((i==8 and side==(-1 if seed%2 else 1)) or
                             (i==11 and side==(1 if seed%3 else -1))):
                split=.47+.08*(seed%4)
            x=side*r*split
            c=mul(color,(.69 if side<0 else 1.06)+.12*(1-abs(side)))
            v=centre(t)+u*(width*x)+f*(width*.18*(1-x*x))+d*(abs(x)*.055*z*(1-t))
            row.append(g.point(v,c,wt(t)))
        if prev is not None: g.bridge(prev,row,plume,False,True,flip)
        prev=row
    if shaft:
        tt=(.04,.3,.55,.72,.91,.975)
        pipe(g,[centre(t)+f*(width*.187) for t in tt],
             [width*i for i in (.055,.047,.031,.024,.011,.003)],
             shaft,plume,[wt(t) for t in tt],5)

# Wings. The leading edge is one continuous skinned surface per side.
for s,S in SIDES:
    g=Mesh()
    bones=['Wing.'+x+S for x in ('Arm','Fore','Palm','Tip')]
    tube(g,bones,[(-.09,.123,.152,night),(0,.152,.157,lapis),
        (.22,.147,.165,teal),(.62,.125,.135,sea),(.87,.13,.124,teal),
        (1,.14,.126,teal),(1.13,.124,.127,sea),(1.53,.108,.11,sea),
        (1.83,.097,.104,teal),(2,.121,.112,jade),(2.18,.089,.095,sea),
        (2.72,.068,.083,lapis),(3,.068,.07,teal),(3.15,.055,.062,teal),
        (3.81,.036,.044,teal),(4.05,.01,.012,bone)],plume,18,.29,start_link='Scapula'+S)
    for i in range(24):
        n,tip='Quill.%02d'%i+S,'Barb.%02d'%i+S
        j=rest[n]
        p=j.p
        u=j.r.col[0]
        f=-s*j.r.col[2]
        q=rest[tip].q
        w=(.157 if i<13 else .205-.038*max(0,(i-20)/3))
        variation=.88+.13*sin(1.74*i)
        # Outer tips separate like fingers. The pale panel narrows into
        # russet flecks at the outside of the hand.
        flash=mul(colour(ivory,wheat,smooth(9,22,i)),variation)
        if i>20: flash=mul(brass,.83)
        col=(night,mul(lapis,variation),flash,ink)
        feather(g,p-f*(.052+i*.0016),q-f*(.048+i*.002),u,f,w,col,
            mul(bone,.82),n,tip,i,.055+.075*(i/23))
        a=p+f*(.017+.004*(i%2))
        feather(g,a,mix(p,q,.59+.03*sin(i*.52))+f*.061,u,f,w*.97,
               (ink,mul(teal,variation),sea,night),wheat,n,n,i,.041,1)
        a=p+f*.072
        feather(g,a,mix(p,q,.364+.03*cos(i*.41))+f*.112,u,f,w*.93,
               (lapis,mul(sea,variation),jade,teal),None,n,n,i,.026,2)
        a=p+f*.106
        feather(g,a,mix(p,q,.19)+f*.145,u,f,w*.77,
               (bone,pearl,ivory,wheat) if i<12 else (teal,sea,wheat,brass),
               None,n,n,i,.018,2)
    for i in range(8):
        n=bones[0]
        p=bonept(rest[n],i*.11)+V((0,-.092,.06))
        drop(g,p,p+V((s*(.28+.10*sin(i)),-.072,.107+.04*cos(i))),.081,.043,Z,
             ivory,wheat,plume,n)
    g.finish('Wings  |  four spars and twenty-four pinions '+S)

# Train extends out of the silhouette, with seven articulated eyespots.
g=Mesh()
for i in range(7):
    n,tip='Train.%02d'%i,'TrainTip.%02d'%i
    p,q=rest[n].p,rest[tip].q
    feather(g,p,q,X,-Y,.159,(night,teal,wheat,ink),bone,n,tip,i,-.061)
    eye=mix(p,q,.835)-Y*.045-X*.044
    for k,(r,c) in enumerate(((.082,wheat),(.064,lapis),(.034,jade))):
        oval(g,eye-Y*(k*.008),(r,.016,r*1.22),c,plume,tip,n=12,l=6)
g.finish('Train  |  seven eyes')

# A heavy pleated tunic over fitted breeches. All the profiles across
# each knee, elbow, wrist, hip and ankle share normalized skin weights.
g=Mesh()
for s,S in SIDES:
    legs=[nm+S for nm in ('Thigh','Shin','Hock')]
    tube(g,legs,[(-.1,.137,.148,night),(0,.161,.167,night),(.28,.183,.181,lapis),
          (.65,.166,.151,lapis),(.82,.146,.133,teal),(.94,.131,.127,lapis),
          (1,.123,.124,night),(1.08,.119,.115,lapis),(1.2,.126,.126,lapis),
          (1.39,.112,.114,night),(1.51,.098,.091,ink),
          (1.76,.071,.067,brass),(1.92,.058,.063,bone),
          (2,.067,.071,brass),(2.12,.063,.068,brass),(2.73,.063,.069,bone),
          (2.97,.083,.081,brass),(3.06,.084,.061,brass)],linen,20,.246,start_link='Pelvis',end_link='Foot'+S)
    for i in range(6):
        b=legs[1]
        r=.111-i*.005
        cuff(g,b,.475+i*.066,.043,r,r*.98,ivory if i%2 else bone,linen)
    cuff(g,legs[1],.428,.033,.121,.122,brass,metal)
    cuff(g,legs[1],.835,.026,.087,.086,gold,metal)
    for i in range(6):
        cuff(g,legs[2],.22+i*.118,.023,.067,.073,
             colour(brass,bone,i/7),horn)
    # Folds at the armpit and elbow. Volume tapers into long woven cuffs.
    arms=[nm+S for nm in ('UpperArm','Forearm','Hand')]
    tube(g,arms,[(-.22,.101,.135,teal),(-.07,.153,.162,lapis),
        (.16,.158,.167,teal),(.46,.136,.133,lapis),(.67,.12,.116,teal),
        (.84,.118,.116,lapis),(.97,.101,.105,teal),(1.05,.109,.108,teal),
        (1.19,.125,.117,lapis),(1.39,.109,.106,night),(1.71,.083,.085,night),
        (1.91,.067,.062,brown),(2,.062,.058,brown),(2.11,.063,.056,slate),
        (2.49,.085,.047,slate),(2.8,.091,.042,night),(2.99,.067,.031,ink)],linen,20,.24,start_link='Clavicle'+S)
    # A three-layer mantle ties each sleeve into its clavicle.
    for k in range(7):
        joint=rest[arms[0]]
        pt=joint.p+V((s*(.022+.016*k),-.121+.034*k,.096-.017*k))
        tip=pt+V((s*(.192+.019*cos(k)),-.038,-.187-.047*sin(k*.8)))
        drop(g,pt,tip,.065,.032,Y,ivory if k<4 else bone,
             wheat if k==0 else sea,plume,weight('Clavicle'+S,arms[0],.48+.055*k))
    cuff(g,arms[0],.22,.055,.162,.17,brass,metal)
    for i in range(6):
        r=.118-i*.0085
        cuff(g,arms[1],.364+.093*i,.042,r,r,
             (red,oxide,brown,oxide,red,oxide)[i],linen)
    for i in (0,1):
        r=.127 if not i else .081
        cuff(g,arms[1],.333+.562*i,.039,r,r,gold,metal)
    # A few long feathers project from the ulnar side.
    for i in range(4):
        b=rest[arms[1]]
        p=bonept(b,.27+i*.12)+s*X*.074
        drop(g,p,p+(b.q-b.p)*(.76-i*.09)+V((s*(.175-.029*i),.13,.014)),.055,.027,
             X,teal,ivory if i==0 else sea,plume,arms[1])
g.finish('Limbs  |  storm linen and bound shanks')

g=Mesh()
for s,S in SIDES:
    for k in range(4):
        fn='Finger.%02d'%k+S
        nn='Nail.%02d'%k+S
        tube(g,[fn,nn],[(-.31,.027,.03,night),(0,.026,.028,slate),
            (.65,.021,.021,slate),(.89,.022,.022,bone),(1,.02,.021,slate),
            (1.22,.019,.021,ink),(1.71,.013,.013,ink),(2.15,.002,.002,ivory)],horn,11,.32,start_link='Hand'+S)
    b=rest['Thumb'+S]
    pipe(g,[b.p,bonept(b,.56),b.q,b.q+V((s*.014,-.027,-.035))],
         [.038,.031,.017,.001],[slate,night,ink,wheat],horn,'Thumb'+S)
    foot='Foot'+S
    oval(g,rest[foot].p,(.117,.15,.092),brass,horn,foot)
    for k in range(4):
        n='Toe.%02d'%k+S
        tip='Claw.%02d'%k+S
        b=rest[n]
        tube(g,[n,tip],[(-.16,.05,.048,brass),(0,.056,.054,bone),
          (.31,.051,.052,brass),(.64,.046,.05,bone),(.85,.048,.046,brass),
          (1,.043,.041,brass),(1.22,.036,.033,night),(1.48,.027,.026,ink),
          (1.83,.014,.013,ink),(2.11,.002,.002,slate)],horn,12,.32,start_link=foot)
        for i in range(3):
            cuff(g,n,.18+i*.235,.018,.053-i*.003,.053-i*.002,wheat,horn)
        pad=bonept(b,.8)
        pad.z=.035
        before=len(g.v)
        oval(g,pad,(.048,.066,.034),brown,horn,n,n=12,l=8)
        if k==1: soles[S]=before
        end=rest[tip].q
        d=unit(end-b.q)
        pipe(g,[bonept(rest[tip],.56),end,end+d*.021-Z*.017,end+d*.026-Z*.034],
              [.021,.013,.007,.001],ink,horn,tip,10)
feet_mesh=g.finish('Hands and feet  |  articulated talons')

root=rest['Pelvis'].p
top=rest['Neck'].p
head=rest['Head'].p
def dress(g,o,rows,m,pleat=0,n=48):
    profiles(g,[(o+Z*z,X*x,Y*y,c,w) for z,x,y,c,w in rows],m,n,pleat=pleat)

g=Mesh()
p,s,c='Pelvis','Spine','Chest'
ps=weight(p,s,.48)
cs=weight(s,c,.52)
dress(g,root,[(-.138,.265,.197,night,p),(-.04,.337,.223,night,p),
   (.093,.321,.217,lapis,p),(.15,.283,.189,lapis,ps),(.26,.25,.168,teal,s),
   (.40,.284,.19,teal,s),(.503,.336,.215,lapis,cs),(.637,.374,.234,teal,c),
   (.759,.379,.215,teal,c),(.83,.343,.187,lapis,c),(.912,.197,.141,night,c)],linen,.025)
# Broken chevrons embroidered down the crossed jacket.
for side in (-1,1):
    pts=[root+V((side*x,y,z)) for x,y,z in
         ((.29,-.147,.79),(.216,-.201,.684),(.122,-.222,.584),
          (.034,-.225,.504),(-.073,-.195,.427),(-.161,-.16,.322))]
    pipe(g,pts,.022,night,linen,[c,c,c,cs,s,s])
    pipe(g,[v-Y*.019 for v in pts],.006,wheat,metal,[c,c,c,cs,s,s],6)
for i in range(4):
    z=.388-.048*i
    oval(g,root+V((.008,-.202,z)),(.016,.013,.017),gold,metal,s)
dress(g,root,[(.053,.317,.226,oxide,p),(.094,.326,.238,silk,p),
    (.149,.312,.218,red,ps),(.201,.301,.202,oxide,s),(.228,.293,.197,red,s)],linen,.016)
dress(g,root,[(.097,.332,.24,brown,p),(.112,.326,.241,bone,p),
    (.122,.327,.244,brown,ps),(.177,.32,.23,brown,ps),(.184,.318,.231,gold,ps),
    (.197,.303,.228,brown,ps)],horn)
for i in range(17):
    a=(i-8)*.181
    oval(g,root+V((.329*sin(a),-.243*cos(a),.151)),(.011,.012,.012),wheat,metal,ps,n=8,l=5)
for r,y,col,m in ((.099,-.248,brass,metal),(.079,-.266,gold,metal),(.057,-.279,teal,glass),(.029,-.296,jade,gem)):
    oval(g,root+V((0,y,.143)),(r,.022,r),col,m,ps,ry(45),n=8,l=6)
g.finish('Jacket  |  gilt cross seams and bronze cinch')

# Individual trapezoidal skirt gores overlap with a central box pleat.
g=Mesh()
for i in range(12):
    a=(i+.5)*TAU/12
    n='Hem.%02d'%i
    m='Fringe.%02d'%i
    h=V((cos(a),sin(a),0))
    d=V((sin(a),-cos(a),0))
    base=lapis if i%2 else night
    prev=None
    for k,(u,w) in enumerate(((0,.092),(.22,.111),(.56,.128),(.87,.145),(1,.151),
                        (1.18,.158),(1.64,.166),(1.72,.171),(1.84,.17),(2,.172))):
        centre=bonept(rest[n],u) if u<=1 else bonept(rest[m],u-1)
        wt=weight(p,n,.52) if not k else weight(n,m,smooth(.71,1.29,u))
        row=[]
        for j,v in enumerate((-1,-.91,-.87,-.46,0,.46,.87,.91,1)):
            co=(brass if k==7 else wheat if k==8 or j in (1,7) else
                teal if k==9 else base)
            vtx=centre+h*w*v+d*(.018*cos(v*6)+.009*(i%2)) + Z*(.047*abs(v)*max(0,u-1))
            row.append(g.point(vtx,mul(co,1+.2*cos(v*6)),wt))
        if prev: g.bridge(prev,row,linen,False,True,True)
        prev=row
    q=rest[m].q
    drop(g,q,q-Z*(.085+.022*(i%2)),.026,.023,h,wheat,brass,metal,m,8)
g.finish('Twelve gores  |  bronze hem weights')

# A warm cowl, and two torn free ends. Each strip is ribbed across
# its width so the light catches a travelling fold along the edge.
g=Mesh()
dress(g,top,[(-.086,.231,.18,ink,c),(.01,.162,.148,pearl,weight(c,'Neck',.55)),
               (.168,.151,.152,ivory,'Neck'),(.304,.183,.177,pearl,weight('Neck','Head',.64))],plume)
for i in range(4):
    R=ry((-1)**i*(7-1.2*i))@rx(4-i*3)
    a=.30-.023*i
    b=.251-.012*i
    pos=top+Z*(.005+.046*i)
    rows=[(pos+R@(Z*u),R@(X*a*k),R@(Y*b*k),mul(red if i%2 else silk,j),
        weight('Chest','Neck',.22+i*.177)) for u,k,j in
        ((-.052,.78,.36),(-.031,1,.73),(.007,1.06,1),(.048,.97,1.12),(.061,.77,.87))]
    profiles(g,rows,linen,40)
for k in range(2):
    names=['Scarf.%d.%02d'%(k,i) for i in range(7)]
    prev=None
    for j in range(29):
        x=j/4
        i=min(int(x),6)
        b=rest[names[i]]
        u=j/28
        w=(.106 if not k else .068)*(.81+.19*sin(u*pi))
        mid=bonept(b,x-i)
        row=[]
        for v in (-1,-.93,-.87,-.44,0,.44,.87,.93,1):
            point=mid+w*v*b.r.col[0]+Y*.019*sin(v*6+u*10)+X*(.138*(1-abs(v))*u**11)
            cc=wheat if abs(v)==.93 or j in (24,26) else silk if not k else red
            row.append(g.point(point,mul(cc,.86+.14*cos(v*5+u*12)),chain_weight(names,x,.39)))
        if prev: g.bridge(prev,row,linen,False)
        prev=row
# Bell with an open lip, clapper and a warm stone.
bell=top+V((0,-.273,-.126))
hoop(g,bell+Z*.115,X*.039,Z*.05,.011,gold,metal,c)
dress(g,bell,[(-.086,.091,.09,brass,c),(-.073,.1,.102,wheat,c),
    (-.054,.095,.094,brass,c),(-.02,.069,.068,gold,c),(.058,.062,.064,gold,c),
    (.082,.031,.03,brass,c)],metal,n=24)
oval(g,bell-Z*.092,(.027,.027,.033),wheat,metal,c)
oval(g,bell-Y*.069,(.029,.016,.038),jade,gem,c)
g.finish('Red vow  |  cowl, streamers and bell')

# Portrait. Long swept eyebrows, a black tear line, hooked bill, ivory
# sideburns and an obsidian beard echo the markings of a lammergeier.
g=Mesh()
h='Head'
def hp(x,y,z): return head+V((x,y,z))
dress(g,head,[(-.029,.141,.13,bone,h),(.027,.19,.196,ivory,h),
  (.116,.24,.214,pearl,h),(.211,.261,.229,ivory,h),(.31,.248,.225,pearl,h),
  (.395,.222,.202,pearl,h),(.465,.148,.169,ivory,h),(.48,.051,.081,ivory,h)],plume,n=36)
for s,S in SIDES:
    for i in range(6):
        p=hp(s*(.13+.016*i),.008,.439-i*.043)
        q=hp(s*(.29+.009*i),.344+.036*cos(i),.57-.091*i)
        drop(g,p,q,.078,.058,Z,ivory,pearl if i<3 else bone,plume,h)
    for i in range(5):
        p=hp(s*(.176+.012*i),-.125+i*.038,.18+.014*i)
        q=hp(s*(.216+.025*i),-.057+.063*i,-.036+.028*i)
        drop(g,p,q,.064,.048,X,pearl,ivory,plume,h)
    R=rz(s*26)@ry(-s*12)
    eye=hp(s*.138,-.203,.265)
    oval(g,eye+Y*.028,(.122,.061,.099),ink,plume,h,R,24,12)
    drop(g,eye+V((s*.012,.013,.007)),hp(s*.326,.137,.339),.072,.033,Z,ink,night,plume,h)
    drop(g,eye+V((-s*.064,-.029,.007)),hp(s*.121,-.225,.034),.042,.017,X,ink,night,plume,h)
    for j,(r,f,col,mt) in enumerate(((.063,.025,brass,metal),(.053,.035,wheat,gem),(.034,.046,ink,glass))):
        oval(g,eye+R@V((-.006*s,-f,0)),(r,.023,r*1.05),col,mt,h,R,22,10)
    oval(g,eye+R@V((-.018,-.068,.017)),(.011,.006,.011),(2.4,2.0,1.4),bright,h,R,10,6)
    # Brow swept toward the temples. The mobile lid tucks into it.
    drop(g,hp(s*.036,-.239,.307),hp(s*.312,.001,.407),.045,.046,Z,ivory,pearl,plume,h)
    ln='Lid'+S
    oval(g,bonept(rest[ln],.82),( .073,.025,.025),night,plume,ln,R,14,6)
    hoop(g,hp(s*.263,-.033,.096),X*.033,Z*.061,.008,gold,metal,h,24)
    drop(g,hp(s*.264,-.048,.066),hp(s*.278,-.049,-.072),.022,.021,
         X,teal,jade,gem,h)
# The beak is lofted along -Y and bends down beyond the lower bill.
def bill(rows,b):
    profiles(g,[(hp(0,y,z),X*width,Z*depth,col,b)
              for y,z,width,depth,col in rows],horn,24)
bill([(-.158,.202,.089,.099,bone),(-.226,.207,.102,.089,wheat),
   (-.299,.198,.084,.075,gold),(-.381,.176,.065,.061,brass),
   (-.437,.141,.046,.052,night),(-.461,.091,.025,.036,ink),
   (-.46,.046,.006,.004,ink)],h)
bill([(-.159,.104,.109,.059,night),(-.221,.094,.089,.052,ink),
   (-.354,.103,.054,.026,slate),(-.413,.111,.023,.011,ink)],'Mandible')
for s,S in SIDES:
    oval(g,hp(s*.068,-.301,.227),(.013,.037,.013),brown,horn,h,rz(-s*18))
for i in range(-2,3):
    drop(g,hp(i*.025,-.183,.083),hp(i*.036,-.265,-.094+.036*abs(i)),
         .031,.024,X,night,ink,plume,'Mandible',9)
for i in range(-4,5):
    t=abs(i)/4
    p=hp(.043*i,-.074+.02*abs(i),.404-.027*t)
    q=hp(.078*i,.298+.227*(1-t),.697-.185*t)
    drop(g,p,q,.064,.043,X,wheat if t<.76 else ivory,silk if t<.33 else pearl,plume,h)
# Gilt diadem and central enamel drop.
pipe(g,[hp(.242*sin(a),-.223*cos(a),.357+.049*abs(sin(a))) for a in
        [i*.09 for i in range(-17,18)]],.013,gold,metal,h)
drop(g,hp(0,-.24,.317),hp(0,-.191,.49),.053,.028,X,brass,wheat,metal,h)
oval(g,hp(0,-.243,.397),(.029,.014,.039),jade,gem,h)
g.finish('Portrait  |  the bearded vulture')

# Layered actions (Blender 5). The quaternion channels are baked at
# the project frame rate. No pose evaluation code is needed on reload.
def channelbag(obj,name):
    ac=bpy.data.actions.new(name)
    slot=ac.slots.new(id_type='OBJECT',name=obj.name)
    layer=ac.layers.new('Performance')
    strip=layer.strips.new(type='KEYFRAME')
    bag=strip.channelbag(slot,ensure=True)
    anim=obj.animation_data_create()
    anim.action=ac
    anim.action_slot=slot
    return bag
def keys(bag,path,frames,vals,reduce=False):
    M=np.asarray(vals,dtype=np.float64)
    for i,v in enumerate(M.T):
        if reduce and np.max(np.abs(v))<.000001: continue
        if np.ptp(v)<.0000004:
            data=np.array([[frames[0],v[0]],[frames[-1],v[0]]],dtype=np.float32)
        else:
            data=np.column_stack((frames,v)).astype(np.float32)
        fc=bag.fcurves.new(data_path=path,index=i)
        fc.keyframe_points.add(len(data))
        fc.keyframe_points.foreach_set('co',data.ravel())
        for pt in fc.keyframe_points: pt.interpolation='LINEAR'
        fc.update()
def animated(obj,frames,pos=None,scale=None,rotations=None):
    bag=channelbag(obj,obj.name+'  /  timing')
    if pos is not None: keys(bag,'location',frames,pos)
    if scale is not None: keys(bag,'scale',frames,scale)
    if rotations is not None: keys(bag,'rotation_euler',frames,rotations)
    return bag

frames=list(range(1,LAST+1))
angles={n:[] for n in rest}
offsets={n:[] for n in rest}
rigmat={b.name:b.matrix_local.copy() for b in ad.bones}
invrel={n:rigmat[n].inverted()@(rigmat[b.parent] if b.parent else Matrix.Identity(4)) for n,b in rest.items()}
def local_frame(b):
    m=b.r.to_4x4()
    m.translation=b.p
    return m

def camera_plane(t):
    # One continuous move. The horizon is never rolled.
    az,down,cx,cz,wide=track(t,[
     (-13,-15,7.8,.00,1.60,3.96),(20,-11,6.7,-.024,1.619,4.08),
     (36,-7,5.5,.012,1.52,4.69),(46,-4,4.1,.028,1.96,5.69),
     (58,-.5,1.1,-.03,3.09,6.71),(68,1,-.8,-.085,3.22,6.47),
     (78,2.8,-2.3,-.16,3.08,6.35),(96,6,-3.5,-.05,3.91,6.47),
     (110,8,-2,.055,3.26,6.27),(119,10,-.25,.12,2.67,6.27),
     (132,11.5,2.2,.07,2.04,6.33),(141,12.4,3.3,.0,1.86,6.22),
     (154,12.5,3.9,-.035,1.71,5.26),(169,11.2,3.2,.016,1.664,4.14),
     (188,8.1,1.3,.04,1.638,3.87)])
    R=rz(az)@rx(90-down)
    return V((cx,-.068,cz)),R,wide

camdata=bpy.data.cameras.new('47 mm  |  crane')
camdata.lens=47
camdata.sensor_width=36
camdata.sensor_fit='HORIZONTAL'
camdata.clip_start=.07
camdata.clip_end=440
camdata.dof.use_dof=False
cam=link(bpy.data.objects.new('Camera  |  cloudline',camdata),stage)
sc.camera=cam
tanx=18/camdata.lens
tany=tanx*9/16
limits=[]
for t in frames:
    now=skeleton(t)
    transforms={n:local_frame(b) for n,b in now.items()}
    for n,b in now.items():
        parent=transforms[b.parent].inverted() if b.parent else Matrix.Identity(4)
        D=invrel[n]@parent@transforms[n]
        q=D.to_quaternion().normalized()
        if angles[n] and q.dot(angles[n][-1])<0: q.negate()
        angles[n].append(q)
        offsets[n].append(D.translation.copy() if not ad.bones[n].use_connect else O.copy())
    # Conservative support points on the silhouette. Include finger tips,
    # the bent bill, longest crest, ribbons and primary tips in the fit.
    cen,R,wide=camera_plane(t)
    ext=[b.q for b in now.values()]
    if t<=56 or t>=124: ext.append(V((0,0,0)))
    Face=now['Head'].r@rest['Head'].r.transposed()
    for d in ((0,.56,.72),(0,-.51,.12),(.35,.31,.59),(-.35,.31,.59)):
        ext.append(now['Head'].p+Face@V(d))
    needed=wide/(2*tany)
    for P in ext:
        a=R.transposed()@(P-cen)
        needed=max(needed,a.z+(abs(a.x)+.225)/(.94*tanx),a.z+(abs(a.y)+.115)/(.936*tany))
    limits.append(needed)
actionbag=channelbag(rig,ACTION)
for n,pb in rig.pose.bones.items():
    keys(actionbag,pb.path_from_id('rotation_quaternion'),frames,[tuple(v) for v in angles[n]])
    keys(actionbag,pb.path_from_id('location'),frames,[tuple(v) for v in offsets[n]],True)
del angles,offsets
# Smooth the envelope with look-ahead. Limit acceleration by sharing a
# spike across neighbouring frames instead of following every wingbeat.
safe=np.array([max(d-.028*(i-j)**2 for j,d in enumerate(limits)) for i in range(LAST)])
def blurred(a,s):
    xs=np.arange(-s*3,s*3+1)
    k=np.exp(-.5*(xs/s)**2)
    return np.convolve(np.pad(a,s*3,mode='edge'),k/k.sum(),'valid')
travel=blurred(safe,5)
travel+=np.maximum(0,blurred(np.maximum(0,safe-travel),3)*1.56)
travel=np.maximum(travel,limits)
cp,cr=[],[]
for i,t in enumerate(frames):
    cen,R,_=camera_plane(t)
    cp.append(tuple(cen+R.col[2]*float(travel[i])))
    cr.append(tuple(R.to_euler('XYZ')))
animated(cam,frames,cp,rotations=cr)
for n,t in [('01   Listen',1),('02   Coil',42),('03   Release',55),
            ('04   Lift',73),('05   Sail',98),('06   Brake',121),
            ('07   Left foot',128),('08   Compress',139),('09   Home',177)]:
    mark=sc.timeline_markers.new(n,frame=t)
    if t==1: mark.camera=cam

# Observatory. Radial bevels are explicitly modelled so instancing and
# modifiers are unnecessary. The exposed copper veins mark true north.
def polar(r,a,z):
    return V((r*cos(a),r*sin(a),z))
def wedge(g,r0,r1,a,b,z0,z1,bevel,c,m,n=6):
    bevel=min(bevel,(r1-r0)*.32,(z1-z0)*.34)
    rings=[]
    for r,l,h,z,k in ((r0,a,b,z0,.33),(r0,a,b,z1-bevel,.58),
              (r0+bevel,a+bevel/r0,b-bevel/r0,z1,1.12),
              (r1-bevel,a+bevel/r1,b-bevel/r1,z1,1.),
              (r1,a,b,z1-bevel,.55),(r1,a,b,z0,.28)):
        rings.append([g.point(polar(r,mix(l,h,i/n),z),mul(c,k)) for i in range(n+1)])
    for p,q in zip(rings,rings[1:]): g.bridge(p,q,m,False,False,True)
    g.face([r[0] for r in rings],m,False)
    g.face([r[-1] for r in rings[::-1]],m,False)

def disk(g,r,z,c,m,n=128):
    g.face([g.point(polar(r,TAU*i/n,z),c) for i in range(n)],m,False)
def ring(g,r,w,z,c,m,n=144):
    a=[g.point(polar(r-w*.5,i*TAU/n,z),c) for i in range(n)]
    b=[g.point(polar(r+w*.5,i*TAU/n,z),c) for i in range(n)]
    g.bridge(a,b,m,True,False,True)

g=Mesh()
basalt=(.054,.084,.101)
topstone=(.084,.132,.142)
disk(g,5.18,-.083,ink,rock)
disk(g,.918,0,basalt,rock)
for k,(lo,hi,num) in enumerate(((.93,1.48,12),(1.505,2.45,18),
                         (2.47,3.32,24),(3.34,4.25,26),(4.27,5.16,30))):
    for i in range(num):
        a=TAU*(i+.41*(k%2))/num
        b=a+TAU/num
        col=mul(colour(basalt,topstone,rng.random()),rng.uniform(.78,1.09))
        wedge(g,lo,hi,a+.0028,b-.0028,-.41,-.007-rng.random()*.006,.018,col,rock,7)
for i in range(32):
    a=TAU*i/32
    wedge(g,4.82,5.27,a+.002,a+TAU/32-.002,-1.7,-.116,.026,basalt,rock,5)
    if sin(a)>.08 and (abs(cos(a))>.51 or i%3):
        z=.086+.18*rng.random()
        wedge(g,4.67,5.16,a+.003,a+TAU/32-.004,-.17,z,.035,basalt,rock)
        wedge(g,4.655,5.174,a+.002,a+TAU/32-.002,z-.065,z+.012,.012,slate,metal)
for r,w,k in ((.71,.017,.72),(.76,.009,.52),(.894,.029,.93),
  (1.019,.015,.42),(1.413,.031,1),(1.564,.009,.78),(2.21,.018,1),
  (2.28,.01,.57),(2.38,.027,.88),(3.4,.017,.46),(4.13,.038,.55)):
    ring(g,r,w,.002 if r<.92 else -.004,mul(wheat,k),line)
for i in range(72):
    a=TAU*i/72
    high=i%6==0
    lengths=(1.24,1.63 if high else 1.36,1.24,1.055)
    offset=(.025,0,-.025,0)
    points=[polar(r,a+t,-.002) for r,t in zip(lengths,offset)]
    g.face([g.point(p,gold if high else bone) for p in points[::-1]],line,False)
    if high:
        pipe(g,[polar(1.605,a,.001),polar(2.17,a,.001)],.009,brass,metal,n=6)
        pipe(g,[polar(2.03,a-.044,-.001),polar(2.16,a,-.001),polar(2.03,a+.044,-.001)],.011,wheat,line,n=6)
    d=.083 if i%3 else .158
    pipe(g,[polar(2.29,a,-.008),polar(2.29-d,a,-.008)],.009,brass,metal,n=5)
g.finish('Basalt  |  bronze meridian rose',tower)

# Small, irregular pools on the slab tops. Their light catches in short,
# broken arcs and in a few actual raised droplets along the seams.
g=Mesh()
for i in range(99):
    angle=rng.uniform(0,TAU)
    r=rng.uniform(.86,4.54)
    p=polar(r,angle,-.004 if r>1 else .0023)
    q=rng.uniform(.032,.22)
    n=16
    ctr=g.point(p,(.069,.136,.165))
    ids=[]
    for j in range(n):
        a=j*TAU/n
        v=V((cos(a)*q*1.6,sin(a)*q*.52,0))*rng.uniform(.74,1.27)
        pos=p+v
        ids.append(g.point(pos,(.074,.134,.139)))
    for j in range(n): g.face((ctr,ids[j],ids[(j+1)%n]),wet)
for i in range(160):
    a=rng.random()*TAU
    p=polar(rng.uniform(.89,4.5),a,-.009)
    r=rng.uniform(.007,.027)
    oval(g,p,(r,r,r*.68),(.19,.28,.294),frost,n=6,l=3)
g.finish('Pooled rain',tower)

# Two ruined survey pillars far enough apart to leave the silhouette clear.
def block(g,p,x,y,z,c,m,bevel=.04):
    a=min(x,y,z)*.5
    b=min(bevel,a*.34)
    rows=[]
    for ht,u,k in ((0,b,.54),(b,0,.83),(z-b,0,1),(z,b,1.17)):
        l=x*.5-u
        w=y*.5-u
        pts=((-l+b,-w),(l-b,-w),(l,-w+b),(l,w-b),(l-b,w),(-l+b,w),(-l,w-b),(-l,-w+b))
        rows.append([g.point(p+V((dx,dy,ht)),mul(c,k)) for dx,dy in pts])
    for q,r in zip(rows,rows[1:]): g.bridge(q,r,m,True,False)
    g.face(rows[-1],m,False)
g=Mesh()
for side in (-1,1):
    o=V((side*4.18,2.17,-.09))
    block(g,o,.697,.738,.52,basalt,rock)
    block(g,o+Z*.48,.676,.701,.081,brass,metal)
    block(g,o+Z*.55,.52,.559,.61,slate,rock)
    block(g,o+Z*1.11,.626,.655,.142,basalt,rock)
    block(g,o+Z*1.24,.51,.525,.046,gold,metal)
    for i in (-1,0,1):
        pipe(g,[o+V((i*.112,-.285,.63)),o+V((i*.112,-.285,1.03-.098*abs(i)))],
           .016,brass,line,n=6)
    hoop(g,o+Z*1.47,X*.177,Z*.223,.023,brass,metal)
    drop(g,o+Z*1.29,o+Z*1.79,.069,.058,X,brass,wheat,metal,None)
g.finish('Pass markers  |  eroded copper',tower)

# An emissive curved cyclorama, computed at the vertices. The thunderhead
# has ragged, wind-sheared edges and a warm underbelly around the break.
skyworld=bpy.data.worlds.new('Cloud bounce')
skyworld.use_nodes=True
bg=skyworld.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=(.165,.248,.356,1)
bg.inputs['Strength'].default_value=.63
sc.world=skyworld
def hash2(i,j):
    k=sin(i*127.1+j*311.7+13.38)*43758.5453
    return k-math.floor(k)
def noise(x,y):
    i,j=math.floor(x),math.floor(y)
    a,b=x-i,y-j
    a=a*a*(3-2*a)
    b=b*b*(3-2*b)
    return mix(mix(hash2(i,j),hash2(i+1,j),a),mix(hash2(i,j+1),hash2(i+1,j+1),a),b)
def fbm(x,y):
    return (.55*noise(x,y)+.26*noise(x*2.06+11,y*2.05)+
            .13*noise(x*4.21,y*4.13+14)+.06*noise(x*8.33,y*8.13))

SUN_A=rad(-18.8)
SUN_H=.068
skyO=V((0,-11,2.45))
def skypt(a,h,r):
    return skyO+V((sin(a)*r,cos(a)*r,h*r))
def skycol(a,h):
    da=a-SUN_A
    dh=h-SUN_H
    r=math.hypot(da,dh)
    sun=exp(-(r/.222)**2)
    cold=colour((.613,.753,.821),(.078,.205,.31),smooth(-.028,.31,h))
    sunset=colour((1.97,.875,.275),(.234,.438,.489),smooth(-.041,.267,h))
    color=colour(cold,sunset,clamp(.34+.76*sun-.28*a))
    noiseval=fbm(a*6.3+h*2.8,h*17)
    crest=h-.197+.075*cos(a*8.2-.53)+.263*(noiseval-.46)
    crest+=.024*(noise(a*75,h*145)-.5)
    crest-=.056*sun
    under=colour((.237,.35,.432),(.061,.113,.197),smooth(-.012,.18,crest))
    peach=colour((.77,.507,.374),(1.9,.80,.291),sun)
    cloud=colour(under,peach,.61*exp(-abs(crest)/.032)+.12*sun)
    color=colour(color,cloud,smooth(-.022,.021,crest))
    # Traces of scud crossing the gap.
    streak=fbm(13*a+3.6*h,h*134)
    color=colour(color,colour(under,peach,.3+sun*.34),
          .59*smooth(.55,.735,streak)*(1-smooth(.13,.29,h)))
    flare=1.7*exp(-r*13)+2.2*exp(-r*38)
    return tuple(v+f*flare for v,f in zip(color,(1.,.566,.174)))
g=Mesh()
prev=None
for j in range(124):
    h=mix(-.37,.542,j/123)
    row=[]
    for i in range(275):
        a=mix(-1.29,1.29,i/274)
        row.append(g.point(skypt(a,h,225),skycol(a,h)))
    if prev: g.bridge(prev,row,distant,False)
    prev=row
g.finish('Break in the storm  |  curved sky',distance)
g=Mesh()
sunP=skypt(SUN_A,SUN_H,211)
sunX=V((cos(SUN_A),-sin(SUN_A),0))
radial=7.2
prev=None
for k,co in ((.001,(7.2,5.4,2.78)),(.91,(6.7,4.7,2.6)),(1,(4.9,2.16,.78))):
    row=[g.point(sunP+(sunX*cos(i*TAU/84)+Z*sin(i*TAU/84))*k*radial,co) for i in range(84)]
    if prev: g.bridge(prev,row,distant,True,True,True)
    prev=row
g.finish('Sun disc',distance)

# Three actual, deeply folded mountain ridges. A broken snowline follows
# the upper slopes. Vertex colour simulates increasing optical depth.
def range_peak(x,k):
    ix=x*5.6+k*.31
    tooth=abs(2*(ix-math.floor(ix)) - 1)
    sharp=.031*tooth+.037*noise(x*16,31+k)+.016*noise(x*43,k*5)+.009*noise(x*116,9+k)
    peaks=(((-.57,.103,.129),(-.197,.114,.074),(.127,.088,.081),(.49,.182,.162)),
           ((-.426,.122,.097),(-.037,.071,.062),(.26,.139,.108),(.53,.098,.137)),
           ((-.55,.14,.19),(-.26,.056,.076),(.137,.075,.096),(.48,.174,.154)))[k]
    bulge=max([h*clamp(1-abs(x-centre)/w) for centre,h,w in peaks])
    return (-.019,-.041,-.102)[k]+sharp+bulge
for k,r in enumerate((105,61,32)):
    g=Mesh()
    pts=[]
    num=355
    levels=17
    for j in range(levels):
        v=(j/(levels-1))**1.4
        row=[]
        for i in range(num):
            a=mix(-1.08,1.08,i/(num-1))
            af=a+v*.033*sin(a*26+k)
            rough=fbm(af*32+v*6,j*.21+k)
            h=range_peak(af,k)
            h=h*(1-.76*v)-v*.325 + (rough-.49)*.063*sin(pi*v)**.5
            rr=r*(1-.235*v+.089*rough+.052*sin(a*39+v*6))
            row.append(skypt(a,h,rr))
        pts.append(row)
    for j in range(levels-1):
        for i in range(num-1):
            a,b=pts[j][i:i+2]
            c,d=pts[j+1][i:i+2]
            tri=((a,c,b),(c,d,b)) if (i+j)%2 else ((a,c,d),(a,d,b))
            for v in tri:
                mid=(v[0]+v[1]+v[2])/3
                der=unit((v[1]-v[0]).cross(v[2]-v[0]))
                if der.y>0: der=-der
                l=clamp(-.766*der.x+.35*der.z-.23*der.y)
                lit=smooth(.06,.86,l)
                angular=(mid.z-2.45)/(mid-skyO).length
                along=atan2(mid.x,mid.y+11)
                warm=exp(-((along-SUN_A)/.3)**2)
                base=colour((.024,.079,.134),(.235,.264,.252),lit)
                snow=smooth(-.002,.02,angular+.071*(noise(i*.39,j*.78)-.5)
                     +der.z*.041-(.045,.041,.025)[k])
                base=colour(base,colour((.278,.436,.566),(1.404,.944,.57),lit),snow*.945)
                haze=colour((.552,.71,.767),(1.21,.647,.39),warm)
                veil=(.67,.45,.21)[k]+.29*(1-smooth(-.13,.053,angular))
                base=colour(base,haze,clamp(veil))
                g.face([g.point(p,base) for p in v],distant,False)
    g.finish(('Cirque  |  far snows','Cirque  |  icefall','Cirque  |  blue shale')[k],distance)

# Banks of cloud pool in the valleys, with actual rolling topography.
# They move only a few centimetres during the shot.
for k,r in enumerate((76,43,23)):
    g=Mesh()
    prev=None
    for j in range(30):
        v=j/29
        row=[]
        for i in range(182):
            a=mix(-1.12,1.12,i/181)
            n=fbm(a*13+41*k,v*5)
            h=(-.012,-.055,-.124)[k]+.082*(n-.52)-.226*(v**2)-.047*cos(a*6+k)
            h+=.009*noise(a*113,v*10)
            warm=exp(-((a-SUN_A)/.46)**2)
            co=colour((.179,.316,.433),(.885,.595,.383),warm*.81)
            co=colour(co,(1.27,.967,.719),smooth(.39,.91,n)*.61)
            co=mul(co,1-v*.45)
            row.append(g.point(skypt(a,h,r*(1-.35*v)),co))
        if prev: g.bridge(prev,row,fog,False,True,True)
        prev=row
    ob=g.finish('Inversion  |  cloud sea %02d'%k,distance)
    animated(ob,[1,180],[(0,0,0),(-.87-.36*k,0,.02)])
# Clouds that have not cleared the pass. A few broken, tapering ribbons.
g=Mesh()
for i in range(39):
    a=rng.uniform(-.8,.7)
    h=rng.uniform(.06,.239)
    r=rng.uniform(131,175)
    length=rng.uniform(.037,.235)
    width=rng.uniform(.001,.008)
    warm=exp(-((a-SUN_A)/.36)**2)
    if abs(a-SUN_A)<.14 and abs(h-SUN_H)<.042: continue
    co=colour((.357,.487,.556),(1.82,.85,.321),warm)
    prev=None
    for j in range(20):
        t=j/19
        aa=a+length*(t-.5)
        hh=h+.006*t+.002*(noise(j*.45,i)-.5)
        s=width*sin(pi*t)**.57
        row=[g.point(skypt(aa,hh+s*x,r),mul(co,y)) for x,y in
              ((-1,1.15),(-.52,.97),(1,.74))]
        if prev: g.bridge(prev,row,distant,False)
        prev=row
g.finish('Scud  |  threads of light',distance)

def lamp(name,kind,loc,aim,col,power,size,shadows=False):
    data=bpy.data.lights.new(name,kind)
    ob=link(bpy.data.objects.new(name,data),stage)
    ob.location=loc
    ob.rotation_euler=(V(aim)-V(loc)).to_track_quat('-Z','Y').to_euler()
    data.color=col
    data.energy=power
    data.use_shadow=shadows
    if kind=='AREA':
        data.shape='DISK'
        data.size=size
    if kind=='SUN': data.angle=rad(size)
    option(data,'use_shadow_jitter',False)
    option(data,'shadow_filter_radius',1.15)
    option(data,'shadow_maximum_resolution',.009)
    return ob
lamp('Amber breach  |  key','SUN',(-4.8,8,6.55),(0,0,0),(1,.578,.265),3.25,3.1,True)
lamp('Bounced cloud  |  portrait','AREA',(-3.8,-4.6,6.4),(0,0,2.1),(1,.789,.587),776,4.5,True)
lamp('North sky  |  fill','AREA',(4.1,-2.4,4.3),(0,0,2.1),(.354,.633,1),593,4)
lamp('Rain edge  |  cool','AREA',(3.5,3.1,5.7),(0,0,2.4),(.35,.74,1),956,3.6)
lamp('Crest edge  |  gold','AREA',(-3.4,2.1,4.7),(0,0,2.4),(1,.344,.103),805,2.87)

# Rare wind-borne drops, in moving depth layers. Each layer has just
# one object. A dark gap is left over the face in the near field.
for k in range(5):
    g=Mesh()
    for i in range(71):
        p=V((rng.uniform(-10,12),rng.uniform(1.7,7.8),rng.uniform(-.25,11)))
        v=V((-.031,0,-.096))*rng.uniform(.27,1.19)
        d=rng.uniform(.002,.006)
        co=colour((.40,.64,.72),(1.44,.88,.354),rng.random())
        g.face([g.point(p,mul(co,.5)),g.point(p+v*.65+X*d,co),
           g.point(p+v,co),g.point(p+v*.65-X*d,co)],frost,False)
    for i in range(21):
        p=V((rng.uniform(-7,8),rng.uniform(.97,5.3),rng.uniform(.2,9)))
        r=rng.uniform(.005,.016)
        oval(g,p,(r,r,r),(.95,.71,.34),bright,n=5,l=3)
    ob=g.finish('Wind  |  last drops %02d'%k,air)
    animated(ob,[1,180],[(0,0,0),(-3.9-.47*k,0,-6.9-.94*k)])

# Ballistic spray. Each cohort contains many drops with similar
# vertical speed but individual radial velocities. Scaling in XY and
# translating in Z is exactly a family of parabolic trajectories.
for k,(take,t0) in enumerate(((1,54),(-1,56),(1,128),(-1,131))):
    pos=skeleton(t0)['Foot'+('.L' if take==1 else '.R')].p.copy()
    pos.z=.018
    for batch in range(3):
        g=Mesh()
        vz=(1.1,1.71,2.37)[batch]*(1 if k<2 else .91)
        for i in range(20):
            a=rng.uniform(0,TAU)
            size=rng.uniform(.008,.023)
            x=rng.uniform(.65,2.28)
            p=polar(x,a,rng.uniform(.002,.047))
            oval(g,p,(size*2.65,size*2.65,size),(.51,.706,.773) if i%4 else wheat,
                 frost if i%4 else bright,n=6,l=4)
        ob=g.finish('Spray  |  step %d  arc %d'%(k,batch),air)
        times=list(range(t0-1,t0+int(2*vz*FPS/9.81)+3))
        poskeys=[]
        scales=[]
        for f in times:
            t=(f-t0)/FPS
            z=vz*t-4.905*t*t
            poskeys.append(tuple(pos+Z*z))
            r=.049+t
            scales.append((r,r,1) if z>=0 else (.0001,.0001,.0001))
        animated(ob,times,poskeys,scales)
    for j in range(2):
        g=Mesh()
        for a in range(12):
            if (a+j)%4==0: continue
            pts=[polar(1.,(a+i*.095)*TAU/12,0) for i in range(10)]
            pipe(g,pts,[.002,.005,.007,.009,.01,.01,.008,.005,.003,.001],
                (.672,.74,.651),frost,n=5)
        ob=g.finish('Ripple  |  %d.%d'%(k,j),air)
        ob.location=(pos.x,pos.y,.006)
        start=t0+2*j
        animated(ob,[start-1,start,start+5,start+10,start+16],
              scale=[(.0001,)*3,(.11,.11,.15),(.42,.42,.34),(.66,.66,.19),(.81,.81,.003)],
              pos=[(pos.x,pos.y,z) for z in (-.03,.003,.005,.003,-.055)])

# Diagnostics run in Blender when the file is built. Compare real
# dependency-graph vertices against a separate linear skinning sum.
def inspect_skin():
    assigned=set()
    count=0
    shared=0
    worst=0.
    for ob in bound:
        groups=[grp.name for grp in ob.vertex_groups]
        for v in ob.data.vertices:
            total=sum(elem.weight for elem in v.groups)
            if not v.groups or abs(total-1.)>.0002:
                raise ValueError('Bad weights on %s, vertex %d'%(ob.name,v.index))
            assigned.update(groups[elem.group] for elem in v.groups if elem.weight>0)
            count+=1
            shared+=len(v.groups)>1
        if not any(m.type=='ARMATURE' and m.object==rig for m in ob.modifiers):
            raise ValueError('Detached garment: '+ob.name)
    missing=sorted(set(rest)-assigned)
    if missing or shared<200:
        raise ValueError('Incomplete binding: '+str(missing))
    print('[SAYRA] %d bones, %d weighted vertices, %d blended.'%(len(ad.bones),count,shared))
    last={}
    travel=0.
    max_slip=0.
    max_z=0.
    min_air=100.
    for f in (1,22,42,54,79,100,128,132,139,162,180):
        sc.frame_set(f)
        deps=bpy.context.evaluated_depsgraph_get()
        r=rig.evaluated_get(deps)
        ev={o.name:o.evaluated_get(deps) for o in bound}
        transforms={b.name:b.matrix@rigmat[b.name].inverted() for b in r.pose.bones}
        deviation=0
        for ob,i in witnesses:
            a=ob.data.vertices[i]
            check=V((0,0,0))
            for e in a.groups:
                check+=(transforms[ob.vertex_groups[e.group].name]@a.co)*e.weight
            actual=ev[ob.name].data.vertices[i].co
            deviation=max(deviation,(actual-check).length)
            travel=max(travel,(actual-a.co).length)
        worst=max(worst,deviation)
        report=[]
        for s,S in SIDES:
            plant=f<=(54 if s==1 else 56) or f>=(128 if s==1 else 131)
            obj=ev[feet_mesh.name]
            P=obj.matrix_world@obj.data.vertices[soles[S]].co
            report.append('%s %.4f %s'%(S,P.z,'LOCK' if plant else 'AIR'))
            if plant:
                key=(S,f>=128)
                if key in last:
                    max_slip=max(max_slip,(P-last[key]).xy.length)
                else: last[key]=P.copy()
                max_z=max(max_z,abs(P.z-.001))
            if f in (79,100): min_air=min(min_air,P.z)
        print('[SAYRA] f%03d   %s   skin error %.7f'%(f,' / '.join(report),deviation))
    if max_slip>.002 or max_z>.003 or min_air<.55 or worst>.002 or travel<.4:
        raise ValueError('Pose test: slip %.5f, sole %.5f, clearance %.5f, skin %.5f, travel %.5f'%
                         (max_slip,max_z,min_air,worst,travel))
    rig['Skin check']='%d vertices. %d blended. Max error %.6f m.'%(count,shared,worst)
    rig['Foot check']='Max drift %.6f m. Max height error %.6f m. Flight clearance %.3f m.'%(max_slip,max_z,min_air)
    sc.frame_set(1)
inspect_skin()

# Six-second original stereo score, no imported samples. Time in the
# synthesis domain is measured from the leading edge of frame one.
def make_sound(path):
    sr=48000
    length=6*sr
    randoms=np.random.default_rng(48112)
    out=np.zeros((length,2),dtype=np.float64)
    clock=np.arange(length)/sr
    def put(sound,sec,pan=0):
        j=int(round(sec*sr))
        i=max(0,-j)
        j=max(0,j)
        n=min(length-j,len(sound)-i)
        if n<=0: return
        phi=(1+clamp(pan,-1,1))*pi/4
        out[j:j+n,0]+=sound[i:i+n]*cos(phi)
        out[j:j+n,1]+=sound[i:i+n]*sin(phi)
    def at(f): return (f-1)/FPS
    def noise_band(n,lo,hi):
        # Smooth spectral skirts keep short accents free of periodic beats.
        f=np.fft.rfftfreq(n,1/sr)
        spectrum=np.fft.rfft(randoms.standard_normal(n))
        band=np.exp(-(f/hi)**2)*(1.-np.exp(-(f/lo)**2))
        s=np.fft.irfft(spectrum*band,n=n)
        return s/max(.00001,np.std(s))
    def timeof(d): return np.arange(int(sr*d))/sr
    def env(t,a,d): return (1-np.exp(-t/a))*np.exp(-t/d)
    def bell(f,pitch,amp,pan,life=1.6):
        t=timeof(life)
        sig=np.zeros_like(t)
        for k,(ratio,level,dec) in enumerate(((.501,.14,.57),(1,.9,.48),(1.008,.32,.39),
                         (1.499,.31,.39),(2.016,.24,.31),(2.642,.27,.26),
                         (3.91,.14,.13),(5.24,.06,.084))):
            sig+=level*env(t,.002,life*dec)*np.sin(TAU*pitch*ratio*t+.19*k)
        sig*=amp*np.minimum(1,(life-t)*13)
        put(sig,at(f),pan)
        put(.2*sig,at(f)+.146,-pan)
    def impact(f,power,pan):
        t=timeof(.96)
        base=np.sin(TAU*(44*t+2.09*(1-np.exp(-t/.023))))
        base+=.29*np.sin(TAU*81*t)
        thud=base*env(t,.002,.167)*.66
        thud+=noise_band(len(t),45,259)*.24*env(t,.001,.089)
        thud+=noise_band(len(t),1100,5700)*.113*env(t,.0003,.037)
        put(power*thud,at(f),pan)
        put(.25*power*thud,at(f)+.084,-pan)
    def rush(f,amp,duration,dark=1):
        # The low pressure wave leads the rattle of the individual vanes.
        t=timeof(duration)
        u=t/duration
        for side in (-.72,.72):
            swell=np.sin(pi*u)**2.18
            beat=amp*swell*(.336*noise_band(len(t),33,177*dark)+
                              .18*noise_band(len(t),190,931*dark))
            beat+=amp*.062*noise_band(len(t),1400,6450)*swell*(.75+.25*np.sin(67*t))
            beat+=amp*.24*np.sin(TAU*(105*t-33*t*u))*swell**2
            put(beat,at(f)-duration*.51+side*.018,side)
            for i in range(9):
                t1=timeof(.113)
                flick=noise_band(len(t1),780+i*110,3600+i*186)*env(t1,.005,.025)
                put(flick*amp*.097,at(f)+duration*(i/33-.068),side*(.46+i*.055))
    def drop_note(sec,pan,pitch,amp):
        t=timeof(.082)
        sig=np.sin(TAU*pitch*(t+.004*(1-np.exp(-56*t))))*env(t,.0006,.012)
        sig+=.49*noise_band(len(t),1960,8420)*env(t,.00017,.006)
        put(sig*amp,sec,pan)
    for side in (-.94,.94):
        wind=noise_band(length,69,391)
        gusts=.47+.18*np.cos(2.65*clock+side)+.24*np.sin(1.55*clock-.8)
        wind=.057*wind*gusts+.008*noise_band(length,1250,7290)
        wind+=.017*noise_band(length,380,914)*(.71+.25*np.sin(4.3*clock+side))
        put(wind,0,side)
        for i in range(34):
            drop_note(randoms.uniform(.01,5.86),side*randoms.uniform(.27,1),
                 randoms.uniform(1220,4460),randoms.uniform(.012,.054))
    # A slowly opening fifth resonates with the copper plates on the tower.
    for k,(freq,start,gain) in enumerate(((73.416,0,.068),(110,.19,.05),(146.83,.86,.038),
                                  (220,1.64,.024),(293.66,2.04,.023),(349.23,2.65,.015),
                                  (440,4.48,.013))):
        t=timeof(6-start)
        body=np.zeros_like(t)
        for harmonic in (1,2,3,5):
            body+=np.sin(TAU*freq*harmonic*t+.11*np.sin(6.7*t+k)+.53*k)/(harmonic**1.68)
        body+=.28*np.sin(TAU*freq*1.0061*t)
        swell=.59+.34*np.sin(1.72*(t+start)-2.7)+.25*np.sin(2.7*(t+start)+.5)
        put(body*gain*swell*(1-np.exp(-t/.36)),start,.33*(-1)**k)
    roll=noise_band(length,26,98)
    put(roll*.067*(.37*np.exp(-clock/.69)+np.exp(-((clock-2.08)/.52)**2)
        +.82*np.exp(-((clock-4.39)/.35)**2)),0)
    bell(9,879.4,.055,-.32,1.39)
    rush(34,.101,.57,1.38)
    rush(50,.195,.58,.91)
    impact(54,.31,.08)
    bell(56,587.33,.141,.15,1.92)
    rush(68,.39,.7,.91)
    rush(88,.148,.61,1.37)
    bell(93,880,.072,-.21,1.8)
    rush(107,.305,.77,1.03)
    rush(124,.186,.49,1.29)
    impact(128,.56,.22)
    impact(131,.291,-.26)
    rush(137,.116,.46,.75)
    bell(139,440,.111,-.29,1.42)
    rush(158,.133,.79,1.46)
    rush(169,.081,.37,1.7)
    bell(165,1174.66,.065,.28,.71)
    for f,pan in ((54,.2),(56,-.2),(128,.32),(131,-.32)):
        for i in range(18):
            drop_note(at(f)+randoms.exponential(.094),pan+randoms.uniform(-.24,.24),
                      randoms.uniform(780,4400),randoms.uniform(.014,.054))
    # Sparse canyon reflections: independent cross delays, no feedback.
    dry=out.copy()
    for delay,gain in ((.091,.093),(.171,.074),(.264,.043),(.371,.031),(.529,.02)):
        n=int(sr*delay)
        out[n:]+=dry[:-n,::-1]*gain
    out-=np.mean(out,axis=0,keepdims=True)
    out*=np.minimum(clock/.022,1)[:,None]*np.clip((6-clock)/.19,0,1)[:,None]
    out=np.tanh(1.84*out)
    out*=.922/max(.0001,np.max(np.abs(out)))
    samples=np.rint(out*32767).astype('<i2')
    with wave.open(path,'wb') as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(sr)
        wav.writeframes(samples.tobytes(order='C'))
    with wave.open(path,'rb') as wav:
        if (wav.getnframes(),wav.getframerate(),wav.getnchannels(),wav.getsampwidth())!=(288000,48000,2,2):
            raise ValueError('WAV length or format')

wavfile=os.path.join(HERE,'sound.wav')
make_sound(wavfile)
# Preserve stereo on the timeline. Leave the camera as the image source.
try:
    editor=sc.sequence_editor_create()
    strip=editor.strips.new_sound('SAYRA  |  The bell after rain',wavfile,1,1)
    snd=strip.sound
    sc.render.use_sequencer=False
except (RuntimeError,AttributeError,TypeError) as err:
    print('[SAYRA] Sound strip unavailable:',err)
    snd=bpy.data.sounds.load(wavfile,check_existing=True)
snd.use_fake_user=True
try:
    snd.pack()
except (AttributeError,RuntimeError,TypeError) as err:
    print('[SAYRA] Trying packed project resources:',err)
if not getattr(snd,'packed_file',None):
    try: bpy.ops.file.pack_all()
    except RuntimeError as err: print('[SAYRA] WAV remains beside the project:',err)
if not getattr(snd,'packed_file',None): snd.filepath='//sound.wav'
sc['Rig']=RIG
sc['Action']=ACTION
sc['Sound']='sound.wav | 48 kHz, stereo, 16-bit PCM | frame 1'
sc['Sound packed']=bool(getattr(snd,'packed_file',None))
sc.frame_set(1)
sc.camera=cam
# Only the viewport shows the armature. Native camera and in-front
# armature display make the saved shot convenient to inspect in Pose Mode.
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True)
bpy.context.view_layer.objects.active=rig
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.region_3d.view_perspective='CAMERA'
            space.overlay.show_extras=False
            space.overlay.show_floor=False
            space.overlay.show_relationship_lines=False
            option(space.overlay,'show_bones',True)
            option(space.shading,'color_type','VERTEX')
            option(space.shading,'light','STUDIO')
print('[SAYRA] Rig:',RIG,'  Action:',ACTION,'  Packed:',sc['Sound packed'])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'film.blend'))
