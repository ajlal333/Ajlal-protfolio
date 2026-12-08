#!/usr/bin/env python3
"""Render a hand-drawn HTML/CSS blog cover to the two image files the blog uses.

    python3 scripts/render-cover.py covers/new/<slug>.html <slug> "<alt text>"

Writes covers/out/<slug>.webp (1600x840, the page image) and
covers/out/<slug>.jpg (1200x630, the og:image twin), then writes
covers/out/<slug>.sql: one statement for the Supabase connector's execute_sql
that hands both images to public.attach_cover(), which uploads them to the
blog-images bucket and sets posts.image / posts.image_alt.

Needs Google Chrome (or Chromium) and Pillow. The cover must be 1200x630 CSS
pixels and link ../base.css and ../kit.css (see covers/README.md).
"""
import base64
import os
import re
import shutil
import subprocess
import sys
import tempfile

from PIL import Image

CHROME_CANDIDATES = [
    os.environ.get('CHROME_PATH', ''),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser',
]


def find_chrome():
    for c in CHROME_CANDIDATES:
        if not c:
            continue
        path = c if os.path.isabs(c) and os.path.exists(c) else shutil.which(c)
        if path:
            return path
    sys.exit('Chrome/Chromium not found; set CHROME_PATH')


def sql_literal(value):
    return "'" + value.replace("'", "''") + "'"


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    html, slug, alt = sys.argv[1], sys.argv[2], sys.argv[3].strip()
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug):
        sys.exit(f'bad slug: {slug}')
    if not 10 <= len(alt) <= 300:
        sys.exit('alt text must be 10-300 characters')
    html = os.path.abspath(html)
    if not os.path.exists(html):
        sys.exit(f'missing {html}')

    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'covers', 'out')
    os.makedirs(out, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, 'cover@2x.png')
        subprocess.run([
            find_chrome(), '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
            '--force-device-scale-factor=2', '--window-size=1200,630',
            '--virtual-time-budget=3000', f'--screenshot={png}', f'file://{html}',
        ], check=True, capture_output=True, timeout=120)
        im = Image.open(png).convert('RGB')
    if im.size != (2400, 1260):
        sys.exit(f'unexpected screenshot size {im.size}')

    webp = os.path.join(out, f'{slug}.webp')
    jpg = os.path.join(out, f'{slug}.jpg')
    im.resize((1600, 840), Image.LANCZOS).save(webp, 'WEBP', quality=90, method=6)
    im.resize((1200, 630), Image.LANCZOS).save(jpg, 'JPEG', quality=86, optimize=True, progressive=True)

    b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
    sql = (f'select public.attach_cover({sql_literal(slug)}, {sql_literal(alt)}, '
           f'{sql_literal(b64(webp))}, {sql_literal(b64(jpg))});\n')
    sql_path = os.path.join(out, f'{slug}.sql')
    with open(sql_path, 'w') as f:
        f.write(sql)
    kb = lambda p: os.path.getsize(p) // 1024
    print(f'{webp} {kb(webp)} KB\n{jpg} {kb(jpg)} KB\n{sql_path} {kb(sql_path)} KB')


if __name__ == '__main__':
    main()
