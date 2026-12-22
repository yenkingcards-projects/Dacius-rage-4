#!/bin/bash
# Makes icons/*.png from docs/icon.html. Needs the dev server on 8646, Chrome and Python with PIL.
cd "$(dirname "$0")/.."; T=$(mktemp -d); C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for m in "" m; do "$C" --headless=new --user-data-dir="$T/p$m" --hide-scrollbars --window-size=512,640 --virtual-time-budget=12000 --screenshot="$T/i$m.png" "http://localhost:8646/docs/icon.html?$m" >/dev/null 2>&1 & done; wait
python3 - "$T" <<'P'
import sys; from PIL import Image; t=sys.argv[1]; a=Image.open(t+'/i.png').convert('RGB').crop((0,0,512,512)); b=Image.open(t+'/im.png').convert('RGB').crop((0,0,512,512))
a.save('icons/icon-512.png',optimize=True); b.save('icons/icon-maskable-512.png',optimize=True)
for n,s in (('icon-192',192),('apple-touch-icon',180),('favicon-32',32)): a.resize((s,s),Image.LANCZOS).save(f'icons/{n}.png',optimize=True)
P
rm -rf "$T"; ls -la icons
