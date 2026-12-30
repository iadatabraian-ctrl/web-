import bpy,bmesh,math,sys,random
from mathutils import Vector,Matrix
def limpiar(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,tipo,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=t.nodes.new("ShaderNodeOutputMaterial")
    if tipo=="metal":
        b=t.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Base Color"].default_value=(*k["c"],1); b.inputs["Metallic"].default_value=1; b.inputs["Roughness"].default_value=k.get("r",.09); b.inputs["Emission Color"].default_value=(1,.55,.16,1); b.inputs["Emission Strength"].default_value=k.get("l",0); t.links.new(b.outputs[0],o.inputs[0])
    if tipo=="gema": # tres vidrios con índice apenas distinto: el arcoíris del corte
        s=None
        for c,i in (((1,0,0),2.414),((0,1,0),2.42),((0,0,1),2.428)):
            g=t.nodes.new("ShaderNodeBsdfGlass"); g.inputs["Color"].default_value=(*c,1); g.inputs["Roughness"].default_value=0; g.inputs["IOR"].default_value=i
            if s: a=t.nodes.new("ShaderNodeAddShader"); t.links.new(s.outputs[0],a.inputs[0]); t.links.new(g.outputs[0],a.inputs[1]); s=a
            else: s=g
        t.links.new(s.outputs[0],o.inputs[0])
    if tipo=="chispa":
        q=t.nodes.new("ShaderNodeTexCoord"); v=t.nodes.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value=4.6; t.links.new(q.outputs["Reflection"],v.inputs["Vector"]); r=t.nodes.new("ShaderNodeValToRGB"); e=r.color_ramp.elements; e[0].position=.22; e[0].color=(1,1,1,1); e[1].position=.78; e[1].color=(.05,.08,.16,1); m2=e.new(.46); m2.color=(.42,.50,.66,1); t.links.new(v.outputs["Distance"],r.inputs[0])
        em=t.nodes.new("ShaderNodeEmission"); em.inputs[1].default_value=2.1; t.links.new(r.outputs[0],em.inputs[0]); g=t.nodes.new("ShaderNodeBsdfGlossy"); g.inputs["Color"].default_value=(.55,.57,.6,1); g.inputs["Roughness"].default_value=.02; a=t.nodes.new("ShaderNodeAddShader"); t.links.new(em.outputs[0],a.inputs[0]); t.links.new(g.outputs[0],a.inputs[1]); t.links.new(a.outputs[0],o.inputs[0])
    if tipo=="agua": # a través de la piedra se ve clara, como la mesa blanca de un estudio
        b=t.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Base Color"].default_value=(.004,.012,.04,1); b.inputs["Roughness"].default_value=.03; b.inputs["IOR"].default_value=1.33; b.inputs["Specular IOR Level"].default_value=.9
        e=t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value=(.62,.74,1,1); e.inputs[1].default_value=1; v=t.nodes.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value=1.3; q=t.nodes.new("ShaderNodeTexCoord"); t.links.new(q.outputs["Object"],v.inputs["Vector"]); r=t.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[0].color=(1,1,1,1); r.color_ramp.elements[1].position=.75; r.color_ramp.elements[1].color=(.07,.11,.2,1); t.links.new(v.outputs["Distance"],r.inputs[0]); t.links.new(r.outputs[0],e.inputs[0])
        l=t.nodes.new("ShaderNodeLightPath"); x=t.nodes.new("ShaderNodeMixShader"); t.links.new(l.outputs["Is Transmission Ray"],x.inputs[0]); t.links.new(b.outputs[0],x.inputs[1]); t.links.new(e.outputs[0],x.inputs[2]); t.links.new(x.outputs[0],o.inputs[0])
    return m
def anillos(n,rs,m,liso=False,tapa=True):
    """Malla por capas: cada capa es una lista de puntos."""
    b=bmesh.new(); V=[[b.verts.new(p) for p in r] for r in rs]; q=len(rs[0])
    for a,c in zip(V,V[1:]):
        for i in range(q): b.faces.new((a[i],a[(i+1)%q],c[(i+1)%q],c[i]))
    if tapa: b.faces.new(V[0]); b.faces.new(V[-1])
    bmesh.ops.recalc_face_normals(b,faces=b.faces); me=bpy.data.meshes.new(n); b.to_mesh(me); me.materials.append(m); ob=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(ob)
    if liso: 
        for f in me.polygons: f.use_smooth=True
    return ob
def oct_(w,h,c,z): # rectángulo de esquinas cortadas; mira hacia -Y
    p=[(-w+c,-h),(w-c,-h),(w,-h+c),(w,h-c),(w-c,h),(-w+c,h),(-w,h-c),(-w,-h+c)]; return [(x,z,y) for x,y in p]
def redondo(n,r,m,seg=16):
    """Brillante redondo con facetas de verdad."""
    b=bmesh.new(); an=lambda k,s,f=0:[b.verts.new((math.cos((i+f)*2*math.pi/s)*r*k[0],-r*k[1],math.sin((i+f)*2*math.pi/s)*r*k[0])) for i in range(s)]
    t=an((.56,.33),8); e=an((.80,.18),8,.5); g=an((1,0),16); p=b.verts.new((0,r*.86,0)); b.faces.new(t)
    for i in range(8):
        b.faces.new((t[i],t[(i+1)%8],e[i])); b.faces.new((e[i],t[(i+1)%8],g[(2*i+2)%16],e[(i+1)%8])) if 0 else b.faces.new((e[i],t[(i+1)%8],e[(i+1)%8]))
        b.faces.new((e[i],g[2*i+1],g[(2*i+2)%16])); b.faces.new((e[i],g[2*i],g[2*i+1])); b.faces.new((e[i],g[(2*i+2)%16],e[(i+1)%8]))
    for i in range(16): b.faces.new((g[i],g[(i+1)%16],p))
    bmesh.ops.recalc_face_normals(b,faces=b.faces); me=bpy.data.meshes.new(n); b.to_mesh(me); me.materials.append(m); return me
def bola(p,r,m,padre,esc=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=r,location=p); o=bpy.context.object; o.scale=esc; o.data.materials.append(m); bpy.ops.object.shade_smooth(); o.parent=padre; return o
def dije(P,G):
    base=bpy.data.objects.new("dije",None); bpy.context.collection.objects.link(base); hijos=[]
    W,H,C=.62,.78,.16; W0,H0=W,H
    # piedra central: corona escalonada y pabellón cruzado
    rad=lambda a,b,c,z,q: [((x*math.cos(q)-0*w),z,w) for x,_,w in oct_(W*a,H*b,c,z)]
    gema=anillos("piedra",[oct_(W*.62,H*.68,.11,-.21),oct_(W*.82,H*.86,.14,-.135),oct_(W,H,C,-.015),oct_(W,H,C,.015),oct_(W*.80,H*.84,.20,.15),oct_(W*.52,H*.60,.16,.31),oct_(W*.22,H*.34,.07,.44),oct_(W*.02,H*.12,.005,.52)],G)
    bm=bmesh.new(); bm.from_mesh(gema.data); caras=[f for f in bm.faces if len(f.verts)==4 and f.calc_center_median().y>.03]; bmesh.ops.poke(bm,faces=caras,offset=.012); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(gema.data); bm.free(); hijos.append(gema)
    # marco
    def perfil(d,z): return oct_(W+d,H+d,C+d*.42,z)
    marco=anillos("marco",[perfil(.09,0),perfil(.09,-.075),perfil(.105,-.095),perfil(.335,-.095),perfil(.36,-.07),perfil(.36,.07),perfil(.335,.095),perfil(.105,.095),perfil(.09,.075),perfil(.09,0)],P,tapa=False); mo=marco.modifiers.new("b","BEVEL"); mo.width=.018; mo.segments=3; hijos.append(marco)
    # piedritas a lo largo del marco
    pts=[Vector(v) for v in oct_(W+.225,H+.225,C+.225*.42,-.102)]; L=[(pts[(i+1)%8]-pts[i]).length for i in range(8)]; tot=sum(L); N=26; me=redondo("chica",.112,CH)
    for k in range(N):
        d=(k+.5)*tot/N; i=0
        while d>L[i]: d-=L[i]; i+=1
        v=pts[i].lerp(pts[(i+1)%8],d/L[i]); o=bpy.data.objects.new("ch",me); o.location=v; gi=random.random()*3; o.rotation_euler=(0,gi,0); bpy.context.collection.objects.link(o); hijos.append(o); o=bpy.data.objects.new('ch',me); o.matrix_world=Matrix.Rotation(math.pi,4,'Z')@Matrix.Translation(v)@Matrix.Rotation(gi,4,'Y'); bpy.context.collection.objects.link(o); hijos.append(o)
        d=(k)*tot/N; i=0
        while d>L[i]: d-=L[i]; i+=1
        v=pts[i].lerp(pts[(i+1)%8],d/L[i]); n=Vector((v.x/abs(W),0,v.z/abs(H))).normalized()
        for s in (-.075,.075): [bola(Vector((k*(v+n*s).x,k*-.12,(v+n*s).z)),.026,P,base) for k in (1,-1)]
    for sx in(-1,1):
        for sz in(-1,1): bola((sx*(W-.045),0,sz*(H-.045)),.078,P,base,(1,1.9,1)); 
    # argolla y pasador
    bpy.ops.mesh.primitive_torus_add(major_radius=.17,minor_radius=.042,major_segments=64,minor_segments=20,location=(0,0,H+.36+.13),rotation=(math.pi/2,0,0)); a=bpy.context.object; a.data.materials.append(P); bpy.ops.object.shade_smooth(); hijos.append(a)
    rs=[]; q=28
    for j in range(23):
        u=j/22; an=-.5+u*(2*math.pi+0.0)*.0; z=H+.44+u*.78; w=.075+.115*u**.8; g=.075+.10*u
        rs.append([(math.copysign(abs(math.cos(t))**.75,math.cos(t))*w, math.copysign(abs(math.sin(t))**.75,math.sin(t))*g,z) for t in [i*2*math.pi/q for i in range(q)]])
    pas=anillos("pasador",rs,P,True); mo=pas.modifiers.new("b","BEVEL"); mo.width=.02; mo.segments=3; mo.limit_method="ANGLE"; mo.angle_limit=.9; hijos.append(pas)
    for o in hijos: o.parent=base
    return base
def luz(p,mira,e,t,c=(1,1,1),ty=None):
    l=bpy.data.lights.new("l","AREA"); l.energy=e; l.color=c; l.shape="RECTANGLE"; l.size=t; l.size_y=ty or t; o=bpy.data.objects.new("l",l); o.location=p; o.rotation_euler=(Vector(mira)-Vector(p)).to_track_quat("-Z","Y").to_euler(); bpy.context.collection.objects.link(o); return o
def escena(w,h,muestras):
    s=bpy.context.scene; s.render.engine="CYCLES"; s.cycles.device="CPU"; s.cycles.samples=muestras; s.cycles.use_denoising=True; s.cycles.max_bounces=64; s.cycles.transmission_bounces=64; s.cycles.glossy_bounces=64; s.cycles.sample_clamp_indirect=0; s.cycles.caustics_refractive=False; s.cycles.caustics_reflective=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.view_settings.view_transform="AgX"; s.view_settings.look="AgX - Punchy"
    wo=bpy.data.worlds.new("w"); s.world=wo; wo.use_nodes=True; t=wo.node_tree; t.nodes.clear(); N=t.nodes.new; K=t.links.new
    tc=N("ShaderNodeTexCoord").outputs["Generated"]
    # cielo: azul noche con un resplandor detrás de la joya
    dp=N("ShaderNodeVectorMath"); dp.operation="DOT_PRODUCT"; dp.inputs[1].default_value=Vector((0,1,.07)).normalized(); K(tc,dp.inputs[0])
    r=N("ShaderNodeValToRGB"); e=r.color_ramp.elements; r.color_ramp.interpolation="EASE"; e[0].position=.90; e[0].color=(.0012,.0035,.014,1); e[1].position=1; e[1].color=(.035,.085,.30,1); m=e.new(.972); m.color=(.010,.028,.11,1); K(dp.outputs["Value"],r.inputs[0])
    cielo=N("ShaderNodeBackground"); K(r.outputs[0],cielo.inputs[0]); cielo.inputs[1].default_value=1.5
    # estudio: lo que ve la luz que sale de las piedras
    v=N("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value=4.2; K(tc,v.inputs["Vector"]); q=N("ShaderNodeValToRGB"); q.color_ramp.interpolation="LINEAR"; e=q.color_ramp.elements; e[0].position=.36; e[0].color=(1,.985,.96,1); e[1].position=.74; e[1].color=(.10,.15,.27,1); K(v.outputs["Distance"],q.inputs[0])
    est=N("ShaderNodeBackground"); K(q.outputs[0],est.inputs[0]); est.inputs[1].default_value=2.8
    lp=N("ShaderNodeLightPath"); mx=N("ShaderNodeMixShader"); K(lp.outputs["Is Transmission Ray"],mx.inputs[0]); K(cielo.outputs[0],mx.inputs[1]); K(est.outputs[0],mx.inputs[2]); o=N("ShaderNodeOutputWorld"); K(mx.outputs[0],o.inputs[0])
    return s
if __name__=="__main__":
    limpiar(); random.seed(3); s=escena(int(sys.argv[2]),int(int(sys.argv[2])*1.436),int(sys.argv[3]))
    CH=mat('chispa','chispa'); P=mat("oro","metal",c=(1,.44,.075),r=.12,l=.05); G=mat("gema","gema"); A=mat("agua","agua")
    d=dije(P,G); d.location=(0,0,1.42); d.rotation_euler=(.03,.06,.38)
    M=(0,0,1.5)
    joya=bpy.data.collections.new("joya"); bpy.context.scene.collection.children.link(joya)
    for o in [d]+list(d.children_recursive): joya.objects.link(o)
    solo=[ # estudio de joyería: solo ilumina la joya, el agua no lo refleja
      luz((-4.2,-3.4,3.6),M,420,2.2,ty=4.5), luz((4.4,-3.0,2.2),M,330,1.5,(1,.90,.76),4.5), luz((0,-3.6,7),M,420,3.4,ty=2), luz((-1.7,-7.5,3.9),M,300,1.3,ty=2.4), luz((2.1,-7.5,1.2),M,200,.9,ty=2.2), luz((0,-4.5,-2.6),M,150,2.5,(.62,.76,1)),
      luz((-5,1.5,2),M,260,2,(.55,.72,1),4), luz((5,1.8,2.6),M,260,2,(.70,.82,1),4), luz((.3,-9,5.4),M,240,1)]
    solo+=[luz((-7,-6,1.5),M,230,9,(1,.93,.84)),luz((7,-6,1.5),M,170,9,(.86,.92,1)),luz((0,-6,9),M,170,9),luz((0,-10,-3),M,130,8,(1,.9,.8))]
    for i in range(22):
        k=i*2.39996; z=.15+.85*((i+.5)/22); r=math.sqrt(1-z*z); solo.append(luz((math.cos(k)*r*6,-z*6,1.5+math.sin(k)*r*6),M,26,.34,random.choice(((1,1,1),(1,.92,.8),(.8,.9,1)))))
    for o in solo: o.light_linking.receiver_collection=joya
    s.render.film_transparent=True; s.cycles.seed=7
    cd=bpy.data.cameras.new("c"); c=bpy.data.objects.new("c",cd); bpy.context.collection.objects.link(c); c.location=(0,-11,2.6); c.rotation_euler=(Vector((0,0,1.85))-c.location).to_track_quat("-Z","Y").to_euler(); cd.sensor_fit="VERTICAL"; cd.angle=2*math.atan(1.68/11.02); s.camera=c
    eje=bpy.data.objects.new("eje",None); bpy.context.scene.collection.objects.link(eje); eje.location=(0,0,1.42); eje.rotation_euler=(0,.05,0); d.parent=eje; d.location=(0,0,0)
    W=int(sys.argv[2]); s.render.resolution_x=W; s.render.resolution_y=int(W*1.5); s.render.image_settings.file_format="PNG"; s.render.image_settings.color_mode="RGBA"; s.render.use_persistent_data=True
    for g in sys.argv[4].split(","):
        n,a=g.split(":"); d.rotation_euler=(0,0,math.radians(float(a))); s.render.filepath=sys.argv[1]%int(n); bpy.ops.render.render(write_still=True)
