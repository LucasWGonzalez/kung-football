"""Limpia los restos del fondo de la plantilla alrededor de las poses.

La plantilla de movimientos vino suavizada: en el borde de cada dibujo quedaron píxeles
grises o celeste grisáceo (el fondo mezclado con el contorno) y algunos puntitos sueltos.
Esto los saca: píxeles de color "fondo" que tocan el exterior (en varias pasadas) y
grupitos de hasta 4 píxeles separados del cuerpo. Reescribe src/render/lamina-poses-data.ts.
"""
import re
import json

PATH = 'src/render/lamina-poses-data.ts'

def rgb(h):
    n = int(h[1:], 16)
    return (n >> 16, (n >> 8) & 255, n & 255)

def bg_like(h):
    r, g, b = rgb(h)
    lum = 0.3 * r + 0.59 * g + 0.11 * b
    sat = max(r, g, b) - min(r, g, b)
    # El fondo de la plantilla mezclado con el contorno: gris verdoso/azulado (#6a857f, #84a7a9…)
    # o gris neutro medio. Los blancos y grises claros de las camisetas (lum > 200) no se tocan.
    teal = g - r >= 10 and b - r >= 5 and sat < 70
    neutral = sat < 18
    return 70 < lum < 200 and (teal or neutral)

def clean(w, h, pal, px, with_ball=False):
    a = [ord(c) - 48 for c in px]
    bad = [False] + [bg_like(c) for c in pal]
    removed = 0
    for _ in range(5):
        kill = []
        for y in range(h):
            for x in range(w):
                v = a[y * w + x]
                if not v or not bad[v]:
                    continue
                out = 0
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    X, Y = x + dx, y + dy
                    if X < 0 or Y < 0 or X >= w or Y >= h or a[Y * w + X] == 0:
                        out += 1
                if out:
                    kill.append(y * w + x)
        if not kill:
            break
        for k in kill:
            a[k] = 0
        removed += len(kill)
    # Una sola pasada para los blancos sueltos del borde: en estos dibujos todo tiene contorno
    # oscuro, así que un blanco o gris claro que toca el exterior es resto del fondo.
    light = [False] + [(lambda r, g, b: max(r, g, b) - min(r, g, b) < 40 and 0.3 * r + 0.59 * g + 0.11 * b >= 200)(*rgb(c)) for c in pal]
    kill = []
    for y in range(h if not with_ball else 0):
        for x in range(w):
            v = a[y * w + x]
            if not v or not light[v]:
                continue
            out = sum(1 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                      if not (0 <= x + dx < w and 0 <= y + dy < h) or a[(y + dy) * w + x + dx] == 0)
            # Solo si sobresale: pocos vecinos con color (un borde de camiseta blanca tiene muchos).
            opaque = sum(1 for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx or dy)
                         and 0 <= x + dx < w and 0 <= y + dy < h and a[(y + dy) * w + x + dx] != 0)
            if out >= 1 and opaque <= 4:
                kill.append(y * w + x)
    for k in kill:
        a[k] = 0
    removed += len(kill)
    # Islas chicas.
    seen = [False] * (w * h)
    comps = []
    for i in range(w * h):
        if not a[i] or seen[i]:
            continue
        st = [i]; seen[i] = True; c = []
        while st:
            k = st.pop(); c.append(k)
            x, y = k % w, k // w
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    X, Y = x + dx, y + dy
                    if 0 <= X < w and 0 <= Y < h:
                        j = Y * w + X
                        if a[j] and not seen[j]:
                            seen[j] = True; st.append(j)
        comps.append(c)
    comps.sort(key=len, reverse=True)
    for c in comps[1:]:
        if len(c) <= 4:
            for k in c:
                a[k] = 0
            removed += len(c)
    return ''.join(chr(48 + v) for v in a), removed

src = open(PATH).read()
pat = re.compile(r'(  \'[^\']+\': \{ w: (\d+), h: (\d+), pal: (\[[^\]]*\]), px: )("(?:[^"\\]|\\.)*")( \},)')
total = 0
def rep(m):
    global total
    w, h, pal = int(m.group(2)), int(m.group(3)), json.loads(m.group(4))
    key = m.group(1).split("'")[1]
    ball = key.split(':')[-1] in ('dribble', 'onball', 'hold')  # poses que traen la pelota dibujada
    px, n = clean(w, h, pal, json.loads(m.group(5)), ball)
    total += n
    return m.group(1) + json.dumps(px) + m.group(6)
lines = src.split('\n')
count = 0
for i, l in enumerate(lines):
    m = pat.fullmatch(l)
    if m:
        lines[i] = rep(m)
        count += 1
out = '\n'.join(lines)
open(PATH, 'w').write(out)
print('poses', count, 'píxeles sacados', total)
