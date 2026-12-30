#!/usr/bin/env python3
"""Décor d'hiver (/hiver.js) : pose dans l'en-tête des pages à paysage le petit script qui choisit jour ou nuit AVANT l'affichage.
Pages concernées : accueil (.hx), pages formation (.st-hero), catalogue (.hero-v3). Relançable sans risque ; à relancer pour une nouvelle page.
Les autres pages reçoivent seulement le bonnet, par /nav-glass.js.

AUCUN RETOUR AUTOMATIQUE (Samuel, 28/12/2026) : chaque année on refait un aperçu avec lui et c'est lui qui choisit le décor.
Pour activer une nouvelle saison, après son accord : changer DEBUT et FIN ici, lancer ce script (il met aussi à jour /hiver.js), publier.
Pour montrer le décor hors saison, sans rien activer : ajouter ?hiver=nuit ou ?hiver=jour à l'adresse."""

# ── Arrêt volontaire (30/12/2026) : le site a été entièrement refait (feuilles /sf*.css, scripts /sf*.js).
# Ce script écrit l'ANCIEN habillage : le relancer casserait les pages. Les pages HTML font foi, voir tools/LISEZMOI.md.
raise SystemExit("Script de l'ancien site (avant le 30/12/2026) : il remettrait l'ancien design. Voir tools/LISEZMOI.md.")
import pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
DEBUT, FIN = '2026-12-01', '2027-01-03'  # premier et dernier jour affichés, inclus, heure de Paris
SNIP = """<script>/* décor d'hiver : jour ou nuit choisi avant l'affichage, voir /hiver.js */(function(){try{var q=/[?&]hiver=(jour|nuit|non)/.exec(location.search),p={};new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});var j=p.year+'-'+p.month+'-'+p.day;if(q?q[1]==='non':j<'@DEBUT'||j>'@FIN')return;var n=q?q[1]==='nuit':+p.hour>=17||+p.hour<8,s=document.createElement('script');document.documentElement.classList.add('hv-on',n?'hv-nuit':'hv-jour');s.src='/hiver.js';document.head.appendChild(s)}catch(e){}})()</script>\n""".replace('@DEBUT', DEBUT).replace('@FIN', FIN)
OLD = re.compile(r"<script>/\* décor d'hiver :.*?</script>\n", re.S)
J = R / 'hiver.js'
j = J.read_text(encoding='utf-8')
k = re.sub(r"var DEBUT='[\d-]+',FIN='[\d-]+';", "var DEBUT='%s',FIN='%s';" % (DEBUT, FIN), j)
assert "var DEBUT='%s'" % DEBUT in k
if k != j:
    J.write_text(k, encoding='utf-8')
    print('hiver.js')
n = 0
for f in sorted(R.glob('*.html')):
    h = f.read_text(encoding='utf-8')
    if not re.search(r'class="(st-hero|hx hx-a|hero-card hero-v3)"', h) or 'id="hd"' not in h:
        continue
    k = OLD.sub('', h)
    m = re.search(r'<link rel="preconnect"|<link rel="stylesheet"|<style', k)
    k = k[:m.start()] + SNIP + k[m.start():]
    if k != h:
        f.write_text(k, encoding='utf-8')
        n += 1
        print(f.name)
print(n, 'page(s) mise(s) à jour')
