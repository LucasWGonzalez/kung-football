"""Importa la tribuna que dibujó Lucas (imagen agrandada ~8,6×9,4) al tamaño real del juego.

Toma el centro de cada bloque, pasa cada píxel al rol de color más parecido
(contorno, pelo, piel, camiseta 1, camiseta 2…) y guarda src/render/tribuna-data.ts.
En el juego la camiseta se pinta con los colores del club local.
Uso: python3 tools/tribuna_import.py assets-src/tribuna-lucas.png
"""
import sys
import numpy as np
from PIL import Image

PX, PY = 8.6, 9.4
# Rol -> color de referencia en la imagen de Lucas.
ROLES = [
    ('fondo', (40, 30, 90)),        # 0 hueco entre hinchas (tribuna oscura)
    ('contorno', (12, 8, 16)),      # 1
    ('pelo', (78, 34, 18)),         # 2
    ('piel', (244, 168, 96)),       # 3
    ('piel_sombra', (196, 112, 60)),  # 4
    ('blanco', (248, 248, 248)),    # 5 camiseta 2 (en Lucas: blanco)
    ('blanco_sombra', (176, 176, 236)),  # 6
    ('azul', (64, 60, 232)),        # 7 camiseta 1 (en Lucas: azul)
    ('azul_sombra', (34, 24, 140)),   # 8
]

def phase(d, p):
    best = (0, 0)
    for o10 in range(int(p * 10)):
        o = o10 / 10
        idx = np.round(np.arange(o, len(d) - 1, p)).astype(int)
        v = d[idx].mean()
        if v > best[0]:
            best = (v, o)
    return best[1]

def main(path):
    a = np.array(Image.open(path).convert('RGB')).astype(int)
    H, W, _ = a.shape
    dx = np.abs(np.diff(a, axis=1)).sum(axis=(0, 2)).astype(float)
    dy = np.abs(np.diff(a, axis=0)).sum(axis=(1, 2)).astype(float)
    ox, oy = phase(dx, PX), phase(dy, PY)
    xs = np.arange(ox + 1 + PX / 2, W, PX)
    ys = np.arange(oy + 1 + PY / 2, H, PY)
    nat = np.zeros((len(ys), len(xs), 3), int)
    for j, y in enumerate(ys):
        for i, x in enumerate(xs):
            yi, xi = int(y), int(x)
            nat[j, i] = np.median(a[max(0, yi - 1):yi + 2, max(0, xi - 1):xi + 2].reshape(-1, 3), axis=0)
    # Solo la gente: desde la primera fila de caras hasta arriba de los carteles.
    top = int(round(95 / PY))
    bottom = int(round(840 / PY))
    nat = nat[top:bottom]
    ref = np.array([c for _, c in ROLES])
    d = ((nat[:, :, None, :] - ref[None, None]) ** 2).sum(-1)
    roles = d.argmin(-1)
    h, w = roles.shape
    px = ''.join(str(v) for v in roles.flatten())
    with open('src/render/tribuna-data.ts', 'w') as f:
        f.write('// Generado por tools/tribuna_import.py desde la tribuna que dibujó Lucas. No editar a mano.\n')
        f.write('// Cada carácter es un rol: 0 fondo, 1 contorno, 2 pelo, 3 piel, 4 piel sombra,\n')
        f.write('// 5 camiseta 2, 6 camiseta 2 sombra, 7 camiseta 1, 8 camiseta 1 sombra.\n')
        f.write(f'export const TRIBUNA = {{ w: {w}, h: {h}, px: "{px}" }};\n')
    # Vista previa con los colores originales.
    prev = ref[roles].astype(np.uint8)
    Image.fromarray(prev).resize((w * 4, h * 4), Image.NEAREST).save('/tmp/tribuna-roles.png')
    print('tribuna', w, h, np.bincount(roles.flatten(), minlength=9))

main(sys.argv[1])
