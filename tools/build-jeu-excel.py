#!/usr/bin/env python3
"""Page « Le jeu et la formation Excel » (jeu concours Instagram du 1er au 6 janvier 2027), hors moteurs de recherche et hors sitemap.

Même habillage que budget-2027-excel.html. Image : /images/jeu-excel-2.webp (visuel du jeu, au vous).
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
PAGE = 'jeu-excel.html'
IMG = '/images/jeu-excel-2.webp'
TITLE = 'Le jeu et la formation Excel'
DESC = ("Deux formations Excel en ligne de 30 heures à gagner sur Instagram du 1er au 6 janvier 2027 : ce que vous allez apprendre et comment participer.")
INSTA = 'https://www.instagram.com/switching_formation/'
ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
esc = html.escape

CSS = '''<style>
.fx-hero .hub-vis{height:auto;display:flex;justify-content:center}
.fx-hero .hub-vis::before{inset:2% 0 0}
.fx-sheet{position:relative;display:block;width:min(100%,440px);transform:rotate(2deg);border-radius:10px;overflow:hidden;box-shadow:0 2px 4px rgba(15,23,42,.06),0 30px 60px -28px rgba(15,23,42,.45);transition:transform .4s var(--e)}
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
.fx-card ul{margin:0;padding:0 0 10px 18px}.fx-card li{font-size:15px;color:var(--text);line-height:1.55}
.fx-card .fx-d{padding-bottom:10px}
.fx-mod{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:start}
.fx-num{display:grid;place-items:center;width:36px;height:36px;border-radius:11px;background:#107C41;color:#fff;font-family:var(--h);font-size:17px;font-weight:700;line-height:1}
.fx-steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.fx-steps li{display:flex;flex-direction:column;gap:14px;background:#fff;border:1px solid var(--bd);border-radius:22px;padding:20px 22px;font-size:16px;font-weight:600;line-height:1.4;color:var(--ink);overflow-wrap:anywhere}
@media(max-width:1024px){.fx-steps{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.fx-steps{grid-template-columns:1fr;gap:10px}.fx-steps li{flex-direction:row;align-items:center;padding:14px 16px;border-radius:18px}.fx-mod{gap:14px}}
</style>'''


MODULES = [
    ('Les bases', "Créer un tableau propre, le mettre en forme, faire vos premiers calculs : somme, moyenne, minimum, maximum."),
    ('Vos données', "Trier et filtrer une longue liste, éviter les erreurs de saisie, retrouver une information avec RECHERCHEV et RECHERCHEX."),
    ('Les graphiques', "Transformer des chiffres en barres, en colonnes ou en courbes, prêts à être présentés."),
    ('Les tableaux croisés dynamiques', "Résumer des centaines de lignes en quelques clics, par mois, par client ou par produit."),
    ('Les macros', "Enregistrer une suite d'actions et la relancer d'un seul clic, avec une première approche du VBA."),
    ('Aller plus loin', "Réunir plusieurs tableaux en un seul, importer un fichier, protéger votre travail."),
]

ETAPES = ["Être abonné à @switching_formation", "Liker le post du jeu", "Le republier", "Identifier 2 amis en commentaire"]

INFOS = [
    ('Les dates', ["Le jeu commence le vendredi 1er janvier 2027 à 11 h et se termine le mercredi 6 janvier à 23 h 59, heure de Paris. Une seule participation par personne."]),
    ('Les gagnants', ["Deux gagnants sont tirés au sort le jeudi 7 janvier parmi les personnes qui ont fait les quatre étapes. Leurs noms sont annoncés à 18 h sur Instagram.",
        "Ils ont 7 jours pour nous répondre. Sans réponse, un autre nom, tiré au sort le même jour, prend la place."]),
    ('Le cadeau', ["La formation est offerte, sans aucun achat ni inscription en échange. Elle ne se revend pas, ne se donne pas et ne s'échange pas contre de l'argent."]),
    ('Vos informations', ["Votre nom de compte et votre commentaire servent seulement au jeu, et sont effacés un mois après le tirage. Le nom et l'adresse mail des gagnants servent à ouvrir leur formation. Pour les voir, les corriger ou les effacer : contactez Switching Formation, contact@switchingformation.com."]),
]


def carte(t, ps):
    return f'<div class="fx-card"><h3>{esc(t)}</h3>' + ''.join(f'<p class="fx-d">{esc(p)}</p>' for p in ps) + '</div>'


MAIN = (
    '<main id="top">'
    '<section class="hub-hero fx-hero w"><div class="hub-copy">'
    '<span class="eyebrow">Jeu gratuit · Instagram</span>'
    '<h1>Deux formations <br>Excel à gagner.</h1>'
    '<p class="lead">Deux personnes gagnent chacune une formation Excel en ligne de 30 heures, de débutant à avancé, 100 % offerte. Voici ce que vous allez apprendre, et comment participer.</p>'
    f'<div class="fx-cta"><a class="btn btn-primary" href="{INSTA}" target="_blank" rel="noopener">Participer sur Instagram{ARROW}</a></div>'
    '<ul class="hub-facts"><li><b>2 gagnants</b><span>30 h de formation chacun</span></li>'
    '<li><b>Jusqu\'au 6 janvier</b><span>à 23 h 59</span></li>'
    '<li><b>Tirage le 7 janvier</b><span>les noms à 18 h</span></li></ul></div>'
    f'<div class="hub-vis"><a class="fx-sheet" href="{INSTA}" target="_blank" rel="noopener" aria-label="Voir le jeu sur Instagram">'
    f'<img src="{IMG}" alt="Visuel du jeu : tentez de gagner votre formation Excel" width="864" height="932" loading="eager"></a></div>'
    '</section>'
    '<section class="w hub-sec" aria-labelledby="sec-formation"><div class="hub-sec-h"><h2 id="sec-formation">La formation à gagner</h2>'
    '<p>30 heures en ligne, à votre rythme, avec des exercices interactifs. On part de zéro : pas besoin de connaître Excel.</p></div>'
    '<div class="fx-grid">'
    + ''.join(f'<div class="fx-card fx-mod"><span class="fx-num">{i}</span><div><h3>{esc(t)}</h3><p class="fx-d">{esc(p)}</p></div></div>' for i, (t, p) in enumerate(MODULES, 1))
    + '</div></section>'
    '<section class="w hub-sec" aria-labelledby="sec-jouer"><div class="hub-sec-h"><h2 id="sec-jouer">Comment participer</h2>'
    '<p>Quatre étapes sur Instagram. C\'est gratuit et sans obligation d\'achat.</p></div>'
    '<ol class="fx-steps">' + ''.join(f'<li><span class="fx-num">{i}</span>{esc(t)}</li>' for i, t in enumerate(ETAPES, 1)) + '</ol></section>'
    '<section class="w hub-sec" aria-labelledby="sec-infos"><div class="hub-sec-h"><h2 id="sec-infos">Bon à savoir</h2></div><div class="fx-grid">'
    + ''.join(carte(t, p) for t, p in INFOS)
    + '</div></section></main>'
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
page = page.replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"', 1)
HUB = '<link rel="stylesheet" href="/assets/positioning/hub.css">'
assert page.count(HUB) == 1
page = page.replace(HUB, HUB + CSS)
page = sub1(r'<nav class="bc" aria-label="Fil d\'Ariane">.*?</nav>',
            '<nav class="bc" aria-label="Fil d\'Ariane"><a href="/">Accueil</a><span class="bc-sep" aria-hidden="true">/</span>'
            '<span class="bc-current" aria-current="page">Le jeu Excel</span></nav>', page)
MAIN = re.sub(r' (?=[:?!;»])', '\u00a0', MAIN).replace('« ', '«\u00a0').replace('vous-même', 'vous\u2011même')  # jamais de « : » ou « ? » seul en début de ligne
page = sub1(r'<main id="top">.*?</main>', MAIN, page)
page = page.replace(' class="active">Tests gratuits', '>Tests gratuits')
OUT = Path(__import__('sys').argv[1]) if len(__import__('sys').argv) > 1 else ROOT  # dossier de sortie facultatif (brouillon)
(OUT / PAGE).write_text(page)
print('écrit', PAGE, len(page), 'octets')
