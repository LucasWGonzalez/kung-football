"""Carga las poses dibujadas por Lucas en la plantilla de movimientos de un equipo.

La plantilla viene suavizada y a una escala no entera, así que cada pose se:
1. recorta de su celda (fondo celeste afuera),
2. achica con la misma escala para todas (la del jugador parado = 32 filas),
3. pasa cada píxel al color más parecido de la paleta de ese jugador en la lámina v0.9
   (más blanco y negro de la pelota y amarillo de las chispas), tomando el color que más se repite.

Uso: python3 tools/poses_import.py <plantilla.png> <equipo> <planteles_v09.json> <salida.json> [preview.png]
"""
import json, sys
from collections import Counter
import numpy as np
from PIL import Image

SRC, TEAM, V09, OUT = sys.argv[1:5]
PREVIEW = sys.argv[5] if len(sys.argv) > 5 else None
a = np.array(Image.open(SRC).convert('RGB')).astype(int)
v09 = json.load(open(V09))

KEYS = ['stand', 'walkA', 'walkB', 'runA', 'runB', 'crouch', 'jumpUp', 'jump', 'onball', 'onmate', 'under',
        'kick', 'volley', 'header', 'flip', 'diveHeader', 'tornadoA', 'tornadoB', 'dribble',
        'slide', 'tackle', 'dropkick', 'fall', 'down', 'roll', 'dizzy', 'electro', 'throwin',
        'hold', 'throw', 'dive', 'gkjump', 'punch', 'celebrate', 'celebrate2', 'sad']
GK_ONLY = {'hold', 'throw', 'dive', 'gkjump', 'punch'}
POS = ['ARQ', 'DEF', 'VOL', 'ENG', 'DEL']
COLS = [(217, 282), (302, 364), (382, 446), (464, 527), (545, 611)]
# Filas de la plantilla de Boca que mandó Lucas (y0, y1), en el orden de KEYS.
ROWS = [(88, 150), (152, 208), (210, 266), (267, 323), (324, 381), (382, 439), (460, 517), (519, 577),
        (579, 649), (651, 722), (724, 799), (821, 879), (880, 939), (940, 996), (996, 1050), (1051, 1102),
        (1103, 1155), (1155, 1208), (1209, 1265), (1287, 1344), (1346, 1402), (1403, 1461), (1462, 1518),
        (1519, 1569), (1569, 1620), (1621, 1673), (1673, 1725), (1747, 1803), (1828, 1884), (1886, 1942),
        (1943, 2001), (2003, 2068), (2070, 2131), (2156, 2227), (2228, 2301), (2302, 2375)]
assert len(ROWS) == len(KEYS)


def hexrgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)])


def is_bg(px):
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    light_cyan = (r > 140) & (g > 185) & (b > 190) & (b - r > 8) & (r < 240)
    page = (np.abs(px - np.array([17, 24, 41])).sum(-1) < 40)
    border = (np.abs(px - np.array([59, 78, 92])).sum(-1) < 40)
    return light_cyan | page | border


def cell_sprite(x0, x1, y0, y1):
    """Sprite de una celda: recorte ajustado y máscara de lo que no es fondo."""
    c = a[y0 + 2:y1 - 2, x0 + 2:x1 - 2]
    m = ~is_bg(c)
    ys, xs = np.where(m)
    if len(ys) < 30:
        return None, None
    return c[ys.min():ys.max() + 1, xs.min():xs.max() + 1], m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


# Escala: el jugador parado (fila 1) mide 32 filas en el juego.
stand_h = []
for (x0, x1) in COLS:
    s, _ = cell_sprite(x0, x1, *ROWS[0])
    stand_h.append(s.shape[0])
SCALE = float(np.median(stand_h)) / 31.0
print('escala de la plantilla:', round(SCALE, 3))

out = {}
tiles = []
for ci, pos in enumerate(POS):
    base = v09[f'{TEAM}:{pos}']
    pal = list(base['pal']) + ['#ffffff', '#000000', '#f8e848']
    prgb = np.array([hexrgb(h) for h in pal])
    for ri, key in enumerate(KEYS):
        if key == 'stand' or (key in GK_ONLY and pos != 'ARQ'):
            continue
        spr, mask = cell_sprite(*COLS[ci], *ROWS[ri])
        if spr is None:
            continue
        H = max(1, round(spr.shape[0] / SCALE))
        W = max(1, round(spr.shape[1] / SCALE))
        idx = np.zeros((H, W), int)
        for yy in range(H):
            for xx in range(W):
                a0, a1 = int(yy * SCALE), max(int((yy + 1) * SCALE), int(yy * SCALE) + 1)
                b0, b1 = int(xx * SCALE), max(int((xx + 1) * SCALE), int(xx * SCALE) + 1)
                mb = mask[a0:a1, b0:b1]
                if mb.mean() < 0.5:
                    continue
                blk = spr[a0:a1, b0:b1][mb]
                d = ((blk[:, None, :] - prgb[None]) ** 2).sum(-1)
                idx[yy, xx] = Counter(d.argmin(1)).most_common(1)[0][0] + 1
        used = sorted(set(idx.flatten()) - {0})
        newpal = [pal[u - 1] for u in used]
        remap = {u: i + 1 for i, u in enumerate(used)}
        px = ''.join(chr(48 + (remap[v] if v else 0)) for v in idx.flatten())
        out[f'{TEAM}:{pos}:{key}'] = {'w': W, 'h': H, 'pal': newpal, 'px': px}
        if PREVIEW:
            t = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            for yy in range(H):
                for xx in range(W):
                    v = idx[yy, xx]
                    if v:
                        t.putpixel((xx, yy), tuple(hexrgb(pal[v - 1])) + (255,))
            tiles.append((ri, ci, t))

json.dump(out, open(OUT, 'w'))
print(len(out), 'poses cargadas')
if PREVIEW:
    S = 4
    sheet = Image.new('RGBA', (5 * 36 * S, len(KEYS) * 36 * S), (196, 228, 233, 255))
    for ri, ci, t in tiles:
        sheet.alpha_composite(t.resize((t.width * S, t.height * S), Image.NEAREST), (ci * 36 * S, ri * 36 * S + (34 - t.height) * S))
    for ci, pos in enumerate(POS):
        b = v09[f'{TEAM}:{pos}']
        t = Image.new('RGBA', (b['w'], b['h']), (0, 0, 0, 0))
        for k, ch in enumerate(b['px']):
            v = ord(ch) - 48
            if v:
                t.putpixel((k % b['w'], k // b['w']), tuple(hexrgb(b['pal'][v - 1])) + (255,))
        sheet.alpha_composite(t.resize((t.width * S, t.height * S), Image.NEAREST), (ci * 36 * S, 2 * S))
    sheet.save(PREVIEW)
