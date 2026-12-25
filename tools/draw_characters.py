"""Draws every character's sprite sheet, pixel by pixel. Poses are shared; features and colours are not."""
import json, math, os, sys
from PIL import Image

S, COLS = 48, 8
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'extension')
rgb = lambda d: {k: tuple(int(v[i:i + 2], 16) for i in (0, 2, 4)) + (255,) for k, v in d.items()}
C = rgb(dict(
    line='221f3d', body='6a6fa3', dark='515588', ear='444873', mane='f1ecff', mane2='c5bbe6',
    bolt='ffd84a', bolt2='f2a32c', eye='15132b', white='ffffff', glint='7d78c9', blush='f58fa8', nose='17152b',
    paper='fff0a3', paper2='e8c860', screen='8ce6ff', metal='8b90b3', metal2='5b5f84', pencil='f08a3c', book='c9485b', cloth='a9d4ff', cloth2='6f9fe0', cloth3='5580c4', biscuit='dfa35c', biscuit2='b87a3a'))
WHO = 'thunder'          # the character being drawn
NIGHT = False            # pyjamas on?
BARE = False             # without the collar or scarf the character comes with


class Frame:
    hat = None           # where a hat sits: middle of the head, and the brow line
    neck = eyes = body = None   # where neckwear, glasses, and clothes with things on the back go
    kind = 0             # 0 seen from the front, 1 from the side, 2 lying down
    layer = 0            # what is being drawn: 1 body, 2 collar, 3 head, 4 in front of both. Clothes use this to tuck in behind paws and notepads.
    def __init__(self): self.px, self.tag = {}, {}

    def part(self, pts, fill, shade=None, outline=True, off=(1, 2)):
        pts = {p for p in pts if 0 <= p[0] < S and 0 <= p[1] < S}
        if outline:
            for x, y in pts:
                for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if q not in pts: self.px[q] = C['line']; self.tag[q] = self.layer if self.layer > 1 else 0
        for x, y in pts:
            low = shade and (x + off[0], y + off[1]) not in pts
            self.px[(x, y)] = C[shade if low else fill]; self.tag[(x, y)] = self.layer

    def dots(self, pts, colour):
        for p in pts: self.px[p] = C[colour]; self.tag[p] = self.layer

    def fit(self, bare):
        """Red: the layer at each spot. Green: the same without the collar, for when something else is worn there."""
        im = Image.new('RGBA', (S, S))
        for x, y in self.tag.keys() | bare.tag.keys():
            if 0 <= x < S and 0 <= y < S: im.putpixel((x, y), (self.tag.get((x, y), 0) * 50, bare.tag.get((x, y), 0) * 50, 0, 255))
        return im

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
    if WHO in ('pip', 'pebble'): return
    if WHO == 'clover': return f.part(oval(x + 9, y + 17 - lift, 4, 3.8), 'body', 'dark')     # cotton ball
    if WHO == 'sunny': return f.part(rows(x + 7, y + 13 - lift, '##....', '####..', '######', '.#####', '..####'), 'body', 'dark')
    if WHO == 'nova':                                                                    # little wings, and a tail with a golden tip
        for way in (-1, 1) if f.kind == 0 else (-1,):
            wx, wy = (24 + way * 9, y + 9) if f.kind == 0 else (x + 15, y + 8)
            wing = ('......##', '...#####', '.#######', '########', '########', '##.#####', '#..##.##', '...#...#')
            f.part({(wx + way * (7 - i) + (0 if way > 0 else 0), wy - 4 - lift // 2 + j) for j, l in enumerate(wing) for i, ch in enumerate(l) if ch == '#'}, 'wing', 'wing2')
        for i in range(9): f.part(oval(x + 10 - 6 * math.sin(i / 8 * 2.2), y + 18 - (10 + lift) * i / 8, 2.5 - i * 0.12, 2.5 - i * 0.12), 'body', 'dark')
        for i in range(9): f.part(oval(x + 10 - 6 * math.sin(i / 8 * 2.2), y + 18 - (10 + lift) * i / 8, 2.1 - i * 0.12, 2.1 - i * 0.12), 'body', outline=False)
        return f.part(rows(x + 2, y + 2 - lift, '..#..', '.###.', '#####', '#####', '.###.'), 'horn', 'horn2', off=(0, 1))
    if WHO == 'boba':                                                                    # a finned paddle
        f.part(oval(x + 6, y + 12 - lift, 6.4, 5, 35), 'gill', 'gill2'); f.part(oval(x + 8, y + 14 - lift * 0.7, 5.6, 2.8, 35), 'body', 'dark', outline=False); return
    if WHO == 'maple':                                                                   # big, bushy and striped
        ring = [(oval(x + 9 - 5.4 * math.sin(i / 11 * 2.5), y + 15 - (13 + lift) * i / 11, 3.8, 3.8), i) for i in range(12)]
        f.part(set().union(*(p for p, _ in ring)), 'body', 'dark')
        for p, i in ring: f.dots({q for q in p if 0 <= q[0] < S}, 'limb' if i > 9 else 'stripe' if i % 4 > 1 else 'body')
        return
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
    fill, shade = ('limb', 'limb2') if 'limb' in C else ('body', 'dark')
    f.part(box(x, top, w, bottom - top + 1) - {(x, bottom), (x + w - 1, bottom)}, shade if dark else fill, None if dark else shade, off=(1, 1))


def mane(f, cx, cy, w=11):
    f.neck = (round(cx), round(cy))
    if BARE and WHO != 'thunder': return                                                 # his is fur
    f.layer = 2; collar(f, cx, cy, w); f.layer = 0


def collar(f, cx, cy, w):
    if WHO == 'mochi':                                                                   # collar and bell
        f.part(oval(cx, cy - 1, w - 1, 2.4), 'collar', 'collar2', off=(0, 1)); f.part(oval(cx, cy + 2, 1.8, 1.8), 'bolt', 'bolt2', off=(0, 1)); return
    if WHO == 'pip':                                                                     # leaf scarf
        f.part(oval(cx, cy - 1, w, 2.6), 'collar', 'collar2', off=(0, 1)); f.part(rows(cx + 3, cy + 1, '####.', '#####', '.####', '..##.'), 'collar', 'collar2', off=(0, 1)); return
    if WHO == 'clover':                                                                  # ribbon with a four-leaf clover
        f.part(oval(cx, cy - 1, w - 2, 2.2), 'collar', 'collar2', off=(0, 1)); f.part(rows(cx - 3, cy - 1, '.##.##.', '#######', '.#####.', '#######', '.##.##.'), 'collar', 'collar2', off=(0, 1)); f.dots({(cx, cy + 1)}, 'belly'); return
    if WHO == 'pebble':                                                                  # striped winter scarf
        f.part(oval(cx, cy - 1, w, 2.8), 'collar', 'collar2', off=(0, 1)); f.part(rows(cx - 8, cy, '####', '####', '####', '####', '####', '#.#.'), 'collar', 'collar2', off=(0, 1))
        f.dots(box(cx - 8, cy + 2, 4, 1) | box(cx - 2, cy - 2, 2, 3) | box(cx + 4, cy - 2, 2, 3), 'white'); return
    if WHO == 'maple':                                                                   # bandana
        f.part(oval(cx, cy - 1, w, 2.4) | rows(cx - 5, cy, '###########', '.#########.', '..#######..', '...#####...', '....###....'), 'collar', 'collar2', off=(0, 1)); f.dots({(cx - 3, cy + 1), (cx + 3, cy + 1), (cx, cy + 3)}, 'white'); return
    if WHO == 'boba':                                                                    # one tapioca pearl on a string
        f.part(oval(cx, cy - 1, w - 2, 1.8), 'collar', 'collar2', off=(0, 1)); f.part(oval(cx, cy + 2, 2.4, 2.4), 'pearl'); f.dots({(cx - 1, cy + 1)}, 'white'); return
    if WHO == 'sunny':                                                                   # sailor bow
        f.part(oval(cx, cy - 1, w - 1, 2.2), 'collar', 'collar2', off=(0, 1)); f.part(rows(cx - 5, cy - 1, '##.......##', '####...####', '###########', '####...####', '##.......##'), 'collar', 'collar2', off=(0, 1)); f.dots(box(cx - 1, cy, 3, 3), 'white'); return
    if WHO == 'nova':                                                                    # a star on a ribbon
        f.part(oval(cx, cy - 1, w - 1, 2), 'collar', 'collar2', off=(0, 1)); f.part(rows(cx - 3, cy - 1, '...#...', '..###..', '#######', '.#####.', '.##.##.'), 'horn', 'horn2', off=(0, 1)); return
    pts = set()
    for i, (dx, dy, r) in enumerate(((-w, -1, 3.4), (-w + 5, 2, 4), (0, 3, 4.3), (w - 5, 2, 4), (w, -1, 3.4))):
        pts |= oval(cx + dx, cy + dy, r, r)
    pts |= oval(cx, cy - 1, w, 4)
    f.part(pts, 'mane', 'mane2', off=(0, 2))


def torso(f, pts, belly=()):
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    f.body = (round((min(xs) + max(xs)) / 2), round((min(ys) + max(ys)) / 2)); f.layer = 1
    f.part(pts, 'body', 'dark'); f.dots(belly if not NIGHT else (), 'belly'); f.layer = 0
    if not NIGHT: return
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
    f.layer = 3; bare_head(f, cx, cy, eyes, mouth, ears, turn, look); f.layer = 4
    dx, up = {'mochi': (-1, 8), 'pip': (1, 11), 'clover': (0, 6)}.get(WHO, (0, 8))
    f.hat = (round(cx + dx), round(cy - up))
    if NIGHT: nightcap(f, f.hat[0], f.hat[1] - 2)


def bare_head(f, cx, cy, eyes='open', mouth='smile', ears=0, turn=0, look=(0, 0)):
    """turn shifts the face sideways: 0 is facing us, 2 is three-quarter view."""
    if WHO == 'mochi': return cat_head(f, cx, cy, eyes, mouth, ears, turn, look)
    if WHO == 'pip': return frog_head(f, cx, cy, eyes, mouth, ears, turn, look)
    if WHO == 'clover': return bunny_head(f, cx, cy, eyes, mouth, ears, turn, look)
    if WHO in ('pebble', 'sunny'): return bird_head(f, cx, cy, eyes, mouth, ears, turn, look)
    if WHO == 'maple': return panda_head(f, cx, cy, eyes, mouth, ears, turn, look)
    if WHO == 'nova': return dragon_head(f, cx, cy, eyes, mouth, ears, turn, look)
    if WHO == 'boba': return axolotl_head(f, cx, cy, eyes, mouth, ears, turn, look)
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
    f.eyes = (round(x), round(y))
    for side, ex in ((-1, x - 7), (1, x + 4)):
        ex, ey = ex + look[0], y - 3 + look[1]
        if eyes == 'open':
            f.dots(rows(ex - 1, ey - 1, '.###.', '#####', '#####', '#####', '#####', '.###.'), 'eye')
            f.dots(rows(ex - 1, ey, '.##', '.##'), 'white'); f.dots({(ex + 2, ey + 2), (ex + 1, ey + 3), (ex + 2, ey + 3)}, 'glint')
        elif eyes == 'wide' and WHO in ('clover', 'pebble'):                             # white eyes would vanish on a white face
            f.dots(rows(ex - 2, ey - 2, '..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..'), 'eye')
            f.dots(box(ex - 1, ey - 1, 3, 3) | {(ex + 3, ey + 3)}, 'white'); f.dots({(ex + 2, ey + 3), (ex + 3, ey + 2)}, 'glint')
        elif eyes == 'wide':
            f.dots(rows(ex - 2, ey - 2, '..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..'), 'white')
            f.dots(rows(ex, ey, '###', '###', '###'), 'eye'); f.dots({(ex, ey)}, 'white')
        elif eyes == 'dizzy': f.dots(rows(ex - 1, ey, '#...#', '.#.#.', '..#..', '.#.#.', '#...#'), 'eye')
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


def bunny_head(f, cx, cy, eyes, mouth, ears, turn, look):
    inside = box(0, 1, S, S)
    for side in (-1, 1):                                                                 # long ears; the far one flops at the tip
        ex, top = cx + side * 6, cy - 13 - ears // 2
        if side < 0 or ears > 1: outer, inner = oval(ex, top + 1, 3.4, 8.4, side * 8), oval(ex, top + 2, 1.5, 5.6, side * 8)
        else: outer, inner = oval(ex, top + 3, 3.4, 6.6, 8) | oval(ex + 4, top - 1, 5, 3, 24), oval(ex, top + 4, 1.4, 4, 8)
        f.part(outer & inside, 'body', 'dark'); f.dots(inner & inside, 'inner')
    face = oval(cx, cy + 1.5, 12.8, 9.4)
    f.part(face, 'body', 'dark')
    x, y = cx + turn, cy + 3
    f.dots((box(x - 11, y + 2, 4, 2) | box(x + 8, y + 2, 4, 2)) & face, 'blush')
    eye_pair(f, x, y, eyes, look)
    f.dots(rows(x - 1, y + 2, '###', '.#.'), 'nosepink')
    muzzle(f, x, y, mouth)


def bird_head(f, cx, cy, eyes, mouth, ears, turn, look):
    x, y = cx + turn, cy + 2
    skull = oval(cx, cy + 0.5, 12.4, 10.4)
    if WHO == 'sunny':                                                                   # three silly feathers
        f.part(rows(cx - 3, cy - 14 - ears // 2, '.##....', '..##.##', '...###.', '..####.', '..###..', '..###..', '..###..'), 'body', 'dark', off=(1, 0))
        f.part(skull, 'body', 'dark')
    else:                                                                                # dark hood, white heart-shaped face
        f.part(rows(cx - 1, cy - 12 - ears // 2, '#.##', '###.', '.##.', '.##.'), 'hood')
        f.part(skull, 'hood', 'hood2')
        f.dots((oval(x - 5, y - 1, 5.8, 6) | oval(x + 5, y - 1, 5.8, 6) | oval(x, y + 3, 9.4, 5.4)) & oval(cx, cy + 0.5, 11.6, 9.6), 'white')
    f.dots((box(x - 10, y + 3, 3, 2) | box(x + 8, y + 3, 3, 2)) & skull, 'blush')
    eye_pair(f, x, y, eyes, look)
    w = 3 if WHO == 'sunny' else 2                                                       # beak: broad for a duck, small for a penguin
    if mouth in ('open', 'yawn', 'o'):
        deep = {'open': 2, 'yawn': 3, 'o': 1}[mouth]
        f.part(box(x - w, y + 2, 2 * w + 1, 2) | box(x - w + 1, y + 4, 2 * w - 1, deep + 1), 'beak', 'beak2', off=(0, 1))
        f.dots(box(x - w + 1, y + 4, 2 * w - 1, deep), 'tongue')
    else:
        f.part(box(x - w + 1, y + 2, 2 * w - 1, 1) | box(x - w, y + 3, 2 * w + 1, 1) | box(x - w + 1, y + 4, 2 * w - 1, 1), 'beak', 'beak2', off=(0, 1))
        if mouth == 'chew': f.dots(box(x - w, y + 3, 2 * w + 1, 1), 'beak2')


def panda_head(f, cx, cy, eyes, mouth, ears, turn, look):
    for side in (-1, 1):                                                                 # round ears with white fluff
        f.part(oval(cx + side * 9.5, cy - 8 - ears // 2, 4.4, 4.6), 'cream', 'stripe'); f.dots(oval(cx + side * 9, cy - 7 - ears // 2, 2, 2.4), 'limb')
    f.part(oval(cx, cy + 0.5, 13.2, 10.2), 'body', 'dark')
    x, y = cx + turn, cy + 2
    inside = oval(cx, cy + 0.5, 13.2, 10.2)
    f.dots((oval(x - 10.5, y + 3.5, 4.2, 4) | oval(x + 10.5, y + 3.5, 4.2, 4) | oval(x, y + 4, 4.8, 3.8)) & inside, 'cream')
    f.dots((oval(x - 6, y - 7, 2.6, 1.4) | oval(x + 6, y - 7, 2.6, 1.4)) & inside, 'cream')  # eyebrows
    f.dots((box(x - 11, y + 3, 3, 2) | box(x + 9, y + 3, 3, 2)) & inside, 'blush')
    eye_pair(f, x, y, eyes, look)
    f.dots(rows(x - 1, y + 2, '###', '.#.'), 'nose')
    muzzle(f, x, y, mouth)


def axolotl_head(f, cx, cy, eyes, mouth, ears, turn, look):
    for side in (-1, 1):                                                                 # three feathery gills each side
        for up, out in ((-7, 14), (-1, 15), (5, 14)):
            tip = (cx + side * out, cy + up - 2 - ears)
            stalk = set().union(*(oval(cx + side * 9 + (tip[0] - cx - side * 9) * t / 5, cy + up + (tip[1] - cy - up) * t / 5, 1.7, 1.7) for t in range(6)))
            f.part(stalk, 'gill', 'gill2', off=(0, 1)); f.dots({(tip[0], tip[1]), (tip[0] - side * 3, tip[1] + 1)}, 'inner')
    f.part(oval(cx, cy + 1, 12.2, 9.6), 'body', 'dark')
    x, y = cx + turn, cy + 3
    f.dots(oval(cx - 3, cy - 5, 3, 1.4), 'belly')
    f.dots(box(x - 10, y + 2, 3, 2) | box(x + 8, y + 2, 3, 2), 'blush')
    eye_pair(f, x, y, eyes, look)
    if mouth == 'smile': f.dots(rows(x - 3, y + 2, '#..#..#', '.##.##.'), 'line')
    elif mouth == 'none': f.dots(box(x - 1, y + 3, 3, 1), 'line')
    else: muzzle(f, x, y - 1, mouth)


def dragon_head(f, cx, cy, eyes, mouth, ears, turn, look):
    up = ears // 2
    for side in (-1, 1):                                                                 # frilly ears, then stubby horns
        f.part({(cx + side * (10 + i), cy - 4 - up + j) for j, l in enumerate(('....##', '..####', '######', '#####.', '######', '.###..')) for i, ch in enumerate(l) if ch == '#'}, 'wing', 'wing2')
        f.part({(cx + side * (4 + i), cy - 14 - up + j) for j, l in enumerate(('...##', '..###', '.###.', '####.', '####.', '####.')) for i, ch in enumerate(l) if ch == '#'}, 'horn', 'horn2')
    f.part(oval(cx, cy + 0.5, 12.6, 10.2), 'body', 'dark')
    x, y = cx + turn, cy + 2
    f.dots(rows(cx - 1, cy - 8, '.#.', '###', '.#.'), 'horn')                             # a star on the brow
    f.dots(oval(x, y + 5, 6.4, 3.2) & oval(cx, cy + 0.5, 12.4, 10), 'belly')
    f.dots(box(x - 11, y + 2, 3, 2) | box(x + 9, y + 2, 3, 2), 'blush')
    eye_pair(f, x, y, eyes, look)
    f.dots({(x - 2, y + 3), (x + 2, y + 3)}, 'dark')
    muzzle(f, x, y, mouth)


UPRIGHT = {'pip', 'clover', 'pebble', 'sunny'}                                           # always on two feet


def side(legs=(0, 0, 0, 0), bob=0, dx=0, dy=0, lift=0, squash=0, **face):
    """Walking view, facing right. legs: how far each foot is swung forward."""
    if WHO in UPRIGHT: return front(((-6, 4), (6, 4)) if WHO != 'pebble' else ((-10, -2), (10, -2)), bob=max(-1, min(3, bob + squash + dy // 3)), turn=2, **face)
    f = Frame(); f.kind = 1; b = bob + squash
    tail(f, 1, 19 + b, lift)
    for i, x in ((1, 14), (3, 28)): leg(f, x + legs[i], 37 + b, 46 - (1 if legs[i] > 1 else 0), dark=True)
    torso(f, oval(20, 35 + b, 12, 7.4))
    for i, x in ((0, 9), (2, 23)): leg(f, x + legs[i], 37 + b, 46 - (1 if legs[i] > 1 else 0))
    mane(f, 29 + dx // 2, 31 + b + dy // 2, 9)
    head(f, (31 if WHO != 'boba' else 28) + dx, 19 + b + dy, turn=2, **face)
    return f


def front(paws=((-6, 0), (6, 0)), bob=0, feet=True, dx=0, lift=0, behind=None, prop=None, hang=False, turn=0, step=(0, 0), over=False, **face):
    """Sitting view. paws: offsets from the belly; negative y lifts the paw. over: raised paws go in front of the face."""
    f = Frame()
    if behind: behind(f)
    tail(f, 3, 23 + bob, lift)
    if WHO == 'pip':
        for x in (15, 33): f.part(oval(x, 41 + (1 if hang else 0), 4.6, 4.2), 'body', 'dark')
    torso(f, oval(24, 37 + bob, 9.4 if WHO != 'mochi' else 10.4, 8), oval(24, 39 + bob, 5.6, 5) if WHO != 'thunder' else ())
    if feet:
        fill, shade = ('foot', 'foot2') if 'foot' in C else ('limb', 'limb2') if 'limb' in C else ('body', 'dark')
        wide = 5 if WHO == 'clover' else 4
        for x, up in zip((16, 32), step):
            f.part(oval(x, (45 if not hang else 44) - up, wide, 1.9 if not hang else 3), fill, shade, off=(0, 1))
            if WHO == 'clover': f.dots(box(x - 1, 45 - up, 3, 1), 'inner')
    high = [p for p in paws if p[1] < -14 and not over]
    for px, py in high: arm(f, px, py, bob)
    mane(f, 24 + dx // 2, 31 + bob, 9)
    head(f, 24 + dx, 19 + bob, turn=turn, **face)
    if prop: prop(f)
    for p in paws:
        if p not in high: arm(f, *p, bob, over)
    return f


def LIMB(): return ('limb', 'limb2') if 'limb' in C else ('body', 'dark')


def arm(f, px, py, bob, over=False):
    x, y = 24 + px, 40 + bob + py
    if py < -14 and not over: f.part({(i, j) for i in range(x - 2, x + 3) for j in range(y, 34)}, *LIMB(), off=(1, 0))
    f.part(oval(x, y, 2.8, 2.6), *LIMB(), off=(0, 1))


def asleep(breath):
    f = Frame(); f.kind = 0 if WHO in ('pip', 'pebble', 'sunny') else 2                  # these three sleep facing us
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
    if WHO == 'clover':                                                                  # a loaf with a cotton tail
        f.part(oval(5, 38, 3.8, 3.6), 'body', 'dark')
        torso(f, oval(21, 38 - breath * 0.5, 15, 8 + breath * 0.5))
        head(f, 31, 34, 'shut', 'none', -6)
        f.part(oval(12, 45, 6, 1.8), 'body', 'dark', off=(0, 1))
        return f
    if WHO in ('pebble', 'sunny'):                                                       # settled down like an egg
        torso(f, oval(24, 38 - breath * 0.5, 15, 8 + breath * 0.5))
        head(f, 24, 31 - breath, 'shut', 'none')
        for x in (10, 38): f.part(oval(x, 39, 3, 5, -14 if x < 24 else 14), 'body', 'dark')
        return f
    if WHO == 'maple':                                                                   # curled up, tail for a pillow
        torso(f, oval(20, 37 - breath * 0.5, 16, 9 + breath * 0.5))
        head(f, 31, 33, 'shut', 'none', -2)
        for i in range(12): f.part(oval(5 + i * 2.6, 43.4 + math.sin(i / 11 * 3.1) * 0.6, 3.6, 2.9), 'body', outline=True)
        for i in range(12): f.part(oval(5 + i * 2.6, 43.4 + math.sin(i / 11 * 3.1) * 0.6, 3.6, 2.9), 'limb' if i > 10 else 'stripe' if i % 4 > 1 else 'body', outline=False)
        return f
    if WHO == 'nova':                                                                    # curled round the tail, one wing for a blanket
        torso(f, oval(20, 38 - breath * 0.5, 15.5, 8 + breath * 0.5))
        head(f, 31, 34, 'shut', 'none', -2)
        for i in range(10): f.part(oval(5 + i * 2.2, 44 + math.sin(i / 9 * 3.1) * 0.8, 2.6, 2), 'body', 'dark')
        for i in range(10): f.part(oval(5 + i * 2.2, 44 + math.sin(i / 9 * 3.1) * 0.8, 2.2, 1.6), 'body', outline=False)
        f.part(rows(25, 41, '.##..', '####.', '#####', '####.', '.##..'), 'horn', 'horn2', off=(0, 1))
        f.part(rows(6, 28 - breath, '...####...', '.########.', '##########', '##########', '#########.', '##.###.##.', '#...#...#.'), 'wing', 'wing2')
        return f
    if WHO == 'boba':                                                                    # flat on the tummy, tail out behind
        f.part(oval(6, 39, 5.4, 4.4, 20), 'gill', 'gill2')
        torso(f, oval(19, 40 - breath * 0.4, 14, 6 + breath * 0.4))
        head(f, 30, 35 - breath, 'shut', 'smile', -1)
        for x in (9, 18): f.part(oval(x, 45, 3.6, 1.6), 'body', 'dark', off=(0, 1))
        return f
    torso(f, oval(22, 38 - breath * 0.5, 17, 8 + breath * 0.5))
    for x, y, w in ((17, 34, 4), (21, 31, 4), (20, 39, 4.4)): f.part(oval(x, y, w, w), 'mane', 'mane2', off=(0, 2))
    f.layer, f.eyes = 3, (31, 39)
    f.part(oval(32, 37, 11, 8), 'body', 'dark')
    f.part(oval(23, 34, 3.2, 6, 24), 'ear'); f.part(oval(41, 36, 3, 6, -14), 'ear')
    f.dots(rows(26, 38, '#..#', '.##.') | rows(34, 38, '#..#', '.##.'), 'eye')
    f.dots(rows(31, 40, '##'), 'nose'); f.dots(box(24, 41, 3, 2) | box(37, 41, 3, 2), 'blush')
    f.hat = (31, 31); f.layer = 4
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
        f.dots(rows(22, 37, *{'thunder': ('..##', '.##.', '####', '.##.', '##..'), 'mochi': ('##.##', '#####', '.###.', '..#..'), 'pip': ('..##', '.###', '###.', '#...'),
                                 'clover': ('.##.##.', '#######', '..#.#..', '#######', '.##.##.'), 'pebble': ('.###..#', '#######', '#######', '.###..#'),
                                 'maple': ('...#...', '.#.#.#.', '#######', '.#####.', '...#...'), 'boba': ('.##.', '#..#', '#..#', '.##.'), 'nova': ('...#...', '..###..', '#######', '.#####.', '.##.##.'), 'sunny': ('.##....', '###....', '.######', '.#####.')}[WHO]),
               {'thunder': 'bolt', 'mochi': 'blush', 'pip': 'body', 'clover': 'collar', 'pebble': 'screen', 'maple': 'stripe', 'boba': 'body', 'nova': 'horn', 'sunny': 'body'}[WHO])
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


def carrot(left):
    """A carrot held upright, with this much of it still to eat."""
    def draw(f):
        y = 45 - left
        f.part({(x, j) for j in range(y, 46) for x in range(24 - (46 - j) // 4 - 1, 24 + (46 - j) // 4 + 2)}, 'carrot', 'carrot2', off=(1, 0))
        f.dots({(24, j) for j in range(y + 3, 45, 4)}, 'carrot2')
        if left > 12: f.part(rows(20, y - 5, '##..#..##', '.##.#.##.', '..#####..', '...###...', '...###...'), 'collar', 'collar2', off=(0, 1))
    return draw


def cookie(bites):
    def draw(f):
        whole = oval(24, 32, 5.8, 5.4)
        for i in range(bites): whole -= oval(29 - i * 4.4, 27.4 + i * 0.5, 3, 3)
        f.part(whole, 'biscuit', 'biscuit2', off=(0, 1)); f.dots({(21, 31), (25, 34), (22, 35), (26, 31), (23, 29)} & whole, 'line')
    return draw


def lifted(f, by):
    """The same pose, off the ground."""
    f.px = {(x, y - by): c for (x, y), c in f.px.items()}; f.tag = {(x, y - by): n for (x, y), n in f.tag.items()}
    f.hat, f.neck, f.eyes, f.body = ((p[0], p[1] - by) for p in (f.hat, f.neck, f.eyes, f.body))
    return f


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
        # Tricks and reactions. New ones go at the end, so older frames keep their places.
        'wave': (190, [front(((-5, 4), (15, -14)), eyes='happy', mouth='open'), front(((-5, 4), (17, -8)), dx=1, lift=1, eyes='happy', mouth='open')]),
        'giggle': (130, [front(((-3, -10), (3, -10)), dx=-1, eyes='happy', mouth='none'), front(((-3, -10), (3, -10)), dx=1, bob=1, eyes='happy', mouth='none')]),
        'peekaboo': (420, [front(((-6, -20), (5, -20)), over=True, eyes='shut'), front(((-6, -20), (5, -20)), over=True, bob=1, eyes='shut'), front(((-6, -20), (5, -20)), over=True, eyes='shut'), front(((-14, -13), (14, -13)), bob=-1, eyes='wide', mouth='open', ears=2, lift=2), front(((-13, -11), (13, -11)), eyes='happy', mouth='open', ears=2, lift=2)]),
        'sing': (300, [front(((-9, -5), (9, -7)), dx=-1, eyes='shut', mouth='open'), front(((-9, -6), (9, -6)), eyes='happy', mouth='o'), front(((-9, -7), (9, -5)), dx=1, lift=1, eyes='shut', mouth='open'), front(((-9, -6), (9, -6)), eyes='happy', mouth='o')]),
        'ball': (250, [front(((-11, -6), (11, -6)), look=(0, -1)), front(((-11, -4), (11, -4)), bob=1, look=(0, -1), mouth='open')]),
        'snack': (260, [front(((-7, -6), (7, -6)), prop=cookie(0), eyes='open', mouth='open'), front(((-7, -6), (7, -6)), prop=cookie(1), eyes='happy', mouth='chew'), front(((-7, -6), (7, -6)), bob=1, prop=cookie(1), eyes='happy', mouth='chew'), front(((-7, -6), (7, -6)), prop=cookie(2), eyes='happy', mouth='open'), front(((-7, -6), (7, -6)), bob=1, prop=cookie(2), eyes='happy', mouth='chew'), front(((-7, -6), (7, -6)), prop=cookie(3), eyes='happy', mouth='chew'), front(((-4, -4), (4, -4)), bob=1, eyes='shut', mouth='chew'), front(down, eyes='happy', mouth='open', lift=2)], True),
        'exercise': (270, [front(((-8, 3), (8, 3)), bob=1), lifted(front(((-15, -18), (15, -18)), bob=2, hang=True, eyes='happy', mouth='open', ears=2, lift=2), 3)]),
        'sneeze': (260, [front(down, eyes='shut', mouth='o'), front(((-5, 4), (4, -8)), bob=-1, eyes='shut', mouth='yawn', ears=1), front(((-5, 4), (4, -8)), bob=-1, eyes='shut', mouth='yawn', ears=1), front(((-5, 0), (5, 0)), bob=4, eyes='shut', mouth='open', ears=-2), front(down, bob=1, eyes='wide', mouth='none'), front(down, eyes='happy')], True),
        'flip': (100, [front(((-8, 3), (8, 3)), bob=3, eyes='shut'), front(((-8, 3), (8, 3)), bob=3), *[front(((-13, -11), (13, -11)), hang=True, eyes='happy', mouth='open', ears=2)] * 7, front(((-8, 2), (8, 2)), bob=3, eyes='happy'), front(((-14, -13), (14, -13)), bob=-1, eyes='happy', mouth='open', lift=2)], True),
        'shy': (600, [front(((-8, -10), (7, -10)), eyes='happy', dx=-1), front(((-8, -10), (7, -10)), eyes='shut', dx=1, bob=1)]),
        'dizzy': (210, [front(((-10, 0), (8, 3)), dx=-2, eyes='dizzy', mouth='o'), front(((-9, 2), (9, 2)), bob=1, eyes='dizzy', mouth='o'), front(((-8, 3), (10, 0)), dx=2, eyes='dizzy', mouth='o'), front(((-9, 2), (9, 2)), bob=1, eyes='dizzy', mouth='o')]),
        'clap': (140, [front(((-3, -6), (3, -6)), eyes='happy', mouth='open'), front(((-10, -8), (10, -8)), bob=-1, eyes='happy', mouth='open', lift=1)]),
        'juggle': (200, [front(((-15, -2), (14, -6)), look=(-1, -1), dx=-1), front(((-14, -4), (15, -4)), look=(0, -1), mouth='open'), front(((-14, -6), (15, -2)), look=(1, -1), dx=1), front(((-15, -4), (14, -4)), look=(0, -1), mouth='open')]),
        'magic': (240, [front(((-7, 1), (17, -2)), eyes='shut', mouth='none'), front(((-7, 1), (17, -2)), eyes='shut', mouth='none', bob=1), front(((-13, -12), (17, -3)), bob=-1, eyes='wide', mouth='open', ears=2), front(((-13, -10), (17, -2)), eyes='happy', mouth='open', lift=2), front(((-13, -12), (17, -3)), bob=-1, eyes='happy', mouth='open'), front(((-13, -10), (17, -2)), eyes='happy', mouth='open', lift=2)]),
        'spin': (105, [front(((-14, -8), (14, -8)), eyes='happy', mouth='open'), side(eyes='happy', mouth='open'), front(((-14, -10), (14, -10)), eyes='happy', mouth='open', bob=-1), side(eyes='happy', mouth='open')]),
        'sulk': (800, [front(((-3, -1), (3, -1)), bob=2, look=(-1, 1), mouth='none', ears=-3), front(((-3, -1), (3, -1)), bob=2, eyes='shut', mouth='none', ears=-3), front(((-3, -1), (3, -1)), bob=3, look=(1, 1), mouth='none', ears=-3)]),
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
    if WHO == 'clover':
        crouch, leap = front(((-6, 4), (6, 4)), bob=3, turn=2), front(((-10, -4), (10, -4)), bob=1, hang=True, turn=2, ears=2, eyes='happy')
        hold = ((-4, 0), (4, 0))
        bite = lambda left: [front(hold, bob=1, prop=carrot(left), eyes='happy', mouth='open'), front(hold, prop=carrot(left - 3), eyes='happy', mouth='chew'), front(hold, bob=1, prop=carrot(left - 3), eyes='shut', mouth='chew')]
        return {'walk': (280, [crouch, leap]), 'signature': (220, [front(hold, prop=carrot(14), eyes='wide', mouth='open', ears=2), front(hold, prop=carrot(14)), *bite(12), *bite(9), *bite(6), front(down, eyes='happy', mouth='chew'), front(down, eyes='happy', bob=1)], True)}
    if WHO in ('pebble', 'sunny'):                                                       # a waddle: lean over one foot, lift the other
        out = ((-11, -3), (11, -3))
        waddle = [front(out, dx=-2, turn=2, step=(0, 2)), front(out, bob=1, turn=2), front(out, dx=2, turn=2, step=(2, 0)), front(out, bob=1, turn=2)]
        if WHO == 'pebble':
            up = lambda **k: front(out, look=(0, -1), **k)
            return {'walk': (150, waddle), 'signature': (200, [up(), up(dx=1), up(dx=-1), up(mouth='open'), up(mouth='open', bob=-1), up(mouth='open', bob=-1), front(out, eyes='wide', mouth='none', ears=2), front(out, eyes='shut', mouth='chew'), front(((-13, -8), (13, -8)), eyes='happy', mouth='open', bob=-1), front(out, eyes='happy', mouth='open')], True)}
        flap = lambda: lifted(front(((-14, -10), (14, -10)), eyes='happy', mouth='open', hang=True), 2)
        return {'walk': (150, waddle), 'signature': (175, [front(down, look=(0, 1)), front(down, bob=3, eyes='shut'), flap(), front(((-12, -5), (12, -5)), bob=2, eyes='happy', mouth='open')] + [flap(), front(((-12, -5), (12, -5)), bob=2, eyes='happy', mouth='open')] * 5 + [front(down, eyes='happy'), front(down, eyes='open', mouth='open')], True)}
    if WHO == 'maple':
        watch = lambda x, y, dx=0: front(down, look=(x, y), dx=dx)
        tall = lambda bob: front(((-11, -13), (11, -13)), bob=bob, eyes='happy', mouth='open', ears=2, lift=2)
        return {'signature': (200, [watch(1, -1), watch(0, -1), watch(-1, -1), watch(0, -1, 1), watch(1, -1), watch(0, -1), front(down, eyes='shut', mouth='none', bob=1), front(down, eyes='wide', mouth='o', ears=2), tall(-1), tall(0), tall(-1), tall(0), tall(-1), tall(0)], True)}
    if WHO == 'nova':
        breathe = lambda **k: side(dx=1, mouth='open', eyes='shut', **k)
        return {'signature': (200, [side(look=(0, -1)), side(bob=-1, eyes='shut', mouth='none', ears=2), side(bob=-1, dx=-1, eyes='shut', mouth='none', ears=3), side(bob=-1, dx=-1, eyes='shut', mouth='none', ears=3), breathe(), breathe(dy=1, lift=2), breathe(), breathe(dy=1, lift=2), breathe(), breathe(dy=1, lift=2), side(eyes='wide', mouth='o', ears=2), side(eyes='happy', mouth='open', lift=2), side(eyes='happy', lift=3), side(eyes='happy', mouth='open', lift=2)], True)}
    if WHO == 'boba':
        blow = lambda bob: front(((-6, 2), (6, 2)), bob=bob, eyes='shut', mouth='o', ears=1)
        see = lambda **k: front(((-6, 2), (6, 2)), look=(1, -1), **k)
        return {'signature': (200, [front(down, ears=2, eyes='shut', mouth='none', bob=-1), blow(0), blow(1), blow(0), blow(1), blow(0), see(), see(dx=1), see(mouth='open'), see(mouth='open', dx=1), front(((-10, -5), (10, -5)), eyes='wide', mouth='o', ears=2), front(((-12, -10), (12, -10)), eyes='happy', mouth='open'), front(((-12, -8), (12, -8)), bob=1, eyes='happy', mouth='open')], True)}
    return {}


# --- Little ones: what a scheduled task grows into. Drawn small, on the same grid, and cropped at the end. ---
LW, LH, LX, GROUND = 32, 38, 16, 36
LITTLE = ('egg', 'egg2', 'crack', 'crack2', 'baby', 'baby2', 'child', 'child2', 'child3', 'grown', 'grown2', 'grown3', 'call', 'call2', 'old', 'old2', 'grave', 'ghost')


def faded(c, to=(206, 203, 216), much=0.5): return tuple(round(a + (b - a) * much) for a, b in zip(c[:3], to)) + (255,)


def wedge(cx, top, h, lean=0): return {(cx + i + round(lean * (h - 1 - j) / h), top + j) for j in range(h) for i in range(-(j // 2), j // 2 + 1)}


def little_head(f, cx, cy, rx, ry, eyes='open', old=False, mouth=True):
    skull = oval(cx, cy, rx, ry); top = round(cy - ry)
    for s in (-1, 1):
        if WHO == 'mochi': f.part(wedge(cx + s * 5, top - 3, 7), 'body', 'dark'); f.dots(wedge(cx + s * 5, top - 1, 4), 'blush')
        elif WHO == 'clover': f.part(oval(cx + s * 3.6, top - 3, 2, 5.4, s * 10), 'body', 'dark'); f.dots(oval(cx + s * 3.6, top - 3, 0.8, 3.4, s * 10), 'inner')
        elif WHO == 'maple': f.part(oval(cx + s * (rx - 2), top + 1, 2.8, 2.8), 'cream', 'stripe'); f.dots(oval(cx + s * (rx - 2), top + 1, 1.2, 1.2), 'limb')
        elif WHO == 'boba':
            for up in (-4, 0, 3): f.part(oval(cx + s * (rx + 1.5), cy + up, 2.4, 1.1, s * up * 9), 'gill', 'gill2', off=(0, 1))
        elif WHO == 'nova': f.part(oval(cx + s * 4, top - 1, 1.3, 2.8, s * 14), 'horn', 'horn2'); f.part(oval(cx + s * (rx + 1), cy - 1, 2, 2.4), 'wing', 'wing2')
        elif WHO == 'pip': f.part(oval(cx + s * 4, top + 1, 3.4, 3.4), 'body', 'dark')
    if WHO == 'sunny': f.part(rows(cx - 1, top - 3, '#.#.', '.##.', '.##.', '.##.'), 'body', 'dark')
    if WHO == 'pebble': f.part(rows(cx, top - 2, '#.#', '.#.', '.#.'), 'hood')
    f.part(skull, 'hood' if WHO == 'pebble' else 'body', 'hood2' if WHO == 'pebble' else 'dark', off=(1, 1))
    if WHO == 'thunder':
        f.dots(rows(cx - 1, top - 2, '.#.', '##.', '###'), 'body')
        for s in (-1, 1): f.part(oval(cx + s * (rx - 0.4), cy - 0.5, 2, 4, s * -14), 'ear')
    if WHO == 'mochi': f.dots(oval(cx + 4, cy - 3, 3.4, 2.8) & skull, 'patch')
    if WHO == 'pebble': f.dots((oval(cx - 3, cy, 3.4, 3.6) | oval(cx + 3, cy, 3.4, 3.6) | oval(cx, cy + 2.5, 5.4, 3)) & oval(cx, cy, rx - 1, ry - 1), 'white')
    if WHO == 'maple': f.dots((oval(cx - 6, cy + 3, 2.6, 2.4) | oval(cx + 6, cy + 3, 2.6, 2.4) | oval(cx, cy + 3, 2.8, 2.2)) & skull, 'cream')
    if WHO == 'pip': f.dots(oval(cx, cy + 4, rx - 2, 2.2) & skull, 'belly')
    ey = cy - 4 if WHO == 'pip' else cy - 1
    for s, ex in ((-1, cx - 5), (1, cx + 4)):
        if eyes == 'open': f.dots(box(ex, ey, 2, 3), 'eye'); f.dots({(ex, ey)}, 'white')
        elif eyes == 'happy': f.dots({(ex - 1, ey + 1), (ex, ey), (ex + 1, ey), (ex + 2, ey + 1)}, 'eye')
        else: f.dots(box(ex - 1, ey + 1, 3, 1), 'eye')
        f.dots({(cx + s * 6 + (s < 0), cy + 2), (cx + s * 6 + (s < 0) - s, cy + 2)}, 'blush')
    if WHO in ('sunny', 'pebble'): f.dots(rows(cx - 1, cy + 1, '###', '###', '.#.'), 'beak'); f.dots({(cx - 1, cy + 2), (cx, cy + 3), (cx + 1, cy + 2)}, 'beak2')
    elif WHO == 'pip': f.dots(rows(cx - 3, cy + 1, '#.....#', '.#####.'), 'line')
    elif mouth: f.dots(rows(cx - 1, cy + 1, '###', '.#.'), 'nosepink' if WHO in ('mochi', 'clover') else 'nose' if WHO in ('thunder', 'maple') else 'line') if WHO not in ('boba', 'nova') else f.dots(rows(cx - 2, cy + 2, '#..#', '.##.'), 'line')
    if old:                                                                              # round glasses, bushy brows and a beard
        for ex in (cx - 5, cx + 4): f.dots({(ex + i, ey - 1 + j) for i in range(-1, 3) for j in range(5) if (i in (-1, 2)) != (j in (0, 4))}, 'metal2'); f.dots(box(ex - 1, ey - 3, 4, 1), 'white')
        f.dots(box(cx - 2, ey + 1, 4, 1), 'metal2')
        f.part(rows(cx - 3, cy + 4, '#######', '.#####.', '..###..', '...#...'), 'white', 'mane2', off=(0, 1))


def little_tail(f, cx, y, lift=0):
    if WHO == 'thunder': f.part(rows(cx + 6, y - 7 - lift, '..##', '.##.', '####', '.##.', '##..'), 'bolt', 'bolt2')
    elif WHO == 'mochi': f.part(oval(cx + 8, y - 5 - lift, 1.4, 4, 20), 'patch')
    elif WHO == 'maple':
        f.part(oval(cx + 8, y - 5 - lift, 2.4, 4.4, 24), 'body', 'dark'); f.dots(box(cx + 7, y - 6 - lift, 4, 1) | box(cx + 6, y - 3 - lift, 4, 1), 'stripe')
    elif WHO in ('boba', 'nova'): f.part(oval(cx + 7, y - 3 - lift, 3.4, 1.8, -28), 'body', 'dark')
    elif WHO == 'clover': f.part(oval(cx + 6, y - 3, 2, 2), 'white', 'mane2')


def little(stage):
    f = Frame(); x, g = LX, GROUND
    if stage[:3] == 'egg' or stage[:5] == 'crack':
        tilt, dx = (8, 1) if stage[-1] == '2' else (0, 0)
        shell = oval(x + dx, g - 9, 7.4, 9.2, tilt) - box(0, g + 1, S, 9)
        f.part(shell, 'shell', 'shell2', off=(2, 2))
        for px, py, r in ((-3, -12, 1.7), (3, -7, 2), (-3, -4, 1.4), (2, -14, 1)): f.dots(oval(x + dx + px, g + py, r, r) & shell, 'spot')
        if stage[0] == 'c': f.dots({(x + dx + i, g - 9 + abs(i % 4 - 2)) for i in range(-6, 7)} & shell, 'line'); f.dots({(x + dx, g - 11), (x + dx + 1, g - 12), (x + dx - 4, g - 6), (x + dx + 4, g - 6)} & shell, 'line')
        return f
    if stage == 'grave':
        f.part(oval(x, g + 1, 13, 3.4) - box(0, g + 1, S, 9), 'grass', 'grass2', off=(0, 1))
        f.part(oval(x, g - 14, 8, 7) | box(x - 8, g - 14, 17, 14), 'stone', 'stone2', off=(2, 2))
        f.dots(rows(x - 3, g - 15, '.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'), 'spot'); f.dots(box(x - 4, g - 7, 9, 1) | box(x - 3, g - 5, 7, 1), 'stone2')
        for fx in (x - 11, x + 10): f.dots({(fx, g - 2), (fx, g - 1), (fx, g)}, 'grass2'); f.part({(fx, g - 5), (fx - 1, g - 4), (fx + 1, g - 4), (fx, g - 3)}, 'spot'); f.dots({(fx, g - 4)}, 'bolt')
        return f
    if stage == 'ghost':
        f.part(oval(x, g - 9, 6, 6) | box(x - 6, g - 9, 13, 6) | {(x + i, g - 3 + j) for i in range(-6, 7) for j in range(2) if (i + 6) % 4 < 3 - j}, 'body', 'dark'); little_head(f, x, g - 14, 7.6, 6.6, 'happy')
        f.dots(rows(x - 4, g - 27 if WHO != 'clover' else g - 34, '.#######.', '#.......#', '.#######.'), 'bolt')
        return f
    if stage[:4] == 'baby':
        up = 1 if stage == 'baby2' else 0
        little_head(f, x, g - 11 - up, 7.4, 6.4, 'happy' if up else 'open')
        half = {(px, py) for px, py in oval(x, g - 7, 8, 7.6) if py >= g - 6 + (px % 3 == 0) - (px % 3 == 1) and py <= g}
        f.part(half, 'shell', 'shell2', off=(2, 2))
        for px, py, r in ((-4, -2, 1.4), (3, -3, 1.7)): f.dots(oval(x + px, g + py, r, r) & half, 'spot')
        if WHO not in ('pip', 'clover'): f.part({(px, py) for px, py in oval(x, g - 14 - up, 6, 4) if py <= g - 16 - up + (px % 2)}, 'shell', 'shell2')
        return f
    old, call = stage[:3] == 'old', stage[:4] == 'call'
    step = {'2': 1, '3': 2}.get(stage[-1], 0)
    big = stage[:5] != 'child'
    bw, bh, rx, ry = (5.4, 5.6, 8.4, 7.4) if big else (4.2, 3.6, 7.4, 6.4)
    top, sink = 1 if step and not old and not call else 0, 2 if old else 0
    if call and step: top = 2
    by, feet = g - 1 - bh - top + (1 if old else 0), 'foot' if 'foot' in C else 'limb' if 'limb' in C else 'body'
    little_tail(f, x, g - top, 1 if step else 0)
    if WHO == 'nova' and big:
        for s in (-1, 1): f.part(oval(x + s * 8, by - 1, 3, 2.2, s * -35), 'wing', 'wing2')
    for s in (-1, 1): f.part(oval(x + s * 3, g - 1 - (1 if step == (1 if s < 0 else 2) and not call else 0) - (top if call else 0), 2.2, 1.3), feet, None)
    f.part(oval(x, by, bw, bh), 'hood' if WHO == 'pebble' else 'body', 'hood2' if WHO == 'pebble' else 'dark')
    f.dots(oval(x, by + 1, bw - 2, bh - 1.4), 'white' if WHO == 'pebble' else 'mane' if WHO == 'thunder' else 'cream' if WHO == 'maple' else 'belly')
    for s in (-1, 1):
        if call: f.part(oval(x + s * (bw + 2), by - 4 - step, 1.6, 2.6, s * 30), 'hood' if WHO == 'pebble' else 'body')
        elif not (old and s > 0): f.part(oval(x + s * bw, by + 1, 1.4, 2.4, s * -14), 'hood' if WHO == 'pebble' else 'limb' if 'limb' in C else 'body')
    little_head(f, x + (1 if old else 0), round(by - bh - ry + 4 + sink - 1), rx, ry, 'shut' if old and step else 'happy' if call else 'open', old)
    if big and not old and 'collar' in C: f.part(box(x - 4, round(by - bh + 2), 9, 2), 'collar', 'collar2', off=(0, 1))
    if old:                                                                              # leaning on a stick
        cx = x + 9 + step; f.part(box(cx, g - 10, 1, 11) | box(cx - 2, g - 11, 3, 1), 'wood'); f.part(oval(cx - 1, g - 8, 1.5, 1.5), feet if feet != 'foot' else 'body')
    return f


def little_sheet():
    keep = dict(C); sheet = Image.new('RGBA', (LW * len(LITTLE), LH))
    accent = {'thunder': 'bolt', 'pip': 'body', 'clover': 'inner', 'sunny': 'bolt2', 'mochi': 'patch', 'maple': 'body', 'boba': 'gill', 'nova': 'body', 'pebble': 'hood'}[WHO]
    for i, stage in enumerate(LITTLE):
        C.clear(); C.update(keep); C.update(rgb(dict(stone='b9bdd2', stone2='8f94b3', grass='7fce6a', grass2='4d9a4c', wood='a86b3c')))
        C.update(shell=faded(keep['body'], (255, 252, 240), 0.8), shell2=faded(keep['body'], (214, 205, 200), 0.75), spot=keep[accent], accent=keep[accent])
        soft = [k for k in ('body', 'dark', 'ear', 'patch', 'hood', 'hood2', 'limb', 'stripe', 'gill', 'gill2', 'wing', 'wing2', 'horn', 'horn2', 'inner') if k in keep]
        if stage[:3] == 'old': C.update({k: faded(keep[k]) for k in soft})
        if stage == 'ghost': C.update({k: faded(keep[k], (246, 248, 255), 0.82) for k in soft}); C.update(line=rgb(dict(a='7d86b8'))['a'])
        sheet.paste(little(stage).image().crop((0, 0, LW, LH)), (i * LW, 0))
    C.clear(); C.update(keep)
    return sheet


CAST = {
    'thunder': (dict(name='Thunder', about='A storm-cloud puppy with a spark in his tail.', gait='walk', signature='spark', startled='rain'), {}),
    'mochi': (dict(name='Mochi', about='A round cream cat. No cup is safe on a ledge.', gait='walk', signature='cup', startled='alarm'),
              dict(body='fff0d2', dark='eccb9c', belly='fffaf0', patch='e79a55', collar='e8505f', collar2='b8324a', nosepink='e8748c', cloth='cdb8fa', cloth2='9d82dd', cloth3='8369c4')),
    'pip': (dict(name='Pip', about='A little green frog who hops everywhere and snacks on flies.', gait='hop', signature='fly', startled='alarm'),
            dict(body='7fce6a', dark='55a552', belly='e6f7bd', collar='ff9b4a', collar2='d8702c', foot='ffc04d', foot2='e0912f', cloth='ffc6d5', cloth2='ee8fac', cloth3='d6718f')),
    'clover': (dict(name='Clover', about='A snowy bunny with one floppy ear. Will do anything for a carrot.', gait='hop', signature='carrot', startled='alarm'),
               dict(body='fffaf7', dark='e6d3df', belly='ffffff', inner='ffb3c8', nosepink='f0708f', collar='6cc47c', collar2='479a5b', carrot='ff9440', carrot2='dd6a22', cloth='c9f0d0', cloth2='8fd3a0', cloth3='69b57d')),
    'pebble': (dict(name='Pebble', about='A baby penguin in a big scarf who waddles about catching snowflakes.', gait='walk', signature='snow', startled='alarm'),
               dict(body='b7c6e4', dark='8fa2ca', belly='f3f6ff', hood='3b4478', hood2='2c335e', beak='ffb23e', beak2='e08a26', tongue='f58fa8', foot='ffb23e', foot2='e08a26', collar='e8505f', collar2='b8324a', cloth='fff0b8', cloth2='f3c861', cloth3='d9a63e')),
    'maple': (dict(name='Maple', about='A red panda with a stripy tail. Stands up tall to look fierce. It never works.', gait='walk', signature='leaf', startled='alarm'),
              dict(body='e07a45', dark='b9572c', belly='6b3a35', limb='6b3a35', limb2='4d2726', cream='fff3e0', stripe='f7b878', collar='3fb5aa', collar2='2b8a86', cloth='bfe8f2', cloth2='7fc4dc', cloth3='5ba3c0')),
    'boba': (dict(name='Boba', about='A pink axolotl with feathery gills, always smiling and blowing bubbles.', gait='walk', signature='bubble', startled='alarm'),
             dict(body='ffc9d9', dark='f29dba', belly='ffecf2', blush='ff7fa3', inner='ffb0cc', gill='ea5f92', gill2='c03f73', collar='8f7fe8', collar2='6d5cc4', pearl='5b3a34', cloth='d9d0ff', cloth2='a796ee', cloth3='8674d3')),
    'sunny': (dict(name='Sunny', about='A fluffy duckling who has never walked around a puddle.', gait='walk', signature='puddle', startled='alarm'),
              dict(body='ffe464', dark='f2bd3c', belly='fff5bd', beak='ff9a3c', beak2='dc7220', tongue='e0506e', foot='ff9a3c', foot2='dc7220', blush='ff9f80', collar='5aa9f0', collar2='3a80c8', cloth='bfe0ff', cloth2='84b8f0', cloth3='6296d2')),
    'nova': (dict(name='Nova', about='A baby dragon who breathes stars instead of fire. Found you after a long flight.', gait='walk', signature='flare', startled='alarm'),
             dict(body='a98cf0', dark='7f62cc', belly='ffeab5', horn='ffd35c', horn2='e59f34', wing='ff9cc6', wing2='d86c9e', collar='4fb8e8', collar2='3389bd', cloth='c6f4de', cloth2='86d9b4', cloth3='5fb891')),
}
BASE = dict(C)
for WHO, (about, colours) in CAST.items():
    C.clear(); C.update(BASE); C.update(rgb(colours))
    pack = {**about, 'frame': S, 'columns': COLS, 'animations': {}}
    where = os.path.join(OUT, 'characters', WHO); os.makedirs(where, exist_ok=True)
    for NIGHT, BARE, file in ((True, False, 'night'), (False, True, 'bare'), (False, False, 'sheet')):     # same frames in the same places, dressed differently
        frames, hats, drawn = [], [], []
        for name, (ms, items, *once) in {**poses(), **own_poses()}.items():
            pack['animations'][name] = {'ms': ms, 'frames': list(range(len(frames), len(frames) + len(items))), **({'once': True} if once else {})}
            frames += [i.image() for i in items]; drawn += items; hats += [i.hat for i in items]
        if BARE: undressed = drawn
        sheet = Image.new('RGBA', (S * COLS, S * math.ceil(len(frames) / COLS)))
        for i, im in enumerate(frames): sheet.paste(im, (i % COLS * S, i // COLS * S))
        sheet.save(os.path.join(where, f'{file}.png'), optimize=True)
        if len(sys.argv) > 1:                        # enlarged previews for checking by eye
            view = Image.new('RGBA', sheet.size, (232, 238, 245, 255)); view.alpha_composite(sheet)
            view.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save(os.path.join(sys.argv[1], f'{WHO}-{file}.png'))
    fit = Image.new('RGBA', sheet.size)
    for i, d in enumerate(drawn): fit.paste(d.fit(undressed[i]), (i % COLS * S, i // COLS * S))
    fit.save(os.path.join(where, 'fit.png'), optimize=True)
    pack['hats'] = hats
    pack['fit'] = [[d.kind, d.body, d.neck, d.eyes] for d in drawn]
    json.dump(pack, open(os.path.join(where, 'pack.json'), 'w'), separators=(',', ':'))
    small = little_sheet(); small.save(os.path.join(where, 'little.png'), optimize=True)
    if len(sys.argv) > 1:
        view = Image.new('RGBA', small.size, (232, 238, 245, 255)); view.alpha_composite(small); view.resize((small.width * 3, small.height * 3), Image.NEAREST).save(os.path.join(sys.argv[1], f'{WHO}-little.png'))
    print(WHO, len(frames), 'frames')
json.dump(list(CAST), open(os.path.join(OUT, 'characters', 'index.json'), 'w'))

WHO, NIGHT, BARE = 'thunder', False, False; C.clear(); C.update(BASE)
os.makedirs(os.path.join(OUT, 'icons'), exist_ok=True)
face = Frame(); head(face, 24, 22, ears=0); icon = face.image().crop((8, 6, 40, 38))
for n in (16, 32, 48): icon.resize((n, n), Image.NEAREST if n % 32 == 0 else Image.LANCZOS).save(os.path.join(OUT, 'icons', f'{n}.png'))
# The Chrome Web Store wants the 128 icon to keep clear space around it, and a dark one to have a light edge.
tight = icon.crop(icon.getbbox()); w, h = tight.width + 2, tight.height + 2
shape = Image.new('L', (w, h))
for dx in (0, 1, 2):
    for dy in (0, 1, 2):
        if dx == 1 or dy == 1: shape.paste(255, (dx, dy), tight.getchannel('A').point(lambda a: 255 if a else 0))
edged = Image.new('RGBA', (w, h)); edged.paste((255, 255, 255, 255), (0, 0), shape); edged.alpha_composite(tight, (1, 1))
store = Image.new('RGBA', (128, 128)); store.alpha_composite(edged.resize((w * 3, h * 3), Image.NEAREST), ((128 - w * 3) // 2, (128 - h * 3) // 2))
store.save(os.path.join(OUT, 'icons', '128.png'))
