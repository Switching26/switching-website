#!/usr/bin/env python3
"""Décor d'hiver (/hiver.js) : pose dans l'en-tête des pages à paysage le petit script qui choisit jour ou nuit AVANT l'affichage.
Pages concernées : accueil (.hx), pages formation (.st-hero), catalogue (.hero-v3). Relançable sans risque ; à relancer pour une nouvelle page.
Les autres pages reçoivent seulement le bonnet, par /nav-glass.js."""
import pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
SNIP = """<script>/* décor d'hiver : jour ou nuit choisi avant l'affichage, voir /hiver.js */(function(){try{var q=/[?&]hiver=(jour|nuit|non)/.exec(location.search),p={};new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});var j=p.month+'-'+p.day;if(q?q[1]==='non':!(j>='12-01'||j<='01-03'))return;var n=q?q[1]==='nuit':+p.hour>=17||+p.hour<8,s=document.createElement('script');document.documentElement.classList.add('hv-on',n?'hv-nuit':'hv-jour');s.src='/hiver.js';document.head.appendChild(s)}catch(e){}})()</script>\n"""
OLD = re.compile(r"<script>/\* décor d'hiver :.*?</script>\n", re.S)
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
