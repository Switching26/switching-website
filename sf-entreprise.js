/* Page « Entreprises ». Tout reste lisible sans ce script ; il anime les blocs et fait marcher la demande. */
(function(){
var D=document,q=function(s,r){return [].slice.call((r||D).querySelectorAll(s))},calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
function presse(B,k){B.forEach(function(b,i){var v=String(i===k);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v)})}
function vu(e,f,s){new IntersectionObserver(function(l){f(l[l.length-1].isIntersecting)},{threshold:s||.45}).observe(e)}
/* avance seul tant que personne n'a choisi et que le bloc est à l'écran */
function seul(e,n,ms,va){var t=0,k=0,stop=calme,ici=false;function tic(){clearTimeout(t);if(!stop&&ici)t=setTimeout(function(){if(!D.hidden){k=(k+1)%n;va(k)}tic()},ms)}vu(e,function(v){ici=v;tic()});return function(i){if(i>=0)k=i;stop=true;clearTimeout(t)}}
/* où */
q('[data-lieux]').forEach(function(c){var B=q('.tb button',c),P=q('.os1',c),T=q('.tx',c),cur=0;
 /* affiches des lieux cachés chargées d'avance : pas de case vide au changement */
 var af=new IntersectionObserver(function(l){if(!l[0].isIntersecting)return;af.disconnect();q('video[data-poster]',c).forEach(function(v){if(!v.poster)v.poster=v.dataset.poster})},{rootMargin:'700px 0px'});af.observe(c);
 function va(i){if(i===cur)return;P.forEach(function(p,j){p.classList.toggle('av',j===cur);p.classList.toggle('on',j===i)});cur=i;presse(B,i);T.forEach(function(x,j){x.classList.toggle('on',j===i)});if(window.sfClips)setTimeout(window.sfClips,60)}
 var fin=seul(c,P.length,5200,va);B.forEach(function(b,i){b.addEventListener('click',function(){fin(i);va(i)})})});
/* avec qui : chacun sort de son entreprise et prend place à la table */
q('[data-orga]').forEach(function(c){var s=c.querySelector('[data-scene]'),B=q('.tb button',c),T=q('.tx',c),I=q('.im1',s),P=q('.pn1:not(.fo1)',s),F=s.querySelector('.fo1'),A=s.querySelector('.ta1'),J=q('.ec1 b',s),cur=-1,pr=false;
 var G=[/* places ; entreprise de chacun ; immeubles x,y,taille ; table ; formateur */
 {p:[[32,30],[50,27.5],[68,30],[32,66],[50,68.5],[68,66]],e:[0,0,0,0,0,0],i:[[12.5,48,1.18],[30,-14,.4],[70,-14,.4]],t:[50,48,1],f:[86,48]},
 {p:[[29,38],[29,60],[50,34],[50,68],[71,38],[71,60]],e:[0,0,1,1,2,2],i:[[14,15,1],[50,13,1],[86,15,1]],t:[50,51,.84],f:[88,70]},
 {p:[[31,46],0,0,0,0,0],e:[0,0,0,0,0,0],i:[[14,18,1.1],[50,-14,.4],[86,-14,.4]],t:[50,62,.72],f:[69,46]}];
 function tr(x,y,z){return 'translate('+x+'cqw,'+y+'cqw) scale('+(z===undefined?1:z)+')'}
 function pose(e,x,y,z,o){e.style.transform=tr(x,y,z);e.style.opacity=o===undefined?1:o}
 function va(k,sec){if(k===cur)return;var a=G[cur],n=G[k];cur=k;presse(B,k);T.forEach(function(x,j){x.classList.toggle('on',j===k)});
  I.forEach(function(e,j){var v=n.i[j];pose(e,v[0],v[1],v[2],v[1]<0?0:1)});pose(A,n.t[0],n.t[1],n.t[2]);
  J.forEach(function(b,j){b.style.setProperty('--v',[[.35,.55,.48,.8,1],[.7,.45,.9,.6,.8],[.3,.5,.7,.85,1]][k][j])});
  var X=k===2?1.32:1;
  P.forEach(function(e,j){var v=n.p[j],m=n.i[n.e[j]],w=a&&a.p[j],b=a&&a.i[a.e[j]],K=[];
   if(sec||calme){pose(e,v?v[0]:m[0],v?v[1]:m[1],v?X:.2,v?1:0);return}
   if(w)K.push({transform:tr(w[0],w[1],a===G[2]?1.32:1),opacity:1,offset:0,easing:'cubic-bezier(.5,0,.8,.4)'},{transform:tr(b[0],b[1],.2),opacity:0,offset:.28});
   K.push({transform:tr(m[0],m[1],.2),opacity:0,offset:w?.3:0,easing:'cubic-bezier(.22,1.18,.36,1)'});if(v)K.push({transform:tr(m[0]+(v[0]-m[0])*.02,m[1]+(v[1]-m[1])*.02,.24),opacity:1,offset:w?.32:.05,easing:'cubic-bezier(.22,1.18,.36,1)'});
   K.push({transform:tr(v?v[0]:m[0],v?v[1]:m[1],v?X:.2),opacity:v?1:0,offset:1});
   pose(e,v?v[0]:m[0],v?v[1]:m[1],v?X:.2,v?1:0);e.animate(K,{duration:1250,delay:j*65,fill:'backwards'})});
  var f=n.f,o=a&&a.f;pose(F,f[0],f[1],k===2?1.16:1);if(!sec&&!calme)F.animate([{transform:tr(o?o[0]:104,o?o[1]:f[1],o?(a===G[2]?1.16:1):.6),opacity:o?1:0},{transform:tr(f[0],f[1],k===2?1.16:1),opacity:1}],{duration:900,delay:120,easing:'cubic-bezier(.3,1.2,.4,1)',fill:'backwards'})}
 G[0].i.forEach(function(v,j){pose(I[j],v[0],v[1],v[2],v[1]<0?0:1)});pose(A,50,48,1);P.concat(F).forEach(function(e){e.style.opacity=0});if(calme)va(0,1);
 vu(s,function(v){if(v&&!pr){pr=true;if(cur<0)va(0)}},.35);
 var fin=seul(c,3,4600,va);B.forEach(function(b,i){b.addEventListener('click',function(){pr=true;fin(i);va(i)})})});
/* le programme se compose, en quatre temps */
q('[data-compose]').forEach(function(c){var L=q('li',c),h=c.querySelector('[data-h]'),T=q('.cp2 span',c),W=[[[0,1,2,3],14],[[0,1,2],10],[[4,0,1,2],14],[[4,1,0,2],14]],n=14,raf=0;
 function va(k){var o=W[k][0];L.forEach(function(e,i){var p=o.indexOf(i);e.style.transform=p<0?'translate(34px,'+(i===4?0:3*66)+'px) scale(.94)':'translate(0,'+p*66+'px)';e.style.opacity=p<0?0:1});T.forEach(function(t,i){t.classList.toggle('on',i===k)});
  var de=n,a=W[k][1],t0=0;n=a;cancelAnimationFrame(raf);if(de===a||calme){h.textContent=a+'\u00a0h';return}raf=requestAnimationFrame(function f(t){t0=t0||t;var p=Math.min(1,(t-t0)/520);h.textContent=Math.round(de+(a-de)*p)+'\u00a0h';if(p<1)raf=requestAnimationFrame(f)})}
 va(calme?3:0);seul(c,4,2700,va)});

/* ---- la demande ---- */
q('.fme').forEach(function(f){
var z=f.querySelector('.spz'),S={};q('.sp',z).forEach(function(s){S[s.dataset.e]=s});
var CH={devis:['formation','equipe','format','rappel','contact'],appel:['rappel','contact']},mode='devis',i=0,fini=false;
var r=f.querySelector('.fr'),w=f.querySelector('.fw'),n=f.querySelector('.fn2'),u=f.querySelector('.sg u'),nx=f.querySelector('.nx'),er=f.querySelector('.er'),V={effectif:5,rappel:null};
f.classList.add('js');f.noValidate=true;
function ch(){return CH[mode]}function ici(){return S[ch()[i]]}
function champ(k){var e=f.querySelector('[data-k="'+k+'"]:is(input,select,textarea)');return e?e.value.trim():''}
function choix(k){return q('.gp[data-k="'+k+'"] .oo.on',f).map(function(o){var s=o.querySelector('span');return (s.firstChild.textContent||'').trim()})}
/* résumé à côté */
function ligne(k,v){var b=D.querySelector('.pie [data-r="'+k+'"]');if(!b)return;b.textContent=v||'à choisir';b.classList.toggle('y',!!v)}
function pers(){return V.effectif>=100?'100 personnes ou plus':V.effectif+(V.effectif>1?' personnes':' personne')}
function resume(){ligne('secteur',choix('secteur').join(', '));ligne('effectif',pers());ligne('format',choix('modalite').concat(choix('organisation')).join(', '));ligne('rappel',V.rappel?V.rappel.court:'')}
function peut(){var e=ch()[i];return e==='formation'?choix('secteur').length>0||!!champ('besoin'):e==='equipe'?true:e==='format'?choix('modalite').length>0:e==='rappel'?!!V.rappel:true}
function etat(){var p=peut(),d=i===ch().length-1;r.disabled=i===0;if(p&&w.disabled&&!d&&!calme){w.classList.remove('pr');void w.offsetWidth;w.classList.add('pr')}w.disabled=!p||d;nx.disabled=!p;nx.textContent=d?(mode==='appel'?'Réserver mon appel':'Envoyer ma demande'):'Continuer'}
function va(k,mv){var a=D.activeElement,cl=mv&&ici()&&ici().contains(a)&&a.matches(':focus-visible')&&!matchMedia('(pointer:coarse)').matches;i=k;var c=ch();er.hidden=true;
 Object.keys(S).forEach(function(e){var j=c.indexOf(e),on=fini?e==='fin':j===i;S[e].classList.toggle('on',on);S[e].classList.toggle('fait-',fini?e!=='fin':j>=0&&j<i);S[e].inert=!on});
 /* la hauteur suit l'étape : pas de grand vide sous une étape courte */
 var h0=z.offsetHeight;Object.keys(S).forEach(function(e){S[e].style.position=S[e].classList.contains('on')?'':'absolute';S[e].style.width=S[e].classList.contains('on')?'':'100%'});var h1=z.offsetHeight;if(mv&&!calme&&Math.abs(h1-h0)>2)z.animate([{height:h0+'px'},{height:h1+'px'}],{duration:460,easing:'cubic-bezier(.32,.72,0,1)'});
 u.style.transform='scaleX('+(fini?1:(i+1)/c.length)+')';n.textContent='Étape '+(i+1)+' sur '+c.length;etat();
 if(cl){a=ici();a.tabIndex=-1;a.style.outline='none';a.focus({preventScroll:true})}
 if(mv){var t=f.getBoundingClientRect().top;if(t<60||t>innerHeight*.6)scrollBy({top:t-92,behavior:calme?'auto':'smooth'})}}
/* devis ou simple appel : rien de ce qui est rempli ne se perd */
var M=q('.mo button',f);function change(m){if(m===mode||fini)return;var e=ch()[i];mode=m;presse(M,m==='devis'?0:1);var pie=D.querySelector('.pie');if(pie)pie.classList.toggle('appel',m==='appel');var k=ch().indexOf(e);va(k<0?0:m==='devis'?0:k,0)}
M.forEach(function(b){b.addEventListener('click',function(){change(b.dataset.m)})});
q('[data-mode]').forEach(function(a){a.addEventListener('click',function(){change(a.dataset.mode)})});
q('.gp[data-k] .oo',f).forEach(function(o){o.addEventListener('click',function(){if(glisse)return;var g=o.closest('.gp'),v=!o.classList.contains('on');if(!g.hasAttribute('data-multi'))q('.oo',g).forEach(function(x){x.classList.remove('on');x.setAttribute('aria-pressed','false')});o.classList.toggle('on',v);o.setAttribute('aria-pressed',v);resume();etat()})});
f.addEventListener('input',function(e){er.hidden=true;e.target.classList.remove('ko');resume();etat()});
/* combien de personnes : le nombre et les visages */
var N=f.querySelector('.cbn'),TT=q('.tet img',f),TB=f.querySelector('.tet b'),bt=q('.cb .rd',f),rep=0,vit=0;
function nombre(v){V.effectif=Math.max(1,Math.min(100,v));N.textContent=V.effectif>=100?'100+':V.effectif;TT.forEach(function(x,k){x.classList.toggle('non',k>=V.effectif)});TB.textContent=V.effectif>TT.length?'+'+(V.effectif-TT.length):'';bt[0].disabled=V.effectif<=1;bt[1].disabled=V.effectif>=100;resume()}
bt.forEach(function(b){var p=+b.dataset.n;function pas(){var v=V.effectif;nombre(v+p*(vit>14&&v>=20?5:1));vit++}
 function lache(){clearTimeout(rep);rep=0}
 b.addEventListener('pointerdown',function(e){if(e.button)return;vit=0;clearTimeout(rep);rep=setTimeout(function t(){pas();b._l=1;rep=setTimeout(t,vit>14?110:85)},380)});['pointerup','pointercancel','pointerleave'].forEach(function(n){b.addEventListener(n,lache)});
 b.addEventListener('contextmenu',function(e){e.preventDefault()});b.addEventListener('click',function(){if(b._l){b._l=0;return}pas()})});
/* jours ouvrés à l'heure de Paris, sans les jours fériés */
var Z={timeZone:'Europe/Paris'},JO=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'],JL=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],MC=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'],ML=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
function paris(){var p={};new Intl.DateTimeFormat('en-GB',{timeZone:Z.timeZone,year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',hourCycle:'h23'}).formatToParts(window.sfMaintenant?new Date(window.sfMaintenant):new Date()).forEach(function(x){p[x.type]=parseInt(x.value,10)});return p}
function ferie(d){var y=d.getUTCFullYear(),a=y%19,b=y/100|0,c=y%100,g=(b-((b+8)/25|0)+1)/3|0,h=(19*a+b-(b/4|0)-g+15)%30,l=(32+2*(b%4)+2*(c/4|0)-h-c%4)%7,m=(a+11*h+22*l)/451|0,x=h+l-7*m+114,P=Date.UTC(y,(x/31|0)-1,x%31+1),j=d.getUTCDate()+'/'+(d.getUTCMonth()+1);return ['1/1','1/5','8/5','14/7','15/8','1/11','11/11','25/12'].indexOf(j)>=0||[1,39,50].some(function(k){return +d===P+k*864e5})}
var J=f.querySelector('.jr'),HR=f.querySelector('.hr1'),DQ=f.querySelector('.dqp'),jour=null,heure=null,pm=paris();
(function(){var d=new Date(Date.UTC(pm.year,pm.month-1,pm.day)),n=0,k=0;while(n<10&&k<40){var x=new Date(+d+k*864e5),s=x.getUTCDay();if(s>0&&s<6&&!ferie(x)&&(k>0||pm.hour<17)){n++;(function(x,k){var b=D.createElement('button');b.type='button';b.className='jo';b.setAttribute('aria-pressed','false');b.innerHTML='<span>'+(k===0?'Auj.':JO[x.getUTCDay()])+'</span><b>'+x.getUTCDate()+'</b><span>'+MC[x.getUTCMonth()]+'</span>';b.setAttribute('aria-label',JL[x.getUTCDay()]+' '+x.getUTCDate()+' '+ML[x.getUTCMonth()]);b._d={x:x,auj:k===0};b.onclick=function(){if(glisse)return;prend(b,heure)};J.appendChild(b)})(x,k)}k++}})();
for(var hh=9;hh<19;hh++)(function(h){var b=D.createElement('button');b.type='button';b.className='he1';b.textContent=h+'\u00a0h';b._h=h;b.setAttribute('aria-pressed','false');b.setAttribute('aria-label','entre '+h+' h et '+(h===18?'19 h 30':(h+1)+' h'));b.onclick=function(){if(glisse)return;prend(jour||q('.jo',J)[0],b)};HR.appendChild(b)})(hh);
function prend(j,h){DQ.classList.remove('on');DQ.setAttribute('aria-pressed','false');jour=j;q('.he1',HR).forEach(function(b){b.disabled=!!(j&&j._d.auj&&b._h<=pm.hour)});if(h&&h.disabled)h=null;heure=h;q('.jo',J).forEach(function(b){b.classList.toggle('on',b===j);b.setAttribute('aria-pressed',b===j)});q('.he1',HR).forEach(function(b){b.classList.toggle('on',b===h);b.setAttribute('aria-pressed',b===h)});
 if(j&&h){var x=j._d.x,a=h._h,e=a===18?'19\u00a0h\u00a030':(a+1)+'\u00a0h',l=JL[x.getUTCDay()]+' '+x.getUTCDate()+' '+ML[x.getUTCMonth()];V.rappel={texte:l+', entre '+a+' h et '+e.replace(/\u00a0/g,' '),court:JO[x.getUTCDay()]+' '+x.getUTCDate()+' '+MC[x.getUTCMonth()]+', '+a+'\u00a0h',jour:x.toISOString().slice(0,10),heure:String(a)}}else V.rappel=null;resume();etat()}
DQ.addEventListener('click',function(){if(glisse)return;var v=!DQ.classList.contains('on');prend(null,null);if(v){DQ.classList.add('on');DQ.setAttribute('aria-pressed','true');V.rappel={texte:'dès que possible',court:'dès que possible',jour:'',heure:''}}resume();etat()});
/* envoi */
function dit(t){er.textContent=t;er.hidden=false}
function controle(){var L=[],m=champ('email'),t=champ('tel').replace(/\D/g,'');q('.ko',f).forEach(function(x){x.classList.remove('ko')});if(!champ('entreprise'))L.push(['entreprise','votre entreprise']);if(!champ('nom'))L.push(['nom','votre nom']);if(t.length<8)L.push(['tel','un numéro de téléphone']);if(mode==='devis'?!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m):m&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m))L.push(['email','une adresse e-mail valable']);
 if(!L.length)return true;L.forEach(function(x){f.querySelector('input[data-k="'+x[0]+'"]').classList.add('ko')});var T=L.map(function(x){return x[1]}),d=T.pop();dit('Il manque '+(T.length?T.join(', ')+' et ':'')+d+'.');f.querySelector('input[data-k="'+L[0][0]+'"]').focus({preventScroll:true});return false}
function envoie(){if(!controle())return;var c=f.querySelector('.cs input');if(!c.checked){dit('Cochez la case pour que nous puissions vous rappeler.');c.focus();return}if(nx.dataset.part)return;
 var d={source:'entreprise',page:location.pathname.replace(/^\/|(\.html)?\/?$/g,'')||'index',demande:mode==='appel'?'Réserver un appel':'Demander un devis',fonction:choix('fonction')[0]||'',rappel:V.rappel?V.rappel.texte:'',rappel_jour:V.rappel?V.rappel.jour:'',rappel_heure:V.rappel?V.rappel.heure:''};
 ['entreprise','prenom','nom','email','indicatif','tel','message'].forEach(function(k){d[k]=champ(k)});
 if(mode==='devis'){d.secteur=choix('secteur').join(', ');d.besoin=champ('besoin');d.effectif=pers();['taille','financement','modalite','organisation'].forEach(function(k){d[k]=choix(k)[0]||''})}
 nx.dataset.part=1;nx.disabled=true;nx.textContent='Envoi…';er.hidden=true;
 fetch('/api/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(function(x){if(!x.ok)return x.json().catch(function(){return{}}).then(function(j){throw x.status===429||x.status===400?j.error:''});
  fini=true;var p=f.querySelector('[data-merci]');p.textContent='';p.append('Un conseiller vous appelle ');var b=D.createElement('b');b.textContent=d.rappel.replace(/(\d) h/g,'$1\u00a0h');p.append(b,mode==='devis'?'. Votre programme et votre devis suivent sous 24\u00a0h.':'.');f.classList.add('fini');va(i,1);f.dispatchEvent(new CustomEvent('demande-envoyee',{bubbles:true}))})
 .catch(function(m){delete nx.dataset.part;etat();nx.textContent='Réessayer';dit((typeof m==='string'&&m?m.replace(/\.?$/,'.')+' Vous pouvez aussi nous appeler':"Votre demande n'est pas partie. Réessayez, ou appelez-nous")+' au 06 95 18 50 57.')})}
function suite(){if(fini||!peut())return;if(i<ch().length-1)va(i+1,1);else envoie()}
r.onclick=function(){if(i>0)va(i-1,1)};w.onclick=suite;nx.onclick=suite;f.addEventListener('submit',function(e){e.preventDefault();suite()});
f.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.matches('input:not([type=checkbox])')){e.preventDefault();suite()}});
/* au doigt : l'étape suit, puis part ou revient ; jamais dans un champ ni dans la rangée des jours */
var d=null,glisse=false;
z.addEventListener('touchstart',function(e){if(e.touches.length>1||fini||e.target.closest('input,textarea,select,.jr,.cb'))return;d={x:e.touches[0].clientX,y:e.touches[0].clientY,h:0,dx:0}},{passive:true});
z.addEventListener('touchmove',function(e){if(!d)return;var x=e.touches[0].clientX-d.x,y=e.touches[0].clientY-d.y;if(!d.h){if(Math.abs(x)<8&&Math.abs(y)<8)return;d.h=Math.abs(x)>Math.abs(y)*1.3?1:-1;if(d.h===1){glisse=true;ici().classList.add('tient')}}if(d.h<0)return;if(e.cancelable)e.preventDefault();d.dx=x;ici().style.setProperty('--dg',((x>0?i>0:peut()&&i<ch().length-1)?x*.55:x*.14)+'px')},{passive:false});
function lacheD(){if(!d)return;var o=d,p=ici();d=null;if(o.h!==1)return;p.classList.remove('tient');p.style.removeProperty('--dg');setTimeout(function(){glisse=false},60);if(o.dx>58&&i>0)va(i-1,1);else if(o.dx<-58&&i<ch().length-1&&peut())va(i+1,1)}
z.addEventListener('touchend',lacheD);z.addEventListener('touchcancel',lacheD);
new IntersectionObserver(function(l){D.documentElement.classList.toggle('fme-v',l[0].isIntersecting)},{rootMargin:'-30% 0px -30% 0px'}).observe(f);z.style.position='relative';nombre(5);va(0)});
})();
