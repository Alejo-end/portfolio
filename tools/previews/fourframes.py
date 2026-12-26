# four's real screen frames (sprite sheets rendered by four's UI simulator) through
# the site's warm OLED palette, upscaled with nearest neighbour.
import json, sys
from PIL import Image
import os
d = os.environ['FOUR_CLIPS']  # the four site's public/clips folder
idx = {c['id']: c for c in json.load(open(d + 'clips.json'))['clips']}
DARK, LIT = (7, 7, 8), (246, 236, 214)
pal = []
for l in range(16):
    t = (l / 15) ** 1.25
    pal += [round(DARK[i] + (LIT[i] - DARK[i]) * t) for i in range(3)]
lut = [pal[min(15, round(v / 17)) * 3 + k] for k in range(3) for v in range(256)]
n = 0
S = 8
for cid in sys.argv[1:]:
    c = idx[cid]
    sheet = Image.open(d + c['file']).convert('L')
    for f in range(c['loop_start'], c['frames']):
        fr = sheet.crop((0, f * 64, 128, f * 64 + 64))
        rgb = Image.merge('RGB', [fr.point(lut[k * 256:(k + 1) * 256]) for k in range(3)])
        big = rgb.resize((128 * S, 64 * S), Image.NEAREST)
        out = Image.new('RGB', (128 * S + 64, 64 * S + 32), DARK)
        out.paste(big, (32, 16))
        out.save(f'four/f{n:04d}.png'); n += 1
print(n)
