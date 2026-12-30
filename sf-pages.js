/* Financement (pages qui suivent le doigt, « Je suis… »), Le centre (plateforme en quatre moments), résumé du devis en direct. */
(function(){
var D=document,q=function(s,r){return [].slice.call((r||D).querySelectorAll(s))},calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
var borne=function(v,a,b){return v<a?a:v>b?b:v};
function presse(B,k){B.forEach(function(b,i){var v=String(i===k);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v)})}
/* « Je suis… » : la réponse arrive du côté du choix */
q('[data-tabs]').forEach(function(d){var b=q('.tbs button',d),p=q('.pa',d),cur=0;b.forEach(function(x,i){x.onclick=function(){if(i===cur)return;d.style.setProperty('--dx',(i>cur?34:-34)+'px');cur=i;b.forEach(function(y,j){y.classList.toggle('on',i===j)});presse(b,i);p.forEach(function(y,j){y.classList.toggle('on',i===j)})}})});
/* exemple CPF, OPCO, France Travail : pages côte à côte, au doigt ou par la pastille */
q('[data-pages]').forEach(function(d){var b=q('.tb button',d),r=q('.pgr',d)[0],but=-1,fin=0,raf=0;
 function lis(){raf=0;var k=borne(Math.round(r.scrollLeft/r.clientWidth),0,b.length-1);if(but>=0){if(k!==but||Math.abs(r.scrollLeft-but*r.clientWidth)>2)return;but=-1}presse(b,k)}
 r.addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(lis);clearTimeout(fin);fin=setTimeout(function(){but=-1;lis()},140)},{passive:true});
 ['touchstart','wheel'].forEach(function(e){r.addEventListener(e,function(){but=-1},{passive:true})});
 b.forEach(function(x,i){x.addEventListener('click',function(){but=i;presse(b,i);r.scrollTo({left:i*r.clientWidth,behavior:calme?'auto':'smooth'})})});
 new ResizeObserver(function(){var k=b.findIndex(function(x){return x.getAttribute('aria-pressed')==='true'});r.scrollTo({left:k*r.clientWidth,behavior:'instant'})}).observe(r)});
/* cartes de financement qui se posent l'une sur l'autre : jamais plus hautes que l'écran */
var pc=q('.pcs>.pc');if(pc.length){
 if(innerWidth>=1000&&!calme&&pc[0].getBoundingClientRect().top>innerHeight){pc.forEach(function(x){x.style.opacity=0});new IntersectionObserver(function(l,o){if(!l[0].isIntersecting)return;o.disconnect();pc.forEach(function(x,i){x.style.opacity='';x.animate([{opacity:0,transform:'translateY(70px) scale(.96)',offset:0}],{duration:1000,delay:i*120,easing:'cubic-bezier(.2,.75,.2,1)',fill:'backwards'})})},{rootMargin:'0px 0px -12% 0px'}).observe(pc[0].parentNode)}
 var ro=new ResizeObserver(function(l){l.forEach(function(x){x.target.style.setProperty('--h',x.target.offsetHeight+'px')})});pc.forEach(function(x,i){ro.observe(x);var a=pc[i-1];if(a)new IntersectionObserver(function(l){a.classList.toggle('dessous',l[0].isIntersecting)},{rootMargin:'0px 0px '+(260-innerHeight)+'px 0px'}).observe(x)})}
/* la plateforme : la section reste à l'écran, le défilement passe d'un moment au suivant */
q('[data-pf]').forEach(function(h){var e=q('.pfe',h)[0],t=q('.pft',h)[0],P=q('.pfp',h),B=q('.pfn button',h),C=q('.pfc',h),N=P.length;
 h.classList.add('js');
 /* le titre reste au-dessus de l'écran quand la hauteur le permet ; le bloc collant a sa hauteur réelle, centrée */
 var S=h.firstElementChild,T=h.parentNode.querySelector('.tt'),W=T&&T.parentNode;
 function hauteur(){h.style.setProperty('--ph',S.offsetHeight+'px')}
 function titre(){if(!T)return;var ici=T.parentNode===S,g=parseFloat(getComputedStyle(S).rowGap)||0,seul=S.offsetHeight-(ici?T.offsetHeight+g:0);h.style.setProperty('--ph',seul+T.offsetHeight+g+'px');var ok=innerHeight>640&&parseFloat(getComputedStyle(S).top)>=88;if(ok!==ici){ok?S.insertBefore(T,S.firstChild):W.appendChild(T);h.classList.toggle('ti',ok)}hauteur()}
 titre();new ResizeObserver(hauteur).observe(S);addEventListener('resize',titre);if(D.fonts)D.fonts.ready.then(titre);
 new ResizeObserver(function(){e.style.setProperty('--z',e.clientWidth/(innerWidth>=1000?800:400))}).observe(e);
 var haut=0,long=1,vu=false,raf=0,x=0,but=-1,cur=0,arret=0,bouge=false,pour=0,avant=0;
 function mesure(){haut=h.getBoundingClientRect().top+scrollY;long=h.offsetHeight-h.firstElementChild.offsetHeight;var c=parseFloat(getComputedStyle(h.firstElementChild).top)||0;haut-=c;lance()}
 function place(){return borne((scrollY-haut)/long,0,1)*(N-1)}
 /* chaque moment tient, puis la page glisse */
 function palier(s){var i=Math.floor(s),f=borne((s-i-.3)/.4,0,1);return i+f*f*(3-2*f)}
 function dit(k){if(k===cur)return;cur=k;C.forEach(function(c,i){c.classList.toggle('on',i===k)})}
 function image(n){raf=0;if(!vu)return;var dt=Math.min(120,Math.max(4,n-avant));avant=n;if(dt>=120)dt=16;var s=place(),c=but>=0?but:bouge?palier(s):Math.round(s),d=c-x;x=calme||Math.abs(d)<.0008?c:x+d*(1-Math.exp(-dt/90));
  t.style.transform='translate3d('+(-x*100).toFixed(3)+'%,0,0)';var k=Math.round(x);dit(k);presse(B,but>=0?but:k);
  P.forEach(function(p,i){p.firstElementChild.parentNode.classList.toggle('on',Math.abs(x-i)<.96)});
  if(but>=0&&Math.abs(s-but)<.02&&x===but)but=-1;if(x!==c)raf=requestAnimationFrame(image)}
 function lance(){if(vu&&!raf)raf=requestAnimationFrame(image)}
 addEventListener('scroll',function(){if(!vu)return;bouge=true;clearTimeout(arret);arret=setTimeout(function(){bouge=false;if(Date.now()>pour)but=-1;lance()},130);lance()},{passive:true});
 ['touchstart','wheel'].forEach(function(n){addEventListener(n,function(v){if(!B[0].parentNode.contains(v.target))but=-1},{passive:true})});
 B.forEach(function(b,i){b.addEventListener('click',function(){but=i;pour=Date.now()+900;scrollTo({top:haut+long*i/(N-1),behavior:calme?'auto':'smooth'});lance()})});
 new IntersectionObserver(function(l){vu=l[0].isIntersecting;if(vu)mesure();else P.forEach(function(p){p.classList.remove('on')})},{rootMargin:'0px'}).observe(h.firstElementChild);
 new ResizeObserver(mesure).observe(D.body);addEventListener('resize',mesure)});
D.addEventListener('choix',function(e){q('[data-r]').forEach(function(r){var k=r.dataset.r,o=e.target.querySelector('.sp[data-k="'+k+'"] .oo.on'),s=e.target.querySelector('select[data-k="'+k+'"]'),v=o?o.textContent.trim():s?s.value:'';if(v){r.textContent=v;r.classList.add('y')}})});
})();
