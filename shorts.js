/* Section Shorts de l'accueil (13/10/2026) : lecture muette des vidéos visibles, son au choix, barre rouge. Toucher une carte ouvre le reel Instagram (lien .sh-go, 29/12/2026). */
(function(){
var rail=document.querySelector('.sh-rail');if(!rail)return;
var cards=[].slice.call(rail.querySelectorAll('.sh-card'));
function load(v){if(!v.src&&v.dataset.src)v.src=v.dataset.src}
// lecture seulement des vidéos visibles
var io=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target.querySelector('video');if(e.isIntersecting){load(v);var p=v.play();if(p)p.catch(function(){})}else v.pause()})},{root:rail,threshold:.55});
cards.forEach(function(c){io.observe(c)});
// coupe aussi quand la section sort de l'écran
new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)cards.forEach(function(c){c.querySelector('video').pause()});else cards.forEach(function(c){var r=c.getBoundingClientRect(),rr=rail.getBoundingClientRect();if(r.right>rr.left+20&&r.left<rr.right-20){var v=c.querySelector('video');load(v);var p=v.play();if(p)p.catch(function(){})}})})},{threshold:.15}).observe(rail);
function mute(c,m){var v=c.querySelector('video');v.muted=m;c.querySelector('.sh-vol').classList.toggle('on',!m);c.querySelector('.sh-vol').setAttribute('aria-label',m?'Activer le son':'Couper le son')}
cards.forEach(function(c){
 c.querySelector('.sh-vol').addEventListener('click',function(e){e.stopPropagation();var v=c.querySelector('video');var turnOn=v.muted;cards.forEach(function(o){mute(o,true)});if(turnOn){mute(c,false);load(v);v.play()}});
 c.querySelector('.sh-go').addEventListener('click',function(){cards.forEach(function(o){mute(o,true)})});
});
// barre rouge
function tick(){cards.forEach(function(c){var v=c.querySelector('video');if(v.duration)c.querySelector('.sh-prog i').style.transform='scaleX('+(v.currentTime/v.duration)+')'});
 requestAnimationFrame(tick)}
requestAnimationFrame(tick);
// flèches ordinateur
var prev=document.querySelector('.sh-prev'),next=document.querySelector('.sh-next');
function step(d){rail.scrollBy({left:d*(cards[0].offsetWidth+14)*2,behavior:'smooth'})}
prev.onclick=function(){step(-1)};next.onclick=function(){step(1)};
function navState(){prev.disabled=rail.scrollLeft<8;next.disabled=rail.scrollLeft+rail.clientWidth>rail.scrollWidth-8}
rail.addEventListener('scroll',navState,{passive:true});navState();
})();
