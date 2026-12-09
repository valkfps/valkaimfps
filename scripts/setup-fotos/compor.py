import sys, os, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ORIG, CUT, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)

def tela_valk(w, h):
    """Papel de parede da tela: preto, brilho carmesim, lâmina diagonal e grade sutil."""
    im = Image.new("RGB", (w, h), (10, 10, 13))
    y, x = np.mgrid[0:h, 0:w]
    cx, cy = w * 0.62, h * 0.55
    r = np.sqrt(((x - cx) / (w * 0.6)) ** 2 + ((y - cy) / (h * 0.7)) ** 2)
    glow = np.clip(1 - r, 0, 1) ** 2
    arr = np.asarray(im).astype(float)
    arr[..., 0] += glow * 120; arr[..., 1] += glow * 8; arr[..., 2] += glow * 22
    im = Image.fromarray(np.clip(arr, 0, 255).astype("uint8"))
    d = ImageDraw.Draw(im, "RGBA")
    step = max(8, w // 16)
    for gx in range(0, w, step): d.line([(gx, 0), (gx, h)], fill=(255, 255, 255, 10))
    for gy in range(0, h, step): d.line([(0, gy), (w, gy)], fill=(255, 255, 255, 10))
    bw = w * 0.07; x0 = w * 0.52
    d.polygon([(x0, -2), (x0 + bw, -2), (x0 + bw - h * 0.33, h + 2), (x0 - h * 0.33, h + 2)], fill=(230, 25, 46, 235))
    d.polygon([(x0 + bw * 1.5, -2), (x0 + bw * 1.8, -2), (x0 + bw * 1.8 - h * 0.33, h + 2), (x0 + bw * 1.5 - h * 0.33, h + 2)], fill=(138, 11, 24, 200))
    return im.filter(ImageFilter.GaussianBlur(0.6))

def coef(src, dst):
    # coeficientes para Image.transform PERSPECTIVE (mapeia dst -> src)
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()

TELAS = {
    "lg-27gx790a": [(53, 53), (937, 53), (937, 553), (53, 553)],
    "arzopa-z1c": [(180, 83), (1119, 56), (1037, 707), (74, 653)],
}

APAGAR = {
    # reflexo do teclado no chão
    "aula-win60-he": [(166, 397), (1070, 364), (1112, 364), (1112, 638), (0, 638), (0, 470), (166, 470)],
}

def mascara_flood(rgb, cut):
    branco = (rgb.min(axis=2) > 238)
    lab, n = ndimage.label(branco)
    borda = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    # áreas brancas fechadas que o recorte também acha que são fundo
    medias = ndimage.mean(cut, lab, index=np.arange(1, n + 1)) if n else []
    for i, mval in enumerate(medias, start=1):
        if mval < 0.5: borda.add(i)
    fundo = np.isin(lab, list(borda))
    obj = ~fundo
    obj = ndimage.binary_opening(obj, iterations=1)
    return ndimage.gaussian_filter(obj.astype(float), 0.8)

for f in sorted(glob.glob(ORIG + "/*.webp")):
    nome = os.path.basename(f)[:-5]
    rgb = Image.open(f).convert("RGB")
    if nome in TELAS:
        q = TELAS[nome]
        xs = [p[0] for p in q]; ys = [p[1] for p in q]
        W, H = 1600, 900
        tela = tela_valk(W, H)
        warped = tela.transform(rgb.size, Image.PERSPECTIVE, coef([(0, 0), (W, 0), (W, H), (0, H)], q), Image.BICUBIC)
        m = Image.new("L", rgb.size, 0); ImageDraw.Draw(m).polygon(q, fill=255)
        rgb.paste(warped, (0, 0), m)
    a = np.asarray(rgb).astype(float)
    cut = np.asarray(Image.open(os.path.join(CUT, nome + ".png")).convert("RGBA"))[..., 3] / 255.0
    alpha = np.maximum(cut, mascara_flood(np.asarray(rgb), cut))
    if nome in APAGAR:
        e = Image.new("L", rgb.size, 0); ImageDraw.Draw(e).polygon(APAGAR[nome], fill=255)
        alpha = alpha * (1 - np.asarray(e) / 255.0)
    if nome in TELAS:
        m = np.asarray(Image.new("L", rgb.size, 0)) 
        mm = Image.new("L", rgb.size, 0); ImageDraw.Draw(mm).polygon(TELAS[nome], fill=255)
        alpha = np.maximum(alpha, np.asarray(mm) / 255.0)
    rgba = np.dstack([a, alpha * 255]).astype("uint8")
    im = Image.fromarray(rgba, "RGBA")
    im = im.crop(im.getbbox())
    # enquadramento padrão: tela 1200x800, produto cabe em 1000x620, centralizado
    CW, CH, MW, MH = 1200, 800, 1000, 620
    s = min(MW / im.width, MH / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    canvas = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    canvas.paste(im, ((CW - im.width) // 2, (CH - im.height) // 2), im)
    canvas.save(os.path.join(OUT, nome + ".webp"), "WEBP", quality=86, method=6)
    print(nome, os.path.getsize(os.path.join(OUT, nome + ".webp")))
