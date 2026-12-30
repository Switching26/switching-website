/* Catalogue : filtres par domaine (?cat=), recherche dans la page, rangée des domaines qui suit le défilement. */
(function(){var D=document,q=function(s,r){return [].slice.call((r||D).querySelectorAll(s))},T=q('.ctb button'),S=q('.do'),C=q('.cf'),inp=D.getElementById('cq'),bar=q('.ctb')[0],fz=D.getElementById('fz'),c='all';
function net(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}C.forEach(function(x){x._t=net(x.dataset.t+' '+x.querySelector('p').textContent)});
function rend(){var v=net(inp.value.trim()),n=0;S.forEach(function(s){var ok=0;q('.cf',s).forEach(function(x){x.hidden=!!v&&x._t.indexOf(v)<0;if(!x.hidden)ok++});s.hidden=!ok||(!v&&c!=='all'&&s.dataset.d!==c);if(!s.hidden)n+=ok});D.getElementById('rien').hidden=n>0;D.body.classList.toggle('tout',c==='all'&&!v);
 T.forEach(function(b){b.setAttribute('aria-pressed',!v&&b.dataset.f===c||!!v&&b.dataset.f==='all')});suit()}
/* « Tout » : on descend dans la page, la pastille passe d'elle-même au domaine qu'on regarde. Seul aria-pressed change, sf.js fait glisser. */
var vus=new Set(),at=0,lib=0;function libre(){return c==='all'&&!inp.value.trim()}
function dit(f){T.forEach(function(b){var o=String(b.dataset.f===f);if(b.getAttribute('aria-pressed')!==o)b.setAttribute('aria-pressed',o)})}
function suit(){clearTimeout(at);at=setTimeout(function(){if(!libre()||fix!==null)return;var l=S.filter(function(s){return vus.has(s)});if(l.length)dit(l[l.length-1].dataset.d);else if(haut)dit('all')},Math.max(80,lib-Date.now()))}
/* après un toucher, le choix reste affiché jusqu'au prochain vrai défilement */
var fix=null;function tient(){var neuf=fix===null;fix=scrollY;if(neuf)addEventListener('scroll',function f(){if(Math.abs(scrollY-fix)<70)return;removeEventListener('scroll',f);fix=null;suit()},{passive:true})}
var haut=true;if(window.IntersectionObserver){var io=new IntersectionObserver(function(L){L.forEach(function(x){vus[x.isIntersecting?'add':'delete'](x.target)});suit()},{rootMargin:'-42% 0px -57% 0px'});S.forEach(function(s){io.observe(s)});new IntersectionObserver(function(e){haut=e[0].isIntersecting;suit()},{rootMargin:'-30% 0px 0px 0px'}).observe(q('.ch1')[0])}
function va(f,saut){lib=Date.now()+350;c=S.some(function(s){return s.dataset.d===f})?f:'all';inp.value='';rend();var y=fz.offsetTop;if(saut){var h=q('.ch1')[0];scrollTo({top:h.offsetTop+h.offsetHeight-40})}tient()}
/* rangée qui déborde : fondu du côté où il reste des choix */
[bar].forEach(function(n){function bord(){var m=n.scrollWidth-n.clientWidth,x=n.scrollLeft;n.classList.toggle('og',m>3&&x>3);n.classList.toggle('od',m>3&&x<m-3)}n.addEventListener('scroll',bord,{passive:true});if(window.ResizeObserver)new ResizeObserver(bord).observe(n);else bord()});
T.forEach(function(b){b.onclick=function(){va(b.dataset.f,scrollY>q('.ch1')[0].offsetHeight);history.replaceState(null,'',c==='all'?'/formations.html':'/formations.html?cat='+c)}});inp.addEventListener('input',function(){c='all';rend()});
/* toute la carte du domaine s'ouvre : on n'a plus à viser une ligne */
q('[data-ouvre]').forEach(function(b){b.addEventListener('click',function(e){if(e.target.closest('a'))return;var f=b.dataset.ouvre,cg=b.closest('.do').querySelector('.cg');if(c!==f||inp.value){va(f,true);history.replaceState(null,'','/formations.html?cat='+f)}setTimeout(function(){scrollTo({top:cg.getBoundingClientRect().top+scrollY-150,behavior:'smooth'})},60)})});
q('a[href*="formations.html?cat="]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();var f=new URL(a.href).searchParams.get('cat');sfMenu(false);va(f,true);history.replaceState(null,'','/formations.html?cat='+f)})});
var u=new URLSearchParams(location.search).get('cat');if(u)va(u,true);})();
