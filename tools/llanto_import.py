"""Importa la animación de llanto que dibujó Lucas (assets-src/llanto-lucas.png) a los 90 jugadores.

La imagen trae dos cuadros (parado llorando a gritos, y de rodillas golpeando el piso) en pixel art
agrandado (~21,4×24,8 por píxel, grilla de 32×35). Se toma el centro de cada bloque, se pasa cada
píxel a su parte (contorno, pelo, piel, camiseta, franja, pantalón, boca, lágrimas, blanco) y para
cada jugador se pinta con la camiseta de su club y su pelo y su piel (de la lámina v0.9).
Como la cara del dibujo está de frente y llorando, es la misma para todos.

Uso: python3 tools/llanto_import.py assets-src/llanto-lucas.png tools/planteles_v09.json salida.json
"""
import colorsys, json, sys
import numpy as np
from collections import Counter
from PIL import Image

SRC, V09, OUT = sys.argv[1:4]
FRAMES = [(51, 735), (804, 1484)]  # columnas de cada cuadro en la imagen; filas 64..933
NX, NY = 32, 35

REF = {
    'fondo': (112, 70, 245), 'contorno': (4, 4, 8), 'pelo': (40, 40, 40), 'piel': (246, 198, 134),
    'camiseta': (8, 52, 140), 'franja': (246, 212, 10), 'boca': (240, 100, 88), 'lagrima': (152, 210, 244),
    'blanco': (244, 244, 244),
}
NAMES = list(REF)

# Camiseta, detalle, dibujo y pantalón de cada club (como en tools/cuerpos_comunes.py) + Boca.
KITS = {
    'ribera': ('#0a3c8c', '#f6dc04', 'band', '#0a3c8c'),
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
GK = ('#f87502', '#f87502', 'plain', '#1a1a1a')  # arqueros de naranja, como en la lámina


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def hexc(c):
    return '#%02x%02x%02x' % tuple(max(0, min(255, int(round(v)))) for v in c)


def shade(h, k):
    return hexc(tuple(v * k for v in rgb(h)))


def frames():
    a = np.array(Image.open(SRC).convert('RGB')).astype(int)
    ref = np.array([REF[n] for n in NAMES])
    out = []
    for x0, x1 in FRAMES:
        px, py = (x1 - x0) / NX, (933 - 64) / NY
        g = np.zeros((NY, NX), int)
        for j in range(NY):
            for i in range(NX):
                cx, cy = int(x0 + (i + 0.5) * px), int(64 + (j + 0.5) * py)
                c = np.median(a[cy - 3:cy + 4, cx - 3:cx + 4].reshape(-1, 3), axis=0)
                g[j, i] = ((ref - c) ** 2).sum(1).argmin()
        # Recorte al dibujo, con los pies abajo.
        ys, xs = np.nonzero(g)
        g = g[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        out.append(g)
    return out


def player_colors(s):
    """Pelo y piel del jugador según su dibujo parado de la lámina."""
    pal, w = s['pal'], s['w']
    px = s['px']
    skin = Counter()
    hair = Counter()
    for k, ch in enumerate(px):
        if ch == '0':
            continue
        h = pal[ord(ch) - 49]
        r, g_, b = (v / 255 for v in rgb(h))
        H, L, S = colorsys.rgb_to_hls(r, g_, b)
        y = k // w
        if 0.02 < H < 0.12 and L > 0.5 and S > 0.35:
            skin[h] += 1
        elif y < 9 and 0.06 < L < 0.72 and not (S < 0.12 and L > 0.55):
            hair[h] += 1  # sin blancos ni grises claros (vinchas, camisetas)
    sk = skin.most_common(1)[0][0] if skin else '#f9cb84'
    hr = hair.most_common(1)[0][0] if hair else '#202020'
    return sk, hr


def paint(g, frame, kit, skin, hair):
    shirt, trim, pattern, shorts = kit
    H, W = g.shape
    # Parado: debajo de la franja va el pantalón y después las medias (color camiseta).
    band_rows = [y for y in range(H) if (g[y] == NAMES.index('franja')).any()]
    yb = (max(band_rows) + 1) if (band_rows and frame == 0) else H
    cam = [(y, x) for y in range(H) for x in range(W) if g[y, x] in (NAMES.index('camiseta'), NAMES.index('franja'))]
    x0 = min(p[1] for p in cam); x1 = max(p[1] for p in cam)
    y0 = min(p[0] for p in cam); y1 = max(p[0] for p in cam)
    pal, px = [], []
    for y in range(H):
        for x in range(W):
            n = NAMES[g[y, x]]
            if n == 'fondo':
                px.append(None); continue
            if n == 'contorno':
                c = '#0a0a0a'
            elif n == 'pelo':
                c = hair
            elif n == 'piel':
                c = skin
            elif n in ('camiseta', 'franja'):
                if frame == 0 and y >= yb:
                    c = shorts if y < yb + 4 else shirt  # pantalón y medias
                else:
                    u = (x - x0) / max(1, x1 - x0)
                    v = (y - y0) / max(1, y1 - y0)
                    if pattern == 'band':
                        c = trim if n == 'franja' else shirt
                    elif pattern == 'stripes':
                        c = trim if (x - x0) % 3 == 1 else shirt
                    elif pattern == 'halves':
                        c = trim if u > 0.5 else shirt
                    elif pattern == 'sash':
                        c = trim if abs(u - v) < 0.16 else shirt
                    else:
                        c = shirt
                    if n == 'camiseta' and (y - y0) > (y1 - y0) * 0.75 and frame == 1:
                        c = shade(c, 0.8)  # sombra de la espalda
            elif n == 'boca':
                c = '#e8584c'
            elif n == 'lagrima':
                c = '#98d2f4'
            else:
                c = '#f4f4f4'
            px.append(c)
    pal = sorted({c for c in px if c})
    s = ''.join('0' if c is None else chr(49 + pal.index(c)) for c in px)
    return {'w': W, 'h': H, 'pal': pal, 'px': s}


v09 = json.load(open(V09))
fr = frames()
out = {}
for key, s in v09.items():
    team, pos = key.split(':')
    if team not in KITS:
        continue
    skin, hair = player_colors(s)
    kit = GK if pos == 'ARQ' else KITS[team]
    for f, name in ((0, 'cryA'), (1, 'cryB')):
        out[f'{team}:{pos}:{name}'] = paint(fr[f], f, kit, skin, hair)
json.dump(out, open(OUT, 'w'))
print('poses de llanto', len(out), 'tamaños', [g.shape for g in fr])
