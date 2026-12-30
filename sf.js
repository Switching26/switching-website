/* Menu, recherche et vidéos : commun à toutes les pages. */
(function(){
var D=document,H=D.documentElement,q=function(s,r){return [].slice.call((r||D).querySelectorAll(s))},$=function(i){return D.getElementById(i)};
var calme=matchMedia('(prefers-reduced-motion:reduce)').matches,grand=matchMedia('(min-width:1000px)');
var hd=$('hd'),mb=q('.mb')[0],p1=q('.pg1')[0],p2=q('.pg2')[0],hf=q('.hd-f')[0],hc=q('.hd-c')[0],hs=q('.hd-s')[0],ouvert=false,joue=[];
function px(n,v){hd.style.setProperty(n,v+'px')}
/* tout se mesure d'avance : ouvrir ou changer de niveau ne fait que déplacer des calques déjà peints */
function taille(){if(grand.matches)return;var n2=H.classList.contains('n2'),f=hf.offsetHeight,m=innerHeight-76-f,p;p1.style.maxHeight=p2.style.maxHeight=m+'px';p=Math.min((n2?p2:p1).offsetHeight,m);px('--p',p);px('--h',!ouvert?56:56+(H.classList.contains('se')?hs.offsetHeight:p+f))}
function dort(){hc.inert=!ouvert;var g=grand.matches,n=H.classList.contains('n2'),s=H.classList.contains('se');p1.inert=!g&&(n||s);p2.inert=!g&&(!n||s);hs.inert=!s;hf.inert=!g&&s}
function menu(o,rech){if(o&&!ouvert){joue=q('video').filter(function(v){return !v.paused&&v.muted&&!('clip' in v.dataset)});joue.forEach(function(v){v.pause()})}
 if(!o&&ouvert)setTimeout(function(){if(!ouvert){H.classList.remove('n2','se');taille();joue.forEach(function(v){v.play().catch(function(){})});joue=[]}},470);
 ouvert=o;clips();if(o)H.classList.toggle('se',!!rech);H.classList.toggle('op',o);taille();dort();mb.setAttribute('aria-expanded',o);mb.setAttribute('aria-label',o?'Fermer le menu':'Ouvrir le menu')}
window.sfMenu=menu;
function niveau(n){H.classList.toggle('n2',n);taille();dort()}
mb.onclick=function(){if(!ouvert)H.classList.remove('n2');menu(!ouvert)};
q('[data-n2]')[0].onclick=function(){niveau(true)};q('.bk')[0].onclick=function(){niveau(false)};
new ResizeObserver(function(){if(ouvert&&H.classList.contains('se'))taille()}).observe(hs);
D.addEventListener('keydown',function(e){if(e.key==='Escape')menu(false)});
D.addEventListener('pointerdown',function(e){if(ouvert&&!hd.contains(e.target))menu(false)});
var sort,ent,fm=q('[data-m]')[0];function entre(){if(grand.matches){clearTimeout(sort);clearTimeout(ent);ent=setTimeout(function(){menu(true)},60)}}
fm.onpointerenter=function(e){if(e.pointerType==='mouse')entre()};fm.onmouseleave=fm.onblur=function(){clearTimeout(ent)};fm.onfocus=function(){if(fm.matches(':focus-visible'))entre()};
hd.addEventListener('focusout',function(e){if(ouvert&&e.relatedTarget&&!hd.contains(e.relatedTarget))menu(false)});
hd.onmouseleave=function(){if(grand.matches&&ouvert&&!H.classList.contains('se'))sort=setTimeout(function(){menu(false)},180)};hd.onmouseenter=function(){clearTimeout(sort)};
q('.nv a:not([data-m])').forEach(function(a){a.onmouseenter=function(){if(ouvert)sort=setTimeout(function(){menu(false)},120)}});
addEventListener('resize',function(){taille();dort()});addEventListener('pageshow',function(e){if(e.persisted)menu(false)});if(D.fonts&&D.fonts.ready)D.fonts.ready.then(taille);
/* recherche dans le catalogue, chargée au premier usage */
var F=null,att=null;function liste(){return att||(att=fetch('/sf-formations.json').then(function(r){return r.json()}).then(function(j){F=j}))}
function net(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
window.sfCherche=function(inp,box,n,vide){function rend(){var v=net(inp.value.trim());if(!F){liste().then(rend);return}
 var m=v?F.filter(function(f){return net(f.t+' '+f.m).indexOf(v)>=0}).slice(0,n):[],h0=box.offsetHeight;box.textContent='';
 if(v&&!m.length){var p=D.createElement('p');p.textContent='Aucune formation à ce nom. Appelez-nous, on vous oriente.';box.appendChild(p)}
 m.forEach(function(f){var a=D.createElement('a'),s=D.createElement('span');a.href=f.u;s.textContent=f.t;a.innerHTML=$('ic-'+f.d).innerHTML;a.appendChild(s);box.appendChild(a)});if(box.id==='sfr'&&grand.matches&&!calme&&h0!==box.offsetHeight)box.animate([{height:h0+'px',overflow:'hidden'},{height:box.offsetHeight+'px',overflow:'hidden'}],{duration:340,easing:'cubic-bezier(.32,.72,0,1)'});vide&&vide(!!v)}
 inp.addEventListener('focus',liste);inp.addEventListener('input',rend);inp.addEventListener('keydown',function(e){if(e.key==='Enter'){var a=box.querySelector('a');if(a)location.href=a.href}})};
var ri=$('sfq');sfCherche(ri,$('sfr'),6);
q('.lo').forEach(function(b){b.onclick=function(){if(ouvert&&H.classList.contains('se')){menu(false);return}menu(true,true);ri.focus({preventScroll:true})}});
D.addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();menu(true,true);ri.focus()}});
/* une vidéo ne joue que lorsqu'on la voit */
q('.vid video[data-auto]').forEach(function(v){var b=(v.closest('.vs')||v.parentNode).querySelector('[data-pause]'),P='<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/>',L='<path d="M8 5.2v13.6L19 12z"/>',stop=calme;
 function vi(){if(!b)return;b.firstElementChild.innerHTML=v.paused?L:P;b.setAttribute('aria-label',v.paused?'Lire la vidéo':'Mettre la vidéo en pause')}
 if(b)b.onclick=function(){stop=!v.paused;v.paused?v.play():v.pause()};v.addEventListener('play',vi);v.addEventListener('pause',vi);vi();
 new IntersectionObserver(function(e){if(e[0].isIntersecting){if(!stop&&!ouvert)v.play().catch(function(){})}else v.pause()},{threshold:.15}).observe(v)});
/* bulle de discussion : chargée au premier toucher ; elle se réduit pendant qu'on fait défiler et se rouvre à l'arrêt */
// Clavier d'Android : Chrome 159 croit visible un champ que le clavier recouvre (barre de gestes, barre d'adresse). S'il finit trop près du clavier, on le remonte.
var vv=window.visualViewport;if(vv&&/Android/.test(navigator.userAgent)){var tc,remonte=function(){clearTimeout(tc);tc=setTimeout(function(){var a=D.activeElement;if(!a||!/^(INPUT|TEXTAREA)$/.test(a.tagName)||/^(radio|checkbox|button|submit|range|file)$/.test(a.type)||a.closest('.sf-chat-panel')||innerHeight-vv.height*vv.scale<150)return;if(a.getBoundingClientRect().bottom-vv.offsetTop>vv.height-96)a.scrollIntoView({block:'center',behavior:calme?'auto':'smooth'})},500)};vv.addEventListener('resize',remonte);D.addEventListener('focusin',remonte)}
var qc=$('sfqc');if(qc){var ch=0,charge=function(){if(ch)return;ch=1;var s=D.createElement('script');s.src='/chatbot.js?v=31';s.onload=function(){H.classList.remove('ia-att')};s.onerror=function(){ch=0;window._sfOuvre=0;s.remove();H.classList.remove('ia-att')};D.body.appendChild(s)};qc.onpointerenter=qc.onpointerdown=charge;
qc.onclick=function(){if(window.sfAssistant)return sfAssistant.ouvre();window._sfOuvre=1;H.classList.add('ia-att');charge()};
addEventListener('load',function(){setTimeout(function(){var l=D.createElement('link');l.rel='prefetch';l.as='script';l.href='/chatbot.js?v=31';D.head.appendChild(l)},3000)})}
var df=false,tq=0,yq=scrollY,seuil=q('.hb')[0]&&q('[data-seuil]')[0],ys=1e9,qb=false;function lis(){var y=scrollY,b;if(Math.abs(y-yq)>4){yq=y;if(!df){df=true;H.classList.add('defile')}clearTimeout(tq);tq=setTimeout(function(){df=false;H.classList.remove('defile')},420)}if(seuil){b=y>ys;if(b!==qb){qb=b;H.classList.toggle('qb-on',b)}}}
if(seuil)new ResizeObserver(function(){ys=seuil.offsetTop+seuil.offsetHeight-80;lis()}).observe(D.body);addEventListener('scroll',lis,{passive:true});lis();
/* petites vidéos muettes : l'affiche arrive juste avant, la vidéo joue seulement quand on la voit */
var CL=q('video[data-clip]'),VU=new Set();function clips(){CL.forEach(function(v){var ok=!!v.dataset.src&&!calme&&VU.has(v)&&!ouvert&&!D.hidden&&!v.closest('.ds:not(.on)');if(ok){if(!v.getAttribute('src'))v.src=v.dataset.src;if(v.paused)v.play().catch(function(){})}else if(!v.paused)v.pause()})}window.sfClips=clips;
var ap=new IntersectionObserver(function(l){l.forEach(function(x){if(x.isIntersecting){x.target.poster=x.target.dataset.poster;ap.unobserve(x.target)}})},{rootMargin:'600px 400px'}),vo=new IntersectionObserver(function(l){l.forEach(function(x){VU[x.isIntersecting?'add':'delete'](x.target)});clips()},{threshold:.3});CL.forEach(function(v){ap.observe(v);vo.observe(v)});D.addEventListener('visibilitychange',clips);
taille();dort();
/* rangées : flèches, et avance toute seule si data-seul */
q('.na').forEach(function(n){var r=$(n.dataset.r);q('button',n).forEach(function(b){b.onclick=function(){r._t=Date.now()+9000;r.scrollBy({left:(+b.dataset.a)*(r.firstElementChild.offsetWidth+16)*(grand.matches?2:1),behavior:calme?'auto':'smooth'})}})});
q('.rg[data-seul]').forEach(function(r){var vis=false;r._t=0;new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis)r._t=Math.max(r._t,Date.now()+3200)},{threshold:.5}).observe(r);r.addEventListener('touchstart',function(){r._t=1e15},{passive:true});r.addEventListener('touchend',function(){r._t=Date.now()+5000},{passive:true});r.addEventListener('touchcancel',function(){r._t=Date.now()+5000},{passive:true});r.onmouseenter=function(){r._t=1e15};r.onmouseleave=function(){r._t=Date.now()+2500};
 if(!calme)setInterval(function(){if(!vis||ouvert||D.hidden||Date.now()<r._t||r.scrollWidth<=r.clientWidth+8)return;r._t=Date.now()+(+r.dataset.seul);var fin=r.scrollLeft+r.clientWidth>=r.scrollWidth-8;r.scrollTo({left:fin?0:r.scrollLeft+r.firstElementChild.offsetWidth+14,behavior:'smooth'})},400)});
/* écrans d'ordinateur mis à l'échelle, animés seulement à l'écran */
var rz=new ResizeObserver(function(l){l.forEach(function(x){x.target.style.setProperty('--z',x.target.clientWidth/640)})});q('.lap-i').forEach(function(x){rz.observe(x)});
var io=new IntersectionObserver(function(l){l.forEach(function(x){x.target.classList.toggle('on',x.isIntersecting)})},{threshold:.35});q('.scene,.vue').forEach(function(x){io.observe(x)});
})();
/* ---- mouvement : apparitions au défilement. Rien n'est caché sans ce script, ni ce qui est déjà à l'écran. ---- */
(function(){
var D=document,q=function(s,r){return [].slice.call((r||D).querySelectorAll(s))};
if(matchMedia('(prefers-reduced-motion:reduce)').matches||!window.IntersectionObserver||!D.body.animate)return;
var lie=window.CSS&&CSS.supports('animation-timeline','view()'),E='cubic-bezier(.2,.75,.2,1)',M=new Map(),G=new Map();
var K={monte:['translateY(44px)',900],fondu:['none',900],zoom:['scale(.9)',950],gauche:['translateX(-56px)',950],droite:['translateX(56px)',950],titre:['translateY(38px)',950],leger:['translateY(22px)',700]};
function joue(e,n,t){e.classList.remove('mv-a');var k=K[n]||K.monte;e.animate([{opacity:0,transform:k[0],offset:0}],{duration:k[1],delay:t,easing:E,fill:'backwards'});
 if(n==='titre'){var s=e.querySelector(':scope>span');if(s)s.animate([{opacity:0,transform:'translateY(26px)',offset:0}],{duration:900,delay:t+140,easing:E,fill:'backwards'})}
 traits(e,t+160)}
/* pictogrammes : le trait se dessine, puis un petit geste */
function traits(e,t){(e.matches('.pi')?[e]:q('.pi',e)).forEach(function(p,i){if(p._tr)return;p._tr=1;p.classList.remove('mv-p');p.style.setProperty('--pd',t+i*90+'ms');p.classList.add('tr')})}
function fini(e){e.classList.remove('mv-a','mv-p');io.unobserve(e)}
function cache(e,m){e.classList.add(m.n==='trait'?'mv-p':'mv-a')}
var io=new IntersectionObserver(function(L){var lots=new Map();L.forEach(function(x){var e=x.target,r=x.boundingClientRect,g=G.get(e),m=M.get(e),vu=x.isIntersecting||(r.height&&r.top<innerHeight&&r.bottom>0);
 if(!g&&!m){io.unobserve(e);return}/* le même élément peut arriver deux fois dans un lot */
 if(!(g||m)._1){(g||m)._1=1;if(vu){if(g){g.L.forEach(function(c){traits(c,200)})}else traits(e,250);M.delete(e);G.delete(e);fini(e)}else if(g)g.L.forEach(function(c){cache(c,g)});else cache(e,m);return}
 if(!x.isIntersecting||(g||m)._2)return;(g||m)._2=1;io.unobserve(e);
 if(r.bottom<0){(g?g.L:[e]).forEach(function(c){c.classList.remove('mv-a');traits(c,0)});return}
 if(g){g.L.forEach(function(c,i){joue(c,g.n,Math.min(i,6)*90)});return}
 var p=e.parentNode,i=lots.get(p)||0;lots.set(p,i+1);if(m.n==='trait')traits(e,80+Math.min(i,7)*110);else joue(e,m.n,(m.d||0)+Math.min(i,7)*85)})},{rootMargin:'99999px 0px -9% 0px',threshold:0});
function non(e){return e.closest('[data-mv=non],.ds,.lap,dialog,.hd,.app,.demo')}
function suivre(e,n,d){if(M.has(e)||G.has(e)||non(e)||e.hasAttribute('data-mv-lie'))return;M.set(e,{n:n||'monte',d:d})}
function pris(e){while((e=e.parentElement))if(M.has(e)||e._g)return true;return false}
function suite(p,n){if(p._s||non(p)||(lie&&p.dataset.mvLie==='rangee'&&!p.dataset.mvSuite))return;p._s=1;var L=[].filter.call(p.children,function(c){return !M.has(c)&&!c.hasAttribute('data-mv-lie')&&c.dataset.mv!=='non'});if(!L.length)return;
 if(getComputedStyle(p).overflowX!=='visible'){L.forEach(function(c){c._g=1});G.set(p,{n:n||'droite',L:L})}else L.forEach(function(c){suivre(c,n)})}
q('[data-mv]').forEach(function(e){suivre(e,e.dataset.mv)});
q('[data-mv-suite]').forEach(function(p){suite(p,p.dataset.mvSuite)});
if(!lie)q('[data-mv-lie]').forEach(function(e){if(e.dataset.mvLie!=='mots'&&e.dataset.mvLie!=='rangee'&&!M.has(e)&&!non(e))M.set(e,{n:e.dataset.mvLie==='zoom'?'fondu':'zoom'})});
/* ce qui bouge partout sans rien écrire dans les pages */
q('main .ets,main .be,main .pks,main .rg,main .ots,main .mds,main .co>ol,main .bg1,main .kbs,main .nb,main .pd').forEach(function(p){if(!pris(p))suite(p)});
q('main h2').forEach(function(e){if(!pris(e)&&!e.closest('.fm,.sb,form'))suivre(e,'titre')});
q('main .tt>p,main .fn p,main .fn .ct,main .na,main .hr>.lk').forEach(function(e){if(!pris(e))suivre(e,'leger',120)});
q('main .qf>details,main .ck>li,main .res,main .tbl,main blockquote,main .bf,main .avi,main .to .fe').forEach(function(e){if(!pris(e))suivre(e,'leger')});
q('main .pi').forEach(function(e){if(!pris(e)&&!non(e)&&!M.has(e))M.set(e,{n:'trait'})});
M.forEach(function(m,e){io.observe(e)});G.forEach(function(g,p){io.observe(p)});
addEventListener('beforeprint',function(){q('.mv-a,.mv-p').forEach(function(e){e.classList.remove('mv-a','mv-p')})});
/* une phrase qui s'éclaire mot à mot, liée au défilement */
if(lie)q('[data-mv-lie=mots]').forEach(function(p){var N=0,W=D.createTreeWalker(p,4),T=[],n;while((n=W.nextNode()))T.push(n);T.forEach(function(n){var f=D.createDocumentFragment();n.data.split(/([ \n\t]+)/).forEach(function(m){if(!m.trim()){f.appendChild(D.createTextNode(m));return}var s=D.createElement('m-o');s.textContent=m;s.style.setProperty('--i',N++);f.appendChild(s)});n.replaceWith(f)});p.style.setProperty('--n',N);p.classList.add('mots')});
})();
/* ---- pastille glissante : mêmes ressorts qu'Écho. La page ne change que aria-pressed (ou .on), la pastille suit. ---- */
(function(){
var D=document,calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
function R(v,k,z){return {v:v,u:0,c:v,k:k,a:2*z*Math.sqrt(k)}}
function pas(r,t){r.u+=(r.k*(r.c-r.v)-r.a*r.u)*t;r.v+=r.u*t;return Math.abs(r.c-r.v)>.01||Math.abs(r.u)>.2}
function pasF(r,t){r.u+=(r.k*(r.c-r.v)-r.a*r.u)*t;r.v+=r.u*t;return Math.abs(r.c-r.v)>.001||Math.abs(r.u)>.01}
function glisse(bar){if(bar._gl)return;bar._gl=1;
 var sel=bar.dataset.glisse,O=[].filter.call(bar.children,function(c){return sel?c.matches(sel):/^(BUTTON|A)$/.test(c.tagName)});if(!O.length)return;
 var I=D.createElement('i');I.className='gl';I.setAttribute('aria-hidden','true');bar.appendChild(I);bar.classList.add('gl-p');
 var X=R(0,420,.84),Y=R(0,420,.84),W=R(0,420,.84),H=R(0,420,.84),ET=R(1,380,.45),G=R(1,500,.5),cur=-1,raf=0,t0=0,doigt=null;
 function actif(){for(var i=0;i<O.length;i++){var o=O[i];if(o.getAttribute('aria-pressed')==='true'||o.getAttribute('aria-selected')==='true'||o.hasAttribute('aria-current')||(!o.hasAttribute('aria-pressed')&&o.classList.contains('on')))return i}return -1}
 function dessine(){I.style.width=W.v.toFixed(1)+'px';I.style.height=H.v.toFixed(1)+'px';I.style.transform='translate('+X.v.toFixed(1)+'px,'+Y.v.toFixed(1)+'px) scale('+((1+(ET.v-1)*Math.min(1,110/W.v))*(1+(G.v-1)*Math.min(1,150/W.v))).toFixed(3)+','+(Math.min(1,Math.max(.88,2-ET.v))*(1+(G.v-1)*.7)).toFixed(3)+')'}
 function vise(i){var o=O[i];if(sel){/* liste qui se déplie : on vise tout de suite la place et la taille finales */var y=O[0].offsetTop,p=o.lastElementChild.firstElementChild;for(var k=0;k<i;k++)y+=O[k].firstElementChild.offsetHeight;X.c=o.offsetLeft;Y.c=y;W.c=o.offsetWidth;H.c=o.firstElementChild.offsetHeight+(p?p.scrollHeight:0);return}X.c=o.offsetLeft;Y.c=o.offsetTop;W.c=o.offsetWidth;H.c=o.offsetHeight}
 function pose(){[X,Y,W,H,ET,G].forEach(function(r){r.v=r.c;r.u=0});dessine()}
 function image(t){var d=t0?Math.min(.032,(t-t0)/1000):.016,e=false,n=2;t0=t;if(doigt&&doigt.b)suit();X.k=doigt&&doigt.b?3000:420;X.a=2*(doigt&&doigt.b?1:.84)*Math.sqrt(X.k);
  while(n--){[X,Y,W,H].forEach(function(r){e=pas(r,d/2)||e});[ET,G].forEach(function(r){e=pasF(r,d/2)||e})}dessine();if(!e&&!(doigt&&doigt.b)){pose();raf=0;t0=0;return}raf=requestAnimationFrame(image)}
 function lance(){if(calme){pose();return}if(!raf){t0=0;raf=requestAnimationFrame(image)}}
 function centre(i){var o=O[i];if(bar.scrollWidth>bar.clientWidth+2)bar.scrollTo({left:o.offsetLeft-(bar.clientWidth-o.offsetWidth)/2,behavior:calme?'auto':'smooth'})}
 function va(i,sec){if(i<0){I.style.opacity=0;cur=i;return}I.style.opacity=1;var ch=cur>=0&&!sec,neuf=i!==cur;cur=i;vise(i);if(!ch){pose();return}if(!neuf){lance();return}ET.v=1.2;ET.u=0;centre(i);lance()}
 function proche(x,y){var b=0,m=1e9;O.forEach(function(o,i){var e=Math.hypot(o.offsetLeft+o.offsetWidth/2-x,(o.offsetTop+o.offsetHeight/2-y)*1.4);if(o.offsetWidth&&e<m){m=e;b=i}});return b}
 function marque(i){O.forEach(function(o,k){o.classList.toggle('vise',k===i)})}
 function suit(){var d=doigt,r=d.r,L=O[O.length-1],bord=d.x-r.left<44?-1:r.right-d.x<44?1:0;if(bord&&bar.scrollWidth>bar.clientWidth+2)bar.scrollLeft+=bord*7;
  var max=0;O.forEach(function(o){max=Math.max(max,o.offsetLeft+o.offsetWidth)});X.c=Math.max(O[0].offsetLeft-8,Math.min(max-W.v+8,d.xi+d.x-d.x0+bar.scrollLeft-d.s0));if(O[0].offsetTop!==L.offsetTop)Y.c=Math.max(O[0].offsetTop-8,Math.min(L.offsetTop+8,d.yi+d.y-d.y0));
  var p=proche(X.c+W.v/2,Y.c+H.v/2);if(p!==d.p){d.p=p;marque(p);W.c=O[p].offsetWidth;ET.v=1.12;ET.u=0;if(d.t&&navigator.vibrate)try{navigator.vibrate(7)}catch(e){}}}
 bar.addEventListener('pointerdown',function(e){if(e.button||sel)return;var i=O.findIndex(function(o){return o.contains(e.target)});if(i<0||i!==cur)return;doigt={x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,xi:X.v,yi:Y.v,s0:bar.scrollLeft,p:i,id:e.pointerId,t:e.pointerType==='touch',b:false,r:bar.getBoundingClientRect()};G.c=1.12;lance()});
 function bouge(x,y){var d=doigt;if(!d)return false;d.x=x;d.y=y;if(!d.b){var a=Math.abs(x-d.x0),b=Math.abs(y-d.y0);if(a<6||a<b)return false;d.b=true;bar.classList.add('gl-t');marque(d.p);lance()}return true}
 bar.addEventListener('pointermove',function(e){if(doigt&&e.pointerId===doigt.id&&bouge(e.clientX,e.clientY)&&!doigt.cap){doigt.cap=1;try{bar.setPointerCapture(e.pointerId)}catch(x){}}});
 bar.addEventListener('touchmove',function(e){var t=e.touches[0];if(doigt&&bouge(t.clientX,t.clientY)&&e.cancelable)e.preventDefault()},{passive:false});
 function lache(annule){var d=doigt;if(!d)return;doigt=null;G.c=1;bar.classList.remove('gl-t');marque(-1);if(d.b){var p=d.p;if(!annule&&p!==cur){O[p].click();if(actif()!==p)va(actif())}else{vise(cur)}bar._av=Date.now()}lance()}
 bar.addEventListener('pointerup',function(){lache()});bar.addEventListener('pointercancel',function(){if(doigt&&!doigt.b)lache(true)});bar.addEventListener('touchend',function(){lache()});bar.addEventListener('touchcancel',function(){lache(true)});
 bar.addEventListener('click',function(e){if(e.isTrusted&&bar._av&&Date.now()-bar._av<80){e.preventDefault();e.stopPropagation()}},true);
 bar.addEventListener('dragstart',function(e){e.preventDefault()});
 new MutationObserver(function(){var i=actif();if(i!==cur)va(i)}).observe(bar,{subtree:true,attributes:true,attributeFilter:['aria-pressed','aria-selected','aria-current','class']});
 var ro=new ResizeObserver(function(){bar.classList.toggle('gl-f',bar.scrollWidth<=bar.clientWidth+2);if(cur>=0&&!raf){vise(cur);pose()}else if(cur>=0)vise(cur)});ro.observe(bar);O.forEach(function(o){ro.observe(o)});va(actif(),1)}
D.addEventListener('pointerdown',function m(){D.documentElement.classList.add('mvs');D.removeEventListener('pointerdown',m)});window.sfGlisse=glisse;[].forEach.call(D.querySelectorAll('[data-glisse]'),glisse);
})();
// Compteur de visites (visites.cjs) : sans cookie, chargé après le reste
(function(){var s=document.createElement('script');s.src='/compteur.js';s.async=true;document.head.appendChild(s)})();
