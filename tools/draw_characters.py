"""Draws every character's sprite sheet, pixel by pixel. Poses are shared; features and colours are not."""
import json, math, os, sys
from PIL import Image

S, COLS = 48, 8
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'extension')
rgb = lambda d: {k: tuple(int(v[i:i + 2], 16) for i in (0, 2, 4)) + (255,) for k, v in d.items()}
C = rgb(dict(
    line='221f3d', body='6a6fa3', dark='515588', ear='444873', mane='f1ecff', mane2='c5bbe6',
    bolt='ffd84a', bolt2='f2a32c', eye='15132b', white='ffffff', glint='7d78c9', blush='f58fa8', nose='17152b',
    paper='fff0a3', paper2='e8c860', screen='8ce6ff', metal='8b90b3', metal2='5b5f84', pencil='f08a3c', book='c9485b', cloth='a9d4ff', cloth2='6f9fe0', cloth3='5580c4'))
WHO = 'thunder'          # the character being drawn
NIGHT = False            # pyjamas on?


class Frame:
    hat = None           # where a hat sits: middle of the head, and the brow line
    def __init__(self): self.px = {}

    def part(self, pts, fill, shade=None, outline=True, off=(1, 2)):
        pts = {p for p in pts if 0 <= p[0] < S and 0 <= p[1] < S}
        if outline:
            for x, y in pts:
                for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if q not in pts: self.px[q] = C['line']
        for x, y in pts:
            low = shade and (x + off[0], y + off[1]) not in pts
            self.px[(x, y)] = C[shade if low else fill]

    def dots(self, pts, colour):
        for p in pts: self.px[p] = C[colour]

    def image(self):
        im = Image.new('RGBA', (S, S))
        for (x, y), c in self.px.items():
            if 0 <= x < S and 0 <= y < S: im.putpixel((x, y), c)
        return im


def oval(cx, cy, rx, ry, tilt=0):
    a = math.radians(tilt); out = set()
    for y in range(S):
        for x in range(S):
            dx, dy = x - cx, y - cy
            u, v = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a)
            if (u / rx) ** 2 + (v / ry) ** 2 <= 1: out.add((x, y))
    return out


def box(x, y, w, h): return {(i, j) for i in range(x, x + w) for j in range(y, y + h)}
def rows(x, y, *lines): return {(x + i, y + j) for j, l in enumerate(lines) for i, ch in enumerate(l) if ch == '#'}


BOLT = ('....###', '...###.', '..###..', '.######', '...###.', '..###..', '.###...', '.##....', '.#.....')


def tail(f, x, y, lift=0):
    if WHO == 'pip': return
    if WHO == 'mochi':
        for i in range(9):
            t = i / 8
            f.part(oval(x + 8 - 5 * math.sin(t * 2.6) , y + 12 - lift * t - 12 * t, 1.9, 1.9), 'body' if i < 6 else 'patch', outline=True)
        for i in range(9):
            t = i / 8
            f.part(oval(x + 8 - 5 * math.sin(t * 2.6), y + 12 - lift * t - 12 * t, 1.6, 1.6), 'body' if i < 6 else 'patch', outline=False)
        return
    f.part(oval(x + 7, y + 11 - lift * 0.5, 3.6, 2.6), 'body', 'dark')
    pts = rows(x + 2, y + 2 - lift, *BOLT)
    f.part(pts, 'bolt', 'bolt2', off=(0, 1))


def leg(f, x, top, bottom, w=5, dark=False):
    f.part(box(x, top, w, bottom - top + 1) - {(x, bottom), (x + w - 1, bottom)}, 'dark' if dark else 'body', None if dark else 'dark', off=(1, 1))


def mane(f, cx, cy, w=11):
    if WHO == 'mochi':                                                                   # collar and bell
        f.part(oval(cx, cy - 1, w - 1, 2.4), 'collar', 'collar2', off=(0, 1)); f.part(oval(cx, cy + 2, 1.8, 1.8), 'bolt', 'bolt2', off=(0, 1)); return
    if WHO == 'pip':                                                                     # leaf scarf
        f.part(oval(cx, cy - 1, w, 2.6), 'collar', 'collar2', off=(0, 1)); f.part(rows(cx + 3, cy + 1, '####.', '#####', '.####', '..##.'), 'collar', 'collar2', off=(0, 1)); return
    pts = set()
    for i, (dx, dy, r) in enumerate(((-w, -1, 3.4), (-w + 5, 2, 4), (0, 3, 4.3), (w - 5, 2, 4), (w, -1, 3.4))):
        pts |= oval(cx + dx, cy + dy, r, r)
    pts |= oval(cx, cy - 1, w, 4)
    f.part(pts, 'mane', 'mane2', off=(0, 2))


def torso(f, pts, belly=()):
    f.part(pts, 'body', 'dark')
    if not NIGHT: return f.dots(belly, 'belly')
    for x, y in pts:
        f.px[(x, y)] = C['cloth3' if (x + 1, y + 2) not in pts else 'cloth2' if x % 4 == 0 else 'cloth']


def nightcap(f, cx, top):
    """A floppy cap that droops to the right, with a pompom."""
    cone = set()
    for j, (a, b) in enumerate(((-5, 5), (-4, 6), (-3, 7), (-1, 9), (2, 10))): cone |= box(cx + a, top - j, b - a + 1, 1)
    cone |= box(cx + 9, top - 4, 3, 4)
    f.part(cone, 'cloth', 'cloth3', off=(1, 1))
    f.part(oval(cx + 11, top + 1, 2, 2), 'white', 'mane2', off=(0, 1))
    f.part(box(cx - 6, top + 1, 13, 2), 'white', 'mane2', off=(0, 1))


def head(f, cx, cy, eyes='open', mouth='smile', ears=0, turn=0, look=(0, 0)):
    bare_head(f, cx, cy, eyes, mouth, ears, turn, look)
    f.hat = (round(cx + {'thunder': 0, 'mochi': -1, 'pip': 1}[WHO]), round(cy - {'thunder': 8, 'mochi': 8, 'pip': 11}[WHO]))
    if NIGHT: nightcap(f, f.hat[0], f.hat[1] - 2)


def bare_head(f, cx, cy, eyes='open', mouth='smile', ears=0, turn=0, look=(0, 0)):
    """turn shifts the face sideways: 0 is facing us, 2 is three-quarter view."""
    if WHO == 'mochi': return cat_head(f, cx, cy, eyes, mouth, ears, turn, look)
    if WHO == 'pip': return frog_head(f, cx, cy, eyes, mouth, ears, turn, look)
    f.part(oval(cx, cy, 12.4, 10.4), 'body', 'dark')
    f.dots(rows(cx - 2, cy - 12, '..#..', '.##..', '.###.', '####.'), 'body')           # tuft
    f.dots({(cx, cy - 13), (cx - 1, cy - 12), (cx - 2, cy - 11), (cx + 1, cy - 12), (cx + 2, cy - 11)}, 'line')
    for side in (-1, 1):                                                                 # ears
        ex = cx + side * 11 + (1 if turn and side < 0 else 0)
        f.part(oval(ex, cy - 2 - ears, 3.4, 6.6, side * (-16 - ears * 4)), 'ear')
    x, y = cx + turn, cy + 2
    f.dots(box(x - 10, y + 3, 3, 2) | box(x + 8, y + 3, 3, 2), 'blush')
    eye_pair(f, x, y, eyes, look)
    f.dots(rows(x - 1, y + 2, '###', '.#.'), 'nose')
    muzzle(f, x, y, mouth)


def eye_pair(f, x, y, eyes, look):
    for side, ex in ((-1, x - 7), (1, x + 4)):
        ex, ey = ex + look[0], y - 3 + look[1]
        if eyes == 'open':
            f.dots(rows(ex - 1, ey - 1, '.###.', '#####', '#####', '#####', '#####', '.###.'), 'eye')
            f.dots(rows(ex - 1, ey, '.##', '.##'), 'white'); f.dots({(ex + 2, ey + 2), (ex + 1, ey + 3), (ex + 2, ey + 3)}, 'glint')
        elif eyes == 'wide':
            f.dots(rows(ex - 2, ey - 2, '..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..'), 'white')
            f.dots(rows(ex, ey, '###', '###', '###'), 'eye'); f.dots({(ex, ey)}, 'white')
        elif eyes == 'happy': f.dots(rows(ex, ey + 1, '.##.', '#..#'), 'eye')
        elif eyes == 'shut': f.dots(rows(ex, ey + 2, '#..#', '.##.'), 'eye')


def muzzle(f, x, y, mouth):
    if mouth == 'smile': f.dots(rows(x - 2, y + 4, '#.#.#', '.#.#.'), 'line')
    elif mouth == 'open':
        f.dots(rows(x - 2, y + 4, '#####', '#####', '.###.'), 'line'); f.dots(rows(x - 1, y + 5, '###'), 'blush')
    elif mouth == 'o': f.dots(rows(x - 1, y + 4, '.#.', '###', '.#.'), 'line')
    elif mouth == 'yawn':
        f.dots(rows(x - 2, y + 3, '.###.', '#####', '#####', '#####', '.###.'), 'line'); f.dots(rows(x - 1, y + 6, '###'), 'blush')
    elif mouth == 'chew': f.dots(rows(x - 2, y + 4, '.###.'), 'line')


def cat_head(f, cx, cy, eyes, mouth, ears, turn, look):
    for side in (-1, 1):                                                                 # pointed ears, behind the head
        for fill, n, up in (('body', 9, 0), ('blush', 5, 3)):
            pts = {(cx + side * 8 + i, cy - 14 - ears // 2 + up + j) for j in range(n) for i in range(-(j // 2) - 1, j // 2 + 2)}
            f.part(pts, fill, outline=fill == 'body')
    f.part(oval(cx, cy + 0.5, 13, 10.2), 'body', 'dark')
    f.dots({p for p in oval(cx + 7, cy - 6, 6.4, 5.4) & oval(cx, cy + 0.5, 12.9, 10.1)}, 'patch')
    for i in (-3, 0, 3): f.dots(box(cx + i, cy - 9, 1, 3), 'patch')
    x, y = cx + turn, cy + 2
    f.dots(box(x - 10, y + 3, 3, 2) | box(x + 8, y + 3, 3, 2), 'blush')
    eye_pair(f, x, y, eyes, look)
    f.dots(rows(x - 1, y + 2, '###', '.#.'), 'nosepink')
    muzzle(f, x, y, mouth)
    f.dots({(cx - 14, y + 1), (cx - 15, y + 1), (cx - 14, y + 4), (cx - 15, y + 5), (cx + 14, y + 1), (cx + 15, y + 1), (cx + 14, y + 4), (cx + 15, y + 5)}, 'line')


def frog_head(f, cx, cy, eyes, mouth, ears, turn, look):
    x, y, ey = cx + turn, cy + 3, cy - 5 - ears // 2
    bumps = oval(x - 5.5, ey - 1, 5.4, 5.2) | oval(x + 5.5, ey - 1, 5.4, 5.2)
    f.part(bumps, 'body', 'dark')
    f.part(oval(cx, cy + 2.5, 13.4, 8.6), 'body', 'dark')
    f.dots(bumps & box(0, 0, S, max(0, cy - 3)), 'body')
    f.dots(oval(cx, cy + 7, 9, 3.4), 'belly')
    eye_pair(f, x, ey + 1, eyes, look)
    f.dots(box(x - 11, y + 2, 3, 2) | box(x + 9, y + 2, 3, 2), 'blush')
    f.dots({(x - 2, y), (x + 2, y)}, 'line')
    if mouth == 'smile': f.dots(rows(x - 5, y + 2, '#.........#', '.#.......#.', '..#######..'), 'line')
    elif mouth == 'none': f.dots(box(x - 3, y + 3, 7, 1), 'line')
    elif mouth == 'open':
        f.dots(rows(x - 4, y + 2, '#########', '#########', '.#######.', '..#####..'), 'line'); f.dots(rows(x - 2, y + 4, '#####'), 'blush')
    else: muzzle(f, x, y - 1, mouth)


def side(legs=(0, 0, 0, 0), bob=0, dx=0, dy=0, lift=0, squash=0, **face):
    """Walking view, facing right. legs: how far each foot is swung forward."""
    if WHO == 'pip': return front(((-6, 4), (6, 4)), bob=max(-1, min(3, bob + squash + dy // 3)), turn=2, **face)
    f = Frame(); b = bob + squash
    tail(f, 1, 19 + b, lift)
    for i, x in ((1, 14), (3, 28)): leg(f, x + legs[i], 37 + b, 46 - (1 if legs[i] > 1 else 0), dark=True)
    torso(f, oval(20, 35 + b, 12, 7.4))
    for i, x in ((0, 9), (2, 23)): leg(f, x + legs[i], 37 + b, 46 - (1 if legs[i] > 1 else 0))
    mane(f, 29 + dx // 2, 31 + b + dy // 2, 9)
    head(f, 31 + dx, 19 + b + dy, turn=2, **face)
    return f


def front(paws=((-6, 0), (6, 0)), bob=0, feet=True, dx=0, lift=0, behind=None, prop=None, hang=False, turn=0, **face):
    """Sitting view. paws: offsets from the belly; negative y lifts the paw."""
    f = Frame()
    if behind: behind(f)
    tail(f, 3, 23 + bob, lift)
    if WHO == 'pip':
        for x in (15, 33): f.part(oval(x, 41 + (1 if hang else 0), 4.6, 4.2), 'body', 'dark')
    torso(f, oval(24, 37 + bob, 9.4 if WHO != 'mochi' else 10.4, 8), oval(24, 39 + bob, 5.6, 5) if WHO != 'thunder' else ())
    if feet:
        for x in (16, 32): f.part(oval(x, 45 if not hang else 44, 4, 1.9 if not hang else 3), 'body' if WHO != 'pip' else 'foot', 'dark' if WHO != 'pip' else 'foot2', off=(0, 1))
    high = [p for p in paws if p[1] < -14]
    for px, py in high: arm(f, px, py, bob)
    mane(f, 24 + dx // 2, 31 + bob, 9)
    head(f, 24 + dx, 19 + bob, turn=turn, **face)
    if prop: prop(f)
    for p in paws:
        if p not in high: arm(f, *p, bob)
    return f


def arm(f, px, py, bob):
    x, y = 24 + px, 40 + bob + py
    if py < -14: f.part({(i, j) for i in range(x - 2, x + 3) for j in range(y, 34)}, 'body', 'dark', off=(1, 0))
    f.part(oval(x, y, 2.8, 2.6), 'body', 'dark', off=(0, 1))


def asleep(breath):
    f = Frame()
    if WHO == 'mochi':                                                                   # a loaf, tail wrapped round
        torso(f, oval(21, 37 - breath * 0.5, 16, 9 + breath * 0.5))
        if not NIGHT: f.dots(oval(15, 32, 6, 3.4) & oval(21, 37, 15, 8), 'patch')
        head(f, 31, 35, 'shut', 'none', -2)
        f.part(oval(13, 44, 9, 2.2), 'body', 'dark', off=(0, 1)); f.dots(oval(20, 44, 3, 1.8), 'patch')
        return f
    if WHO == 'pip':                                                                     # melted flat
        torso(f, oval(24, 40 - breath * 0.4, 17, 6 + breath * 0.4))
        head(f, 24, 34 - breath, 'shut', 'none')
        for x in (9, 39): f.part(oval(x, 45, 5, 1.8), 'foot', 'foot2', off=(0, 1))
        return f
    torso(f, oval(22, 38 - breath * 0.5, 17, 8 + breath * 0.5))
    for x, y, w in ((17, 34, 4), (21, 31, 4), (20, 39, 4.4)): f.part(oval(x, y, w, w), 'mane', 'mane2', off=(0, 2))
    f.part(oval(32, 37, 11, 8), 'body', 'dark')
    f.part(oval(23, 34, 3.2, 6, 24), 'ear'); f.part(oval(41, 36, 3, 6, -14), 'ear')
    f.dots(rows(26, 38, '#..#', '.##.') | rows(34, 38, '#..#', '.##.'), 'eye')
    f.dots(rows(31, 40, '##'), 'nose'); f.dots(box(24, 41, 3, 2) | box(37, 41, 3, 2), 'blush')
    f.hat = (31, 31)
    if NIGHT: nightcap(f, 31, 29)
    f.part(oval(14, 44, 7, 2), 'body', 'dark', off=(0, 1))
    f.part(rows(3, 35, *BOLT), 'bolt', 'bolt2', off=(0, 1))
    return f


def pad(f, x=18, y=37):
    f.part(box(x, y, 13, 9), 'paper', 'paper2', off=(0, 1))
    f.dots({(x + i, y) for i in range(1, 13, 2)}, 'metal2')
    f.dots(box(x + 2, y + 3, 8, 1) | box(x + 2, y + 5, 6, 1), 'paper2')


def pencil(x, y):
    def draw(f):
        pad(f)
        f.dots({(x + i, y - i) for i in range(6)}, 'pencil'); f.dots({(x + i + 1, y - i) for i in range(6)}, 'line')
        f.dots({(x, y)}, 'line')
    return draw


def laptop(glow):
    def draw(f):
        f.part(box(14, 35, 21, 10), 'metal', 'metal2', off=(0, 1))
        f.dots(rows(22, 37, *{'thunder': ('..##', '.##.', '####', '.##.', '##..'), 'mochi': ('##.##', '#####', '.###.', '..#..'), 'pip': ('..##', '.###', '###.', '#...')}[WHO]), {'thunder': 'bolt', 'mochi': 'blush', 'pip': 'body'}[WHO])
        f.part(box(11, 45, 27, 2), 'metal2')
        if glow: f.dots({(12, 33), (36, 33), (24, 33)}, 'screen')
    return draw


def crumbs(n):
    def draw(f):
        if n == 0: pad(f, 18, 29)
        else: f.dots({(15, 36), (33, 38), (19, 42), (30, 34), (35, 43)}, 'paper')
    return draw


def book(turning):
    def draw(f):
        f.part(box(13, 35, 23, 10), 'book'); f.dots(box(15, 34, 9, 9) | box(25, 34, 9, 9), 'paper'); f.dots(box(24, 34, 1, 11), 'line')
        f.dots({(x, y) for y in (36, 38, 40) for x in (*range(16, 22), *range(27, 33))}, 'paper2')
        if turning: f.part(rows(23, 29, '...##', '..###', '.####', '####.', '###..', '##...'), 'white', 'mane2')
    return draw


def mug(x, y):
    def draw(f):
        f.part(box(x + 7, y + 1, 3, 5), 'white'); f.dots(box(x + 7, y + 2, 2, 3), 'line')
        f.part(box(x, y, 7, 7), 'white', 'mane2', off=(1, 1)); f.dots(box(x, y, 7, 1), 'pencil')
    return draw


down = ((-5, 4), (5, 4))

def poses():
    return {
        'idle': (900, [side(), side(bob=1), side(), side(eyes='shut')]),
        'look': (1000, [side(look=(0, -1), dy=-1), side(), side(look=(0, 1), dy=1)]),
        'walk': (130, [side((3, -3, -3, 3), lift=1), side((0, 0, 0, 0), bob=-1), side((-3, 3, 3, -3), lift=1), side((0, 0, 0, 0), bob=-1)]),
        'climb': (170, [front(((-3, -39), (4, -35)), bob=3, hang=True, look=(0, -1)), front(((-3, -34), (4, -38)), bob=2, hang=True, look=(0, -1))]),
        'sit': (900, [front(down), front(down, bob=1), front(down, lift=1), front(down, eyes='shut')]),
        'sniff': (220, [side(dx=1, dy=8, eyes='shut', mouth='none'), side(dx=2, dy=9, eyes='shut', mouth='none')]),
        'signature': (160, [side(lift=2, eyes='happy', mouth='open'), side(lift=4, bob=-1, eyes='happy', mouth='open')]),
        'dance': (220, [front(((-13, -12), (9, -3)), dx=-2, eyes='happy', mouth='open'), front(((-9, -3), (13, -12)), dx=2, lift=2, bob=-1, eyes='happy', mouth='open')]),
        'yawn': (500, [front(down, eyes='shut', mouth='o'), front(((-5, 4), (4, -9)), bob=-1, eyes='shut', mouth='yawn'), front(((-5, 4), (4, -9)), bob=-1, eyes='shut', mouth='yawn')]),
        'sleep': (1100, [asleep(0), asleep(1)]),
        'stretch': (650, [side((3, 3, 4, 4), squash=3, dy=1, lift=2, eyes='shut', mouth='yawn'), side(bob=-1, eyes='happy', lift=2)]),
        'notepad': (900, [front(((-7, 1), (7, 1)), prop=pad), front(((-7, 1), (7, 1)), prop=pad, look=(0, 1)), front(((-7, 1), (7, 1)), prop=pad, eyes='shut')]),
        'think': (420, [front(((-7, 1), (5, -9)), prop=pad, look=(1, -1), mouth='none', dx=1), front(((-7, 1), (4, -8)), prop=pad, look=(1, -1), mouth='none', dx=1, bob=1)]),
        'idea': (260, [front(((-7, 1), (13, -14)), prop=pad, eyes='wide', mouth='open', ears=1), front(((-7, 1), (13, -13)), bob=-1, prop=pad, eyes='happy', mouth='open', ears=2)]),
        'compute': (150, [front(((-8, 3), (8, 5)), prop=laptop(1), look=(0, 1), mouth='none'), front(((-8, 5), (8, 3)), prop=laptop(0), look=(0, 1), mouth='none')]),
        'banner': (280, [front(((-15, -20), (15, -20)), eyes='happy', mouth='open'), front(((-15, -22), (15, -22)), bob=-1, lift=2, eyes='open', mouth='open')]),
        'startled': (140, [front(((-10, -5), (10, -5)), eyes='wide', mouth='o', ears=3), front(((-11, -6), (11, -6)), bob=-1, eyes='wide', mouth='o', ears=3)]),
        'pet': (260, [front(down, eyes='happy', dx=-1), front(down, eyes='happy', dx=1, lift=2, mouth='open')]),
        'eat': (260, [front(((-7, -7), (7, -7)), prop=crumbs(0), eyes='happy', mouth='open'), front(((-7, -4), (7, -4)), prop=crumbs(1), eyes='happy', mouth='chew'), front(((-7, -4), (7, -4)), bob=1, prop=crumbs(1), eyes='happy', mouth='open')]),
        'dangle': (240, [front(((-12, -4), (12, -8)), hang=True, eyes='wide', mouth='o', dx=-1), front(((-12, -8), (12, -4)), hang=True, eyes='wide', mouth='o', dx=1)]),
        'fall': (110, [front(((-15, -14), (15, -14)), hang=True, eyes='wide', mouth='open', ears=4), front(((-15, -11), (15, -11)), hang=True, eyes='wide', mouth='open', ears=3)]),
        'deliver': (260, [front(((-7, 1), (13, -14)), eyes='happy', mouth='open', lift=1), front(((-7, 1), (15, -9)), dx=1, eyes='open', mouth='open', look=(1, -1)), front(down, eyes='open', look=(1, -1)), front(down, eyes='happy', mouth='open')], True),
        'read': (1300, [front(((-9, 2), (9, 2)), prop=book(0), look=(-1, 1), mouth='none'), front(((-9, 2), (9, 2)), prop=book(0), look=(0, 1), mouth='none'), front(((-9, 2), (9, 2)), prop=book(0), look=(1, 1), mouth='none'), front(((-9, 2), (3, -6)), prop=book(1), look=(0, 1), mouth='smile')]),
        'celebrate': (190, [front(((-14, -14), (14, -14)), bob=-1, hang=True, eyes='happy', mouth='open', ears=2, lift=2), front(((-13, -8), (13, -8)), bob=1, eyes='happy', mouth='open')]),
        'coffee': (800, [front(((-5, 2), (5, 2)), prop=mug(20, 36)), front(((-5, 2), (5, 2)), prop=mug(20, 36), eyes='happy'), front(((-5, -8), (5, -8)), prop=mug(20, 26), eyes='shut', mouth='none'), front(((-5, -8), (5, -8)), prop=mug(20, 26), eyes='shut', mouth='none'), front(((-5, 2), (5, 2)), prop=mug(20, 36), eyes='happy', mouth='open')]),
    }


def own_poses():
    """Moves only this character has. A third item of True plays it once and holds the end."""
    if WHO == 'mochi':
        ready, nudge = side(look=(1, 1)), side((0, 0, 8, 0), look=(1, 1), dx=1)
        return {'signature': (160, [ready, nudge, ready, nudge, ready, nudge, side((0, 0, 9, 0), dx=1, look=(1, 1)), side(look=(1, 1), dy=1), side(look=(1, 1), dy=1), side(eyes='happy'), side(eyes='happy', lift=2)], True)}
    if WHO == 'pip':
        crouch = front(((-6, 4), (6, 4)), bob=3, turn=2)
        leap = front(((-12, -8), (12, -8)), bob=-1, hang=True, turn=2, mouth='open')
        watch = lambda x, y: front(((-6, 4), (6, 4)), look=(x, y))
        gulp = [front(((-6, 4), (6, 4)), mouth='chew', eyes='happy'), front(((-6, 4), (6, 4)), bob=1, eyes='happy')]
        return {'walk': (280, [crouch, leap]), 'signature': (250, [watch(1, -1), watch(0, -1), watch(1, 0), watch(1, -1), watch(0, -1), watch(1, -1), front(((-6, 4), (6, 4)), mouth='open', eyes='wide'), *gulp, *gulp], True)}
    return {}


CAST = {
    'thunder': (dict(name='Thunder', about='A storm-cloud puppy with a spark in his tail.', gait='walk', signature='spark', startled='rain'), {}),
    'mochi': (dict(name='Mochi', about='A round cream cat. No cup is safe on a ledge.', gait='walk', signature='cup', startled='alarm'),
              dict(body='fff0d2', dark='eccb9c', belly='fffaf0', patch='e79a55', collar='e8505f', collar2='b8324a', nosepink='e8748c', cloth='cdb8fa', cloth2='9d82dd', cloth3='8369c4')),
    'pip': (dict(name='Pip', about='A little green frog who hops everywhere and snacks on flies.', gait='hop', signature='fly', startled='alarm'),
            dict(body='7fce6a', dark='55a552', belly='e6f7bd', collar='ff9b4a', collar2='d8702c', foot='ffc04d', foot2='e0912f', cloth='ffc6d5', cloth2='ee8fac', cloth3='d6718f')),
}
BASE = dict(C)
for WHO, (about, colours) in CAST.items():
    C.clear(); C.update(BASE); C.update(rgb(colours))
    pack = {**about, 'frame': S, 'columns': COLS, 'animations': {}}
    where = os.path.join(OUT, 'characters', WHO); os.makedirs(where, exist_ok=True)
    for NIGHT, file in ((False, 'sheet'), (True, 'night')):     # same frames in the same places, dressed differently
        frames, hats = [], []
        for name, (ms, items, *once) in {**poses(), **own_poses()}.items():
            pack['animations'][name] = {'ms': ms, 'frames': list(range(len(frames), len(frames) + len(items))), **({'once': True} if once else {})}
            frames += [i.image() for i in items]; hats += [i.hat for i in items]
        sheet = Image.new('RGBA', (S * COLS, S * math.ceil(len(frames) / COLS)))
        for i, im in enumerate(frames): sheet.paste(im, (i % COLS * S, i // COLS * S))
        sheet.save(os.path.join(where, f'{file}.png'), optimize=True)
        if len(sys.argv) > 1:                        # enlarged previews for checking by eye
            view = Image.new('RGBA', sheet.size, (232, 238, 245, 255)); view.alpha_composite(sheet)
            view.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save(os.path.join(sys.argv[1], f'{WHO}-{file}.png'))
    pack['hats'] = hats
    json.dump(pack, open(os.path.join(where, 'pack.json'), 'w'), separators=(',', ':'))
    print(WHO, len(frames), 'frames')
json.dump(list(CAST), open(os.path.join(OUT, 'characters', 'index.json'), 'w'))

WHO, NIGHT = 'thunder', False; C.clear(); C.update(BASE)
os.makedirs(os.path.join(OUT, 'icons'), exist_ok=True)
face = Frame(); head(face, 24, 22, ears=0); icon = face.image().crop((8, 6, 40, 38))
for n in (16, 32, 48, 128): icon.resize((n, n), Image.NEAREST if n % 32 == 0 else Image.LANCZOS).save(os.path.join(OUT, 'icons', f'{n}.png'))

