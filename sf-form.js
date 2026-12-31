/* Formulaire en 5 étapes : accueil, devis, documentation. Même envoi que le site d'origine.
   Les étapes sont superposées (hauteur stable) ; flèches, choix et doigt les font glisser dans le sens du chemin. */
(function(){var q=function(s,r){return [].slice.call((r||document).querySelectorAll(s))},calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
q('.fm').forEach(function(f){var sp=q('.sp',f),z=f.querySelector('.spz'),i=0,at=0,r=f.querySelector('.fr'),w=f.querySelector('.fw'),n=f.querySelector('.fn2'),b=f.querySelector('.sg u');f.classList.add('js');
/* on avance d'un choix déjà fait, ou des coordonnées (contrôlées par suite) */
function peut(){return i<3?!!sp[i].querySelector('.oo.on'):i===3}
function fleches(){r.disabled=i===0||i>4;var p=peut();if(p&&w.disabled&&!calme){w.classList.remove('pr');void w.offsetWidth;w.classList.add('pr')}w.disabled=!p}
function va(k,mv){clearTimeout(at);var a=document.activeElement,cl=mv&&sp[i].contains(a)&&a.matches(':focus-visible')&&!(matchMedia('(pointer:coarse)').matches&&a.matches('input,textarea,select'));i=k;sp.forEach(function(x,j){x.classList.toggle('fait-',j<i);x.classList.toggle('on',j===i);x.inert=j!==i});b.style.transform='scaleX('+Math.min(1,(i+1)/5)+')';n.textContent=i>4?'Terminé':'Étape '+(i+1)+' sur 5';fleches();
 if(cl){/* au clavier, le repère suit l'étape */a=sp[i].querySelector('.oo.on')||sp[i].querySelector('button,input,textarea,select');if(!a){a=sp[i];a.tabIndex=-1;a.style.outline='none'}a.focus({preventScroll:true})}
 if(mv){var t=f.getBoundingClientRect().top;if(t<70)scrollBy({top:t-90,behavior:calme?'auto':'smooth'})}}
function v(k){var e=f.querySelector('input[data-k="'+k+'"],select[data-k="'+k+'"],textarea[data-k="'+k+'"]');return e?e.value.trim():undefined}
function choix(k){var o=f.querySelector('.sp[data-k="'+k+'"] .oo.on');return o?o.textContent.trim():''}
q('.oo',f).forEach(function(o){o.setAttribute('aria-pressed','false');o.addEventListener('click',function(){if(glisse)return;q('.oo',o.parentNode).forEach(function(x){x.classList.toggle('on',x===o);x.setAttribute('aria-pressed',x===o)});f.dispatchEvent(new CustomEvent('choix',{bubbles:true}));fleches();clearTimeout(at);at=setTimeout(function(){va(i+1,1)},calme?120:430)})});
q('select',f).forEach(function(s){s.addEventListener('change',function(){f.dispatchEvent(new CustomEvent('choix',{bubbles:true}))})});
r.onclick=function(){if(i>0)va(i-1,1)};w.onclick=function(){if(i<3)va(i+1,1);else suite()};f.addEventListener('input',function(){f.querySelector('.er').hidden=true});
function suite(){if(i===3){var m=v('email'),t=(v('tel')||'').replace(/\D/g,''),ok=v('nom')&&(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)||(!m&&t.length>=8));f.querySelector('.er').hidden=!!ok;if(!ok)return}
 if(i<4){va(i+1,1);return}
 var c=f.querySelector('.cs input');if(!c.checked){c.focus();return}
 var d={source:f.dataset.source,page:location.pathname.replace(/^\/|(\.html)?\/?$/g,'')||'index',secteur:choix('secteur'),statut:choix('statut'),financement:choix('financement')};['prenom','nom','email','tel','ville','entreprise','indicatif','modalite','message'].forEach(function(k){var x=v(k);if(x!==undefined)d[k]=x});
 /* « Envoyé ! » seulement quand la demande est bien arrivée ; sinon on le dit et on garde tout ce qui est rempli */
 var bo=sp[4].querySelector('.nx'),ko=sp[4].querySelector('.er');if(bo.disabled)return;if(!ko){ko=document.createElement('p');ko.className='er';ko.setAttribute('role','alert');bo.parentNode.insertBefore(ko,bo)}ko.hidden=true;bo.disabled=true;bo.textContent='Envoi…';
 fetch('/api/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(function(x){if(x.ok){va(5,1);return}return x.json().catch(function(){return{}}).then(function(j){throw x.status===429||x.status===400?j.error:''})}).catch(function(m){ko.textContent=(typeof m==='string'&&m?m.replace(/\.?$/,'.')+' Vous pouvez aussi nous appeler':"Votre demande n'est pas partie. Réessayez, ou appelez-nous")+' au 06 95 18 50 57.';ko.hidden=false;bo.disabled=false;bo.textContent='Réessayer'})}
q('.nx',f).forEach(function(x){x.onclick=suite});f.addEventListener('submit',function(e){e.preventDefault();if(i>=3)suite()});
/* Entrée, ou « OK » du téléphone, dans un champ : la suite */
f.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.matches('input:not([type=checkbox])')){e.preventDefault();if(i>=3)suite()}});
/* au doigt : l'étape suit, puis part ou revient ; rien dans un champ de saisie */
var d=null,glisse=false;
z.addEventListener('touchstart',function(e){if(e.touches.length>1||i>4||e.target.closest('input,textarea,select'))return;d={x:e.touches[0].clientX,y:e.touches[0].clientY,h:0,dx:0}},{passive:true});
z.addEventListener('touchmove',function(e){if(!d)return;var x=e.touches[0].clientX-d.x,y=e.touches[0].clientY-d.y;if(!d.h){if(Math.abs(x)<8&&Math.abs(y)<8)return;d.h=Math.abs(x)>Math.abs(y)*1.3?1:-1;if(d.h===1){clearTimeout(at);glisse=true;sp[i].classList.add('tient')}}if(d.h<0)return;if(e.cancelable)e.preventDefault();d.dx=x;sp[i].style.setProperty('--dg',((x>0?i>0:peut()&&i<3)?x*.55:x*.14)+'px')},{passive:false});
function fin(){if(!d)return;var o=d,p=sp[i];d=null;if(o.h!==1)return;p.classList.remove('tient');p.style.removeProperty('--dg');setTimeout(function(){glisse=false},60);if(o.dx>58&&i>0)va(i-1,1);else if(o.dx<-58&&i<3&&peut())va(i+1,1)}
z.addEventListener('touchend',fin);z.addEventListener('touchcancel',fin);va(0)});
})();
