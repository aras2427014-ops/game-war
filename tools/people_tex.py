"""One 1024 atlas per soldier, without flags, name tapes and unit badges: python3 tools/people_tex.py <src> <tmp>"""
import sys, os
from PIL import Image, ImageFilter, ImageDraw
src, tmp = sys.argv[1:3]
WHO = {'Military_Male_03': 'sm004', 'Military_Male_01': 'sm002', 'Military_Male_04': 'sm005', 'Military_Female_01': 'sf003'}
AT = {'body': (0, 0, 640, 640), 'head': (640, 0, 384, 384), 'helmet': (640, 384, 384, 256), 'equipment': (0, 640, 768, 384)}
# badge boxes on the body picture (0..1), and how far below or above the clean cloth is that covers them
BADGE = {'sm002': [(.135, .515, .225, .65, .15), (.785, .515, .875, .65, .15)], 'sm004': [(.135, .485, .225, .59, -.105), (.785, .485, .875, .59, -.105)],
         'sm005': [(.135, .515, .225, .65, .15), (.785, .515, .875, .65, .15)], 'sf003': [(.135, .515, .225, .65, .15), (.785, .515, .875, .65, .15)]}
for name, p in WHO.items():
    for kind, out, q in (('color', 'c', 80), ('normal', 'n', 82)):
        A = Image.new('RGB', (1024, 1024), (128, 128, 255) if kind == 'normal' else (60, 62, 58))
        for part, (x, y, w, h) in AT.items():
            f = [os.path.join(src, f'{p}_{part}_{kind}{e}.tga') for e in ('_acu', '')]; im = Image.open(next(g for g in f if os.path.exists(g))).convert('RGB')
            if part == 'body':
                W, H = im.size
                for a, b, c, d, dy in BADGE[p]:
                    box = [int(a * W), int(b * H), int(c * W), int(d * H)]; k = int(dy * H)
                    patch = im.crop((box[0], box[1] + k, box[2], box[3] + k)); m = Image.new('L', patch.size, 0); ImageDraw.Draw(m).rectangle((16, 16, patch.size[0] - 16, patch.size[1] - 16), fill=255); im.paste(patch, box[:2], m.filter(ImageFilter.GaussianBlur(8)))
            im = im.resize((w, h), Image.LANCZOS)
            A.paste(im, (x, y))
        if kind == 'normal': A = A.resize((512, 512), Image.LANCZOS)
        A.save(os.path.join(tmp, f'{name}_{out}.webp'), quality=q, method=6)
