"""LC Cinema v1.8: original stylized scene, Blender 4.x, no network."""
import bpy, math, random, sys, argparse, json
from pathlib import Path
from mathutils import Vector

parser=argparse.ArgumentParser()
parser.add_argument('--output',required=True)
parser.add_argument('--mode',choices=['still','clip'],default='still')
parser.add_argument('--samples',type=int,default=32)
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
out=Path(args.output).resolve();out.mkdir(parents=True,exist_ok=True)
rng=random.Random(1808)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=max(4,min(args.samples,128))
scene.cycles.use_denoising=True
scene.cycles.max_bounces=6
scene.cycles.diffuse_bounces=4
scene.cycles.glossy_bounces=3
scene.render.threads_mode='AUTO'
scene.render.resolution_x=720 if args.mode=='still' else 360
scene.render.resolution_y=1280 if args.mode=='still' else 640
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.fps=12
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('soft blue sky')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.18,.24,.36,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.25

def rgb(h):
    v=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v)+(1,)

def mat(name,h,rough=.65,texture=None,subsurface=0):
    m=bpy.data.materials.new(name);m.diffuse_color=rgb(h);m.use_nodes=True
    n=m.node_tree.nodes;links=m.node_tree.links;p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=rgb(h);p.inputs['Roughness'].default_value=rough
    if subsurface:p.inputs['Subsurface Weight'].default_value=subsurface
    if texture:
        tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=texture[0];tex.inputs['Detail'].default_value=2.5
        bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=texture[1];bump.inputs['Distance'].default_value=.035
        links.new(tex.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],p.inputs['Normal'])
    return m

wood=mat('walnut | fine grain','#936446',.74,(15,.22))
edge=mat('dark walnut','#654635',.75,(18,.15))
floor=mat('oak | grain','#c39a72',.8,(22,.15))
wall=mat('lime plaster','#e6cbb1',.94,(60,.11))
trim=mat('painted ivory','#f4e4cd',.84)
teal=mat('woven teal','#477e7e',.91,(145,.21))
coral=mat('terracotta upholstery','#be785b',.9,(125,.22))
cushion=mat('warm linen','#e6b980',.91,(140,.19))
paper=mat('cream book pages','#f2dfbb',.9,(115,.13))
ink=mat('coffee ink','#503d34',.6)
green=mat('leaves','#5b856a',.64)
gold=mat('brushed brass','#bd9359',.36)
gold.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.55
skin=mat('warm skin','#e8b796',.54,(95,.045),.07)
skin2=mat('child skin','#efbb90',.56,None,.06)
blush=mat('cheek','#d88e7b',.7,None,.04)
hair=mat('silver hair','#c0b9ac',.46,(85,.12))
brown=mat('chestnut hair','#4a3027',.5,(65,.14))
sweater=mat('plum knit','#955e6b',.88,(150,.24))
shirt=mat('cream shirt','#e9d7b2',.87,(150,.13))
pants=mat('slate cloth','#577180',.88,(150,.15))
white=mat('eye ivory','#f9e9d4',.37)
iris=mat('dark iris','#4a3831',.33)
pupil=mat('pupil','#18151a',.25)
lip=mat('rose lip','#a85b53',.58)
glass=mat('blue window','#9abccb',.6)
bookm=[mat('book '+str(i),v,.88,(80,.13)) for i,v in enumerate(['#a35c4d','#598184','#d1a455','#6e8063','#8d697c','#c4a88a'])]

def finish(o,name,m,bevel=0):
    o.name=name
    if m:o.data.materials.append(m)
    if bevel:
        md=o.modifiers.new('soft edges','BEVEL');md.width=bevel;md.segments=3
        # Bevel hardened normals avoids legacy auto-smooth warnings.
        md.harden_normals=True
    return o
def box(name,loc,size,m,bevel=.025):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,name,m,min(bevel,min(size)*.25))
def ell(name,loc,scale,m,segments=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=20,location=loc)
    o=bpy.context.object;o.scale=scale
    for p in o.data.polygons:p.use_smooth=True
    return finish(o,name,m)
def cylinder(name,loc,r,depth,m,verts=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=depth,location=loc)
    return finish(bpy.context.object,name,m,.018)
def rod(name,a,b,r,m):
    a,b=Vector(a),Vector(b);d=b-a
    o=cylinder(name,(a+b)/2,r,d.length,m)
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return o
def curve(name,points,r,m):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=16;cu.bevel_depth=r;cu.bevel_resolution=3
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(points)-1)
    for p,co in zip(sp.bezier_points,points):p.co=co;p.handle_left_type=p.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,cu);scene.collection.objects.link(o);cu.materials.append(m);return o
def empty(name,loc):
    o=bpy.data.objects.new(name,None);scene.collection.objects.link(o);o.location=loc;return o
def parent_keep(o,p):
    bpy.context.view_layer.update()
    mx=o.matrix_world.copy();o.parent=p;o.matrix_world=mx;return o
def area(name,loc,target,power,color,size):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape='DISK';d.size=size
    o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o

# Stage: open front, actual window opening, molded panels, oak planks.
box('foundation',(0,0,-.15),(10,8,.25),edge,.08)
for i in range(20):
    x=-4.75+i*.5
    box('oak plank',(x,0,-.02),(.491,8,.12),floor,.012)
box('back wall left',(-3.75,3.8,2.4),(2.5,.22,4.8),wall)
box('back wall right',(2.65,3.8,2.4),(4.7,.22,4.8),wall)
box('window lower',(-1.1,3.8,.75),(2.8,.22,1.5),wall)
box('window upper',(-1.1,3.8,4.45),(2.8,.22,.7),wall)
box('left side',(-5,1.7,2.4),(.22,4.2,4.8),wall)
for x in [-2.52,.32]:
    box('window upright',(x,3.66,2.8),(.13,.22,2.72),trim)
for z in [1.47,4.13,2.8]:
    box('window crossbar',(-1.1,3.66,z),(3,.22,.13),trim)
box('window mullion',(-1.1,3.66,2.8),(.11,.22,2.67),trim)
box('window sill',(-1.1,3.51,1.43),(3.1,.48,.12),wood)
box('baseboard',(0,3.62,.16),(10,.16,.28),trim)
# Deep backdrop, not an emissive flat window on the wall.
box('distant sky',(-1.1,6.6,3),(11,.08,8),glass,0)
for i in range(7):
    ell('distant tree',(-4+i*1.2,5.8,1.5+rng.random()),(.65,.45,1.2),green,16)

# Bookcase with varied heights, gold spine marks, shelf decor.
bx=2.95
box('bookcase back',(bx,3.22,2.02),(2.8,.13,4.02),edge)
for x in [bx-1.42,bx+1.42]:
    box('bookcase side',(x,2.91,2.02),(.17,.65,4.05),wood)
for z in [.23,1.13,2.03,2.93,4.05]:
    box('shelf',(bx,2.91,z),(3,.72,.14),wood)
for j,z in enumerate([.30,1.20,2.10,3.00]):
    for i in range(11):
        x=bx-1.24+i*.238;h=rng.uniform(.48,.76);m=bookm[(j*3+i)%len(bookm)]
        box('bound volume',(x,2.8,z+h/2),(.197,.43,h),m,.018)
        box('spine band',(x,2.575,z+h*.72),(.15,.016,.026),gold,.005)
        if i%3==0:box('spine lower band',(x,2.574,z+h*.17),(.14,.014,.02),paper,.004)

# Chair geometry; separate cushions, stitched seam and tapered legs.
ax,ay=-.86,.40
for dx in [-.49,.49]:
    for dy in [-.48,.48]:
        rod('tapered chair leg',(ax+dx*1.12,ay+dy*1.1,.07),(ax+dx,ay+dy,.49),.075,edge)
box('chair base',(ax,ay,.55),(1.54,1.38,.37),coral,.16)
box('seat cushion',(ax,ay-.08,.82),(1.32,1.17,.29),coral,.14)
box('high back',(ax,ay+.56,1.49),(1.57,.40,1.85),coral,.19)
for s in [-1,1]:
    box('chair arm',(ax+s*.72,ay-.02,1.09),(.32,1.25,.55),coral,.14)
    rod('arm seam',(ax+s*.72,ay-.59,1.32),(ax+s*.72,ay+.48,1.32),.014,cushion)
for dx in [-.37,0,.37]:
    for z in [1.45,1.87]:
        ell('tuft button',(ax+dx,ay+.342,z),(.045,.024,.045),edge,16)
box('pillow',(ax-.40,ay+.23,1.13),(.57,.23,.63),cushion,.105).rotation_euler.y=-.15
# Rug with bound edges and fringe.
box('rug',(0,-.53,.063),(4.9,3.55,.06),teal,.07)
for x in [-2.35,2.35]:box('rug edge',(x,-.53,.099),(.08,3.48,.018),cushion,.007)
for y in [-2.27,1.21]:
    box('rug border',(0,y,.10),(4.74,.065,.016),cushion,.006)
    for i in range(39):box('rug fringe',(-2.30+i*.12,y+(.12 if y>0 else -.12),.064),(.035,.22,.023),paper,.004)
# Side table and brass reading lamp, actual light source.
tx,ty=-2.38,.47
cylinder('table top',(tx,ty,1.0),.58,.10,wood)
for i in range(3):
    a=i*math.tau/3;rod('table leg',(tx+.40*math.cos(a),ty+.40*math.sin(a),.07),(tx+.30*math.cos(a),ty+.30*math.sin(a),.96),.055,edge)
cylinder('lamp base',(tx,ty,1.08),.24,.08,gold)
rod('lamp shaft',(tx,ty,1.11),(tx,ty,2.24),.032,gold)
bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=.45,radius2=.23,depth=.50,location=(tx,ty,2.22))
shade=finish(bpy.context.object,'linen lamp shade',cushion)
d=bpy.data.lights.new('warm practical','POINT');d.energy=65;d.color=(1,.66,.30);d.shadow_soft_size=.22
o=bpy.data.objects.new('warm practical',d);scene.collection.objects.link(o);o.location=(tx,ty,1.98)
for i in range(3):
    box('table book',(tx+.13,ty-.12,1.09+i*.085),(.45,.32,.075),bookm[i],.018)
# Plant, ceramic pot, curved stems.
px,py=3.18,1.0
bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=.27,radius2=.40,depth=.60,location=(px,py,.38))
finish(bpy.context.object,'ceramic planter',coral,.035)
for i in range(9):
    a=i*2.4;ex=px+math.cos(a)*.45;ey=py+math.sin(a)*.45;ez=1.13+(i%4)*.21
    curve('leaf stem',[(px,py,.64),((px+ex)/2,(py+ey)/2,.95),(ex,ey,ez)],.016,green)
    o=ell('plant leaf',(ex,ey,ez),(.13,.045,.30),green,20);o.rotation_euler=(.5*math.sin(a),.55*math.cos(a),a)

# Original character forms. Stylized anatomy rather than a professional skinned mesh.
def character(name,x,y,z,s,elder=False):
    sm=skin if elder else skin2;hm=hair if elder else brown
    def co(a):return (x+a[0]*s,y+a[1]*s,z+a[2]*s)
    def E(n,a,sc,m):return ell(name+' '+n,co(a),tuple(v*s for v in sc),m)
    def R(n,a,b,r,m):return rod(name+' '+n,co(a),co(b),r*s,m)
    # seated legs, tapered sleeves, hands and thumb forms
    E('body',(0,0,.49),(.39,.25,.48),sweater if elder else shirt)
    E('pelvis',(0,-.015,.22),(.36,.28,.22),pants)
    for side in [-1,1]:
        E('thigh',(side*.19,-.27,.20),(.18,.39,.18),pants)
        E('knee',(side*.19,-.51,.15),(.155,.17,.16),pants)
        if elder:
            E('shin',(side*.19,-.53,-.11),(.13,.14,.29),pants)
            E('shoe',(side*.19,-.67,-.39),(.15,.24,.10),ink)
        else:
            E('folded leg',(side*.21,-.25,.05),(.24,.29,.12),pants)
        a=(side*.34,-.015,.71);b=(side*.41,-.24,.43);c=(side*.23,-.45,.44)
        R('upper sleeve',a,b,.135,sweater if elder else shirt)
        E('elbow',b,(.13,.13,.13),sweater if elder else shirt)
        R('forearm',b,c,.11,sweater if elder else shirt)
        E('hand',c,(.105,.145,.08),sm)
        E('thumb',(c[0]-side*.078,c[1]-.04,c[2]+.025),(.046,.075,.046),sm)
    E('neck',(0,0,.92),(.14,.14,.19),sm)
    head=empty(name+' head pivot',co((0,0,1.10)))
    parts=[]
    def F(n,a,sc,m):
        o=E(n,a,sc,m);parts.append(o);return o
    F('head',(0,-.015,1.29),(.38,.30,.43),sm)
    F('jaw',(0,-.045,1.13),(.31,.24,.25),sm)
    F('nose',(0,-.31,1.28),(.065,.085,.08),sm)
    for side in [-1,1]:
        F('ear',(side*.365,-.01,1.28),(.072,.071,.105),sm)
        F('cheek',(side*.20,-.263,1.19),(.075,.024,.042),blush)
        F('eye white',(side*.137,-.281,1.35),(.105,.044,.070),white)
        F('iris',(side*.135,-.318,1.347),(.050,.025,.052),iris)
        F('pupil',(side*.135,-.338,1.347),(.024,.015,.030),pupil)
        F('catchlight',(side*.135-.014,-.351,1.368),(.011,.006,.012),white)
        parts.append(curve(name+' upper lid',[co((side*.137-.094,-.304,1.35)),co((side*.137,-.324,1.413)),co((side*.137+.094,-.304,1.35))],.010*s,ink))
        parts.append(curve(name+' brow',[co((side*.137-.085,-.277,1.46)),co((side*.137,-.29,1.485)),co((side*.137+.085,-.277,1.46))],.016*s,hm))
        if elder:
            pts=[co((side*.137+.113*math.cos(i*math.tau/24),-.365,1.35+.094*math.sin(i*math.tau/24))) for i in range(25)]
            parts.append(curve(name+' spectacle',pts,.012*s,gold))
    if elder:parts.append(curve(name+' bridge',[co((-.025,-.37,1.35)),co((0,-.38,1.37)),co((.025,-.37,1.35))],.011*s,gold))
    parts.append(curve(name+' gentle smile',[co((-.095,-.273,1.13)),co((0,-.295,1.106)),co((.095,-.273,1.13))],.015*s,lip))
    F('hair cap',(0,.025,1.53),(.385,.29,.235),hm)
    for i in range(9):
        xx=(i-4)*.074;zz=1.53-.025*abs(i-4)
        lock=F('sculpted lock',(xx,-.18,zz),(.09,.15,.18 if elder else .22),hm)
        lock.rotation_euler.y=.22+(i-4)*.065
    if elder:F('hair bun',(.03,.245,1.68),(.20,.20,.20),hm)
    for o in parts:parent_keep(o,head)
    return head

grand=character('Grandmother',ax,ay-.12,.94,1.12,True)
child=character('Child',1.0,-.48,.24,.93,False)
# Open book: facing reader, pages fanned, printed line detail.
book=empty('open book',(ax,ay-.66,1.42))
for side in [-1,1]:
    o=box('cloth cover',(side*.245,0,0),(.49,.36,.045),bookm[1],.022)
    o.parent=book;o.location=(side*.245,0,0);o.rotation_euler.y=side*.12
    o=box('page block',(0,0,0),(.465,.335,.047),paper,.012)
    o.parent=book;o.location=(side*.24,0,.036);o.rotation_euler.y=side*.12
    for j in range(5):
        o=box('printed story line',(0,0,0),(.31,.009,.006),ink,.002)
        o.parent=book;o.location=(side*.24,-.10+j*.046,.067);o.rotation_euler.y=side*.12
book.rotation_euler.x=.26
# Camera and light: a warm window key, large soft fill, back edge.
area('window key',(-2.0,3.10,4.0),(-.7,0,1.45),750,(1,.78,.52),3.0)
area('soft front fill',(1.2,-4.5,4.2),(-.2,0,1.5),450,(.79,.87,1),4.5)
area('hair rim',(3.0,1.8,4.0),(-.5,0,1.8),500,(1,.82,.63),2.6)
camd=bpy.data.cameras.new('portrait camera');cam=bpy.data.objects.new('portrait camera',camd);scene.collection.objects.link(cam);scene.camera=cam
camd.lens=48;camd.sensor_fit='VERTICAL';camd.sensor_height=24
focus=empty('focus',(-.55,.14,1.82))
camd.dof.use_dof=True;camd.dof.focus_object=focus;camd.dof.aperture_fstop=4.5
def camera_at(loc,target):
    cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
camera_at((.35,-8.7,3.2),(-.15,.35,1.71))
scene.frame_start=1;scene.frame_end=36
# The preview is a camera move and small head motions; not full character animation.
for frame,u in [(1,0),(18,.5),(36,1)]:
    camera_at((.35-.48*u,-8.7+.55*u,3.2-.08*u),(-.15,.35,1.71))
    cam.keyframe_insert('location',frame=frame);cam.keyframe_insert('rotation_euler',frame=frame)
    grand.rotation_euler=(.10+.025*math.sin(u*math.pi),0,-.065*u)
    child.rotation_euler=(.04*math.sin(u*math.pi),.04*u,.12*u)
    for o in (grand,child):o.keyframe_insert('rotation_euler',frame=frame)
scene.frame_set(18)
meta={'engine':'CYCLES','device':'CPU','blender':bpy.app.version_string,'mode':args.mode,'resolution':[scene.render.resolution_x,scene.render.resolution_y],'samples':scene.cycles.samples,'objects':len(scene.objects),'meshes':sum(o.type=='MESH' for o in scene.objects),'materials':len(bpy.data.materials),'source':'original procedural scene','animation':'camera and head pivots only'}
(out/'scene-report.json').write_text(json.dumps(meta,indent=2),encoding='utf-8')
if args.mode=='still':
    scene.render.filepath=str(out/'reading-room.png')
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'reading-room.blend'))
    bpy.ops.render.render(write_still=True)
else:
    scene.render.filepath=str(out/'frame-')
    bpy.ops.render.render(animation=True)
print('LC_CINEMA_PASS',meta,flush=True)
