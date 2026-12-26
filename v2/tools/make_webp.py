#!/usr/bin/env python3
"""Vẽ sẵn tranh SVG thành WebP: Safari vẽ bộ lọc SVG ở độ phân giải thấp nên tranh bị mờ trên iPhone.
   site/img/x.svg -> site/img/x.webp (1200×675, tranh to) và site/img/s/x.webp (540×304, tranh nhỏ).
   Chỉ vẽ lại tranh mới hoặc vừa sửa. App tự dùng SVG (bỏ bộ lọc) nếu thiếu WebP. Chạy: python3 tools/make_webp.py [--all]"""
import glob, io, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
I = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'img')
os.makedirs(I + '/s', exist_ok=True)
todo = []
for f in sorted(glob.glob(I + '/*.svg')):
    n = os.path.basename(f)[:-4]; big, small = f'{I}/{n}.webp', f'{I}/s/{n}.webp'
    if '--all' in sys.argv or not (os.path.exists(big) and os.path.exists(small) and min(os.path.getmtime(big), os.path.getmtime(small)) >= os.path.getmtime(f)): todo.append((f, big, small))
if todo:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        g = b.new_context(viewport={'width': 640, 'height': 360}, device_scale_factor=2).new_page()
        for f, big, small in todo:
            g.set_content('<style>body{margin:0;background:#FBF8F1}svg{display:block;width:640px;height:360px}</style>' + open(f, encoding='utf-8').read())
            im = Image.open(io.BytesIO(g.screenshot())).convert('RGB')
            im.resize((1200, 675), Image.LANCZOS).save(big, quality=76, method=6)
            im.resize((540, 304), Image.LANCZOS).save(small, quality=78, method=6)
size = lambda pat: sum(os.path.getsize(x) for x in glob.glob(I + pat)) / 1e6
print(f'webp: vẽ {len(todo)} tranh · lớn {size("/*.webp"):.1f} MB · nhỏ {size("/s/*.webp"):.1f} MB')
