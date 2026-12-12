"""Wingtip water, Act I. Bake in the active Canopy scene with wingmist.build().

The launch surface is the posed primary feather mesh. All movement after the
bake belongs to one mesh with ordinary absolute shape keys. No frame handler,
external cache, compositing pass or effects on the character are required.
"""
import numpy as np
from stage import b, key, obj, matte, fly, tm

FPS = 24
SIDES = ('L','R')
N = 7
# axial distance in head radii, distance down the tail, radius, reflected light
PROFILE = ((1.24,0,.36,.91),(.83,0,.80,1.),(.16,0,1.,.86),
           (-.60,.022,.88,.79),(-1.22,.105,.59,.71),(-1.65,.32,.41,.57),
           (-1.83,.62,.28,.42),(-1.98,.88,.132,.31))
NV = len(PROFILE)*N+2


def _anchors(sc):
    """Sample the actual skinned remiges at half-frame intervals across the beats."""
    # Reference x,y positions identify the five long, splayed primary tips in rest space.
    ends = ((.739,.108),(.776,.043),(.768,-.026),(.731,-.086),(.670,-.133))
    wings = [next(o for o in sc.objects if o.name.startswith('RV.11 • remiges.'+side))
             for side in SIDES]
    anchors = []
    for sign, ob in zip((-1,1),wings):
        xyz = np.empty((len(ob.data.vertices),3),dtype='f')
        ob.data.vertices.foreach_get('co',xyz.ravel())
        dst = np.array(ends)*[sign,1]
        distance = np.linalg.norm(xyz[None,:,:2]-dst[:,None,:],axis=-1)
        ids = distance.argmin(axis=1)
        if distance.min(axis=1).max() > .002:
            raise ValueError('Corvus primary tips not found')
        anchors.append(ids.tolist())
    before = sc.frame_current, sc.frame_subframe, sc.camera
    times = np.arange(1.,36.,.5)
    points = np.empty((len(times),2,len(ends),3))
    root = np.empty((len(times),3))
    try:
        for i, k in enumerate(times):
            sc.frame_set(int(k),subframe=float(k%1))
            graph = b.context.evaluated_depsgraph_get()
            for j, ob in enumerate(wings):
                posed = ob.evaluated_get(graph)
                world = posed.matrix_world
                points[i,j] = [tuple(world @ posed.data.vertices[ix].co) for ix in anchors[j]]
                if j == 0:
                    root[i] = tuple(world.translation)
                    if k%1 == 0 and (world.translation-fly(tm(k))[0]).length > .01:
                        raise ValueError('Expected the Act I Corvus flight path')
    finally:
        sc.frame_set(before[0],subframe=before[1])
        sc.camera = before[2]
    return times, points, root


def _spray(samples):
    """Release clusters just before and through hand reversal, shedding less on the glide."""
    times, points, root = samples
    rng = np.random.default_rng(6734)
    u = rng.uniform
    drops = []
    v = np.gradient(points,.5/FPS,axis=0)
    path = np.gradient(root,.5/FPS,axis=0)
    for j, sign in enumerate((-1,1)):
        for up,counts in ((1,(16,18,13,6)),(-1,(10,10,7))):
            height = up*(points[:,j,1,2]-root[:,2])
            peaks = np.where((height[1:-1]>height[:-2]) & (height[1:-1]>=height[2:]))[0]+1
            if len(peaks)<len(counts):
                raise ValueError('Expected the opening wingbeats')
            for pulse, (peak,count) in enumerate(zip(peaks,counts)):
                accent = (1.,1.,.83,.66)[pulse]
                for n in range(count+int(rng.integers(-2,3))):
                    # Residual water follows the downstroke for a frame or two.
                    # Vary release order so there is no mirrored fan of drops.
                    follow = (n+j+pulse)%4==0
                    if follow:
                        born = times[peak]+u(.46,2.23)
                    else:
                        born = u(max(1.,times[peak]-1.87),times[peak]+.31)
                    feather = rng.choice(5,p=(.11,.32,.29,.18,.10))
                    i = int((born-1)*2)
                    t = (born-times[i])*2
                    def at(arr): return arr[i]*(1-t)+arr[i+1]*t
                    p = at(points[:,j,feather])
                    carrier = at(path)
                    # Tangential speed inherited from the feather, plus spanwise
                    # runoff in the slipstream. A small drop decelerates sooner.
                    size = rng.random()
                    r = (.00094 + .00155*size**1.42)*(.91+.09*accent)
                    vel = at(v[:,j,feather])-carrier
                    vel[0] = sign*max(0.,sign*vel[0])
                    vel *= u(.25,.58)
                    vel += carrier
                    vel += (sign*u(.46,1.98)*accent,u(-1.38,.18),u(-.57,.47))
                    drag = (8.2-5.1*size)*u(.9,1.12)
                    life = u(.16,.29)+.098*size
                    if up<0: life*=.8
                    # A fraction leave momentary filaments, the rest are beads.
                    jet = rng.random() < .19
                    length = u(.035,.073)*accent if jet else u(.0004,.0056)
                    glint = u(.46,1.03)*u(.67,1.41)*accent
                    curl = sign*up*u(.11,.21)
                    drops.append((p,vel,born,drag,life,r,length,curl,glint))
    return [np.array(x) for x in zip(*drops)]


def _unit(x):
    return x / np.maximum(1.e-12,np.linalg.norm(x,axis=-1,keepdims=True))


def _ramp(x):
    x=np.clip(x,0.,1.)
    return x*x*(3.-2.*x)


def _pose(drops,k):
    """Exact linear drag with gravity, then stretch and bend the fluid tail into the wake."""
    p,vel,born,drag,life,r,length,curl,_=drops
    age = np.clip((k-born)/FPS,0.,life)
    # A light crosswind accompanies the rain in weather.rain().
    settled = np.stack([np.full_like(drag,.38),np.full_like(drag,.09),-9.81/drag],axis=1)
    decay = np.exp(-age*drag)
    center = p+settled*age[:,None]+(vel-settled)*((1.-decay)/drag)[:,None]
    flow = settled+(vel-settled)*decay[:,None]
    axis = _unit(flow)
    side = _unit(np.cross(axis,[0.,0.,1.]))
    lift = np.cross(axis,side)
    # Surface tension pinches off the filament quickly after launch.
    fade = _ramp(age/.016)*_ramp((life-age)/(life*.52))
    radius = r*fade
    ext = length*fade*np.exp(-9.9*age)*_ramp(age/.022)
    xyz = np.empty((len(r),NV,3),dtype='f')
    xyz[:,0] = center + axis*(1.34*radius)[:,None]
    ang = np.arange(N)*2*np.pi/N
    ring = side[:,None,:]*np.cos(ang)[None,:,None]+lift[:,None,:]*np.sin(ang)[None,:,None]
    def station(a,t):
        return center+axis*(a*radius-ext*t)[:,None]+lift*(ext*curl*t*t)[:,None]
    for h,(a,t,w,_) in enumerate(PROFILE):
        xyz[:,h*N+1:(h+1)*N+1] = station(a,t)[:,None,:] + ring*(w*radius)[:,None,None]
    xyz[:,-1] = station(-2.05,1.)
    return xyz.reshape(-1,3)


def _mesh(drops,pts):
    faces=[]
    for i in range(N):
        j=(i+1)%N
        faces.append((0,1+i,1+j))
        for k in range(1,1+(len(PROFILE)-1)*N,N):
            faces.append((k+i,k+N+i,k+N+j,k+j))
        a=NV-1-N
        faces.append((NV-1,a+j,a+i))
    n=len(drops[0])
    data=b.data.meshes.new('Water | primaries')
    data.from_pydata(pts.tolist(),[],[tuple(x+idx*NV for x in f) for idx in range(n) for f in faces],shade_flat=False)
    data.update()
    mat=matte('Wing rain | cold sky',(.42,.59,.724),.83,.53,.128)
    tr=mat.node_tree
    bs=tr.nodes.get('Principled BSDF')
    bs.inputs['IOR'].default_value=1.333
    bs.inputs['Coat Weight'].default_value=.34
    a=tr.nodes.new('ShaderNodeAttribute')
    a.attribute_name='reflection'
    a.location=(-640,-120)
    gain=tr.nodes.new('ShaderNodeMath')
    gain.name='Sky return'
    gain.operation='MULTIPLY'
    gain.location=(-390,-100)
    gain.inputs[1].default_value=.93
    tr.links.new(a.outputs['Fac'],gain.inputs[0])
    tr.links.new(gain.outputs[0],bs.inputs['Emission Strength'])
    profile=[.98]+[row[3] for row in PROFILE for _ in range(N)]+[.25]
    values=(drops[-1][:,None]*np.array(profile)[None,:]).astype('f')
    data.attributes.new('reflection','FLOAT','POINT').data.foreach_set('value',values.ravel())
    data.materials.append(mat)
    return obj('Runoff • first three wingbeats',data)


def build():
    """Bake into the active scene. Leave its original frame and camera unchanged."""
    sc=b.context.scene
    prev=next((o for o in sc.objects if o.get('wingmist_bake')),None)
    if prev is not None:
        return prev
    drops=_spray(_anchors(sc))
    end=int(np.ceil(np.max(drops[2]+FPS*drops[4])))
    if end > 66:
        raise ValueError("Wing spray crossed the first camera cut")
    ob=_mesh(drops,_pose(drops,1))
    ob['wingmist_bake']=True
    ob['launches']=len(drops[2])
    ob['dry_frame']=end
    for k in range(1,end+1):
        sk=ob.shape_key_add(name='Water %02d'%k,from_mix=False)
        if k==1:
            keys=ob.data.shape_keys
            keys.use_relative=False
        else:
            sk.data.foreach_set('co',_pose(drops,k).ravel())
        sk.interpolation='KEY_LINEAR'
        if k in (1,end):
            key(keys,'eval_time',k,sk.frame)
    for layer in keys.animation_data.action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    for pt in fc.keyframe_points: pt.interpolation='LINEAR'
                    fc.update()
    for k,hidden in ((0,True),(1,False),(end,False),(end+1,True)):
        key(ob,'hide_render',k,hidden)
        key(ob,'hide_viewport',k,hidden)
    sc.frame_set(sc.frame_current,subframe=sc.frame_subframe)
    print('WINGMIST',len(drops[2]),'drops |',end,'poses |',len(ob.data.vertices),'vertices |',
          len(ob.data.polygons),'faces',flush=True)
    return ob
