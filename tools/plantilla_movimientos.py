"""Plantilla de movimientos para que Lucas dibuje las poses de un equipo (lista completa de Goal 3).

Uso: python3 tools/plantilla_movimientos.py <planteles.json> <equipo> <salida.png> [nombre]
"""
import json, sys
from PIL import Image, ImageDraw, ImageFont

d = json.load(open(sys.argv[1]))
TEAM, OUT = sys.argv[2], sys.argv[3]
NAME = sys.argv[4] if len(sys.argv) > 4 else TEAM
K = 4
B = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
R = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
F, f, T = ImageFont.truetype(B, 15), ImageFont.truetype(R, 12), ImageFont.truetype(B, 22)
G = ImageFont.truetype(B, 17)
V, H = (24, 32), (32, 24)
# (grupo, nombre, tamaño, quién, nota)
POSES = [
    ('MOVERSE', 'Parado (guardia)', V, 'todos', 'ya está: tu lámina'),
    ('MOVERSE', 'Caminar 1', V, 'todos', ''),
    ('MOVERSE', 'Caminar 2', V, 'todos', ''),
    ('MOVERSE', 'Correr 1', V, 'todos', 'pique (doble toque)'),
    ('MOVERSE', 'Correr 2', V, 'todos', ''),
    ('MOVERSE', 'Agachado', V, 'todos', 'al caer de un salto o al levantarse'),
    ('SALTOS', 'Salto: subida', V, 'todos', 'A+B'),
    ('SALTOS', 'Salto: en el aire', V, 'todos', 'piernas recogidas'),
    ('SALTOS', 'Parado sobre la pelota', V, 'todos', 'saltar encima de la pelota'),
    ('SALTOS', 'Sobre un compañero', V, 'todos', 'el de arriba'),
    ('SALTOS', 'Con un compañero encima', V, 'todos', 'el de abajo, agachado'),
    ('PELOTA', 'Pase / tiro', V, 'todos', 'patada al piso'),
    ('PELOTA', 'Volea (pase o tiro en el aire)', V, 'todos', ''),
    ('PELOTA', 'Cabezazo', V, 'todos', 'en el aire'),
    ('PELOTA', 'Chilena', H, 'todos', 'de espaldas, cabeza abajo'),
    ('PELOTA', 'Palomita', H, 'todos', 'cabezazo tirándose de cabeza'),
    ('PELOTA', 'Tornado: giro 1', V, 'todos', 'patada girando en el aire'),
    ('PELOTA', 'Tornado: giro 2', V, 'todos', 'de espaldas'),
    ('PELOTA', 'Gambeta / amague', V, 'todos', 'pelota entre los pies, cuerpo de costado'),
    ('DEFENSA', 'Barrida', H, 'todos', 'A sin pelota'),
    ('DEFENSA', 'Hombro (embestida)', V, 'todos', 'B sin pelota'),
    ('DEFENSA', 'Patada voladora', H, 'todos', 'saltar + A con rival con pelota'),
    ('GOLPES', 'Golpeado (sale despedido)', V, 'todos', 'cuerpo hacia atrás'),
    ('GOLPES', 'Caído boca arriba', H, 'todos', ''),
    ('GOLPES', 'Rodando (bolita)', ('16', '16'), 'todos', 'acurrucado; el juego lo hace girar'),
    ('GOLPES', 'Mareado', V, 'todos', 'después del caño o un golpe fuerte'),
    ('GOLPES', 'Electrocutado', V, 'todos', 'rayo de la tormenta'),
    ('PELOTA PARADA', 'Lateral', V, 'todos', 'pelota arriba de la cabeza con las dos manos'),
    ('ARQUERO', 'Con la pelota en las manos', V, 'ARQ', ''),
    ('ARQUERO', 'Saque con la mano', V, 'ARQ', 'tirando la pelota'),
    ('ARQUERO', 'Volada', H, 'ARQ', 'arriba/abajo + A o B'),
    ('ARQUERO', 'Salto para atajar', V, 'ARQ', 'brazos arriba'),
    ('ARQUERO', 'Puñetazo', V, 'ARQ', 'despeje de puño'),
    ('FESTEJOS', 'Festejo 1', V, 'todos', 'brazos arriba'),
    ('FESTEJOS', 'Festejo 2', V, 'todos', 'saltando'),
    ('FESTEJOS', 'Bronca (gol en contra)', V, 'todos', 'cabeza gacha / de rodillas'),
]
# Clave de cada fila en el juego (POSE_KEYS de src/render/sprites.ts), en el mismo orden.
KEYS = ['stand', 'walkA', 'walkB', 'runA', 'runB', 'crouch', 'jumpUp', 'jump', 'onball', 'onmate', 'under', 'kick', 'volley', 'header', 'flip', 'diveHeader', 'tornadoA', 'tornadoB', 'dribble', 'slide', 'tackle', 'dropkick', 'fall', 'down', 'roll', 'dizzy', 'electro', 'throwin', 'hold', 'throw', 'dive', 'gkjump', 'punch', 'celebrate', 'celebrate2', 'sad']
assert len(KEYS) == len(POSES)
POS = ['ARQ', 'DEF', 'VOL', 'ENG', 'DEL']
cw, rh = 36 * K, 34 * K
W = 300 + 5 * cw + 20
groups = []
for p in POSES:
    if not groups or groups[-1] != p[0]:
        groups.append(p[0])
Hh = 110 + len(POSES) * rh + len(groups) * 34 + 70
img = Image.new('RGB', (W, Hh), '#121a2c')
dr = ImageDraw.Draw(img)
dr.text((20, 14), f'KUNG FOOTBALL / PLANTILLA DE MOVIMIENTOS — {NAME.upper()}', fill='white', font=T)
dr.text((20, 46), 'Lista completa de Goal 3 (guía de Dammit9x) · mismo estilo y colores que la lámina v0.9 · mirando a la DERECHA', fill='#7fd0d8', font=f)
dr.text((20, 64), 'Pies en la última fila · ampliado 4× sin suavizar · fondo celeste liso #c4e4e9 · 36 poses', fill='#7fd0d8', font=f)
for i, p in enumerate(POS):
    dr.text((300 + i * cw + cw // 2 - 14, 90), p, fill='#f8d050', font=F)
y = 110
last = None
for row, (name_g, name, size, who, note) in enumerate(POSES):
    if name_g != last:
        dr.text((20, y + 8), name_g, fill='#f8d050', font=G)
        dr.line([20, y + 30, W - 20, y + 30], fill='#2a3448')
        y += 34
        last = name_g
    dr.text((20, y + 44), name, fill='white', font=F)
    dr.text((20, y + 84), f'clave: {KEYS[row]}', fill='#56708a', font=f)
    sz = f'{size[0]}×{size[1]}'
    dr.text((20, y + 66), sz + (' · solo arquero' if who == 'ARQ' else '') + (f' · {note}' if note else ''), fill='#9ab', font=f)
    w, h = int(size[0]), int(size[1])
    for i, pos in enumerate(POS):
        x0 = 300 + i * cw + (cw - w * K) // 2
        yy = y + (rh - h * K) // 2
        off = who == 'ARQ' and pos != 'ARQ'
        dr.rectangle([x0 - 2, yy - 2, x0 + w * K + 1, yy + h * K + 1], fill='#2a3448' if off else '#c4e4e9')
        if off:
            continue
        if name == 'Parado (guardia)':
            v = d[f'{TEAM}:{pos}']
            for k, ch in enumerate(v['px']):
                c = ord(ch) - 48
                if c:
                    x, yv = k % v['w'], k // v['w']
                    dr.rectangle([x0 + x * K, yy + yv * K, x0 + x * K + K - 1, yy + yv * K + K - 1], fill=v['pal'][c - 1])
        else:
            for gx in range(w + 1):
                dr.line([x0 + gx * K, yy, x0 + gx * K, yy + h * K], fill='#b4d4da')
            for gy in range(h + 1):
                dr.line([x0, yy + gy * K, x0 + w * K, yy + gy * K], fill='#b4d4da')
    y += rh
dr.text((20, y + 16), 'Un archivo por equipo con esta grilla. Cada pose se carga tal cual, píxel por píxel. Si falta alguna, el juego usa tu dibujo parado.', fill='#7fd0d8', font=f)
img.save(OUT)
print(img.size)
