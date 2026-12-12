"""Beyond the Render - swallows in the distant wave.

Import flock(worlds) in place of the distant crowd in murmuration.build().
This module neither replaces the rigged fauna nor touches the hero raven.
For each bird the original simulation is sampled into a sculpted 40-point
body, a pair of articulated, twisting swept wings and two tail streamers.
The result is an ordinary mesh with linear, relative Blender shape keys.
"""
import numpy as np
from stage import b, obj, matte, key, tm, tau, camera

N = 40
FIRST = 1201
LAST = 1440


def _unit(v):
    return v / np.maximum(1e-8, np.linalg.norm(v, axis=-1, keepdims=True))


def _topology():
    fs=[]
    def tri(i, j, k, mirror=False):
        fs.append((i, k, j) if mirror else (i, j, k))

    # Solid spindle, three asymmetric sections for breast, throat and crown.
    # Outer contour points in a ring run portward over the spine.
    for a in range(4):
        z=(a+1)%4
        tri(0, 1+a, 1+z)
        for h in (1,5):
            tri(h+a,h+a+4,h+z)
            tri(h+z,h+a+4,h+z+4)
        tri(9+a,13,9+z)

    # Two swept, cambered ribbons. The distal chords taper and twist.
    for origin, flipped in ((14,False),(25,True)):
        for row in range(4):
            j=origin+2*row
            tri(j,j+1,j+2,flipped)
            tri(j+1,j+3,j+2,flipped)
        tri(origin+8,origin+9,origin+10,flipped)

    # The notch lands on the final body point, well ahead of both streamers.
    for base,shoulder,flip in ((36,1,False),(38,3,True)):
        tri(shoulder,0,base,flip)
        tri(0,base+1,base,flip)
    return np.asarray(fs,dtype=np.int32)


def _solve(worlds):
    """Keep the same RNG draws and order of force integration as the approved flock."""
    from murmuration import CENTER, event
    rng=np.random.default_rng(3114)
    group=3
    p0=np.array([w[0][:] for w in worlds],dtype='f')[:,None,:]
    r=np.array([w[1] for w in worlds],dtype='f')[:,None,None]
    born=np.array([event(w[0]) for w in worlds],dtype='f')[:,None,None]
    phi=rng.random((len(worlds),1,1))*tau+np.arange(group)[None,:,None]*tau/group
    size=rng.uniform(.17,.44,(len(worlds),group,1))*(.74+r*.54)
    species=(rng.random(len(worlds)*group)>.53).astype('i')
    def norm(x):return np.maximum(.0001,np.sqrt(np.sum(x*x,axis=-1,keepdims=True)))
    def unit(x):return x/norm(x)
    def circle3(t):
        a=phi+3.07*(t-50)
        return p0+r*.48*np.concatenate([np.cos(a),np.sin(a)*.83,np.sin(a*2)*.25+.02],axis=2)
    k0=FIRST;pos=circle3(50);vel=(pos-circle3(50-1/24))*24
    samples=[(k0,pos.reshape(-1,3),vel.reshape(-1,3))]
    for k in range(k0+1,LAST+2):
        t=tm(k);dt=1/24
        radial=unit(pos-np.array(CENTER))
        delta=pos[:,:,None,:]-pos[:,None,:,:]
        repel=np.sum(delta/np.maximum(.14,norm(delta))**3,axis=2)
        u=pos.mean(axis=1,keepdims=True)-pos
        align=vel.mean(axis=1,keepdims=True)-vel
        curl=np.cross(radial,np.array([0,1.,0]))
        drift=np.concatenate([np.sin(phi+t),.5*np.cos(phi*2),.58+.76*np.cos(phi+t*1.1)],axis=2)
        desired=5.2*radial+3.04*curl+1.1*drift+np.array([0.,2.1,.7])
        acc=2.02*(desired-vel)+.81*align+.49*u+.22*repel
        newv=vel+np.minimum(28,norm(acc))*unit(acc)*dt
        attached=born>t
        prev=pos
        pos=np.where(attached,circle3(t),pos+newv*dt);vel=(pos-prev)/dt
        if (k-k0)%3==0:
            samples.append((k,pos.reshape(-1,3),vel.reshape(-1,3)))
    return samples,size.reshape(-1,1),phi.reshape(-1,1),species


def _optical_size(samples, size):
    """Keep the same world centres. Suppress near-camera crowd without a visibility pop.

    A smooth angular limit takes effect on larger birds before the existing lens
    exclusion. The neighbouring samples anticipate fast lens movement and cuts.
    """
    scale=[]
    for frame,p,_ in samples:
        _,cam,_,lens,*_=camera(tm(min(frame,LAST)))
        d=p-np.asarray(cam)
        distance=np.linalg.norm(d,axis=1,keepdims=True)
        # Soft limit of about five percent horizontal coverage even on-axis.
        soft=np.maximum(.0025,.054*36/(1.49*lens)*distance)
        limit=size/(1.+(size/soft)**5)**.2
        w=np.clip((distance-1.65)/6.25,0.,1.)
        scale.append(np.minimum(limit,size*w*w*(3.-2.*w)))
    scale=np.asarray(scale)
    before=np.concatenate([scale[:1],scale[:-1]])
    after=np.concatenate([scale[1:],scale[-1:]])
    return np.minimum(scale,.2*before+.6*scale+.2*after)


def _geometry(p, vel, t, phi, size):
    """Coordinates in lateral, longitudinal and dorsal axes. Nominal wingspan 1.48 × size."""
    forward=_unit(vel)
    lateral=np.cross(forward,np.array([0.,0.,1.]))
    vertical=np.linalg.norm(lateral,axis=1)<1e-6
    lateral[vertical]=(1.,0.,0.)
    lateral=_unit(lateral)
    normal=np.cross(lateral,forward)
    phase=2*phi+13.6*t
    bank=.142*np.sin(.47*phase+phi)
    lateral=lateral*np.cos(bank)+normal*np.sin(bank)
    normal=np.cross(lateral,forward)
    lateral*=size;normal*=size;forward*=size
    pts=np.empty((len(p),N,3),dtype='f')
    def at(i,x,y,z):
        pts[:,i,:]=p+x*lateral+y*forward+z*normal
    flick=.024*np.sin(phase-.95)
    at(0,0.,-.267,.014+flick)
    for j,y,rx,dorsal,ventral,root in ((1,.006,.067,.058,-.077,-.002),
                                         (5,.139,.044,.053,-.025,.016),
                                         (9,.195,.049,.082,-.015,.028)):
        at(j,rx,y,root)
        at(j+1,0.,y,dorsal)
        at(j+2,-rx,y,root)
        at(j+3,0.,y,ventral)
    at(13,0.,.264,.022)
    # Segment rotations, not vertical scaling. The wrist leads the primaries.
    # Span step, local pitch of spar, front and back edges, camber and washout.
    sweep=.5+.5*np.cos(phase-.18)
    span=0.
    altitude=.015
    for j,(length,offset,amplitude,lag,lead,trail,twist) in enumerate((
            (.029,.06,.58,.06,.082,-.108,.006),
            (.186,.105,.68,.16,.128,-.094,.026),
            (.194,.047,.76,.01,.144,-.052,.022),
            (.159,-.144,.76,-.24,.076,-.066,.014),
            (.098,-.254,.70,-.44,-.039,-.127,.007),
            (.074,-.44,.66,-.69,-.229,-.229,0.))):
        angle=offset+amplitude*np.sin(phase+lag)
        span=span+length*np.cos(angle)
        altitude=altitude+length*np.sin(angle)
        lag_y=(.012*j+.009)*sweep*(j/5.)
        pitch=twist*(.27+.67*np.cos(phase-.25))
        for base,sign in ((14,1),(25,-1)):
            at(base+2*j,sign*span,lead-lag_y,altitude+pitch)
            if j<5:
                at(base+2*j+1,sign*span,trail-lag_y,altitude-pitch-.011)
    flare=.124+.016*np.cos(phase-.66)
    for base,sign in ((36,1),(38,-1)):
        at(base,.074*sign,-.219,.012+flick)
        at(base+1,sign*flare,-.524,.04+2.1*flick+sign*.023*np.sin(bank))
    return pts.reshape(-1,3)


def _mesh(pts,species):
    """Write a single indexed mesh. Object count and animation channels stay constant."""
    faces=_topology()
    names=(('Pearl | flock',(.67,.85,1),.73),('Tide',(.145,.64,.74),.55))
    materials=[]
    # A continuous gradient across each wing catches the leading edges.
    for label,color,intensity in names:
        mat=matte(label,color,intensity,.24,.36)
        tr=mat.node_tree
        bs=tr.nodes.get('Principled BSDF')
        a=tr.nodes.new('ShaderNodeAttribute');a.attribute_name='plumage'
        a.location=(-750,120)
        tone=tr.nodes.new('ShaderNodeMixRGB');tone.blend_type='MULTIPLY';tone.location=(-503,120)
        tone.inputs[0].default_value=1.;tone.inputs[1].default_value=(*color,1.)
        tr.links.new(a.outputs['Fac'],tone.inputs[2])
        tr.links.new(tone.outputs[0],bs.inputs['Base Color'])
        tr.links.new(tone.outputs[0],bs.inputs['Emission Color'])
        materials.append(mat)
    name='Migration • %d bodies'%len(species)
    me=b.data.meshes.new(name)
    for mat in materials:me.materials.append(mat)
    fc=(faces[None,:,:]+N*np.arange(len(species),dtype=np.int32)[:,None,None]).reshape(-1,3)
    indices=np.repeat(species,len(faces))
    me.vertices.add(len(pts))
    me.vertices.foreach_set('co',pts.ravel())
    me.loops.add(fc.size)
    me.loops.foreach_set('vertex_index',fc.ravel())
    me.polygons.add(len(fc))
    me.polygons.foreach_set('loop_start',np.arange(0,fc.size,3,dtype=np.int32))
    me.polygons.foreach_set('use_smooth',np.ones(len(fc),dtype=np.bool_))
    me.polygons.foreach_set('material_index',indices)
    me.update(calc_edges=True)
    stem=[.83,.95,.61, .95,1.37,.78,.72,.78,1.31,.72,.63,.72,1.16,.43]
    mantle=[.95,.79, 1.18,.61, 1.27,.62, 1.21,.65, 1.16,.78, 1.31]
    feathering=me.attributes.new('plumage','FLOAT','POINT')
    values=np.asarray(stem+mantle*2+[.76,1.24,.76,1.24],dtype='f')
    feathering.data.foreach_set('value',np.tile(values,len(species)))
    return obj(name,me)


def flock(worlds):
    """Emit only the remote traveling birds. No frame handlers or post-build dependencies."""
    samples,sz,phi,sp=_solve(worlds)
    dims=_optical_size(samples,sz)
    for j,(k,p,v) in enumerate(samples):
        pts=_geometry(p,v,tm(k),phi,dims[j])
        if not j:
            o=_mesh(pts,sp)
            o.shape_key_add(name='Bound',from_mix=False)
        else:
            sk=o.shape_key_add(name='Pulse %04d'%k,from_mix=False)
            sk.data.foreach_set('co',pts.ravel())
            for kk,x in ((k-3,0.),(k,1.),(k+3,0.)):
                key(sk,'value',kk,x)
    keys=o.data.shape_keys
    for layer in keys.animation_data.action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    for pt in fc.keyframe_points:pt.interpolation='LINEAR'
                    fc.update()
    print('MIGRATION',len(sp),'swallows | 24 Hz, 80 linear poses |',len(o.data.vertices),'verts,',len(o.data.polygons),'triangles',flush=True)
    return o
