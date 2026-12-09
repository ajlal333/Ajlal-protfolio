#!/usr/bin/env python3
"""Render a hand-drawn HTML/CSS blog cover to the two image files the blog uses.

    python3 scripts/render-cover.py covers/new/<slug>.html <slug> "<alt text>" [--push | --upload]

Writes covers/out/<slug>.webp (1600x840, the page image) and
covers/out/<slug>.jpg (1200x630, the og:image twin). Look at the JPEG first.

--push (used by the blog routine, needs no secret) commits the two files to
branch claude/cover-<slug> with [skip netlify], pushes it, and prints one
`select public.attach_cover_from_repo(...)` statement. Run that through the
Supabase connector's execute_sql: the attach-cover Edge Function fetches the
files from GitHub at that commit, uploads them and sets posts.image.

--upload sends both to the attach-cover Edge Function, which puts them in the
blog-images bucket and sets posts.image / posts.image_alt. It needs
COVER_UPLOAD_SECRET in the environment (set on the blog routine).

Without --upload it also writes covers/out/<slug>.sql: one
`select public.attach_cover(...)` statement that does the same through the
Supabase connector's execute_sql (about 150 KB, so prefer --upload).

Needs Google Chrome (or Chromium) and Pillow. The cover must be 1200x630 CSS
pixels and link ../base.css and ../kit.css (see covers/README.md).
"""
import base64
import os
import re
import shutil
import subprocess
import sys
import json
import tempfile
import urllib.error
import urllib.request

from PIL import Image

UPLOAD_URL = 'https://caefslijpwsnmnumvxie.supabase.co/functions/v1/attach-cover'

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


def git(*args):
    return subprocess.run(['git', *args], check=True, capture_output=True, text=True).stdout.strip()


def push_to_branch(slug, alt, webp, jpg):
    branch = f'claude/cover-{slug}'
    start = git('rev-parse', '--abbrev-ref', 'HEAD')
    if start == 'HEAD':  # detached checkout (cloud sandboxes): return to the commit
        start = git('rev-parse', 'HEAD')
    git('checkout', '-B', branch)
    try:
        git('add', '-f', webp, jpg)
        git('-c', 'user.name=LogicFolds blog routine', '-c', 'user.email=ajlal@logicfolds.com',
            'commit', '-m', f'Blog cover for {slug} [skip netlify]', '--', webp, jpg)
        sha = git('rev-parse', 'HEAD')
        git('push', '-u', 'origin', branch)
    finally:
        git('checkout', start)
    print(f'pushed {branch} at {sha}')
    print('Run this through the Supabase connector execute_sql:')
    print(f'select public.attach_cover_from_repo({sql_literal(slug)}, {sql_literal(alt)}, {sql_literal(sha)});')


def main():
    flags = {'--upload', '--push'}
    args = [a for a in sys.argv[1:] if a not in flags]
    upload = '--upload' in sys.argv[1:]
    push = '--push' in sys.argv[1:]
    if len(args) != 3:
        sys.exit(__doc__)
    html, slug, alt = args[0], args[1], args[2].strip()
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug):
        sys.exit(f'bad slug: {slug}')
    if not 10 <= len(alt) <= 300:
        sys.exit('alt text must be 10-300 characters')
    html = os.path.abspath(html)
    if not os.path.exists(html):
        sys.exit(f'missing {html}')

    out = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'covers', 'out'))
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
    kb = lambda p: os.path.getsize(p) // 1024
    print(f'{webp} {kb(webp)} KB\n{jpg} {kb(jpg)} KB')

    if push:
        push_to_branch(slug, alt, webp, jpg)
        return

    if upload:
        secret = os.environ.get('COVER_UPLOAD_SECRET', '').strip()
        if not secret:
            sys.exit('COVER_UPLOAD_SECRET is not set; run without --upload and use the .sql file')
        req = urllib.request.Request(
            UPLOAD_URL, method='POST',
            data=json.dumps({'slug': slug, 'alt': alt, 'webp_b64': b64(webp), 'jpg_b64': b64(jpg)}).encode(),
            headers={'Content-Type': 'application/json', 'x-cover-secret': secret})
        try:
            with urllib.request.urlopen(req, timeout=60) as res:
                print('attached:', res.read().decode())
        except urllib.error.HTTPError as e:
            sys.exit(f'upload failed: HTTP {e.code} {e.read().decode()[:300]}')
        return

    sql = (f'select public.attach_cover({sql_literal(slug)}, {sql_literal(alt)}, '
           f'{sql_literal(b64(webp))}, {sql_literal(b64(jpg))});\n')
    sql_path = os.path.join(out, f'{slug}.sql')
    with open(sql_path, 'w') as f:
        f.write(sql)
    print(f'{sql_path} {kb(sql_path)} KB')


if __name__ == '__main__':
    main()
