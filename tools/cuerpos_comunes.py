"""Como en Goal 3: un solo juego de cuerpos para todos, con la paleta de cada equipo y la cabeza de cada jugador.

Cuerpos: las poses que Lucas dibujó para Boca (volante para los de campo, arquero para los arqueros).
Para cada jugador de los otros 17 equipos y cada pose:
1. se ubica la cabeza del modelo de Boca en esa pose (posición, giro y espejo),
2. se borra y se pega la cabeza del jugador (de la lámina v0.9) igual de ubicada,
3. la camiseta y el pantalón pasan a los colores del equipo, con su dibujo (franja, rayas, banda, mitades),
4. la piel del cuerpo pasa al tono del jugador.

Uso: python3 tools/cuerpos_comunes.py <poses_boca.json> <planteles_v09.json> <salida.json> [preview.png]
"""
import colorsys, json, sys
import numpy as np
from PIL import Image

POSES_BOCA, V09, OUT = sys.argv[1:4]
PREVIEW = sys.argv[4] if len(sys.argv) > 4 else None
boca = json.load(open(POSES_BOCA))
v09 = json.load(open(V09))
HEAD_ROWS = 13  # filas de la cabeza en el dibujo parado de la lámina
MIN_SCORE = 0.55  # puntaje mínimo para confiar en dónde está la cabeza
# Poses de Boca que traen una pelota que no corresponde o vinieron mal: no se usan como cuerpo.
SKIP = {'dizzy', 'electro', 'onmate', 'under'}

# Colores de cada equipo: camiseta, detalle, dibujo, pantalón (como en su lámina).
KITS = {
    'nunez': ('#eeedec', '#e81315', 'sash', '#1a1a1a'),
    'indep': ('#e8100e', '#e8100e', 'plain', '#1a1a1a'),
    'racing': ('#f2f1f1', '#55afe5', 'stripes', '#1a1a1a'),
    'sanlorenzo': ('#1a3366', '#cf2325', 'stripes', '#1a1a1a'),
    'huracan': ('#f4f4f3', '#c0221f', 'band', '#1a1a1a'),
    'estudiantes': ('#f7f6f6', '#de140e', 'stripes', '#1a1a1a'),
    'gimnasia': ('#f8f7f7', '#1a2c55', 'band', '#1a1a1a'),
    'velez': ('#faf9f9', '#0148ce', 'band', '#1a1a1a'),
    'newells': ('#dd110d', '#141414', 'halves', '#1a1a1a'),
    'central': ('#f1dc12', '#022f86', 'stripes', '#022f86'),
    'argentinos': ('#dd1d19', '#f2f2f2', 'sash', '#1a1a1a'),
    'talleres': ('#eaecf2', '#1c2560', 'stripes', '#1a1a1a'),
    'belgrano': ('#73d4fc', '#73d4fc', 'plain', '#1a1a1a'),
    'lanus': ('#851630', '#851630', 'plain', '#1a1a1a'),
    'banfield': ('#f1f5f5', '#058135', 'stripes', '#1a1a1a'),
    'ferro': ('#029220', '#029220', 'plain', '#1a1a1a'),
    'platense': ('#fdffff', '#533313', 'band', '#1a1a1a'),
}
POS = ['ARQ', 'DEF', 'VOL', 'ENG', 'DEL']
# Modo "solo un jugador de Boca": ONLY=ribera:DEL arma ese jugador con el cuerpo del volante de Boca
# (ya con los colores de Boca) y su cabeza. Sirve para las poses de la plantilla que vinieron mal.
import os
ONLY = os.environ.get('ONLY')
if ONLY:
    KITS = {ONLY.split(':')[0]: (None, None, None, None)}


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def hexc(c):
    return '#%02x%02x%02x' % tuple(int(max(0, min(255, round(v)))) for v in c)


def hls(h):
    r, g, b = rgb(h) / 255
    return colorsys.rgb_to_hls(r, g, b)


def role(h):
    """Para qué sirve un color del cuerpo de Boca."""
    hh, l, s = hls(h)
    if 0.55 <= hh <= 0.66 and s > 0.6 and l < 0.45:
        return 'shirt'
    if 0.125 <= hh <= 0.17 and s > 0.7 and 0.35 < l < 0.86:
        return 'trim'
    if 0.06 <= hh <= 0.12 and l > 0.52 and s > 0.4:
        return 'skin'  # (el naranja del arquero es más oscuro y no entra)
    return 'keep'


def shade(base, l_old, l_ref):
    """El color del equipo con la misma luz relativa que tenía el de Boca."""
    h, l, s = hls(base)
    nl = max(0.04, min(0.97, l * (l_old / l_ref)))
    r, g, b = colorsys.hls_to_rgb(h, nl, s)
    return hexc((r * 255, g * 255, b * 255))


def grid(s):
    return np.array([ord(c) - 48 for c in s['px']]).reshape(s['h'], s['w'])


def cat(s, g):
    """Categoría de cada píxel para ubicar la cabeza: 0 vacío, 1 oscuro, 2 piel, 3 otro."""
    out = np.zeros(g.shape, int)
    for v in set(g.flatten()) - {0}:
        h = s['pal'][v - 1]
        hh, l, sat = hls(h)
        out[g == v] = 1 if l < 0.18 else 2 if role(h) == 'skin' else 3
    return out


def transforms(a):
    """Los 8 giros y espejos de una matriz, con su código (giro en cuartos, espejo)."""
    for m in (False, True):
        b = a[:, ::-1] if m else a
        for t in range(4):
            yield (t, m), np.rot90(b, -t)


def allowed(pose, H, W):
    """Giros posibles de la cabeza según la pose: de pie, derecha; chilena, cabeza abajo; acostado, de costado."""
    if pose == 'flip':
        return {(2, False), (2, True), (0, False)}
    if pose == 'roll':
        return {(0, False), (1, False), (2, False), (3, False)}
    if W > H * 1.05:
        return {(0, False), (1, False), (3, False), (1, True), (3, True)}
    return {(0, False)}


def find_head(model_head_cat, pose_cat, ok):
    """Dónde está la cabeza del modelo en la pose: (y, x, giro, espejo, puntaje)."""
    best = (0, 0, (0, False), -1.0)
    H, W = pose_cat.shape
    for code, hc in transforms(model_head_cat):
        if code not in ok:
            continue
        h, w = hc.shape
        mask = hc > 0
        n = mask.sum()
        for y in range(-2, H - h + 3):
            for x in range(-2, W - w + 3):
                ys0, xs0 = max(0, y), max(0, x)
                ys1, xs1 = min(H, y + h), min(W, x + w)
                if ys1 - ys0 < h * 0.7 or xs1 - xs0 < w * 0.7:
                    continue
                sub = pose_cat[ys0:ys1, xs0:xs1]
                hsub = hc[ys0 - y:ys1 - y, xs0 - x:xs1 - x]
                m = hsub > 0
                score = ((sub == hsub) & m).sum() / n - 0.3 * ((sub == 0) & m).sum() / n
                # Preferir la cabeza arriba del cuerpo cuando el puntaje empata.
                if score > best[3] + 1e-6:
                    best = (y, x, code, score)
    return best


out = {}
report = {}
for base_pos, targets in ((('VOL', [ONLY.split(':')[1]]),) if ONLY else (('VOL', ['DEF', 'VOL', 'ENG', 'DEL']), ('ARQ', ['ARQ']))):
    model = v09[f'ribera:{base_pos}']
    mg = grid(model)[:HEAD_ROWS]
    mcat = cat(model, mg)
    poses = {k.split(':')[2]: s for k, s in boca.items() if k.startswith(f'ribera:{base_pos}:')}
    for pose, s in poses.items():
        g = grid(s)
        y, x, (turn, mir), score = find_head(mcat, cat(s, g), allowed(pose, *g.shape))
        report[f'{base_pos}:{pose}'] = (round(float(score), 2), turn, mir)
        if score < MIN_SCORE or pose in SKIP:
            continue  # no se ubica bien la cabeza: esa pose usa el dibujo parado
        mhead = mg[:, ::-1] if mir else mg
        mhead = np.rot90(mhead, -turn)
        for team, (shirt, trim, pattern, shorts) in KITS.items():
            for tpos in targets:
                target = v09[f'{team}:{tpos}']
                tg = grid(target)[:HEAD_ROWS]
                th = tg[:, ::-1] if mir else tg
                th = np.rot90(th, -turn)
                # Lienzo con margen por si la cabeza nueva es más ancha.
                M = 4
                H, W = g.shape
                canvas = np.full((H + 2 * M, W + 2 * M), None, object)
                for yy in range(H):
                    for xx in range(W):
                        if g[yy, xx]:
                            canvas[yy + M, xx + M] = s['pal'][g[yy, xx] - 1]
                # Borra la cabeza del modelo.
                for yy in range(mhead.shape[0]):
                    for xx in range(mhead.shape[1]):
                        if mhead[yy, xx]:
                            canvas[y + yy + M, x + xx + M] = None
                # Colores del cuerpo.
                skin_t = [h for h in target['pal'] if role(h) == 'skin']
                tskin = max(skin_t, key=lambda h: sum(1 for c in target['px'] if c != '0' and target['pal'][ord(c) - 49] == h)) if skin_t else '#f9cb84'
                body = [(yy, xx) for yy in range(canvas.shape[0]) for xx in range(canvas.shape[1]) if canvas[yy, xx]]
                shirt_px = [(yy, xx) for yy, xx in body if role(canvas[yy, xx]) in ('shirt', 'trim')]
                if shirt_px:
                    sy0 = min(p[0] for p in shirt_px)
                    sy1 = max(p[0] for p in shirt_px)
                    sx0 = min(p[1] for p in shirt_px)
                    sx1 = max(p[1] for p in shirt_px)
                upright = H >= 26 and turn == 0
                for yy, xx in body:
                    c = canvas[yy, xx]
                    r = role(c)
                    _, l, _ = hls(c)
                    if r == 'skin':
                        canvas[yy, xx] = shade(tskin, l, 0.72)
                    elif r in ('shirt', 'trim'):
                        if base_pos == 'ARQ' or shirt is None:
                            continue
                        if upright and yy - M >= H - 8 and r == 'shirt':
                            canvas[yy, xx] = shade(shorts, l, 0.25) if hls(shorts)[1] > 0.12 else shade('#3a3a3a', l, 0.25)
                            continue
                        u = (xx - sx0) / max(1, sx1 - sx0)
                        v = (yy - sy0) / max(1, sy1 - sy0)
                        if pattern == 'band':
                            use = trim if r == 'trim' else shirt
                        elif pattern == 'stripes':
                            use = trim if (xx - sx0) % 3 == 1 else shirt
                        elif pattern == 'halves':
                            use = trim if u > 0.5 else shirt
                        elif pattern == 'sash':
                            use = trim if abs(u - v) < 0.16 else shirt
                        else:
                            use = shirt
                        ref = 0.5 if r == 'trim' else 0.25
                        canvas[yy, xx] = shade(use, l, ref)
                # Pega la cabeza del jugador alineada por el cuello (centro de abajo).
                oy = y + mhead.shape[0] - th.shape[0]
                ox = x + (mhead.shape[1] - th.shape[1]) // 2
                if turn == 2:
                    oy = y
                if turn in (1, 3):
                    oy = y + (mhead.shape[0] - th.shape[0]) // 2
                    ox = x + (mhead.shape[1] - th.shape[1] if turn == 3 else 0)
                for yy in range(th.shape[0]):
                    for xx in range(th.shape[1]):
                        v = th[yy, xx]
                        if v:
                            canvas[oy + yy + M, ox + xx + M] = target['pal'][v - 1]
                # Recorta y guarda.
                ys = [p for p in range(canvas.shape[0]) if any(canvas[p, :])]
                xs = [p for p in range(canvas.shape[1]) if any(canvas[:, p])]
                crop = canvas[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
                pal = sorted({c for c in crop.flatten() if c})
                px = ''.join(chr(49 + pal.index(c)) if c else '0' for c in crop.flatten())
                out[f'{team}:{tpos}:{pose}'] = {'w': crop.shape[1], 'h': crop.shape[0], 'pal': pal, 'px': px}

json.dump(out, open(OUT, 'w'))
print(len(out), 'poses armadas')
print('ubicación de la cabeza (1 = exacta):', report)

if PREVIEW:
    S = 4
    teams = list(KITS)[:6]
    keys = ['walkA', 'runA', 'runB', 'crouch', 'jump', 'kick', 'volley', 'header', 'flip', 'diveHeader', 'tornadoA', 'slide', 'fall', 'down', 'celebrate2', 'sad']
    rows = [(t, p) for t in teams for p in ['DEF', 'ENG', 'ARQ']]
    sheet = Image.new('RGB', (len(keys) * 42 * S, len(rows) * 40 * S), (196, 228, 233))
    for ri, (t, p) in enumerate(rows):
        for ci, k in enumerate(keys):
            s = out.get(f'{t}:{p}:{k}')
            if not s:
                continue
            for i, ch in enumerate(s['px']):
                if ch != '0':
                    xx, yy = i % s['w'], i // s['w']
                    c = tuple(int(rgb(s['pal'][ord(ch) - 49])[j]) for j in range(3))
                    for a in range(S):
                        for b in range(S):
                            sheet.putpixel((ci * 42 * S + xx * S + a, ri * 40 * S + (38 - s['h']) * S + yy * S + b), c)
    sheet.save(PREVIEW)
