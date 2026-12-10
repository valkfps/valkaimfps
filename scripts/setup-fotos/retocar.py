"""Retoque final das fotos da página Setup.

Uso: python3 retocar.py public/setup/img

1. LIMPAR: tira sobras do fundo da loja que o recorte deixou (vãos entre peças, sombra clara no chão).
   Dentro de cada polígono, pixels claros (ou quentes, se "quente") viram transparentes.
2. Borda: suaviza o canal alfa de todas as fotos (a máscara do recorte vinha com degraus).
3. Tamanhos: gera <id>-480.webp e <id>-800.webp com Lanczos ao lado do <id>.webp (1200x800),
   para o navegador escolher pelo srcset e não reduzir 3x na hora (é o que deixava serrilhado).

Rodar de novo é seguro: o passo 1 só mexe no que ainda é claro dentro dos polígonos,
o passo 2 só roda nas fotos de 1200x800 sem marca de retoque.
"""
import sys, os, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

PASTA = sys.argv[1]
TAMANHOS = (480, 800)
MARCA = b"valk-retocado-1"

LIMPAR = {
    # fundo branco visto pelo vão entre o corpo do microfone e o suporte
    "fifine-am8": [
        dict(poly=[(525, 385), (685, 385), (685, 543), (660, 541), (560, 531), (525, 528)]),
        # chão branco (e a sombra cinza) em volta do pé
        dict(poly=[(425, 640), (775, 640), (775, 715), (425, 715)], franja=4, franja_lum=70,
             # o pé (elipse do topo arrastada para baixo pela altura da lateral) fica intocado
             proteger=dict(cx=593, cy=627.5, a=151, b=34, desce=35)),
    ],
    # chão branco sob o pé do monitor e o vão bege entre o pé e a tela
    "arzopa-z1c": [
        dict(poly=[(966, 638), (1060, 638), (1060, 715), (966, 715)]),
        dict(poly=[(970, 595), (996, 595), (996, 660), (970, 660)], quente=True),
    ],
}


def limpar(rgba, regras):
    """Dentro de cada polígono, tira as manchas claras grandes (sobras do fundo) e a franja de 1 px."""
    a = rgba.astype(float)
    rgb, al = a[..., :3], a[..., 3]
    h, w = al.shape
    lum = rgb.mean(2)
    tirar = np.zeros((h, w), bool)
    for r in regras:
        m = Image.new("L", (w, h), 0)
        ImageDraw.Draw(m).polygon(r["poly"], fill=255)
        dentro = np.asarray(m) > 0
        if "proteger" in r:
            e = r["proteger"]
            yy, xx = np.mgrid[0:h, 0:w]
            dx = ((xx - e["cx"]) / e["a"]) ** 2
            dy = np.clip(yy - e["cy"], 0, None)  # varre a elipse de cy até cy+desce
            dy = np.where(yy < e["cy"], yy - e["cy"], np.maximum(dy - e["desce"], 0))
            dentro &= ~((dx + (dy / e["b"]) ** 2) <= 1)
        claro = (rgb.min(2) > 140) & (rgb.max(2) - rgb.min(2) < 60)
        if r.get("quente"):
            claro |= (rgb[..., 0] > 120) & (rgb[..., 0] - rgb[..., 2] > 25)
        sel = claro & dentro & (al > 0)
        lab, n = ndimage.label(sel)
        if n:
            tam = ndimage.sum(sel, lab, np.arange(1, n + 1))
            sel = np.isin(lab, 1 + np.nonzero(tam >= 30)[0])
        franja = sel.copy()
        for _ in range(r.get("franja", 1)):  # cresce aos poucos só por pixels ainda claros (sombra do chão)
            franja = ndimage.binary_dilation(franja) & dentro & (lum > r.get("franja_lum", 110))
        tirar |= sel | franja
    suave = ndimage.gaussian_filter(tirar.astype(float), 0.6)
    al = al * (1 - np.clip(suave * 1.5, 0, 1))
    return np.dstack([rgb, al])


def borda(rgba):
    a = rgba.astype(float)
    al = a[..., 3]
    # suaviza só a borda do recorte; o miolo opaco continua 255
    s = ndimage.gaussian_filter(al, 0.6)
    perto = ndimage.binary_dilation((al > 0) & (al < 255), iterations=2) | (
        ndimage.binary_dilation(al > 0, iterations=1) & ~ndimage.binary_erosion(al > 0, iterations=1))
    al = np.where(perto, s, al)
    return np.dstack([a[..., :3], al])


for f in sorted(glob.glob(os.path.join(PASTA, "*.webp"))):
    nome = os.path.basename(f)[:-5]
    if nome.endswith(tuple("-%d" % t for t in TAMANHOS)):
        continue
    im = Image.open(f)
    ja = MARCA in (im.info.get("xmp") or b"")
    arr = np.asarray(im.convert("RGBA"))
    if not ja:
        if nome in LIMPAR:
            arr = limpar(arr, LIMPAR[nome])
        arr = borda(arr)
        im = Image.fromarray(np.clip(arr, 0, 255).astype("uint8"), "RGBA")
        im.save(f, "WEBP", quality=88, method=6, xmp=MARCA)
    else:
        im = im.convert("RGBA")
    # cor premultiplicada para a redução não puxar halo escuro/claro na borda
    pm = np.asarray(im).astype(float)
    pm[..., :3] *= pm[..., 3:4] / 255.0
    for t in TAMANHOS:
        hh = round(im.height * t / im.width)
        chans = [Image.fromarray(pm[..., c].astype("float32"), "F").resize((t, hh), Image.LANCZOS) for c in range(4)]
        out = np.dstack([np.asarray(c) for c in chans])
        al = np.clip(out[..., 3], 0, 255)
        cor = np.where(al[..., None] > 0, out[..., :3] * 255.0 / np.maximum(al[..., None], 1e-3), 0)
        res = Image.fromarray(np.dstack([np.clip(cor, 0, 255), al]).astype("uint8"), "RGBA")
        res.save(os.path.join(PASTA, "%s-%d.webp" % (nome, t)), "WEBP", quality=88, method=6)
    print(nome, "retocada" if not ja else "já retocada", "+ tamanhos", TAMANHOS)
