"""Cutaway render of a gypsum drywall partition (CW75 studs, UW75 tracks,
mineral wool, double 12.5 mm boards).  Needs the `bpy` package.
    python drywall_cutaway.py out.png [width] [samples]
"""
import bpy, bmesh, math, random, sys
from mathutils import Vector, noise

OUT = sys.argv[1]
W = int(sys.argv[2]) if len(sys.argv) > 2 else 1440
SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 192
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------------------------------------------------------------- materials
def mat(name, color, rough=0.6, metal=0.0, noise_scale=None, var=0.0,
        bump=0.0, bump_scale=300, rough_var=0.0, spec=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Specular IOR Level"].default_value = spec
    geo = N.new("ShaderNodeNewGeometry")
    def tex(scale, detail=5):
        t = N.new("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = scale
        t.inputs["Detail"].default_value = detail
        L.new(geo.outputs["Position"], t.inputs["Vector"])
        return t
    def remap(src, lo, hi):
        r = N.new("ShaderNodeMapRange")
        r.inputs["From Min"].default_value = 0.3
        r.inputs["From Max"].default_value = 0.7
        r.inputs["To Min"].default_value = lo
        r.inputs["To Max"].default_value = hi
        L.new(src, r.inputs["Value"])
        return r.outputs["Result"]
    if noise_scale:
        hsv = N.new("ShaderNodeHueSaturation")
        hsv.inputs["Color"].default_value = (*color, 1)
        L.new(remap(tex(noise_scale).outputs["Fac"], 1 - var, 1 + var), hsv.inputs["Value"])
        L.new(hsv.outputs["Color"], b.inputs["Base Color"])
    if rough_var:
        L.new(remap(tex(14).outputs["Fac"], rough - rough_var, rough + rough_var), b.inputs["Roughness"])
    if bump:
        bp = N.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = 1.0
        bp.inputs["Distance"].default_value = bump
        L.new(tex(bump_scale, 3).outputs["Fac"], bp.inputs["Height"])
        L.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m

steel    = mat("galv", (0.52, 0.55, 0.57), 0.34, 1.0, noise_scale=55, var=0.16, rough_var=0.10, bump=0.00012, bump_scale=220)
steel_d  = mat("galv_dark", (0.30, 0.32, 0.34), 0.42, 1.0)
face     = mat("paper_face", (0.56, 0.545, 0.49), 0.82, noise_scale=3, var=0.03, bump=0.00018, bump_scale=700, spec=0.3)
back     = mat("paper_back", (0.30, 0.27, 0.22), 0.88, noise_scale=40, var=0.08, bump=0.0002, bump_scale=600, spec=0.25)
core     = mat("gypsum", (0.86, 0.85, 0.82), 0.95, noise_scale=350, var=0.14, bump=0.0009, bump_scale=420, spec=0.2)
screw    = mat("screw", (0.035, 0.035, 0.04), 0.38, 0.85)
compound = mat("compound", (0.64, 0.625, 0.575), 0.92, noise_scale=25, var=0.05, bump=0.0004, bump_scale=110, spec=0.2)
tape     = mat("tape", (0.55, 0.50, 0.40), 0.9, noise_scale=500, var=0.12, bump=0.0002, bump_scale=900)
concrete = mat("concrete", (0.17, 0.165, 0.155), 0.88, noise_scale=28, var=0.28, bump=0.0035, bump_scale=75, spec=0.3)
screed   = mat("screed", (0.25, 0.235, 0.215), 0.9, noise_scale=90, var=0.2, bump=0.0015, bump_scale=220)
stone    = mat("aggregate", (0.10, 0.095, 0.09), 0.75, noise_scale=200, var=0.4, bump=0.001, bump_scale=300)
foam     = mat("foam", (0.012, 0.012, 0.014), 0.95, bump=0.0006, bump_scale=900)
conduit  = mat("conduit", (0.55, 0.14, 0.02), 0.45)
boxm     = mat("backbox", (0.015, 0.09, 0.28), 0.42)
copper   = mat("copper", (0.95, 0.45, 0.25), 0.3, 1.0)
wire_b   = mat("wire_brown", (0.12, 0.04, 0.015), 0.4)
wire_u   = mat("wire_blue", (0.01, 0.10, 0.45), 0.4)
wire_g   = mat("wire_green", (0.08, 0.35, 0.03), 0.4)
wool     = mat("wool", (0.27, 0.185, 0.055), 1.0, noise_scale=22, var=0.55, bump=0.007, bump_scale=190, spec=0.1)
fib      = [mat("fib%d" % i, c, 0.75, spec=0.25) for i, c in enumerate(
            [(0.50, 0.36, 0.11), (0.20, 0.135, 0.04), (0.74, 0.60, 0.28)])]

# ---------------------------------------------------------------- helpers
def add(name, verts, faces, mats, fmat=None, bevel=0.0):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces)
    for m in (mats if isinstance(mats, list) else [mats]): me.materials.append(m)
    if fmat:
        for p, i in zip(me.polygons, fmat): p.material_index = i
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if bevel:
        md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = 2
        md.limit_method = "ANGLE"
    return o

def box(x0, x1, y0, y1, z0, z1, m, bevel=0.0):
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    f = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    return add("box", v, f, m, bevel=bevel)

def prism(pts, y0, y1, mats, fmat, bevel=0.0012):
    """Extrude an (x,z) outline along y. fmat = (front, back, sides)."""
    n = len(pts)
    v = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    f = [tuple(range(n)), tuple(range(2*n-1, n-1, -1))]
    f += [(i, (i+1) % n, (i+1) % n + n, i + n) for i in range(n)]
    return add("board", v, f, mats, [fmat[0], fmat[1]] + [fmat[2]]*n, bevel)

def tube(pts, r, m, res=3, name="tube"):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"
    cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    s = cu.splines.new("POLY"); s.points.add(len(pts)-1)
    for p, c in zip(s.points, pts): p.co = (*c, 1)
    cu.materials.append(m)
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); return o

def cyl(c, r, depth, m, axis="y", seg=32, bevel=0.0):
    a = "xyz".index(axis); u, v = [i for i in range(3) if i != a]
    verts = []
    for d in (-depth/2, depth/2):
        for i in range(seg):
            p = list(c); t = 2*math.pi*i/seg
            p[a] += d; p[u] += r*math.cos(t); p[v] += r*math.sin(t); verts.append(tuple(p))
    f = [tuple(range(seg)), tuple(range(seg, 2*seg))]
    f += [(i, (i+1) % seg, (i+1) % seg + seg, i + seg) for i in range(seg)]
    return add("cyl", verts, f, m, bevel=bevel)

# ---------------------------------------------------------------- geometry
WID, H = 1.80, 2.60          # wall section
XE = 2.60                    # wall runs on out of frame to the right
D, FL, T = 0.075, 0.050, 0.0012   # stud web, flange, steel thickness
BT = 0.0125                  # board thickness

# floor slab + screed, ceiling slab
box(-0.14, XE, -0.17, 0.26, -0.205, -0.045, concrete, 0.004)
box(-0.14, XE, -0.17, 0.26, -0.045, -0.004, screed, 0.002)
box(-0.14, XE, -0.17, 0.26, H+0.004, H+0.17, concrete, 0.004)
for zlo, zhi in ((-0.20, -0.055), (H+0.02, H+0.155)):     # exposed aggregate on cut ends
    for _ in range(70):
        r = random.uniform(0.004, 0.014)
        c = (-0.1395, random.uniform(-0.15, 0.24), random.uniform(zlo+r, zhi-r))
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
        for q in bm.verts:
            q.co *= 1 + 0.45*noise.noise(q.co*140 + Vector(c)*9); q.co.x *= 0.18; q.co += Vector(c)
        me = bpy.data.meshes.new("agg"); bm.to_mesh(me); bm.free(); me.materials.append(stone)
        sc.collection.objects.link(bpy.data.objects.new("agg", me))

# sealing tape and U-tracks
for z0, z1, zt0, zt1, sign in ((-0.004, 0.0, 0.0, T, 1), (H, H+0.004, H-T, H, -1)):
    box(-0.075, XE, -0.001, D+0.001, z0, z1, foam)
    box(-0.075, XE, -0.0014, D+0.0014, zt0, zt1, steel)
    for y in (-0.0014, D+0.0002):
        a, b = (0.0, 0.040) if sign > 0 else (H-0.040, H)
        box(-0.075, XE, y, y+T, a, b, steel, 0.0004)
        zz = 0.022 if sign > 0 else H-0.022
        tube([(-0.075, y+T/2, zz), (XE, y+T/2, zz)], 0.0017, steel)
# track anchors
for x in (-0.045, 0.30, 0.90):
    cyl((x, D/2, T+0.0015), 0.0085, 0.003, steel_d, "z")
    cyl((x, D/2, T+0.005), 0.0045, 0.005, screw, "z", 6)

def stud(x, d=1):
    """CW75: web at x, flanges toward +x (d=1) or -x."""
    z0, z1 = T, H-0.012
    def bx(a, b, y0, y1, za=z0, zb=z1, bev=0.0004):
        xa, xb = sorted((x + d*a, x + d*b)); return box(xa, xb, y0, y1, za, zb, steel, bev)
    web = bx(0, T, T, D-T, bev=0)
    for zc in (0.36, 0.95, 1.90, 2.30):          # punched service openings
        h, r = 0.11, 0.020
        outline = [(D/2 + r*math.cos(t), zc + h/2 - r + r*math.sin(t)) for t in [math.pi*i/12 for i in range(13)]]
        outline += [(D/2 + r*math.cos(t), zc - h/2 + r + r*math.sin(t)) for t in [math.pi*(1+i/12) for i in range(13)]]
        n = len(outline)
        v = [(x-0.02, y, z) for y, z in outline] + [(x+0.02, y, z) for y, z in outline]
        f = [tuple(range(n)), tuple(range(n, 2*n))] + [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        cut = add("cut", v, f, steel); cut.hide_render = True; cut.hide_viewport = True
        md = web.modifiers.new("h", "BOOLEAN"); md.object = cut; md.operation = "DIFFERENCE"; md.solver = "EXACT"
        tube([(x + d*T/2, y, z) for y, z in outline + outline[:1]], 0.0016, steel)   # rolled rim
    for y in (0.012, D-0.012):                                    # web stiffening ribs
        tube([(x, y, z0), (x, y, z1)], 0.0022, steel)
    for y0 in (0.0, D-T):
        bx(0, FL, y0, y0+T)
        for off in (0.016, 0.034):                                # flange knurl lines
            yy = y0 if y0 == 0 else y0+T
            tube([(x+d*off, yy, z0), (x+d*off, yy, z1)], 0.0009, steel, 2)
    bx(FL-T, FL, 0, 0.007); bx(FL-T, FL, D-0.007, D)              # lips

for x in (0.0, 0.6, 1.2): stud(x)
stud(WID); stud(2.4)

# ---- back lining: two layers, staggered joint
FACES = [face, back, core]
for i, (y0, joint) in enumerate(((D+0.0016, 0.6), (D+0.0016+BT+0.0003, 1.2))):
    for a, b in ((0.0, joint-0.0008), (joint+0.0008, XE)):
        # visible side of the inner layer is its grey back paper
        prism([(a, 0.001), (b, 0.001), (b, H-0.002), (a, H-0.002)], y0, y0+BT, FACES, (1, 0, 2))

# ---- front lining: stepped cut-away so every layer reads
Y1 = -0.0016 - BT            # inner layer front face
Y2 = Y1 - BT - 0.0003        # outer layer front face
prism([(0.625,0.006), (XE,0.006), (XE,H-0.004), (1.225,H-0.004), (1.225,1.86),
       (0.925,1.86), (0.925,1.02), (0.625,1.02)], Y1, Y1+BT, FACES, (0, 1, 2))
prism([(1.215,0.008), (XE,0.008), (XE,H-0.004), (1.52,H-0.004), (1.52,1.36),
       (1.215,1.36)], Y2, Y2+BT, FACES, (0, 1, 2))

def screw_head(x, y, z):
    cyl((x, y-0.0004, z), 0.0058, 0.0013, screw, seg=24, bevel=0.0004)
    for a in (0.6, 0.6+math.pi/2):
        dx, dz = 0.0036*math.cos(a), 0.0036*math.sin(a)
        tube([(x-dx, y-0.0011, z-dz), (x+dx, y-0.0011, z+dz)], 0.00055, steel_d, 2)

z = 0.06
while z < H-0.05:
    if z < 0.99: screw_head(0.648, Y1, z)
    if z < 1.84: screw_head(0.948, Y1, z) if z > 1.02 else None
    if z > 1.87: screw_head(1.245, Y1, z)
    if z < 1.33: screw_head(1.238, Y2, z)
    elif z > 1.38: screw_head(1.545, Y2, z)
    z += 0.25

def blob(x, z, y, rx, rz, th):
    seg, rings = 40, 5
    v = [(x, y-th, z)]; f = []
    for k in range(1, rings+1):
        q = k/rings
        for i in range(seg):
            t = 2*math.pi*i/seg
            j = 1 + 0.18*noise.noise(Vector((math.cos(t)*2+x*9, math.sin(t)*2+z*9, 0)))
            v.append((x+rx*q*j*math.cos(t), y - th*(1-q**2) - 0.00015, z+rz*q*j*math.sin(t)))
    f += [(0, 1+i, 1+(i+1) % seg) for i in range(seg)]
    for k in range(rings-1):
        a, b = 1+k*seg, 1+(k+1)*seg
        f += [(a+i, b+i, b+(i+1) % seg, a+(i+1) % seg) for i in range(seg)]
    o = add("blob", v, f, compound)
    for p in o.data.polygons: p.use_smooth = True

# horizontal joint on the outer layer: groove, paper tape, joint compound
JZ = 0.86
box(1.217, XE, Y2-0.0001, Y2+0.001, JZ-0.0015, JZ+0.0015, core)
box(1.30, XE, Y2-0.0006, Y2, JZ-0.026, JZ+0.026, tape)
x0 = 1.44; n = 60
v, f = [], []
prof = [(-0.075, 0.0), (-0.045, 0.0016), (0.0, 0.0024), (0.045, 0.0016), (0.075, 0.0)]
for i in range(n+1):
    x = x0 + (XE-x0)*i/n
    wob = noise.noise(Vector((x*14, 3, 0)))*0.012 - (0.05*max(0, 1-(x-x0)/0.05))
    for dz, th in prof:
        v.append((x, Y2-0.0007-th*min(1, (i+1)/8), JZ + dz*(1+wob*8*(abs(dz)>0.06)) * min(1, 0.35+i/14)))
for i in range(n):
    for k in range(len(prof)-1):
        a = i*len(prof)+k; f.append((a, a+1, a+1+len(prof), a+len(prof)))
for p in add("joint", v, f, compound).data.polygons: p.use_smooth = True
for sz in (1.56, 2.06, 2.31): blob(1.545, sz, Y2-0.0012, 0.030, 0.038, 0.0012)

# ---- mineral wool batts
def batt(xa, xb, za, zb, ragged=False):
    ya, yb = 0.006, D-0.004
    nx, ny, nz = int((xb-xa)/0.008), 9, int((zb-za)/0.008)
    bm = bmesh.new()
    def P(u, v_, w):
        p = Vector((xa+(xb-xa)*u, ya+(yb-ya)*v_, za+(zb-za)*w))
        q_ = Vector((p.x*18, p.y*30, p.z*70))
        n1 = noise.fractal(q_, 0.8, 2.0, 4)
        n2 = noise.fractal(p*38 + Vector((9, 4, 2)), 0.8, 2.0, 4)
        if 0 < u < 1: p.z += 0.003*n2
        p.y += 0.0052*n1
        if v_ == 0:                                  # pillowy, slightly uneven face
            edge = min(1, u/0.07, (1-u)/0.07, w*(zb-za)/0.04, (1-w)*(zb-za)/0.04)
            p.y -= max(0, edge)**0.5 * (0.004 + 0.006*noise.noise(Vector((p.x*7, 0, p.z*9))))
        if w == 1: p.z += (0.012 if ragged else 0.004)*n2 + 0.008*noise.noise(p*11)
        return p
    def grid(nu, nv, fn):
        g = [[bm.verts.new(fn(i/nu, j/nv)) for j in range(nv+1)] for i in range(nu+1)]
        for i in range(nu):
            for j in range(nv): bm.faces.new((g[i][j], g[i+1][j], g[i+1][j+1], g[i][j+1])).smooth = True
    grid(nx, nz, lambda u, w: P(u, 0, w)); grid(nx, nz, lambda u, w: P(u, 1, w))
    grid(ny, nz, lambda v_, w: P(0, v_, w)); grid(ny, nz, lambda v_, w: P(1, v_, w))
    grid(nx, ny, lambda u, v_: P(u, v_, 0)); grid(nx, ny, lambda u, v_: P(u, v_, 1))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.00005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("batt"); bm.to_mesh(me); bm.free(); me.materials.append(wool)
    sc.collection.objects.link(bpy.data.objects.new("batt", me))
    # loose fibres on the front and top faces
    cus = []
    for m in fib:
        cu = bpy.data.curves.new("fib", "CURVE"); cu.dimensions = "3D"
        cu.bevel_depth = 0.00036; cu.bevel_resolution = 0; cu.materials.append(m); cus.append(cu)
        sc.collection.objects.link(bpy.data.objects.new("fib", cu))
    def strand(p, dirv, L):
        s = random.choice(cus).splines.new("POLY"); s.points.add(3)
        for k in range(4):
            jit = Vector((random.uniform(-1,1), random.uniform(-.35,.35), random.uniform(-1,1)))*L*0.16
            q = p + dirv*(L*k/3) + jit
            s.points[k].co = (*q, 1); s.points[k].radius = 1 - 0.22*k
    for _ in range(int((xb-xa)*(zb-za)*34000)):
        p = P(random.uniform(.015,.985), 0, random.uniform(.005,.995)); p.y -= 0.0008
        a = random.gauss(0.12, 0.42)
        strand(p, Vector((math.cos(a), random.uniform(-.18,.06), math.sin(a))), random.uniform(.015,.045))
    for _ in range(int((xb-xa)*9000)):
        p = P(random.uniform(.02,.98), random.random(), 1)
        strand(p, Vector((random.uniform(-1,1), random.uniform(-.5,.5), random.uniform(-.2,.9))), random.uniform(.008,.022))

batt(0.004, 0.598, 0.004, 1.50, ragged=True)
batt(0.604, 1.198, 0.004, H-0.016)
batt(1.204, 1.798, 0.004, H-0.016)
batt(1.804, 2.398, 0.004, H-0.016)

# ---- electrical: corrugated conduit through the stud openings, back box
def bezier(p0, p1, p2, p3, n):
    out = []
    for i in range(n+1):
        t = i/n; s = 1-t
        out.append(Vector(p0)*s**3 + Vector(p1)*3*s*s*t + Vector(p2)*3*s*t*t + Vector(p3)*t**3)
    return out
path = bezier((0.72,0.038,1.90), (0.55,0.037,1.90), (0.42,0.036,1.93), (0.33,0.034,1.90), 80)
path += bezier((0.33,0.034,1.90), (0.24,0.033,1.87), (0.27,0.030,1.79), (0.27,0.028,1.718), 70)[1:]
tube(path, 0.0095, conduit, 4)
acc = 0
for a, b in zip(path, path[1:]):
    acc += (b-a).length
    if acc > 0.0055:
        acc = 0; t = (b-a).normalized()
        u = t.orthogonal().normalized(); w = t.cross(u)
        tube([a + (u*math.cos(k*math.pi/10) + w*math.sin(k*math.pi/10))*0.0098 for k in range(21)], 0.0017, conduit, 2)

BX, BZ, R = 0.27, 1.685, 0.036
def shell(y0, y1, ro, ri):
    seg = 48
    v = [(BX+r*math.cos(2*math.pi*i/seg), y, BZ+r*math.sin(2*math.pi*i/seg))
         for y, r in ((y0,ro),(y1,ro),(y1,ri),(y0,ri)) for i in range(seg)]
    f = [(k*seg+i, k*seg+(i+1)%seg, ((k+1)%4)*seg+(i+1)%seg, ((k+1)%4)*seg+i) for k in range(4) for i in range(seg)]
    add("shell", v, f, boxm, bevel=0.0008)
shell(0.008, 0.055, R, R-0.0025)
shell(0.006, 0.010, R+0.004, R-0.0025)
cyl((BX, 0.054, BZ), R-0.001, 0.003, boxm, seg=48)
for dx in (-0.029, 0.029):
    cyl((BX+dx, 0.006, BZ), 0.0035, 0.004, steel, seg=16)
for dx, m in ((-0.010, wire_b), (0.002, wire_u), (0.013, wire_g)):
    w = bezier((BX+dx*.3,0.030,BZ+R), (BX+dx,0.035,BZ-0.01), (BX+dx*1.8,-0.012,BZ-0.028), (BX+dx*2.0,-0.028,BZ-0.004), 40)
    tube(w, 0.0024, m)
    tube([w[-1], w[-1] + (w[-1]-w[-2]).normalized()*0.008], 0.0011, copper)

# ---------------------------------------------------------------- studio
ground = mat("ground", (0.022, 0.024, 0.028), 0.5, noise_scale=2, var=0.15, spec=0.35)
box(-12, 14, -8, 9, -0.30, -0.206, ground)
wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True
bg = wd.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.012, 0.015, 0.021, 1); bg.inputs["Strength"].default_value = 1.0

target = Vector((0.82, 0.02, 1.285))
def look(o, at):
    o.rotation_euler = (at - o.location).to_track_quat("-Z", "Y").to_euler()
def area(loc, at, power, color, size, sy=None):
    l = bpy.data.lights.new("a", "AREA"); l.energy = power; l.color = color; l.size = size
    if sy: l.shape = "RECTANGLE"; l.size_y = sy
    o = bpy.data.objects.new("a", l); o.location = loc; sc.collection.objects.link(o)
    look(o, Vector(at)); return o
area((-1.9, -1.7, 3.1), (0.7, 0, 1.2), 115, (1.0, 0.80, 0.58), 0.45)          # warm key
area((0.6, -3.2, 0.9), (0.8, 0, 1.2), 10, (0.75, 0.83, 1.0), 2.2)            # soft fill
area((-1.5, 0.9, 1.8), (0.1, 0.05, 1.2), 48, (0.45, 0.62, 1.0), 0.25, 2.2)   # cool rim, cut end
area((3.0, -0.9, 2.3), (1.3, 0, 1.3), 26, (0.6, 0.73, 1.0), 0.3, 1.8)        # cool edge, right
area((0.9, 1.7, 1.9), (0.9, 3.5, 0.0), 30, (0.35, 0.5, 0.75), 1.5)           # backdrop glow

cam = bpy.data.cameras.new("c"); cam.lens = 80; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 36
co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
az, dist = math.radians(38), 7.0
co.location = (target.x - dist*math.sin(az), target.y - dist*math.cos(az), 1.95)
look(co, target)
cam.dof.use_dof = True; cam.dof.aperture_fstop = 2.2
cam.dof.focus_distance = (Vector((0.55, 0, 1.4)) - co.location).length

# fit the whole section in frame
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as w2c
sc.render.resolution_x, sc.render.resolution_y = W, W*16//9
pts = [Vector((x, y, z)) for x in (-0.14, WID+0.02) for y in (-0.17, 0.2) for z in (-0.205, H+0.17)
       if not (x > 1 and y > 0)]
for _ in range(4):
    q = [w2c(sc, co, p) for p in pts]
    xs, ys = [p.x for p in q], [p.y for p in q]
    k = max((max(xs)-min(xs))/0.93, (max(ys)-min(ys))/0.95)
    cam.lens /= k
    bpy.context.view_layer.update()
    q = [w2c(sc, co, p) for p in pts]
    xs, ys = [p.x for p in q], [p.y for p in q]
    cam.shift_x += ((max(xs)+min(xs))/2 - 0.5) * W/(W*16//9)
    cam.shift_y += (max(ys)+min(ys))/2 - 0.5
    bpy.context.view_layer.update()

sc.render.engine = "CYCLES"
c = sc.cycles
c.samples = SAMPLES; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.012
c.use_denoising = True; c.max_bounces = 7
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = 0.15
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
