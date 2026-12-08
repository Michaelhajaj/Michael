import math
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import Color, black, white
from bidi.algorithm import get_display
from shapely.geometry import Polygon, LineString, box, MultiPolygon, GeometryCollection
from shapely.ops import unary_union

pdfmetrics.registerFont(TTFont('DV', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('DVB', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))

OUT = '/home/user/Michael/ceiling/ceiling_plan.pdf'
PW, PH = 420, 594          # A2 portrait, mm
S = 0.25                   # mm per cm  -> scale 1:40
OX, OY = 72.5, 500         # plan origin (cm 0,0) on page, mm

RED = Color(0.88, 0, 0)
GREEN = Color(0, 0.63, 0)
PURPLE = Color(0.58, 0, 0.83)
YELLOW = Color(0.93, 0.74, 0)
WALL = Color(0.60, 0.60, 0.60)
WALL_L = Color(0.80, 0.80, 0.80)
DIM = Color(0.25, 0.25, 0.25)
BLUE = Color(0.0, 0.55, 1.0)

# ------------------------------------------------------------------ geometry (cm)
# origin = outer top-left corner of the building, x -> right, y -> down
WALL_RECTS = [
    (0, 0, 1045, 20),            # top wall
    (1025, 0, 1045, 702),        # right wall (upper, 20)
    (1010, 702, 1045, 1130),     # right wall (lower, 35)
    (0, 0, 20, 365),             # left wall above window
    (0, 695, 20, 1110),          # left wall below window
    (20, 365, 49, 375),          # window reveal (top)
    (20, 695, 49, 710),          # window reveal (bottom)
    (405, 20, 425, 365),         # free partition
    (735, 530, 1025, 550),       # wall under the 290x50 box
    (735, 480, 746, 550),        # left end of the box
    (315, 682, 340, 702),        # stair wall, door jamb side
    (450, 682, 735, 702),        # stair top wall
    (735, 671, 755, 1110),       # stair right wall / pilaster
    (755, 682, 904, 702),        # right room top wall (left of window)
    (994, 682, 1025, 702),       # right room top wall (right of window)
    (315, 702, 335, 1110),       # stair left wall
    (335, 1110, 735, 1130),      # bottom wall under stairs
    (755, 1095, 1045, 1130),     # bottom wall of right room
]
WALL_POLYS = [
    [(-85, 1110), (335, 1110), (335, 1140), (-52, 1140)],   # bottom wall, left part (30, chamfered end)
]
BLUE_RECTS = [(1176, 870, 1196, 1130), (1045, 1110, 1176, 1130)]

STAIR = (335, 702, 735, 1110)   # stair void 400 x 408 -> no ceiling

ZONE_A = [(20, 20), (405, 20), (405, 365), (425, 365), (425, 20), (1025, 20), (1025, 480),
          (735, 480), (735, 550), (1025, 550), (1025, 682), (755, 682), (755, 671), (735, 671),
          (735, 682), (340, 682), (315, 682), (315, 1110), (20, 1110)]
ZONE_B = [(755, 702), (1010, 702), (1010, 1095), (755, 1095)]

GRID_A = dict(x0=80, y0=60)        # first grid line positions (cm)
GRID_B = dict(x0=792.5, y0=748.5)


def X(x): return (OX + x * S) * mm
def Y(y): return (OY - y * S) * mm
def L(v): return v * S * mm


def he(s):
    if any('֐' <= ch <= '׿' for ch in s):
        return get_display(s, base_dir='R')
    return s


class Pdf:
    def __init__(self):
        self.c = canvas.Canvas(OUT, pagesize=(PW * mm, PH * mm))
        self.c.setTitle('Acoustic ceiling plan')

    def text(self, x_mm, y_mm, s, size=9, font='DV', color=black, anchor='l', rot=0):
        c = self.c
        c.saveState()
        c.setFillColor(color)
        c.setFont(font, size)
        c.translate(x_mm * mm, y_mm * mm)
        if rot:
            c.rotate(rot)
        s = he(s)
        if anchor == 'c':
            c.drawCentredString(0, 0, s)
        elif anchor == 'r':
            c.drawRightString(0, 0, s)
        else:
            c.drawString(0, 0, s)
        c.restoreState()

    def ptext(self, x, y, s, size=8, font='DV', color=black, anchor='c', rot=0, bg=False):
        """text placed at plan coords (cm)"""
        c = self.c
        c.saveState()
        c.translate(X(x), Y(y))
        if rot:
            c.rotate(rot)
        s2 = he(s)
        w = pdfmetrics.stringWidth(s2, font, size)
        if bg:
            c.setFillColor(white)
            xx = -w / 2 if anchor == 'c' else 0
            c.rect(xx - 1, -size * 0.3, w + 2, size * 1.0, stroke=0, fill=1)
        c.setFillColor(color)
        c.setFont(font, size)
        if anchor == 'c':
            c.drawCentredString(0, -size * 0.28, s2)
        elif anchor == 'r':
            c.drawRightString(0, -size * 0.28, s2)
        else:
            c.drawString(0, -size * 0.28, s2)
        c.restoreState()

    def line(self, x1, y1, x2, y2, color=black, w=0.5, dash=None, cap=0):
        c = self.c
        c.saveState()
        c.setStrokeColor(color)
        c.setLineWidth(w)
        c.setLineCap(cap)
        if dash:
            c.setDash(*dash)
        c.line(X(x1), Y(y1), X(x2), Y(y2))
        c.restoreState()

    def rect(self, x1, y1, x2, y2, fill=None, stroke=None, w=0.5):
        c = self.c
        c.saveState()
        if fill is not None:
            c.setFillColor(fill)
        if stroke is not None:
            c.setStrokeColor(stroke)
            c.setLineWidth(w)
        c.rect(X(x1), Y(y2), L(x2 - x1), L(y2 - y1), stroke=1 if stroke is not None else 0,
               fill=1 if fill is not None else 0)
        c.restoreState()

    def poly(self, pts, fill=None, stroke=None, w=0.5, close=True):
        c = self.c
        c.saveState()
        p = c.beginPath()
        p.moveTo(X(pts[0][0]), Y(pts[0][1]))
        for (x, y) in pts[1:]:
            p.lineTo(X(x), Y(y))
        if close:
            p.close()
        if fill is not None:
            c.setFillColor(fill)
        if stroke is not None:
            c.setStrokeColor(stroke)
            c.setLineWidth(w)
        c.drawPath(p, stroke=1 if stroke is not None else 0, fill=1 if fill is not None else 0)
        c.restoreState()

    def arc(self, cx, cy, r, a0, a1, color=black, w=0.5):
        """arc in plan coords; angles in degrees, measured with y pointing DOWN on plan (clockwise on screen)"""
        c = self.c
        c.saveState()
        c.setStrokeColor(color)
        c.setLineWidth(w)
        # reportlab y is up -> flip angles
        c.arc(X(cx - r), Y(cy + r), X(cx + r), Y(cy - r), startAng=-a1, extent=(a1 - a0))
        c.restoreState()

    # ---- dimensions
    def tick(self, x, y, vertical):
        d = 1.6
        if vertical:   # tick on a vertical dimension line: horizontal-ish small diagonal
            self.c.saveState(); self.c.setStrokeColor(DIM); self.c.setLineWidth(0.6)
            self.c.line(X(x) - d, Y(y) - d, X(x) + d, Y(y) + d)
            self.c.restoreState()
        else:
            self.c.saveState(); self.c.setStrokeColor(DIM); self.c.setLineWidth(0.6)
            self.c.line(X(x) - d, Y(y) - d, X(x) + d, Y(y) + d)
            self.c.restoreState()

    def dim_h(self, nodes, y, labels, ext=None, size=8, over=1.0, bg=True):
        """horizontal dimension chain at height y (cm). nodes: x list. labels: per segment."""
        x1, x2 = nodes[0], nodes[-1]
        self.line(x1, y, x2, y, DIM, 0.4)
        for n in nodes:
            self.tick(n, y, False)
            if ext is not None:
                self.line(n, y + (3 if ext > y else -3), n, ext, DIM, 0.25, dash=(1, 1))
        for a, b, t in zip(nodes[:-1], nodes[1:], labels):
            if t:
                self.ptext((a + b) / 2, y - 7, t, size, bg=bg)

    def dim_v(self, nodes, x, labels, ext=None, size=8, side=1, bg=True):
        y1, y2 = nodes[0], nodes[-1]
        self.line(x, y1, x, y2, DIM, 0.4)
        for n in nodes:
            self.tick(x, n, True)
            if ext is not None:
                self.line(x + (3 if ext > x else -3), n, ext, n, DIM, 0.25, dash=(1, 1))
        for a, b, t in zip(nodes[:-1], nodes[1:], labels):
            if t:
                fr = 0.5
                if isinstance(t, tuple): t, fr = t
                self.ptext(x - 7 * side, a + (b - a) * fr, t, size, rot=90, bg=bg)

    def new_page(self):
        self.c.showPage()

    def save(self):
        self.c.save()


# ------------------------------------------------------------------ plan base drawing
def draw_walls(p, color=WALL, outline=black):
    for r in WALL_RECTS:
        p.rect(*r, fill=color, stroke=outline, w=0.35)
    for pl in WALL_POLYS:
        p.poly(pl, fill=color, stroke=outline, w=0.35)
    # remove outlines between touching rects (cosmetic): redraw fills slightly inset
    for r in WALL_RECTS:
        p.rect(r[0] + 0.2, r[1] + 0.2, r[2] - 0.2, r[3] - 0.2, fill=color)
    for r in BLUE_RECTS:
        p.rect(*r, fill=BLUE, stroke=None)


def draw_window_left(p):
    # window glazing in the left wall opening (y 365..695): frame drawn as in the plan
    p.rect(0, 367, 29, 691, stroke=Color(0.9, 0.3, 0.3), w=0.35)
    p.rect(34, 375, 49, 695, stroke=black, w=0.5, fill=white)
    for yy in (375 + 335 / 4 * k for k in (1, 2, 3)):
        p.line(34, yy, 49, yy, black, 0.5)
    p.line(41.5, 375, 41.5, 695, black, 0.3)


def draw_window_right(p):
    p.rect(904, 682, 994, 702, fill=white, stroke=None)
    p.line(904, 682.5, 994, 682.5, black, 0.6)
    p.line(904, 701.5, 994, 701.5, black, 0.6)
    p.line(904, 692, 994, 692, black, 0.3)
    p.line(904, 682, 904, 702, black, 0.4)
    p.line(994, 682, 994, 702, black, 0.4)


def C(cx, cy):
    px = 440 + cx / 4.0
    py = 725 + cy / 4.0
    return ((px - 253) / 0.6124, (py - 312) / 0.6124)


def draw_stairs(p, colored=True):
    x1, y1, x2, y2 = STAIR
    tread = RED if colored else Color(0.55, 0.55, 0.55)
    tw = 0.9
    if colored:
        p.rect(x1, y1, x2, y2, fill=None, stroke=Color(0.85, 0.2, 0.85), w=0.5)
    # well + landing
    wx1, wy1 = C(375, 385); wx2, wy2 = C(750, 765)
    p.rect(wx1, wy1, wx2, wy2, fill=white, stroke=Color(0.85, 0.2, 0.85) if colored else tread, w=0.5)
    lx1, ly1 = C(358, 370); lx2, ly2 = C(765, 780)
    p.rect(lx1, ly1, lx2, ly2, stroke=Color(0.85, 0.2, 0.85) if colored else tread, w=0.4)
    # top flight (vertical treads)
    for cx in (437, 510, 575, 642, 712):
        a = C(cx, 75); b = C(cx, 385)
        p.line(a[0], a[1], b[0], b[1], tread, tw)
    for cy in (480, 548, 618, 685, 755):
        a = C(72, cy); b = C(370, cy)
        p.line(a[0], a[1], b[0], b[1], tread, tw)
    for cy in (390, 462, 530, 600, 668, 735):
        a = C(770, cy); b = C(1050, cy)
        p.line(a[0], a[1], b[0], b[1], tread, tw)
    for cx in (418, 485, 553, 622, 692):
        a = C(cx, 765); b = C(cx, 1065)
        p.line(a[0], a[1], b[0], b[1], tread, tw)
    # step numbers
    G = Color(0, 0.6, 0)
    for n, (cx, cy) in zip((42, 41, 40, 39, 38), ((415, 340), (485, 340), (553, 340), (620, 340), (690, 340))):
        q = C(cx, cy); p.ptext(q[0], q[1], str(n), 6.5, color=G, rot=-90)
    for n, (cx, cy) in zip((37, 36, 35, 34, 33, 32), ((785, 350), (785, 420), (785, 500), (785, 570), (785, 640), (785, 705))):
        q = C(cx, cy); p.ptext(q[0], q[1], str(n), 6.5, color=G, rot=-90)
    for n, (cx, cy) in zip((22, 23, 24, 25, 26), ((335, 515), (335, 580), (335, 655), (335, 720), (335, 790))):
        q = C(cx, cy); p.ptext(q[0], q[1], str(n), 6.5, color=G, rot=-90)
    for n, (cx, cy) in zip((27, 28, 29, 30, 31), ((457, 805), (525, 805), (597, 805), (665, 805), (735, 805))):
        q = C(cx, cy); p.ptext(q[0], q[1], str(n), 6.5, color=G, rot=-90)
    # items near the door
    ax, ay = C(118, 125); bx, by = C(290, 300)
    p.rect(ax, ay, bx, by, stroke=Color(0.8, 0.1, 0.1), w=0.6)
    hx1, hy1 = C(225, 85); hx2, hy2 = C(372, 350)
    p.rect(hx1, hy1, hx2, hy2, fill=Color(1, 0.93, 0.93), stroke=Color(0.9, 0.5, 0.5), w=0.4)
    # zig-zag hatch
    n = 9
    for i in range(n):
        yy0 = hy1 + (hy2 - hy1) * i / n
        yy1 = hy1 + (hy2 - hy1) * (i + 0.5) / n
        p.line(hx1, yy0, hx2, yy1, Color(0.9, 0.5, 0.5), 0.3)
        p.line(hx2, yy1, hx1, hy1 + (hy2 - hy1) * (i + 1) / n, Color(0.9, 0.5, 0.5), 0.3)
    # door: opening 340..450, leaf along left jamb, swing arc
    p.rect(340, 682, 450, 702, fill=white)
    hx, hy = 344, 704
    p.line(hx, hy, hx, hy + 102, black, 0.8)
    p.arc(hx, hy, 102, 0, 90, black, 0.5)
    # door jambs
    p.line(340, 682, 340, 702, black, 0.5)
    p.line(450, 682, 450, 702, black, 0.5)


# ------------------------------------------------------------------ plan page (as drawn, with all dimensions)
def page_plan(p):
    c = p.c
    p.text(PW - 25, PH - 28, 'תוכנית קומה – מידות בס"מ', 22, 'DVB', anchor='r')
    p.text(PW - 25, PH - 38, 'שרטוט וקטורי בקנה מידה 1:40 על דף A2 – ניתן להגדיל בלי אובדן איכות. כל המידות מועתקו מהתוכנית שנשלחה.', 9, color=Color(.35, .35, .35), anchor='r')
    draw_walls(p)
    draw_window_left(p)
    draw_window_right(p)
    draw_stairs(p, True)
    # labels
    p.ptext(535, 955, 'חלל מדרגות', 11, 'DVB', anchor='c', bg=True)
    p.line(735, 480, 1025, 480, black, 1.6)   # front line of the 290x50 box
    # ---- dimension chains (as in the source drawing)
    # top: wall/partition chain and clear width
    p.dim_h([0, 20, 405, 425, 1025, 1045], -45, ['20', '385', '20', '600', '20'], ext=-8)
    p.dim_h([20, 1025], -85, ['1005'], ext=-48)
    # bottom overall
    p.dim_h([0, 1045], 1195, ['1045'], ext=1142)
    # left outer chains
    p.dim_v([0, 365, 695, 1130], -110, ['365', '330', '435'], ext=-8)
    p.dim_v([0, 1130], -150, ['1130'], ext=-8)
    # inner vertical chains (as in the plan)
    p.dim_v([0, 20, 375, 710, 1110, 1140], 65, ['20', '355', '335', '400', '30'], bg=True, size=7.5)
    p.dim_v([0, 20, 365, 685, 1110, 1140], 240, ['20', '345', '320', '425', '30'], bg=True, size=7.5)
    p.dim_v([0, 20, 530, 550, 682, 702, 1095, 1130], 831, ['20', '510', '20', ('132', 0.2), '20', '393', '35'], bg=True, size=7.5)
    # horizontal chains
    p.dim_h([20, 315, 340, 450, 735, 755, 910, 995, 1025], 617, ['295', '25', '110', '285', '20', '155', '85', '30'], size=7.5)
    p.dim_h([20, 315, 335, 735, 755, 1010, 1045, 1175, 1195], 921, ['295', '20', '400', '20', '255', '35', '130', '20'], size=7.5)
    p.dim_h([754, 904, 994, 1009], 756, ['150', '90', '15'], size=7.5)
    p.dim_h([735, 1025], 351, ['290'], size=7.5)
    p.dim_v([480, 530], 715, ['50'], size=7.5)
    p.dim_v([702, 1110], 714, ['405'], size=7.5)
    # door
    p.ptext(395, 676, '110', 7, bg=False)
    p.ptext(330, 748, '210', 7, rot=90)

    # clear sizes summary
    lines = ['מידות נקיות (בין פני קירות) לפי התוכנית:',
             '• אולם ראשי: רוחב 1005 ס"מ · עומק 510 ס"מ עד התיבה/קיר, 662 ס"מ עד קיר חלל המדרגות',
             '• פינה שמאלית (מתחת לחלון): 295 × 425 ס"מ, פתוחה לאולם',
             '• חלל מדרגות: 400 × 405 ס"מ – ללא תקרה',
             '• חדר ימני: 255 × 393 ס"מ (חלון 90 ס"מ בקיר העליון)',
             '• תיבה/ארגז ליד הקיר הימני: 290 × 50 ס"מ',
             '• חלון בקיר השמאלי: 335 ס"מ רוחב; קיר חיצוני 20 ס"מ (חלק תחתון/ימני 35 ס"מ)']
    for i, t in enumerate(lines):
        p.text(PW - 25, 170 - i * 8, t, 12 if i else 14, 'DVB' if i == 0 else 'DV', anchor='r')


# ------------------------------------------------------------------ ceiling computation
def grid_lines(poly, x0, y0):
    minx, miny, maxx, maxy = poly.bounds
    xs = []; x = x0
    while x - 60 > minx: x -= 60
    while x <= maxx + 1e-6:
        if x > minx + 1e-6: xs.append(x)
        x += 60
    ys = []; y = y0
    while y - 60 > miny: y -= 60
    while y <= maxy + 1e-6:
        if y > miny + 1e-6: ys.append(y)
        y += 60
    return xs, ys


def parts(g):
    if g.is_empty: return []
    if hasattr(g, 'geoms'): return [q for q in g.geoms if not q.is_empty]
    return [g]


def compute_zone(pts, x0, y0, main_first_even=True):
    poly = Polygon(pts)
    inner = poly.buffer(-0.05, join_style=2)
    xs, ys = grid_lines(poly, x0, y0)
    minx, miny, maxx, maxy = poly.bounds
    # tiles
    bx = [minx] + xs + [maxx]
    by = [miny] + ys + [maxy]
    full, cut, cut_shapes, full_shapes = 0, 0, [], []
    for i in range(len(bx) - 1):
        for j in range(len(by) - 1):
            cell = box(bx[i], by[j], bx[i + 1], by[j + 1])
            g = cell.intersection(poly)
            for q in parts(g):
                if q.geom_type != 'Polygon' or q.area < 1: continue
                if abs(q.area - 3600) < 0.5 and abs(cell.area - 3600) < 0.5:
                    full += 1; full_shapes.append(q)
                else:
                    cut += 1; cut_shapes.append(q)
    # tees. main lines = every second horizontal line starting with the first grid line (index even)
    ylines = [(k, y) for k, y in enumerate(ys)]
    # make first horizontal grid line within zone a main (k even)
    mains, crosses06 = [], []
    for k, y in ylines:
        ln = LineString([(minx - 1, y), (maxx + 1, y)]).intersection(inner)
        segs = [(min(q.coords[0][0], q.coords[-1][0]), max(q.coords[0][0], q.coords[-1][0])) for q in parts(ln) if q.length > 1]
        for a, b in segs:
            if k % 2 == 0:
                mains.append((y, a, b))
            else:
                # 0.6 tees: split at vertical grid lines
                cuts = [a] + [x for x in xs if a + 0.5 < x < b - 0.5] + [b]
                for u, v in zip(cuts[:-1], cuts[1:]):
                    if v - u > 1: crosses06.append((y, u, v))
    mainy = [y for k, y in ylines if k % 2 == 0]
    crosses12 = []
    for x in xs:
        ln = LineString([(x, miny - 1), (x, maxy + 1)]).intersection(inner)
        segs = [(min(q.coords[0][1], q.coords[-1][1]), max(q.coords[0][1], q.coords[-1][1])) for q in parts(ln) if q.length > 1]
        for a, b in segs:
            cuts = [a] + [y for y in mainy if a + 0.5 < y < b - 0.5] + [b]
            for u, v in zip(cuts[:-1], cuts[1:]):
                if v - u > 1: crosses12.append((x, u, v))
    return dict(poly=poly, xs=xs, ys=ys, full=full, cut=cut, cut_shapes=cut_shapes, mains=mains,
                c06=crosses06, c12=crosses12, area=poly.area / 1e4, perim=poly.exterior.length)


def stats(z):
    d = {}
    d['tiles_full'] = z['full']; d['tiles_cut'] = z['cut']; d['tiles'] = z['full'] + z['cut']
    d['area'] = z['area']; d['perim'] = z['perim'] / 100
    ml = [b - a for (_, a, b) in z['mains']]
    d['main_len'] = sum(ml) / 100
    d['main_pieces'] = sum(math.ceil(l / 360 - 1e-6) for l in ml)
    d['c12_full'] = sum(1 for (_, a, b) in z['c12'] if b - a > 119.5)
    d['c12_cut'] = sum(1 for (_, a, b) in z['c12'] if b - a <= 119.5)
    d['c12_len'] = sum(b - a for (_, a, b) in z['c12']) / 100
    d['c06_full'] = sum(1 for (_, a, b) in z['c06'] if b - a > 59.5)
    d['c06_cut'] = sum(1 for (_, a, b) in z['c06'] if b - a <= 59.5)
    d['c06_len'] = sum(b - a for (_, a, b) in z['c06']) / 100
    d['hangers'] = sum(max(2, math.ceil(l / 120) + 1) for l in ml)
    return d


# ------------------------------------------------------------------ ceiling page
def draw_zone(p, z):
    poly = z['poly']
    # tiles: cut pieces tinted
    for q in z['cut_shapes']:
        p.poly(list(q.exterior.coords), fill=Color(1.0, 0.90, 0.90))
    # clip lines to the zone
    for (y, a, b) in z['c06']:
        p.line(a, y, b, y, YELLOW, 1.3)
    for (x, a, b) in z['c12']:
        p.line(x, a, x, b, PURPLE, 1.3)
    for (y, a, b) in z['mains']:
        p.line(a, y, b, y, GREEN, 2.0)
        # 3.6 m splices
        pos = a + 360
        while pos < b - 1:
            p.c.saveState(); p.c.setStrokeColor(black); p.c.setLineWidth(0.7)
            p.c.line(X(pos), Y(y) - 2.4, X(pos), Y(y) + 2.4); p.c.restoreState()
            pos += 360
    # perimeter L
    p.poly(list(poly.exterior.coords), stroke=RED, w=2.6)


def page_ceiling(p, A, B):
    p.text(PW - 25, PH - 28, 'תוכנית תקרה אקוסטית – חלוקה ופרופילים', 22, 'DVB', anchor='r')
    p.text(PW - 25, PH - 38, 'אריחים 60×60 ס"מ · קנה מידה 1:40 (A2) · בחלל המדרגות אין תקרה', 9, color=Color(.35, .35, .35), anchor='r')
    draw_walls(p, WALL_L, Color(0.45, 0.45, 0.45))
    draw_window_left(p)
    draw_window_right(p)
    # stairs: no ceiling
    x1, y1, x2, y2 = STAIR
    p.rect(x1, y1, x2, y2, fill=white)
    draw_stairs(p, False)
    # hatch the void lightly
    p.c.saveState()
    cp = p.c.beginPath(); cp.rect(X(x1), Y(y2), L(x2 - x1), L(y2 - y1)); p.c.clipPath(cp, stroke=0, fill=0)
    for k in range(-600, 600, 30):
        p.line(x1 + k, y1, x1 + k + 408, y2, Color(0.8, 0.8, 0.8), 0.25)
    p.c.restoreState()
    p.rect(470, 800, 600, 850, fill=white)
    p.ptext(535, 825, 'חלל מדרגות', 10, 'DVB')
    p.ptext(535, 850, 'ללא תקרה', 10, 'DVB')
    draw_zone(p, A)
    draw_zone(p, B)
    # zone labels
    p.ptext(725, 250, 'אזור א׳ – אולם ופינה שמאלית', 12, 'DVB', bg=True)
    p.line(735, 480, 1025, 480, black, 1.6)
    p.ptext(882, 905, 'אזור ב׳', 12, 'DVB', bg=True)
    # dimension chains for the grid layout
    p.dim_h([20, 80, 980, 1025], -45, ['60', '15×60 = 900', '45'], ext=-8)
    p.dim_h([20, 80, 260, 315], 1170, ['60', '3×60 = 180', '55'], ext=1112, size=7.5)
    p.dim_v([20, 60, 660, 720, 1080, 1110], -45, ['40', '10×60 = 600', '60', '6×60 = 360', '30'], ext=-8, size=7.5)
    p.dim_h([755, 792.5, 972.5, 1010], 1150, ['37.5', '3×60 = 180', '37.5'], ext=1096, size=7.5)
    p.dim_v([702, 748.5, 1048.5, 1095], 1075, ['46.5', '5×60 = 300', '46.5'], ext=1015, size=7.5)


# ------------------------------------------------------------------ legend / table pages
def legend(p, A, B, y0=190):
    # y0 in mm from the bottom
    x = 25
    items = [(RED, 'פרופיל היקפי L', 3.0), (GREEN, 'פרופיל T24 – אורך 3.6 מ׳ (ראשי, כל 120 ס"מ)', 2.0),
             (PURPLE, 'פרופיל T24 – אורך 1.2 מ׳ (צולב, כל 60 ס"מ)', 1.5), (YELLOW, 'פרופיל T24 – אורך 0.6 מ׳ (צולב קצר)', 1.5)]
    p.text(PW - 25, y0 + 8, 'מקרא', 14, 'DVB', anchor='r')
    for i, (col, t, w) in enumerate(items):
        yy = y0 - i * 9
        p.c.saveState(); p.c.setStrokeColor(col); p.c.setLineWidth(w * 2)
        p.c.line((PW - 25) * mm, yy * mm, (PW - 55) * mm, yy * mm); p.c.restoreState()
        p.text(PW - 60, yy - 1.2, t, 11, anchor='r')
    yy = y0 - 4 * 9
    p.c.saveState(); p.c.setFillColor(Color(1, 0.9, 0.9)); p.c.setStrokeColor(Color(.6, .6, .6))
    p.c.rect((PW - 55) * mm, (yy - 2.5) * mm, 30 * mm, 5 * mm, stroke=1, fill=1); p.c.restoreState()
    p.text(PW - 60, yy - 1.2, 'אריח חתוך בשוליים (אריחים לבנים = שלמים 60×60)', 11, anchor='r')
    p.c.saveState(); p.c.setStrokeColor(black); p.c.setLineWidth(0.8)
    p.c.line((PW - 40) * mm, (yy - 9 - 2.4) * mm, (PW - 40) * mm, (yy - 9 + 2.4) * mm); p.c.restoreState()
    p.text(PW - 60, yy - 10.2, 'חיבור בין שני קטעי 3.6 מ׳ (פרופיל ראשי)', 11, anchor='r')


def table_page(p, A, B, sa, sb):
    p.text(PW - 25, PH - 30, 'כמויות חומר – תקרה אקוסטית', 24, 'DVB', anchor='r')
    p.text(PW - 25, PH - 42, 'החישוב נעשה אוטומטית מהשרטוט (כולל חיתוכים סביב קירות וקצוות). כל הכמויות נטו + תוספת פחת מומלצת.', 10, color=Color(.35, .35, .35), anchor='r')
    rows = []
    def pcs(n, waste): return math.ceil(n * (1 + waste))
    tot = lambda k: sa[k] + sb[k]
    rows.append(('חומר', 'אזור א׳ (אולם)', 'אזור ב׳ (חדר ימני)', 'סה"כ נטו', 'להזמנה (כולל פחת)'))
    rows.append(('שטח תקרה (מ"ר)', f"{sa['area']:.1f}", f"{sb['area']:.1f}", f"{tot('area'):.1f}", ''))
    rows.append(('אריחים שלמים 60×60', str(sa['tiles_full']), str(sb['tiles_full']), str(tot('tiles_full')), ''))
    rows.append(('אריחים חתוכים (שוליים)', str(sa['tiles_cut']), str(sb['tiles_cut']), str(tot('tiles_cut')), ''))
    rows.append(('סה"כ אריחים (יח׳)', str(sa['tiles']), str(sb['tiles']), str(tot('tiles')), f"{pcs(tot('tiles'), 0.07)}  (+7%)"))
    rows.append(('פרופיל היקפי L (מ׳)', f"{sa['perim']:.1f}", f"{sb['perim']:.1f}", f"{tot('perim'):.1f}", f"{math.ceil(tot('perim') * 1.1 / 3)} יח׳ × 3 מ׳"))
    rows.append(('T24 אורך 3.6 מ׳ (יח׳)', str(sa['main_pieces']), str(sb['main_pieces']), str(tot('main_pieces')), f"{pcs(tot('main_pieces'), 0.05)}"))
    rows.append(('T24 אורך 1.2 מ׳ – שלמים', str(sa['c12_full']), str(sb['c12_full']), str(tot('c12_full')), ''))
    rows.append(('T24 אורך 1.2 מ׳ – חיתוכי שוליים', str(sa['c12_cut']), str(sb['c12_cut']), str(tot('c12_cut')), ''))
    n12 = tot('c12_full') + math.ceil(tot('c12_cut') / 2)
    rows.append(('T24 אורך 1.2 מ׳ – סה"כ להזמנה', '', '', '', f"{pcs(n12, 0.05)}  (חתוכים נחתכים 2 מכל יחידה)"))
    rows.append(('T24 אורך 0.6 מ׳ – שלמים', str(sa['c06_full']), str(sb['c06_full']), str(tot('c06_full')), ''))
    rows.append(('T24 אורך 0.6 מ׳ – חיתוכי שוליים', str(sa['c06_cut']), str(sb['c06_cut']), str(tot('c06_cut')), ''))
    n06 = tot('c06_full') + math.ceil(tot('c06_cut') / 2)
    rows.append(('T24 אורך 0.6 מ׳ – סה"כ להזמנה', '', '', '', f"{pcs(n06, 0.05)}"))
    rows.append(('מתלים (מוט/חוט) – כל 120 ס"מ', str(sa['hangers']), str(sb['hangers']), str(tot('hangers')), f"{pcs(tot('hangers'), 0.1)}"))
    # draw table
    top = PH - 65
    rowh = 11
    colw = [95, 58, 58, 52, 95]
    x_right = PW - 25
    for ri, row in enumerate(rows):
        y = top - ri * rowh
        xr = x_right
        if ri == 0:
            p.c.saveState(); p.c.setFillColor(Color(0.9, 0.93, 0.98))
            p.c.rect((x_right - sum(colw)) * mm, (y - 3) * mm, sum(colw) * mm, rowh * mm, stroke=0, fill=1); p.c.restoreState()
        for ci, cell in enumerate(row):
            font = 'DVB' if (ri == 0 or ci == 0 and False) else 'DV'
            if ci == 0:
                p.text(xr - 3, y, cell, 11, font, anchor='r')
            else:
                p.text(xr - colw[ci] / 2, y, cell, 11, font, anchor='c')
            xr -= colw[ci]
        p.c.saveState(); p.c.setStrokeColor(Color(.75, .75, .75)); p.c.setLineWidth(0.4)
        p.c.line((x_right - sum(colw)) * mm, (y - 3) * mm, x_right * mm, (y - 3) * mm); p.c.restoreState()
    y = top - len(rows) * rowh - 12
    notes = [
        'הנחות והערות:',
        '• החלוקה: רשת 60×60. אזור א׳ – שוליים 60 (אריח שלם) ו-45 ס"מ בצדדים, 55 ס"מ מול קיר המדרגות, 40 ו-22 ס"מ בכיוון העומק. ליד הקיר החופשי נשארים פסים של 25 ו-15 ס"מ.',
        '• אזור ב׳ (255×393): שוליים סימטריים 37.5 ס"מ ו-46.5 ס"מ – בלי פסים צרים.',
        '• חלל המדרגות (400×408) לא נכלל בתקרה. מעל פתח הדלת של חלל המדרגות הקצה חופשי – דרוש סינר/פרופיל היקפי מחוזק.',
        '• התיבה 290×50 ליד הקיר הימני (מ-480 ועד 550 ס"מ מהקצה העליון) הוחסרה מהתקרה. אם זו נישה פתוחה שהתקרה עוברת מעליה – יש להוסיף כ-1.5 מ"ר.',
        '• חלון בקיר השמאלי: התקרה מגיעה עד פנים הקיר (x=20). פרטי החלון והמשקופים לפי התוכנית – יש לאמת בשטח.',
        '• פרופילים ראשיים (ירוק) כל 120 ס"מ לכיוון הציר הארוך, מתלים כל 120 ס"מ. תאורה/מיזוג/ספרינקלרים יש להתאים לרשת לפני הביצוע.',
        '• הכמויות מחושבות מהמידות הנקיות בשרטוט; סטיות עד 1–2 ס"מ בקירות לא משנות את הכמויות. לפני הזמנה יש למדוד בשטח.',
    ]
    for i, n in enumerate(notes):
        p.text(PW - 25, y - i * 8, n, 11 if i else 13, 'DVB' if i == 0 else 'DV', anchor='r')


def main():
    A = compute_zone(ZONE_A, **GRID_A)
    B = compute_zone(ZONE_B, **GRID_B)
    sa, sb = stats(A), stats(B)
    p = Pdf()
    page_plan(p)
    p.new_page()
    page_ceiling(p, A, B)
    legend(p, A, B, y0=170)
    p.new_page()
    table_page(p, A, B, sa, sb)
    p.save()
    return A, B, sa, sb


if __name__ == '__main__':
    A, B, sa, sb = main()
    print(sa); print(sb)
