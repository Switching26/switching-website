#!/usr/bin/env python3
"""Barre du haut en verre liquide (02/10/2026), idempotent.
Ajoute /nav-glass.css et /nav-glass.js à toutes les pages qui ont <header id="hd">.
Les pages de tests sont générées par tools/build-positioning.py (feuille ajoutée dans
son en-tête, script dans tools/positioning/header.tpl) : elles ne sont pas touchées ici.
Lancer : python3 tools/nav_glass.py
"""

# ── Arrêt volontaire (30/12/2026) : le site a été entièrement refait (feuilles /sf*.css, scripts /sf*.js).
# Ce script écrit l'ANCIEN habillage : le relancer casserait les pages. Les pages HTML font foi, voir tools/LISEZMOI.md.
raise SystemExit("Script de l'ancien site (avant le 30/12/2026) : il remettrait l'ancien design. Voir tools/LISEZMOI.md.")
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GENERATED = {'tests-positionnement.html', 'demonstration-silae.html', 'test-anglais.html', 'test-excel.html',
             'test-excel-vba.html', 'test-outlook.html', 'test-powerpoint.html', 'test-word.html'}
VERSION = '7'  # à augmenter à chaque changement de /nav-glass.css ou /nav-glass.js
LINK = '<link rel="stylesheet" href="/nav-glass.css?v=%s">' % VERSION
SCRIPT = '<script src="/nav-glass.js?v=%s" defer></script>' % VERSION

n = 0
for p in sorted(ROOT.glob('*.html')) + sorted((ROOT / 'blog').glob('*.html')):
    if p.name in GENERATED:
        continue
    h = p.read_text(encoding='utf-8')
    if '<header id="hd"' not in h:
        continue
    before = h
    h = re.sub(r'/nav-glass\.(css|js)\?v=\d+', lambda m: '/nav-glass.%s?v=%s' % (m.group(1), VERSION), h)
    if LINK not in h:
        assert h.count('</head>') == 1, p
        h = h.replace('</head>', LINK + '\n</head>', 1)
    if SCRIPT not in h:
        assert h.count('</body>') == 1, p
        h = h.replace('</body>', SCRIPT + '\n</body>', 1)
    # 28/11/2026 : la capsule (classe lg, posée de toute façon par nav-glass.js) est écrite dès le HTML,
    # sinon l'en-tête change de forme au chargement et toute la page saute de 12 px.
    if '<header id="hd">' in h:
        h = h.replace('<header id="hd">', '<header id="hd" class="lg">', 1)
    if h != before:
        p.write_text(h, encoding='utf-8')
        n += 1
print('pages modifiées :', n)
