#!/usr/bin/env python3
"""Page « Règlement du jeu Excel » (jeu concours Instagram du 1er au 6 janvier 2027), hors moteurs de recherche et hors sitemap.

Même habillage que budget-2027-excel.html. Image : /images/jeu-excel.webp (1re image du carrousel).
"""
from pathlib import Path
import html
import json
import re

ROOT = Path.home() / 'switching-website'
SITE = 'https://www.switching-formation.fr'
PAGE = 'jeu-excel.html'
IMG = '/images/jeu-excel.webp'
TITLE = 'Règlement du jeu Excel'
DESC = ("Règlement du jeu gratuit « Tente de gagner ta formation Excel », organisé par Switching Formation sur Instagram "
        "du 1er au 6 janvier 2027 : deux formations Excel en ligne de 30 heures à gagner.")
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
</style>'''


RULES = [
    ('1. Qui organise', ["Switching Formation, SAS au capital de 10 260 €, RCS Créteil 910 375 716, 57 rue Jean Jaurès, 94000 Créteil. Contact : contact@switchingformation.com."]),
    ('2. Quand', ["Du vendredi 1er janvier 2027 à 11 h au mercredi 6 janvier 2027 à 23 h 59, heure de Paris."]),
    ('3. Qui peut jouer', ["Toute personne majeure qui habite en France. L'équipe de Switching Formation et sa famille proche ne peuvent pas jouer. Une seule participation par personne."]),
    ('4. Comment jouer', ["Le jeu est gratuit et sans obligation d'achat. Il se passe sur Instagram :",
        ["s'abonner au compte @switching_formation ;", "aimer (« liker ») le post du jeu ;", "le republier ;", "identifier deux amis en commentaire."],
        "On identifie seulement de vraies personnes que l'on connaît. Un commentaire insultant ou un faux compte est écarté."]),
    ('5. Ce qu\'on gagne', ["Deux lots identiques, un par gagnant : une formation Excel en ligne, de débutant à avancé, 30 heures, offerte par Switching Formation.",
        "Le lot ne s'échange pas contre de l'argent et ne se donne pas à quelqu'un d'autre. Il ne dépend d'aucune inscription ni d'aucun achat."]),
    ('6. Le tirage au sort', ["Le jeudi 7 janvier 2027, parmi toutes les participations valables : deux gagnants et deux remplaçants. Nous vérifions alors que chaque gagnant a bien fait les quatre étapes ; si son compte est privé, nous pouvons lui demander une capture d'écran.",
        "Les noms des comptes gagnants sont annoncés le jour même à 18 h sur Instagram. Chaque gagnant a 7 jours pour nous répondre. Sans réponse, un remplaçant prend sa place."]),
    ('7. Attention aux faux comptes', ["Seul @switching_formation contacte les gagnants. Aucun paiement ni numéro de carte bancaire n'est jamais demandé."]),
    ('8. Les informations personnelles', ["Le nom du compte, le commentaire et les comptes identifiés servent seulement au jeu. Le nom et l'adresse mail des deux gagnants servent seulement à ouvrir leur formation. Les informations des autres participants sont effacées un mois après le tirage.",
        "Chacun peut demander à voir, corriger ou effacer les siennes à contact@switchingformation.com, ou s'adresser à la CNIL."]),
    ('9. Instagram', ["Ce jeu n'est pas sponsorisé, soutenu ni géré par Instagram, ni associé à Instagram. En participant, chacun dégage Instagram de toute responsabilité."]),
    ('10. En cas de problème', ["Participer, c'est accepter ce règlement, soumis au droit français. Si un événement grave oblige à modifier ou annuler le jeu, on l'annonce sur le même compte."]),
]


def carte(t, ps):
    out = ''.join('<ul>' + ''.join(f'<li>{esc(x)}</li>' for x in p) + '</ul>' if isinstance(p, list) else f'<p class="fx-d">{esc(p)}</p>' for p in ps)
    return f'<div class="fx-card"><h3>{esc(t)}</h3>{out}</div>'


MAIN = (
    '<main id="top">'
    '<section class="hub-hero fx-hero w"><div class="hub-copy">'
    '<span class="eyebrow">Jeu gratuit · Instagram</span>'
    '<h1>Deux formations <br>Excel à gagner.</h1>'
    '<p class="lead">Le jeu se passe sur notre compte Instagram, du 1er au 6 janvier 2027. Voici son règlement complet.</p>'
    f'<div class="fx-cta"><a class="btn btn-primary" href="{INSTA}" target="_blank" rel="noopener">Voir le jeu sur Instagram{ARROW}</a></div>'
    '<ul class="hub-facts"><li><b>2 gagnants</b><span>30 h de formation chacun</span></li>'
    '<li><b>Jusqu\'au 6 janvier</b><span>à 23 h 59</span></li>'
    '<li><b>Tirage le 7 janvier</b><span>les noms à 18 h</span></li></ul></div>'
    f'<div class="hub-vis"><a class="fx-sheet" href="{INSTA}" target="_blank" rel="noopener" aria-label="Voir le jeu sur Instagram">'
    f'<img src="{IMG}" alt="Visuel du jeu : tente de gagner ta formation Excel" width="864" height="1080" loading="eager"></a></div>'
    '</section>'
    '<section class="w hub-sec" aria-labelledby="sec-regles"><div class="hub-sec-h"><h2 id="sec-regles">Le règlement</h2>'
    '<p>Gratuit, sans obligation d\'achat, réservé aux personnes majeures qui habitent en France.</p></div><div class="fx-grid">'
    + ''.join(carte(t, p) for t, p in RULES)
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
            '<span class="bc-current" aria-current="page">Règlement du jeu</span></nav>', page)
MAIN = re.sub(r' (?=[:?!;»])', '\u00a0', MAIN).replace('« ', '«\u00a0').replace('vous-même', 'vous\u2011même')  # jamais de « : » ou « ? » seul en début de ligne
page = sub1(r'<main id="top">.*?</main>', MAIN, page)
page = page.replace(' class="active">Tests gratuits', '>Tests gratuits')
OUT = Path(__import__('sys').argv[1]) if len(__import__('sys').argv) > 1 else ROOT  # dossier de sortie facultatif (brouillon)
(OUT / PAGE).write_text(page)
print('écrit', PAGE, len(page), 'octets')
