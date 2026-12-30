/* Pages formation et bilan. Sans ce script tout reste lisible : film en image, détails ouverts, listes nettes. */
(function(){var D=document,H=D.documentElement,q=function(s,r){return [].slice.call((r||D).querySelectorAll(s))},calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
H.classList.add('jsf');
/* ---- film « en une minute » : la vraie image dès l'ouverture, elle s'efface quand la vidéo joue vraiment.
   Démarre sans le son, bouton Son qui relance depuis le début, pause hors de l'écran.
   Page à formules : les boutons .vf-tab changent de film (data-src, data-poster). ---- */
var MUTE='<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/>',ON='<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>';
q('.vf-vid').forEach(function(w){var v=w.querySelector('video'),b=w.querySelector('.vf-snd'),im=w.querySelector('.vfi'),vu=false;if(!v||!b)return;
function load(){if(!v.getAttribute('src')&&v.dataset.src){v.src=v.dataset.src+'#t=1.2'}}
function play(){load();var p=v.play();if(p)p.catch(function(){})}
function paint(){var on=!v.muted;b.querySelector('svg').innerHTML=on?ON:MUTE;b.querySelector('span').textContent=on?'Couper le son':'Son';b.setAttribute('aria-label',on?'Couper le son de la vidéo':'Activer le son de la vidéo')}
/* l'image est celle du film à 2,6 s : la vidéo démarre dessous et l'image s'efface pile à ce moment, sans vide ni saut */
v.addEventListener('timeupdate',function(){if(!v.paused&&v.readyState>2&&(v.currentTime>=2.45||!v.muted))w.classList.add('joue')});
b.addEventListener('click',function(){if(v.muted){v.muted=false;load();v.currentTime=0;play()}else{v.muted=true}paint()});
v.addEventListener('click',function(){if(v.muted){b.click()}else if(v.paused){play()}else{v.pause()}});
var sec=w.closest('.vf-sec'),tabs=sec?q('.vf-tab',sec):[];
tabs.forEach(function(t){t.addEventListener('click',function(){if(t.getAttribute('aria-pressed')==='true')return;
tabs.forEach(function(x){x.setAttribute('aria-pressed',x===t?'true':'false')});
v.pause();if(im)im.src=t.dataset.poster;w.classList.remove('joue');v.dataset.src=t.dataset.src;if(t.dataset.label)v.setAttribute('aria-label',t.dataset.label);
v.removeAttribute('src');if(!calm||!v.muted)play()});});
if(tabs.length)sec.addEventListener('pointerover',function(){tabs.forEach(function(t){new Image().src=t.dataset.poster})},{once:true});
if('IntersectionObserver' in window)new IntersectionObserver(function(e){vu=e[0].isIntersecting;if(vu){if(!calm||!v.muted)play()}else{v.pause()}},{threshold:.35}).observe(w);else if(!calm)play();
D.addEventListener('visibilitychange',function(){if(D.hidden)v.pause();else if(vu&&(!calm||!v.muted))play()})});
/* ---- tuiles : le plus montre le détail, dans la même carte ---- */
q('[data-dt]').forEach(function(c){var b=c.querySelector('.pb');if(!b)return;c.addEventListener('click',function(e){if(e.target.closest('a')||getComputedStyle(b).display==='none')return;var o=c.classList.toggle('ou');b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Réduire':'En savoir plus')})});
/* ---- programme : la barre avance avec les cartes, et un toucher sur la barre amène la carte ---- */
q('.fri').forEach(function(f){var r=D.getElementById(f.dataset.r),B=q('button',f),K=[].slice.call(r.children),cur=-1,t=0,vu=calm,na=D.querySelector('.na[data-r="'+f.dataset.r+'"]');
if(na&&window.ResizeObserver)new ResizeObserver(function(){na.style.display=r.scrollWidth<=r.clientWidth+8?'none':''}).observe(r);
function pose(){t=0;if(!vu)return;var x=r.scrollLeft,m=r.scrollWidth-r.clientWidth,p=K.length>1&&m>4?K[1].offsetLeft-K[0].offsetLeft:1,i=m<=4?K.length-1:x>=m-6?K.length-1:Math.min(K.length-1,Math.round(x/p));if(i===cur)return;cur=i;B.forEach(function(b,k){b.classList.toggle('fait',k<=i);b.classList.toggle('la',k===i)})}
r.addEventListener('scroll',function(){if(!t)t=setTimeout(pose,60)},{passive:true});
B.forEach(function(b,i){b.addEventListener('click',function(){r.scrollTo({left:K[i].offsetLeft-K[0].offsetLeft,behavior:calm?'auto':'smooth'})})});
if(!vu&&window.IntersectionObserver)new IntersectionObserver(function(e,o){if(e[0].isIntersecting){o.disconnect();vu=true;pose()}},{threshold:.4}).observe(r);else{vu=true;pose()}});
/* ---- compétences : chaque ligne s'allume quand elle monte dans l'écran ---- */
if(!calm&&window.IntersectionObserver)q('.lum').forEach(function(u){u.classList.add('pret');var io=new IntersectionObserver(function(L){L.forEach(function(x){if(x.isIntersecting||x.boundingClientRect.top<0){x.target.classList.add('vu');io.unobserve(x.target)}})},{rootMargin:'99999px 0px -34% 0px',threshold:.6});q('li',u).forEach(function(l){io.observe(l)})});
/* ---- deux formules : la pastille passe de l'une à l'autre ---- */
q('.fot').forEach(function(t){var B=q('button',t),F=t.parentNode.querySelector('.fos'),A=[].slice.call(F.children);B.forEach(function(b,i){b.addEventListener('click',function(){var a=A.findIndex(function(x){return x.classList.contains('on')});if(a===i)return;B.forEach(function(x,k){x.setAttribute('aria-pressed',k===i)});F.classList.add('bg');F.style.setProperty('--sx',i>a?'44px':'-44px');A.forEach(function(x,k){x.classList.toggle('on',k===i)})})})});
/* ---- questions : les quatre premières, puis toutes ---- */
q('.qf[data-plus]').forEach(function(f){var b=D.createElement('button'),n=f.querySelectorAll('details').length;b.type='button';b.className='vq';b.textContent='Voir les '+n+' questions';b.onclick=function(){f.classList.add('tt1');b.remove()};f.after(b)});
/* rangée qui déborde : fondu du côté où il reste des choix */
q('.cap .ctb').forEach(function(n){function bord(){var m=n.scrollWidth-n.clientWidth,x=n.scrollLeft;n.classList.toggle('og',m>3&&x>3);n.classList.toggle('od',m>3&&x<m-3)}n.addEventListener('scroll',bord,{passive:true});if(window.ResizeObserver)new ResizeObserver(bord).observe(n);else bord()});
/* ---- rangée du haut : elle suit la lecture, dans les deux sens ---- */
var nv=q('.fzr nav')[0];if(nv&&window.IntersectionObserver){var A=q('a',nv),S=A.map(function(a){return D.getElementById(a.hash.slice(1))}),vise=-1,at=0,tenu=0;
function met(i){A.forEach(function(a,k){a.classList.toggle('on',k===i)})}
A.forEach(function(a,i){a.addEventListener('click',function(e){e.preventDefault();met(i);tenu=Date.now()+900;S[i].scrollIntoView({behavior:calm?'auto':'smooth'});history.replaceState(null,'',a.hash)})});
/* une partie est « passée » dès que son haut franchit la ligne de lecture (39 % de l'écran) : la dernière passée est la bonne, même après un saut tout en haut ou tout en bas */
var pas=S.map(function(){return false}),io=new IntersectionObserver(function(L){L.forEach(function(x){pas[S.indexOf(x.target)]=x.isIntersecting});vise=Math.max(0,pas.lastIndexOf(true));clearTimeout(at);at=setTimeout(function(){met(vise)},Math.max(70,tenu-Date.now()))},{rootMargin:'99999px 0px -61% 0px'});S.forEach(function(s){io.observe(s)})}
})();
