#!/usr/bin/env python3
"""Page « Planning Excel 2027 offert » (cadeau du reel « Commente PLANNING », jeudi 07/01/2027).

Même habillage que fiche-raccourcis-excel.html (en-tête, menu et pied de page de tests-positionnement.html).
Fichiers servis : /documents/planning-2027.xlsx (source : ~/switching-shorts/semaine-04jan/planning-excel/faire.py), /images/planning-2027-excel.webp.
"""

# ── Arrêt volontaire (30/12/2026) : le site a été entièrement refait (feuilles /sf*.css, scripts /sf*.js).
# Ce script écrit l'ANCIEN habillage : le relancer casserait les pages. Les pages HTML font foi, voir tools/LISEZMOI.md.
raise SystemExit("Script de l'ancien site (avant le 30/12/2026) : il remettrait l'ancien design. Voir tools/LISEZMOI.md.")
from pathlib import Path
import html
import json
import re

ROOT = Path.home() / 'switching-website'
SITE = 'https://www.switching-formation.fr'
PAGE = 'planning-2027-excel.html'
PDF = '/documents/planning-2027.xlsx'  # ?v= : à monter à chaque nouveau fichier (cache Cloudflare 1 h)
IMG = '/images/planning-2027-excel.webp'
TITLE = 'Planning 2027 : le fichier Excel offert'
DESC = ("Un planning Excel 2027 gratuit : 12 mois sur une page, week-ends en gris, jours fériés en rouge, "
        "congés à choisir dans une liste et compteur de jours qui se met à jour tout seul.")
ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>'
esc = html.escape

CSS = '''<style>
.fx-hero .hub-vis{height:auto;display:flex;justify-content:center}
.fx-hero .hub-vis::before{inset:2% 0 0}
.fx-sheet{position:relative;display:block;width:min(100%,520px);transform:rotate(2deg);border-radius:10px;overflow:hidden;box-shadow:0 2px 4px rgba(15,23,42,.06),0 30px 60px -28px rgba(15,23,42,.45);transition:transform .4s var(--e)}
.fx-sheet:hover{transform:rotate(0) translateY(-3px)}
.fx-sheet img{display:block;width:100%;height:auto}
.fx-cta{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}
.fx-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.fx-card{background:#fff;border:1px solid var(--bd);border-radius:22px;padding:20px 22px 12px}
.fx-card.fx-wide{grid-column:1/-1}
.fx-card h3{font-family:var(--h);font-size:18px;font-weight:600;letter-spacing:-.02em;color:var(--ink);margin-bottom:6px}
.fx-card ol{list-style:none;margin:0;padding:0}
.fx-wide ol{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:22px}
.fx-wide .fx-row{grid-template-columns:auto 1fr}
.fx-row{display:grid;grid-template-columns:154px 1fr;gap:14px;align-items:center;padding:11px 0;border-top:1px solid var(--bd)}
.fx-card li:first-child,.fx-wide li{border-top:0}
.fx-wide li+li{border-left:0}
.fx-keys{display:flex;flex-wrap:nowrap;align-items:center;gap:4px}
.fx-keys kbd{font-family:var(--f);font-size:13px;font-weight:700;line-height:1;padding:6px 8px 5px;border-radius:7px;background:linear-gradient(#fff,#F2F4F7);color:var(--ink);box-shadow:0 2px 0 #C9CED6,inset 0 0 0 1px rgba(15,23,42,.07);white-space:nowrap}
.fx-keys i{font-style:normal;font-size:12px;color:var(--faint)}
.fx-d{font-size:15px;color:var(--text);line-height:1.45}
.fx-d small{display:block;font-size:13px;color:var(--sub);margin-top:2px}
.fx-note{font-size:13.5px;color:var(--sub);margin-top:14px}
@media(max-width:1024px){
.fx-hero .hub-vis{display:flex;margin-top:26px}
.fx-sheet{transform:none;width:min(100%,420px)}
.fx-wide ol{grid-template-columns:1fr}
.fx-wide li+li{border-top:1px solid var(--bd)}
}
@media(max-width:600px){
.fx-cta .btn{width:100%}
.fx-grid{grid-template-columns:1fr;gap:10px}
.fx-card{padding:16px 16px 8px;border-radius:18px}
.fx-row{grid-template-columns:128px 1fr;gap:10px;padding:10px 0}
.fx-keys{gap:3px}
.fx-keys i{font-size:11px}
.fx-keys kbd{font-size:11.5px;padding:5px 6px 4px}
.fx-d{font-size:14.5px}
}
</style>'''


STEPS = [
    ('1. Vérifiez l\'année', "Elle est écrite en haut. L'an prochain, changez juste ce chiffre : tout le calendrier se refait, jours fériés compris."),
    ('2. Notez vos jours de congés', "Écrivez vos congés payés et vos RTT de l'année dans les cases jaunes. En Alsace-Moselle, choisissez « Oui » en haut."),
    ('3. Posez vos congés', "À côté d'une date, choisissez dans la liste : CP (congés payés), RTT, FO (formation), TT (télétravail) ou MA (maladie). La case se colore."),
    ('4. Lisez ce qu\'il vous reste', "Le compteur se met à jour tout seul, sans aucune formule à écrire."),
]
MAIN = (
    '<main id="top">'
    '<section class="hub-hero fx-hero w"><div class="hub-copy">'
    '<span class="eyebrow">Fichier offert · Excel</span>'
    '<h1>Votre planning 2027 <br>est déjà prêt.</h1>'
    "<p class=\"lead\">Les week-ends en gris, les jours fériés en rouge, vos congés en couleur : le fichier compte pour vous les jours qu'il vous reste.</p>"
    f'<div class="fx-cta"><a class="btn btn-primary" href="{PDF}" download>Télécharger le planning Excel{DL}</a>'
    f'<a class="btn btn-ghost" href="/test-excel.html">Faire le test Excel gratuit{ARROW}</a></div>'
    '<ul class="hub-facts"><li><b>12 mois</b><span>sur une seule page</span></li>'
    '<li><b>Jours fériés</b><span>calculés pour vous</span></li>'
    '<li><b>Sans email</b><span>téléchargement direct</span></li></ul>'
    '<p class="hub-note">Plus confortable sur un ordinateur. Vos dates restent dans votre fichier : rien ne nous est envoyé.</p></div>'
    f'<div class="hub-vis"><a class="fx-sheet" href="{PDF}" download aria-label="Télécharger le planning Excel">'
    f'<img src="{IMG}" alt="Aperçu du planning 2027 : douze mois, week-ends en gris et jours fériés en rouge" width="1080" height="900" loading="eager"></a></div>'
    '</section>'
    '<section class="w hub-sec" aria-labelledby="sec-mode"><div class="hub-sec-h"><h2 id="sec-mode">Comment s\'en servir</h2>'
    '<p>Une minute suffit pour poser vos premiers congés.</p></div><div class="fx-grid">'
    + ''.join(f'<div class="fx-card"><h3>{esc(t)}</h3><p class="fx-d" style="padding-bottom:10px">{esc(d)}</p></div>' for t, d in STEPS)
    + '</div></section>'
    '<section class="hub-help w"><div><h2>Et si vous saviez le faire vous-même ?</h2>'
    "<p>Notre formation Excel va du niveau débutant à l'avancé : 30 h à distance en e-learning, à votre rythme, "
    'avec la certification ENI RS7536 incluse. Finançable par le CPF, votre Opco ou France Travail.</p></div>'
    f'<a class="btn btn-primary" href="/formation-excel-cpf.html">Découvrir la formation Excel{ARROW}</a></section>'
    '</main>'
)

src = (ROOT / 'tests-positionnement.html').read_text()


def sub1(pattern, value, text):
    out, n = re.subn(pattern, lambda m: value, text, count=1, flags=re.S)
    assert n == 1, pattern
    return out


url = f'{SITE}/{PAGE}'
ld = {'@context': 'https://schema.org', '@type': 'WebPage', 'name': TITLE, 'description': DESC,
      'url': url, 'inLanguage': 'fr',
      'publisher': {'@type': 'Organization', '@id': SITE + '/#organization', 'name': 'Switching Formation', 'url': SITE}}
page = src
page = sub1(r'<title>.*?</title>', f'<title>{esc(TITLE + " | Switching Formation" if len(TITLE) + 22 <= 60 else TITLE)}</title>', page)
page = sub1(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{esc(DESC, quote=True)}">', page)
page = sub1(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{url}">', page)
page = sub1(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{esc(TITLE, quote=True)}">', page)
page = sub1(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{esc(DESC, quote=True)}">', page)
page = sub1(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}{IMG}">', page)
page = sub1(r'<script type="application/ld\+json">.*?</script>', f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>', page)
HUB = '<link rel="stylesheet" href="/assets/positioning/hub.css">'
assert page.count(HUB) == 1
page = page.replace(HUB, HUB + CSS)
page = sub1(r'<nav class="bc" aria-label="Fil d\'Ariane">.*?</nav>',
            '<nav class="bc" aria-label="Fil d\'Ariane"><a href="/">Accueil</a><span class="bc-sep" aria-hidden="true">/</span>'
            '<a href="/formation-excel-cpf.html">Formation Excel</a><span class="bc-sep" aria-hidden="true">/</span>'
            '<span class="bc-current" aria-current="page">Planning 2027</span></nav>', page)
MAIN = re.sub(r' (?=[:?!;»])', '\u00a0', MAIN).replace('« ', '«\u00a0').replace('vous-même', 'vous\u2011même')  # jamais de « : » ou « ? » seul en début de ligne
page = sub1(r'<main id="top">.*?</main>', MAIN, page)
OUT = Path(__import__('sys').argv[1]) if len(__import__('sys').argv) > 1 else ROOT  # dossier de sortie facultatif (brouillon)
(OUT / PAGE).write_text(page)
print('écrit', PAGE, len(page), 'octets')
