"""Recorta los 90 jugadores de la lámina de Lucas y los pasa a pixel art del tamaño del juego.

Uso: python3 tools/lamina_extract.py <lámina.png> <salida.json> [preview.png]
La lámina es de Lucas (su diseño de personajes); acá solo se achica y se limpia.
"""
import json, sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
PREVIEW = sys.argv[3] if len(sys.argv) > 3 else None
img = np.array(Image.open(SRC).convert('RGB')).astype(int)
COLS = [(100, 432), (645, 985), (1210, 1545)]
ROWS = [(100, 200), (240, 340), (375, 472), (508, 602), (632, 725), (757, 850)]
TEAMS = ['ribera', 'nunez', 'indep', 'racing', 'sanlorenzo', 'huracan', 'estudiantes', 'gimnasia', 'velez',
         'newells', 'central', 'argentinos', 'talleres', 'belgrano', 'lanus', 'banfield', 'ferro', 'platense']
POS = ['ARQ', 'DEF', 'VOL', 'ENG', 'DEL']
TARGET_H = 24  # filas del muñeco en el juego


def is_bg(p):
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    return (b > 195) & (g > 175) & (r > 140) & (b - r > 12)


def kmeans(pts, k, it=12):
    rng = np.random.default_rng(1)
    c = pts[rng.choice(len(pts), min(k, len(pts)), replace=False)].astype(float)
    for _ in range(it):
        d = ((pts[:, None, :] - c[None]) ** 2).sum(-1)
        lab = d.argmin(1)
        for i in range(len(c)):
            if (lab == i).any():
                c[i] = pts[lab == i].mean(0)
    return c, lab


out = {}
prev_tiles = []
for ti, team in enumerate(TEAMS):
    r, c = divmod(ti, 3)
    x0, x1 = COLS[c]
    y0, y1 = ROWS[r]
    reg = img[y0:y1, x0:x1]
    fg = ~is_bg(reg)
    # La etiqueta violeta "ARQ" marca dónde terminan los muñecos de esa fila.
    R, G, B = reg[..., 0], reg[..., 1], reg[..., 2]
    purple = (B > 160) & (R > 70) & (R < 150) & (G < 90)
    label_top = int(np.where(purple.sum(1) >= 8)[0].min())
    # Zona del muñeco: entre la cabecera y las etiquetas de puesto.
    band = fg[10:80]
    colsum = band.sum(0)
    on = colsum > 6
    blobs = []
    x = 0
    while x < len(on):
        if on[x]:
            s = x
            while x < len(on) and on[x]:
                x += 1
            if x - s > 30:
                blobs.append((s, x))
        x += 1
    blobs = blobs[:5]
    assert len(blobs) == 5, (team, blobs)
    for pi, (bx0, bx1) in enumerate(blobs):
        sub = reg[10:80, bx0:bx1]
        m = ~is_bg(sub)
        rs = m.sum(1)
        ys = np.where(rs > 2)[0]
        top = ys.min()
        bot = label_top - 10 - 1  # el muñeco termina justo antes de la etiqueta del puesto
        sub, m = sub[top:bot], m[top:bot]
        f = sub.shape[0] / TARGET_H
        W = max(1, round(sub.shape[1] / f))
        H = TARGET_H
        px = np.zeros((H, W, 3))
        alpha = np.zeros((H, W), bool)
        for yy in range(H):
            for xx in range(W):
                a0, a1 = int(yy * f), max(int((yy + 1) * f), int(yy * f) + 1)
                b0, b1 = int(xx * f), max(int((xx + 1) * f), int(xx * f) + 1)
                blk, mb = sub[a0:a1, b0:b1], m[a0:a1, b0:b1]
                if mb.mean() >= 0.5:
                    alpha[yy, xx] = True
                    px[yy, xx] = np.median(blk[mb], 0)
        pts = px[alpha]
        cent, lab = kmeans(pts, 9)
        cent = np.clip(np.round(cent), 0, 255).astype(int)
        # Los muy oscuros pasan a negro puro (contorno).
        for i in range(len(cent)):
            if cent[i].sum() < 150:
                cent[i] = [0, 0, 0]
        pal = []
        idx = np.zeros((H, W), int)
        k = 0
        for yy in range(H):
            for xx in range(W):
                if alpha[yy, xx]:
                    col = '#%02x%02x%02x' % tuple(cent[lab[k]])
                    k += 1
                    if col not in pal:
                        pal.append(col)
                    idx[yy, xx] = pal.index(col) + 1
        # Espejo: en la lámina miran a la izquierda; el juego los dibuja mirando a la derecha.
        idx = idx[:, ::-1]
        out[f'{team}:{POS[pi]}'] = {'w': W, 'h': H, 'pal': pal, 'px': ''.join(chr(48 + v) for v in idx.flatten())}
        if PREVIEW:
            t = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            for yy in range(H):
                for xx in range(W):
                    v = idx[yy, xx]
                    if v:
                        t.putpixel((xx, yy), tuple(int(pal[v - 1][j:j + 2], 16) for j in (1, 3, 5)) + (255,))
            prev_tiles.append(t)

json.dump(out, open(OUT, 'w'))
print(len(out), 'jugadores; tamaños', sorted({(v['w'], v['h']) for v in out.values()}))
if PREVIEW:
    S = 6
    sheet = Image.new('RGBA', (15 * 24 * S, 6 * 28 * S), (200, 220, 240, 255))
    for i, t in enumerate(prev_tiles):
        ti, pi = divmod(i, 5)
        r, c = divmod(ti, 3)
        sheet.alpha_composite(t.resize((t.width * S, t.height * S), Image.NEAREST), ((c * 5 + pi) * 24 * S, r * 28 * S + 2 * S))
    sheet.save(PREVIEW)
