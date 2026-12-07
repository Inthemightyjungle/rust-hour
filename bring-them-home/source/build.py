#!/usr/bin/env python3
"""Inline the source parts into one self-contained page: dist/index.html."""
import glob, os
root = os.path.dirname(os.path.abspath(__file__))
read = lambda p: open(os.path.join(root, p), encoding='utf-8').read()
js = '\n'.join(read(os.path.relpath(p, root)) for p in sorted(glob.glob(os.path.join(root, 'src/js/*.js'))))
assert '</script' not in js
import base64
b64 = lambda p: base64.b64encode(open(os.path.join(root, p), 'rb').read()).decode('ascii')
fonts = (
    '@font-face{font-family:"Russo One";font-style:normal;font-weight:400;font-display:swap;src:url(data:font/ttf;base64,' + b64('fonts/RussoOne-Regular.ttf') + ') format("truetype")}\n'
    '@font-face{font-family:"Chakra Petch";font-style:normal;font-weight:600;font-display:swap;src:url(data:font/woff;base64,' + b64('fonts/ChakraPetch-SemiBold.woff') + ') format("woff")}\n'
    '@font-face{font-family:"Chakra Petch";font-style:normal;font-weight:700;font-display:swap;src:url(data:font/woff;base64,' + b64('fonts/ChakraPetch-Bold.woff') + ') format("woff")}')
html = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>Bring Them Home</title>
<!-- Fonts are built into this file, so the game looks right even where font servers are blocked.
     Russo One: Copyright (c) 2011-2012, Jovanny Lemonad (jovanny.ru), with Reserved Font Name "Russo". Included unmodified.
     Chakra Petch: Copyright 2018 The Chakra Petch Project Authors (https://github.com/m4rc1e/Chakra-Petch.git). Included as a Latin subset.
     Both are licensed under the SIL Open Font License, Version 1.1: https://openfontlicense.org -->
<style>
{fonts}
{read('src/style.css')}</style>
</head>
<body>
{read('src/body.html')}
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>
<script>
{js}</script>
</body>
</html>
'''
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
open(os.path.join(root, 'dist/index.html'), 'w', encoding='utf-8').write(html)
print('built', len(html), 'bytes')

# Standalone edition: motion aim + direct WebRTC link, for any https host outside Claude.
flag = 'const STANDALONE = false;'
assert html.count(flag) == 1
qr = '<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>'
assert html.count(qr) == 1
alone = html.replace(flag, 'const STANDALONE = true;').replace(qr, qr + '\n<script src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"></script>')
os.makedirs(os.path.join(root, 'standalone'), exist_ok=True)
open(os.path.join(root, 'standalone/index.html'), 'w', encoding='utf-8').write(alone)
print('built standalone', len(alone), 'bytes')
