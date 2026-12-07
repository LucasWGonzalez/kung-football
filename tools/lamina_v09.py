"""Pasa la lámina de planteles v0.9 de Lucas (pixel art 24×32 ampliado 4×, sin suavizar) a datos del juego.

Toma cada píxel nativo del centro de su bloque de 4×4: el resultado es idéntico al dibujo de Lucas.
Uso: python3 tools/lamina_v09.py <lámina.png> <salida.json> [preview.png]
"""
import json, sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
PREVIEW = sys.argv[3] if len(sys.argv) > 3 else None
a = np.array(Image.open(SRC).convert('RGB')).astype(int)
BG = np.array([196, 228, 233])
K = 4  # ampliación de la lámina
TEAMS = ['ribera', 'nunez', 'indep', 'racing', 'sanlorenzo', 'huracan', 'estudiantes', 'gimnasia', 'velez',
         'newells', 'central', 'argentinos', 'talleres', 'belgrano', 'lanus', 'banfield', 'ferro', 'platense']
POS = ['ARQ', 'DEF', 'VOL', 'ENG', 'DEL']
COLS = [(12, 522), (534, 1044), (1056, 1566)]


def panels():
    # Franjas de título: mismo color que la del primer panel, en toda la fila.
    hc = a[100, 300]
    on = (np.abs(a[:, 100:480] - hc).sum(-1) < 20).mean(1) > 0.6
    return [y for y in range(1, len(on)) if on[y] and not on[y - 1]]


out = {}
tiles = []
tops = panels()
assert len(tops) == 6, tops
for ti, team in enumerate(TEAMS):
    r, c = divmod(ti, 3)
    x0, x1 = COLS[c]
    reg = a[tops[r]:tops[r] + 200, x0:x1]
    fg = np.abs(reg - BG).sum(-1) > 30
    rs = fg.sum(1)
    # Primera franja vacía (bajo el título) y la siguiente (entre muñecos y nombres).
    zero = [y for y in range(len(rs)) if rs[y] == 0]
    start = zero[0]
    y_end = next(y for y in zero if y > start + 40)
    y_top = start
    while rs[y_top] == 0:
        y_top += 1
    band = fg[y_top:y_end]
    on = band.sum(0) > 0
    blobs, x = [], 0
    while x < len(on):
        if on[x]:
            s = x
            while x < len(on) and on[x]:
                x += 1
            blobs.append((s, x))
        x += 1
    blobs = [b for b in blobs if b[1] - b[0] >= 40]
    assert len(blobs) == 5, (team, blobs)
    H = 32
    for pi, (bx0, bx1) in enumerate(blobs):
        w = (bx1 - bx0 + K - 1) // K
        grid = np.zeros((H, w), int)
        pal = []
        pals = []
        for yy in range(H):
            py = y_end - (H - yy) * K + K // 2
            if py < y_top:
                continue
            for xx in range(w):
                px = bx0 + xx * K + K // 2
                if px >= x1 - x0:
                    continue
                blk = reg[py - 1:py + 1, px - 1:px + 1].reshape(-1, 3)
                col = np.median(blk, 0).astype(int)
                if np.abs(col - BG).sum() <= 30:
                    continue
                # Algunos dibujos traen ruido leve: los colores casi iguales se juntan en uno.
                hit = next((i for i, pc in enumerate(pals) if np.abs(pc - col).sum() < 36), None)
                if hit is None:
                    pals.append(col)
                    pal.append('#%02x%02x%02x' % tuple(col))
                    hit = len(pal) - 1
                grid[yy, xx] = hit + 1
        assert len(pal) < 75, (team, len(pal), bx0, bx1, y_top, y_end, pal[:12])
        # En la lámina v0.9 ya miran a la derecha, como los dibuja el juego.
        # Colores de cada jugador para armar las otras poses: piel, camiseta, detalle, pantalón y botín.
        from collections import Counter
        def rgb(i):
            return np.array([int(pal[i - 1][j:j + 2], 16) for j in (1, 3, 5)])
        def common(rows, cols, ok, n=1):
            cnt = Counter(int(v) for v in grid[rows, cols].flatten() if v and ok(rgb(v)))
            return [pal[v - 1] for v, _ in cnt.most_common(n)]
        dark = lambda c: c.sum() < 120
        skinlike = lambda c: c[0] > 150 and c[0] > c[1] > c[2] and c[0] - c[2] > 60 and not (c[0] > 230 and c[2] < 40)
        skin = common(slice(8, 16), slice(0, w), lambda c: skinlike(c), 2)
        kit = common(slice(15, 24), slice(4, w - 4), lambda c: not dark(c) and not skinlike(c), 2)
        shorts = common(slice(24, 28), slice(0, w), lambda c: not dark(c) and not skinlike(c), 1)
        shoe = common(slice(29, 32), slice(0, w), lambda c: not skinlike(c), 2)
        colors = {'skin': skin, 'kit': kit, 'shorts': shorts, 'shoe': shoe}
        out[f'{team}:{POS[pi]}'] = {'w': w, 'h': H, 'pal': pal, 'px': ''.join(chr(48 + v) for v in grid.flatten()), 'colors': colors}
        if PREVIEW:
            t = Image.new('RGBA', (w, H), (0, 0, 0, 0))
            for yy in range(H):
                for xx in range(w):
                    v = grid[yy, xx]
                    if v:
                        t.putpixel((xx, yy), tuple(int(pal[v - 1][j:j + 2], 16) for j in (1, 3, 5)) + (255,))
            tiles.append(t)

json.dump(out, open(OUT, 'w'))
print(len(out), 'jugadores; anchos', sorted({v['w'] for v in out.values()}), 'colores máx', max(len(v['pal']) for v in out.values()))
if PREVIEW:
    S = 4
    sheet = Image.new('RGBA', (15 * 28 * S, 6 * 34 * S), (196, 228, 233, 255))
    for i, t in enumerate(tiles):
        ti, pi = divmod(i, 5)
        r, c = divmod(ti, 3)
        sheet.alpha_composite(t.resize((t.width * S, t.height * S), Image.NEAREST), ((c * 5 + pi) * 28 * S, r * 34 * S))
    sheet.save(PREVIEW)
