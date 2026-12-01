"""Crops the captures into the walkthrough's screenshots, at 2x, as WebP. Boxes are CSS pixels.

  python3 crop.py <work dir> <out dir>    the work dir holds cap/ (shots.cjs) and raw/ (umbrel.cjs)
"""
import json, os, sys
from PIL import Image
os.chdir(sys.argv[1])
B = json.load(open('cap/boxes.json'))
OUT = os.path.abspath(sys.argv[2])
os.makedirs(OUT, exist_ok=True)
X0, X1 = 290, 990          # the setup page's column, with room on each side
PX0, PX1 = 425, 1105       # the next steps' pane, inside the guide's borders

def bottom(e, pad=0): return e['y'] + e['h'] + pad
SIZES = {}


def crop(src, box, name):
    x0, y0, x1, y1 = box
    im = Image.open(src).convert('RGB')
    c = im.crop((x0 * 2, y0 * 2, x1 * 2, y1 * 2))
    c.save(f'{OUT}/{name}.webp', 'WEBP', quality=82, method=6)
    SIZES[name] = [x1 - x0, y1 - y0]
    print(f'{name:22s} {x1 - x0}x{y1 - y0}  {os.path.getsize(f"{OUT}/{name}.webp") // 1024} KB')

# Umbrel's own screens
# captured at 960 by 600, so they read at the guide's size
crop('raw/n-search.png', (30, 20, 930, 290), 'umbrel-search')
crop('raw/n-app.png', (30, 20, 930, 330), 'umbrel-install')
crop('raw/n-password.png', (214, 156, 746, 462), 'umbrel-password')
# the setup page
crop('cap/login.png', (X0, 80, X1, bottom(B['login']['panel'][0], 32)), 'signin')
crop('cap/setup-funnel.png', (X0, 205, X1, bottom(B['setup-funnel']['steps'][0], 26)), 'owner')
for m in ('funnel', 'domain', 'private'):
    c = B[f'setup-{m}']['choice'][0]
    crop(f'cap/setup-{m}.png', (c['x'] - 32, c['y'] - 10, c['x'] + c['w'] + 32, bottom(c, 10)), f'option-{m}')
s = B['setup-funnel']['steps'][2]
crop('cap/setup-funnel.png', (X0, s['y'] - 30, X1, bottom(s, 30)), 'create')
for s in ('funnel-login', 'funnel-consent', 'private-login', 'private-consent', 'domain-dns', 'domain-working'):
    crop(f'cap/{s}.png', (X0, 80, X1, bottom(B[s]['parts'][0], 28)), s)
for m in ('funnel', 'private', 'domain'):
    crop(f'cap/{m}-live.png', (X0, 80, X1, bottom(B[f'{m}-live']['checks'][0], 34)), f'{m}-live')
    for step in ('join', 'invite', 'safe', 'phone'):
        b = B[f'{m}-{step}']
        pane, frame = b['visiblePanes'][0], b['frames'][0]
        end = bottom(frame, 6)
        if m == 'private' and step == 'invite' and b.get('panel'):
            end = bottom(b['panel'][0], 24)
        crop(f'cap/{m}-{step}.png', (PX0, pane['y'] + 6, PX1, end), f'{m}-{step}')
    st = B[f'{m}-live']['settings'][0]
    crop(f'cap/{m}-live.png', (X0, st['y'] - 28, X1, bottom(st, 30)), f'{m}-settings')
st = B['domain-moderation']['settings'][0]
crop('cap/domain-moderation.png', (X0, st['y'] - 28, X1, bottom(st, 30)), 'domain-moderation')

# each screenshot's size in CSS pixels (these files are 2x), read by src/scenes/umbrelwalk.ts. The entries for the
# screens taken by hand (cf-*, ts-*: see README.md) stay as they are.
old = json.load(open(f'{OUT}/sizes.json')) if os.path.exists(f'{OUT}/sizes.json') else {}
json.dump(dict(sorted({**old, **SIZES}.items())), open(f'{OUT}/sizes.json', 'w'), indent=1)
