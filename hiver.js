/* Décor d'hiver du site (choix de Samuel, 28/12/2026). Il s'affiche seulement entre DEBUT et FIN, puis s'enlève seul.
   AUCUN retour automatique les années suivantes : on refait un aperçu avec Samuel, il choisit, puis on change les dates dans tools/hiver.py.
   Sur l'accueil il fait nuit de 17 h à 8 h, jour le reste du temps ; ailleurs, toujours nuit.
   Chargé par l'en-tête des pages à paysage (posé par tools/hiver.py) et par /nav-glass.js ailleurs (bonnet seul).
   Styles de nuit de l'accueil : fin de /accueil.css ; hauteur ajoutée aux pages formation et au catalogue : fin de /nav-glass.css.
   Pour le voir à tout moment, hors saison compris : ?hiver=jour, ?hiver=nuit ; page sans décor : ?hiver=non.
   Pour l'arrêter plus tôt : FIN à une date passée dans tools/hiver.py, puis le lancer. Tout est dessiné par le navigateur. */
(function(){
'use strict';
var DEBUT='2026-12-01',FIN='2027-01-03'; // premier et dernier jour affichés, inclus (écrits par tools/hiver.py)
function lancer(){
var RAC=document.documentElement,q=/[?&]hiver=(jour|nuit|non)/.exec(location.search),force=window.SF_HIVER||(q?q[1]:'');
var P=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).reduce(function(o,p){o[p.type]=p.value;return o},{});
var auj=P.year+'-'+P.month+'-'+P.day;
if(force==='non'||(!force&&(auj<DEBUT||auj>FIN))){RAC.classList.remove('hv-on','hv-nuit','hv-jour');return}
var h=document.getElementById('hd');if(!h||document.querySelector('.hv-css'))return;
var nuit=force?force==='nuit':RAC.classList.contains('hv-on')?RAC.classList.contains('hv-nuit'):(+P.hour>=17||+P.hour<8);
RAC.classList.add('hv-on',nuit?'hv-nuit':'hv-jour');
var calme=matchMedia('(prefers-reduced-motion: reduce)').matches,NS='http://www.w3.org/2000/svg',K=Math.min(devicePixelRatio||1,2);
var st=document.createElement('style');st.className='hv-css';st.textContent=
'.hv{pointer-events:none}.hv-a{position:absolute;display:block}'+
'.hv-hat{left:-12px;top:-17px;width:34px;height:30px;z-index:3;filter:drop-shadow(0 2px 2px rgba(15,23,42,.18))}'+
'.hv-cap{transform-origin:50% 100%;animation:hv-pose 5s cubic-bezier(.2,.7,.2,1) both;filter:drop-shadow(0 2px 2px rgba(30,50,90,.16))}'+
'@keyframes hv-pose{0%{opacity:0;transform:scaleY(.05)}25%{opacity:1}100%{transform:none}}'+
'@keyframes hv-in{from{opacity:0}}.hv-sc,.hv-ciel,.hv-fl{animation:hv-in 1.1s ease-out both}.hv-eco .hv-au,.hv-eco .hv-lu{animation:none!important}.hv-eco .hv-au{mix-blend-mode:normal;opacity:.3!important}.hv-eco .hv-l{will-change:auto}'+
'.hv-sc{left:0;right:0;bottom:0;overflow:hidden;z-index:0}.hv-l{left:-3%;width:106%;bottom:0;will-change:transform}.hv-l canvas{position:absolute;left:0;bottom:0;width:100%;height:100%}'+
'.hv-fl{left:0;top:0;width:100%;height:100%;z-index:0}'+
'.hv-ciel{left:0;top:0;width:100%;height:100%;overflow:hidden;z-index:0}'+
'.hv-au{position:absolute;left:-15%;width:130%;height:300px;border-radius:50%;filter:blur(46px);opacity:.5;mix-blend-mode:screen;animation:hv-au 19s ease-in-out infinite alternate}'+
'@keyframes hv-au{0%{transform:translate3d(-4%,0,0) rotate(-7deg) scaleY(.8)}100%{transform:translate3d(5%,26px,0) rotate(-2deg) scaleY(1.2)}}'+
'.hv-lune{position:absolute;border-radius:50%;background:radial-gradient(circle at 38% 36%,#fff 0,#F4F1E4 45%,#DAD9DE 100%);box-shadow:0 0 34px 8px rgba(226,232,255,.45),0 0 120px 40px rgba(148,163,255,.28)}'+
'.hv-fu{animation:hv-fu 7s ease-out infinite;opacity:0}.hv-fu:nth-of-type(2){animation-delay:2.3s}.hv-fu:nth-of-type(3){animation-delay:4.6s}'+
'@keyframes hv-fu{0%{opacity:0;transform:translate(0,0) scale(.5)}20%{opacity:.6}100%{opacity:0;transform:translate(16px,-46px) scale(2)}}'+
'.hv-lu{animation:hv-lu 4.5s ease-in-out infinite}@keyframes hv-lu{0%,100%{opacity:1}45%{opacity:.86}60%{opacity:.97}}'+
'.hv-br{transform-origin:78px 66px;animation:hv-br 3.4s ease-in-out infinite}@keyframes hv-br{0%,62%,100%{transform:none}70%,86%{transform:rotate(-16deg)}78%{transform:rotate(4deg)}}'+
'@media(max-width:768px){.hv-hat{left:-10px;top:-14px;width:29px;height:25px}.hv-au{height:220px;filter:blur(34px)}}'+
'@media(prefers-reduced-motion:reduce){.hv *,.hv{animation:none!important}.hv-fu{opacity:.35}}';
document.head.appendChild(st);

function alea(g){return function(){g=(g*16807)%2147483647;return g/2147483647}}
function div(c,p,av){var d=document.createElement('div');d.className='hv hv-a '+c;d.setAttribute('aria-hidden','true');if(p)av?p.insertBefore(d,p.firstChild):p.appendChild(d);return d}
function svg(c,vb,inner){var s=document.createElementNS(NS,'svg');s.setAttribute('class','hv hv-a '+c);s.setAttribute('aria-hidden','true');s.setAttribute('viewBox',vb);s.innerHTML=inner;return s}
function toile(w,hh,p){var c=document.createElement('canvas');c.width=Math.round(w*K);c.height=Math.round(hh*K);p.appendChild(c);var x=c.getContext('2d');x.scale(K,K);return x}
function deg(c,y0,y1,a){var g=c.createLinearGradient(0,y0,0,y1);a.forEach(function(s,i){g.addColorStop(s[1]===undefined?i/(a.length-1):s[1],s[0])});return g}

/* ---------- paysage ---------- */
var TON={
 jour:{m0:['#DCE5F3','#F4F7FC'],m0o:'rgba(150,172,212,.30)',m1:['#CBD8EC','#EDF2FA'],m1o:'rgba(122,148,196,.28)',
  c1:['#E4ECF7','#F3F7FC'],s1:'#AFC1DC',c2:['#EDF3FB','#F8FAFE'],s2:{v:'#6F8CB4',b:'#8CA5C8',n:'#FFFFFF',o:'#DDE8F6',t:'#6B7E9C'},
  c3:['#F7FAFF','#FFFFFF'],s3:{v:'#2F5068',b:'#4B7086',n:'#FFFFFF',o:'#D3E1F2',t:'#5B4A44'},br:'rgba(250,251,252,',cr:'#C9D8EE'},
 nuit:{m0:['#34427F','#4C5CA3'],m0o:'rgba(13,20,52,.30)',m1:['#27336B','#3D4C92'],m1o:'rgba(8,13,38,.34)',
  c1:['#36458A','#4D5EAA'],s1:'#1E2A5E',c2:['#5B6DB4','#7F90D0'],s2:{v:'#142049',b:'#22316A',n:'#A9B8EA',o:'#6F81C4',t:'#0E1636'},
  c3:['#C3CFF2','#FFFFFF'],s3:{v:'#0B1433',b:'#1A2856',n:'#DCE5FC',o:'#8698D6',t:'#0A1028'},br:'rgba(92,110,184,',cr:'#8FA1DA'}};

function sapin(c,x,y,H,p,r){
 var n=H>120?8:H>55?6:4,w=H*(.27+r()*.05),i,j;
 c.fillStyle=p.t;c.fillRect(x-H*.017,y-H*.09,H*.034,H*.085);
 for(i=0;i<n;i++){var t=i/n,yb=y-H*(.06+.9*t),yt=Math.max(y-H,yb-H*(2.05/n)),wi=w*Math.pow(1-t,.86)*(1+(r()-.5)*.16),m=H>120?7:5,he=yb-yt;
  var bord=function(k,creux){var q=[];for(j=0;j<=m;j++){var u=1-2*j/m;q.push([x+wi*k*u,yb-he*creux*(1-Math.abs(u)*.75)+(r()-.35)*he*.10])}return q};
  var forme=function(q,arr){c.beginPath();c.moveTo(x,yt);c.quadraticCurveTo(x+wi*.26,yt+he*.62,q[0][0],q[0][1]);
   for(j=1;j<q.length;j++){var a=q[j-1],b=q[j];c.quadraticCurveTo((a[0]+b[0])/2+wi*.03,Math.min(a[1],b[1])-he*arr,b[0],b[1])}
   c.quadraticCurveTo(x-wi*.26,yt+he*.62,x,yt);c.closePath()};
  forme(bord(1,.02),.13);c.fillStyle=deg(c,yt,yb,[[p.b],[p.v]]);c.fill();
  forme(bord(.97,.40),.10);c.fillStyle=deg(c,yt,yb,[[p.n],[p.o]]);c.fill();
  c.save();c.clip();c.fillStyle=p.o;c.globalAlpha=.55;c.beginPath();c.moveTo(x+wi*.05,yt);c.lineTo(x+wi*1.1,yb);c.lineTo(x+wi*.16,yb);c.closePath();c.fill();c.restore()}}

function monts(c,W,H,base,haut,nb,col,om,r){
 var pts=[],i,pas=W/nb,cr=[];
 for(i=-1;i<=nb+1;i++){var x=i*pas+(r()-.5)*pas*.5,y=base-haut*(.55+r()*.45);cr.push([x,y]);pts.push([x,y,1]);pts.push([x+pas*(.42+r()*.16),base-haut*(.12+r()*.24),0])}
 var L=[];for(i=0;i<pts.length-1;i++){var a=pts[i],b=pts[i+1],s=7;for(var k=0;k<s;k++){var t=k/s;L.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+(k?(r()-.5)*haut*.075:0),k?0:a[2]])}}
 c.beginPath();c.moveTo(-50,H);L.forEach(function(p){c.lineTo(p[0],p[1])});c.lineTo(W+50,H);c.closePath();c.fillStyle=deg(c,base-haut,base+haut*.35,[[col[0]],[col[1]]]);c.fill();
 c.fillStyle=om;for(i=0;i<L.length;i++)if(L[i][2]){c.beginPath();c.moveTo(L[i][0],L[i][1]);for(var q=1;q<7&&L[i+q];q++)c.lineTo(L[i+q][0],L[i+q][1]);
  var ex=L[Math.min(i+6,L.length-1)],x0=L[i][0];c.lineTo(ex[0]-pas*.04,ex[1]+haut*.34);
  c.lineTo(x0+pas*.22,L[i][1]+haut*.52);c.lineTo(x0+pas*.13,L[i][1]+haut*.40);c.lineTo(x0+pas*.12,L[i][1]+haut*.26);c.lineTo(x0+pas*.03,L[i][1]+haut*.16);c.closePath();c.fill()}}

function colline(c,W,H,f,col,b){c.beginPath();c.moveTo(0,H);for(var x=0;x<=W+8;x+=8)c.lineTo(x,f(x));c.lineTo(W+8,H);c.closePath();c.fillStyle=deg(c,b,H,[[col[0]],[col[1]]]);c.fill()}
function brume(c,W,y0,y1,rgb,a){c.fillStyle=deg(c,y0,y1,[[rgb+'0)'],[rgb+a+')']]);c.fillRect(0,y0,W,y1-y0)}

var CHALET='<defs><linearGradient id="hv-b" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8A5A3C"/><stop offset="1" stop-color="#5E3A27"/></linearGradient><radialGradient id="hv-g"><stop stop-color="#FFC465" stop-opacity=".75"/><stop offset="1" stop-color="#FFC465" stop-opacity="0"/></radialGradient></defs>'+
'<g transform="translate(118 26)"><circle class="hv-fu" r="7" fill="FUMEE"/><circle class="hv-fu" r="7" fill="FUMEE"/><circle class="hv-fu" r="7" fill="FUMEE"/></g>LUEUR'+
'<path d="M110 30h17v34h-17z" fill="#6B4636"/><path d="M106 30c0-6 4-8 12-8s13 2 13 8c0 3-3 4-6 3-3 3-6 1-8 1-4 2-11 1-11-4z" fill="NEIGE"/>'+
'<path d="M26 78h112v52H26z" fill="url(#hv-b)"/><path d="M26 88h112M26 98h112M26 108h112M26 118h112" stroke="#4A2C1D" stroke-width="1.4" opacity=".55"/><path d="M82 32L28 80h108z" fill="#7A4D34"/><path d="M47 64h70M37 73h90M58 54h48" stroke="#4A2C1D" stroke-width="1.4" opacity=".5"/>'+
'<g class="hv-lu"><rect x="38" y="90" width="26" height="22" rx="2" fill="VITRE"/><rect x="100" y="90" width="26" height="22" rx="2" fill="VITRE"/><circle cx="82" cy="61" r="8" fill="VITRE"/></g><path d="M51 90v22M38 101h26M113 90v22M100 101h26M82 53v16M74 61h16" stroke="#4A2C1D" stroke-width="2"/><path d="M36 113h30M98 113h30" stroke="NEIGE" stroke-width="4" stroke-linecap="round"/>'+
'<path d="M73 130V100a9 9 0 0118 0v30z" fill="#4A2C1D"/><circle cx="87" cy="116" r="1.5" fill="#FFC465"/>'+
'<path d="M82 14c3 0 5 2 8 5l58 53c4 4 4 9 0 11s-7-1-10-3c-2 5-6 4-8 0-3-3-5 1-8-2-3-4-6-6-9-9L82 45 51 70c-3 3-5 7-9 9-3 2-5-2-8 1-2 5-6 5-8 0-3 3-7 5-10 3s-4-7 0-11l58-53c3-3 5-5 8-5z" fill="NEIGE"/><path d="M82 45l31 25c3 3 6 5 9 9 3 3 5-1 8 2 2 4 6 5 8 0 3 2 6 5 10 3 2-1 3-3 2-6-6 1-10-2-16-7L82 33 30 71c-6 5-10 8-16 7-1 3 0 5 2 6 3 2 7 0 10-3 2 5 6 5 8 0 3-3 5 1 8-1 4-2 6-6 9-9z" fill="OMBRE" opacity=".75"/>'+
'<defs><linearGradient id="hv-sol" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="NEIGE"/><stop offset="1" stop-color="NEIGE" stop-opacity="0"/></linearGradient></defs><path d="M-14 146c10-10 22-18 42-19 16-1 26 3 40 1 22-3 46-5 66 1 18 4 32 10 44 17z" fill="url(#hv-sol)"/>';
var BONHOMME='<defs><radialGradient id="hv-s" cx=".36" cy=".3" r=".85"><stop stop-color="#fff"/><stop offset=".6" stop-color="CLAIR"/><stop offset="1" stop-color="OMBRE"/></radialGradient></defs><ellipse cx="52" cy="139" rx="42" ry="5" fill="OMBRE" opacity=".55"/>'+
'<path d="M26 78C16 72 10 66 6 56M12 66l-8 1" stroke="#6B4636" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="52" cy="108" r="32" fill="url(#hv-s)"/>'+
'<g class="hv-br"><path d="M78 66c9-4 14-10 17-20" stroke="#6B4636" stroke-width="3" stroke-linecap="round" fill="none"/><g transform="rotate(18 96 42)"><rect x="80" y="36" width="32" height="10" rx="5" fill="#FFF8E6" stroke="#E7D9B4"/><rect x="93" y="35" width="6" height="12" rx="1.5" fill="#E5484D"/></g></g>'+
'<circle cx="52" cy="72" r="23" fill="url(#hv-s)"/><circle cx="52" cy="42" r="18" fill="url(#hv-s)"/><path d="M35 53c10 7 24 7 34 0 3 3 2 7-1 9-10 6-22 6-32 0-3-2-4-6-1-9z" fill="#10ABAF"/><path d="M61 61l9 21-9 3-7-21z" fill="#0C8E92"/><path d="M61 85l9-3M59 80l9-3" stroke="#fff" stroke-width="1.6" opacity=".7"/>'+
'<circle cx="45" cy="39" r="2.3" fill="#1E293B"/><circle cx="58" cy="39" r="2.3" fill="#1E293B"/><path d="M51 43l15 3.4-15 3z" fill="#F97316"/><path d="M43 49c2 2 4 3 6 3" stroke="#1E293B" stroke-width="1.6" stroke-linecap="round" fill="none"/><circle cx="52" cy="78" r="2" fill="#1E293B"/><circle cx="52" cy="99" r="2.2" fill="#1E293B"/><circle cx="52" cy="110" r="2.2" fill="#1E293B"/>'+
'<path d="M37 23c8-4 22-4 30 0v8c-8-4-22-4-30 0z" fill="#1E293B"/><path d="M52 8l32 11-32 11-32-11z" fill="#0F172A"/><path d="M52 8l32 11-6 2-26-9-26 9-6-2z" fill="#fff" opacity=".9"/><path d="M52 19l25 5v10" stroke="#F59E0B" stroke-width="1.8" fill="none"/><path d="M74 33h6l1 9h-8z" fill="#F59E0B"/>';
function habille(s,o){for(var k in o)s=s.split(k).join(o[k]);return s}

function suite(e){for(var n=e.nextElementSibling;n;n=n.parentElement){var b=getComputedStyle(n).backgroundColor;if(b&&!/, 0\)$|transparent/.test(b))return b}return '#fff'}
function paysage(hote,mode,H,avecBon){
 var T=Object.assign({},TON[mode]),N=mode==='nuit',su=suite(hote),sc=div('hv-sc',hote,true),vieux=0,cal=[];T.c3=[T.c3[0],/hero-card/.test(hote.className)?'#EAF0FD':su];
 function trace(){
  var W0=hote.clientWidth;if(!W0||W0===vieux)return;vieux=W0;sc.innerHTML='';cal=[];
  var h1=typeof H==='function'?H(W0):H,W=Math.round(W0*1.06),tel=W0<700,e=tel?.62:W0<1100?.76:1,r=alea(29);sc.style.height=h1+'px';
  function couche(v){var d=document.createElement('div');d.className='hv-a hv-l';d.style.height=h1+'px';sc.appendChild(d);cal.push([d,v]);return d}
  var sol=h1,g=function(a,b,c,d){return function(x){var u=x/W;return a+b*Math.sin(u*c+d)+b*.42*Math.sin(u*c*2.3+d*1.7)}};
  // 1. montagnes
  var d1=couche(.16),c=toile(W,h1,d1);monts(c,W,h1,sol-128*e,Math.min(h1*.62,250*e),tel?3:6,T.m0,T.m0o,r);brume(c,W,h1*.25,h1*.8,T.br,N?.38:.62);
  monts(c,W,h1,sol-104*e,Math.min(h1*.44,170*e),tel?4:9,T.m1,T.m1o,r);brume(c,W,h1*.42,h1*.86,T.br,N?.42:.70);
  // 2. forêt lointaine
  var d2=couche(.10),f1=g(sol-122*e,13*e,6.2,.6);c=toile(W,h1,d2);var x,q;
  c.fillStyle=T.s1;for(x=-6;x<W+10;x+=5+r()*7*e){q=(16+r()*30)*e*(1+.5*Math.sin(x/W*9+1));var y=f1(x)+4;c.globalAlpha=.5+r()*.4;c.beginPath();c.moveTo(x,y-q);c.lineTo(x+q*.17,y-q*.45);c.lineTo(x+q*.11,y-q*.45);c.lineTo(x+q*.25,y);c.lineTo(x-q*.25,y);c.lineTo(x-q*.11,y-q*.45);c.lineTo(x-q*.17,y-q*.45);c.closePath();c.fill()}c.globalAlpha=1;
  colline(c,W,h1,f1,T.c1,sol-135*e);brume(c,W,sol-175*e,sol-60*e,T.br,N?.30:.45);
  // 3. forêt proche et chalet
  var d3=couche(.05),f2=g(sol-78*e,11*e,4.6,2.4);c=toile(W,h1,d3);var A=[],cx=W*(tel?.70:.735),i;
  for(i=0;i<(tel?26:58);i++){x=r()*W;if(Math.abs(x-cx)<(tel?52:118)&&r()<.93)continue;if(!tel&&x>W*.36&&x<W*.6&&r()<.45)continue;A.push([x,f2(x)-6*e+r()*16*e,(58+r()*74)*e])}
  A.sort(function(a,b){return a[1]-b[1]});A.forEach(function(a){sapin(c,a[0],a[1]+6,a[2],T.s2,r)});brume(c,W,sol-150*e,sol-56*e,T.br,N?.10:.26);
  colline(c,W,h1,f2,T.c2,sol-92*e);
  var cw=tel?112:196*e,ch=svg('','0 0 164 140',habille(CHALET,{FUMEE:N?'#C7D2F5':'#C4D0E2',NEIGE:N?'#DDE6FC':'#FFFFFF',OMBRE:N?'#8C9EDA':'#C9D9EE',VITRE:N?'#FFD27A':'#FFE3A6',LUEUR:N?'<ellipse class="hv-lu" cx="82" cy="108" rx="112" ry="52" fill="url(#hv-g)"/>':''}));
  ch.style.cssText='overflow:visible;width:'+cw+'px;height:'+cw*140/164+'px;left:'+(cx-cw/2)/W*100+'%;bottom:'+(h1-f2(cx)-12*e)+'px';d3.appendChild(ch);
  // 4. premier plan
  var d4=couche(0),f3=function(x){var u=x/W;return sol-44*e+17*e*Math.sin(u*5.1+3.6)+6*e*Math.sin(u*13+1)};c=toile(W,h1,d4);
  colline(c,W,h1,f3,T.c3,sol-58*e);c.strokeStyle=T.cr;c.globalAlpha=.5;c.lineWidth=1.2;c.beginPath();for(x=0;x<=W;x+=8)x?c.lineTo(x,f3(x)):c.moveTo(x,f3(x));c.stroke();c.globalAlpha=1;
  (tel?[[.02,150],[.115,96],[.985,168],[.90,104]]:[[.012,300],[.062,212],[.108,140],[.992,322],[.944,226],[.899,150],[.862,96]]).forEach(function(a){var X=a[0]*W,Y=f3(X)+8,Z=a[1]*(tel?.86:e);sapin(c,X,Y,Z,T.s3,r);c.fillStyle=deg(c,sol-58*e,h1,[[T.c3[0]],[T.c3[1]]]);c.beginPath();c.moveTo(X-Z*.24,Y+Z*.05);c.quadraticCurveTo(X-Z*.08,Y-Z*.055,X,Y-Z*.05);c.quadraticCurveTo(X+Z*.08,Y-Z*.055,X+Z*.24,Y+Z*.05);c.lineTo(X+Z*.24,h1);c.lineTo(X-Z*.24,h1);c.closePath();c.fill()});
  if(avecBon){var bx=W*(tel?.33:.545),bw=tel?62:92*e,b=svg('','0 0 120 146',habille(BONHOMME,{CLAIR:N?'#EDF2FF':'#F6F9FF',OMBRE:N?'#93A5DF':'#C2D3EB'}));
   b.style.cssText='overflow:visible;width:'+bw+'px;height:'+bw*146/120+'px;left:'+(bx-bw/2)/W*100+'%;bottom:'+(h1-f3(bx)-11*e)+'px';d4.appendChild(b)}
  bouge()}
 var px=0,at=0;function bouge(){at=0;var r=hote.getBoundingClientRect(),s=Math.max(-420,Math.min(420,r.bottom-innerHeight));cal.forEach(function(l){l[0].style.transform='translate3d('+(px*l[1]*60).toFixed(1)+'px,'+(-s*l[1]*.55).toFixed(1)+'px,0)'})}
 function dem(){if(!at&&!calme)at=requestAnimationFrame(bouge)}
 trace();if('ResizeObserver' in window)new ResizeObserver(trace).observe(hote);
 if(!calme){addEventListener('scroll',dem,{passive:true});hote.addEventListener('pointermove',function(e){if(e.pointerType==='mouse'){px=.5-e.clientX/innerWidth;dem()}})}}

function ciel(hote,lune){
 var d=div('hv-ciel',hote,true),W=hote.clientWidth,H=hote.clientHeight,c=toile(W,H,d),r=alea(5),n=Math.round(W*H/5200);c.canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%';
 for(var i=0;i<n;i++){var y=Math.pow(r(),1.5)*H*.8;c.globalAlpha=(.25+r()*.75)*(1-y/H);c.fillStyle=r()>.8?'#FFE9C4':'#E4EBFF';c.beginPath();c.arc(r()*W,y,.45+r()*r()*1.5,0,6.3);c.fill()}
 [['#10ABAF','7%','.42'],['#6366F1','17%','.55'],['#34D399','3%','.22']].forEach(function(a,k){var s=document.createElement('div');s.className='hv-au';s.style.cssText='top:'+a[1]+';opacity:'+a[2]+';background:linear-gradient(90deg,transparent 4%,'+a[0]+' 34%,transparent 58%,'+a[0]+' 82%,transparent);animation-duration:'+(17+k*6)+'s;animation-delay:-'+k*7+'s';d.appendChild(s)});
 if(lune){var m=document.createElement('div'),t=W<700;m.className='hv-lune';m.style.cssText=t?'width:34px;height:34px;right:13px;top:'+(parseFloat(getComputedStyle(hote).paddingTop)-1)+'px':'width:62px;height:62px;right:8.5%;top:138px';d.appendChild(m)}}

/* ---------- flocons : trois profondeurs, poussés par la souris et le défilement ---------- */
function flocons(hote,N,dens){
 if(calme)return;var cv=document.createElement('canvas'),x2=cv.getContext('2d'),W,H,F=[],r=alea(7),vu=true,id=0,av=0,vent=0,sy=scrollY,nb=0,lent=0;cv.className='hv hv-a hv-fl';cv.setAttribute('aria-hidden','true');
 var sc=hote.querySelector('.hv-sc');sc?hote.insertBefore(cv,sc.nextSibling):hote.insertBefore(cv,hote.firstChild);
 var C=N?'255,255,255':'150,178,220',bille=document.createElement('canvas');bille.width=bille.height=64;var b=bille.getContext('2d'),gr=b.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba('+C+',.85)');gr.addColorStop(.35,'rgba('+C+',.55)');gr.addColorStop(1,'rgba('+C+',0)');b.fillStyle=gr;b.fillRect(0,0,64,64);
 function taille(){W=cv.clientWidth;H=cv.clientHeight;cv.width=W*K;cv.height=H*K;x2.setTransform(K,0,0,K,0,0);var n=Math.round(Math.max(46,Math.min(170,W*H/8200))*(dens||1));if(RAC.classList.contains('hv-eco'))n=Math.round(n*.55);F.length=Math.min(F.length,n);
  while(F.length<n){var z=r(),t=z<.62?0:z<.93?1:2;F.push({x:r()*W,y:r()*H,t:t,r:t===0?.8+r()*1.3:t===1?2+r()*2.2:8+r()*13,v:t===0?14+r()*12:t===1?28+r()*20:46+r()*26,p:r()*6.3,a:r()*6.3,o:t===0?.55+r()*.4:t===1?.6+r()*.4:.16+r()*.2,c:t===1&&r()>.55})}}
 function image(t){id=0;if(!vu||document.hidden)return;var dt=Math.min(.05,(t-av)/1000);if(t-av<400){nb++;if(t-av>30)lent++}av=t;
  if(nb>=90){if(lent>45){if(F.length>24)F.length=Math.round(F.length*.55);RAC.classList.add('hv-eco')}nb=lent=0}vent*=.965;x2.clearRect(0,0,W,H);
  for(var i=0;i<F.length;i++){var f=F[i],k=f.t===0?.35:f.t===1?.8:1.5;f.y+=f.v*dt;f.x+=(Math.sin(t/2100+f.p)*9*k+vent*k)*dt;if(f.y>H+24){f.y=-24;f.x=Math.random()*W}if(f.x>W+24)f.x=-24;if(f.x<-24)f.x=W+24;
   x2.globalAlpha=f.o;
   if(f.c){var R=f.r*1.75;x2.strokeStyle='rgb('+(N?'235,241,255':'128,160,212')+')';x2.lineWidth=1;x2.lineCap='round';x2.beginPath();for(var q=0;q<6;q++){var an=f.a+t/7000+q*Math.PI/3,co=Math.cos(an),si=Math.sin(an);x2.moveTo(f.x,f.y);x2.lineTo(f.x+co*R,f.y+si*R);for(var s=-1;s<2;s+=2){var a2=an+s*.8;x2.moveTo(f.x+co*R*.55,f.y+si*R*.55);x2.lineTo(f.x+co*R*.55+Math.cos(a2)*R*.38,f.y+si*R*.55+Math.sin(a2)*R*.38)}}x2.stroke()}
   else x2.drawImage(bille,f.x-f.r*1.5,f.y-f.r*1.5,f.r*3,f.r*3)}
  id=requestAnimationFrame(image)}
 function va(){if(!id&&vu&&!document.hidden){av=performance.now();id=requestAnimationFrame(image)}}
 taille();if('ResizeObserver' in window)new ResizeObserver(taille).observe(cv);if('IntersectionObserver' in window)new IntersectionObserver(function(e){vu=e[0].isIntersecting;va()}).observe(cv);
 document.addEventListener('visibilitychange',va);var lx=null;hote.addEventListener('pointermove',function(e){if(lx!==null)vent=Math.max(-150,Math.min(150,vent+(e.clientX-lx)*.9));lx=e.clientX},{passive:true});
 addEventListener('scroll',function(){vent=Math.max(-120,Math.min(120,vent+(scrollY-sy)*.12));sy=scrollY},{passive:true});va()}

/* ---------- neige qui se pose sur les éléments ---------- */
function pose(el,ep,rayon,seed,delai){
 if(!el)return;var p=el.parentElement;if(getComputedStyle(p).position==='static')p.style.position='relative';
 var s=svg('hv-cap','0 0 10 10','');s.style.animationDelay=(delai||0)+'s';p.appendChild(s);
 function f(){var w=el.offsetWidth;if(!w)return;var r=alea(seed),a=rayon*.55,L=w-2*a,x=0,y,haut='M0 '+ep,bas=[],n=Math.max(3,Math.round(L/(ep*4.2))),i,H=ep*2.1;
  for(i=0;i<n;i++){var x1=L*(i+1)/n,cy=i===0||i===n-1?.34:.02+r()*.2;haut+=' C'+(x+(x1-x)*.28).toFixed(1)+' '+(ep*cy).toFixed(1)+' '+(x+(x1-x)*.72).toFixed(1)+' '+(ep*(cy+.03)).toFixed(1)+' '+x1.toFixed(1)+' '+(i===n-1?ep:ep*(.26+r()*.16)).toFixed(1);x=x1}
  x=L;while(x>0){var x0=Math.max(0,x-ep*(1.1+r()*2.4)),cr=ep*(1.12+r()*r()*.95);haut+=' C'+(x-(x-x0)*.18).toFixed(1)+' '+cr.toFixed(1)+' '+(x0+(x-x0)*.18).toFixed(1)+' '+cr.toFixed(1)+' '+x0.toFixed(1)+' '+ep;x=x0}
  s.setAttribute('viewBox','0 0 '+L+' '+H);s.style.cssText+=';left:'+(el.offsetLeft+a)+'px;top:'+(el.offsetTop-ep*.86)+'px;width:'+L+'px;height:'+H+'px;z-index:2;overflow:visible';
  s.innerHTML='<defs><linearGradient id="hv-p'+seed+'" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="#fff"/><stop offset="1" stop-color="#CFDFF4"/></linearGradient></defs><path d="'+haut+'Z" fill="url(#hv-p'+seed+')"/>'}
 f();if('ResizeObserver' in window)new ResizeObserver(f).observe(el)}

/* ---------- mise en place ---------- */
var logo=h.querySelector('.logo');if(logo){logo.style.position='relative';logo.appendChild(svg('hv-hat','0 0 64 54','<path d="M9 40C10 22 20 8 38 7c9 0 15 4 17 11-6-3-10-2-12 2 3 5 5 11 5 17z" fill="#D92D3A"/><path d="M38 7c-9 4-15 14-17 31l-12 2C10 22 20 8 38 7z" fill="#B81F2D" opacity=".45"/><rect x="4" y="36" width="50" height="12" rx="6" transform="rotate(-4 29 42)" fill="#fff" stroke="#DCE5F1"/><circle cx="56" cy="20" r="6.5" fill="#fff" stroke="#DCE5F1"/>'))}
var hx=document.querySelector('.hx'),sh=document.querySelector('.st-hero');
if(hx){var tel=innerWidth<=768;
 // la nuit, le ciel remonte sous la barre du haut : hauteur exacte, même si la barre change
 var tb=document.querySelector('.topbar'),cale=function(){hx.style.marginTop=hx.style.paddingTop='';var s=getComputedStyle(hx),m=parseFloat(s.marginTop),d=Math.round(hx.getBoundingClientRect().top-tb.getBoundingClientRect().bottom);if(d){hx.style.marginTop=m-d+'px';hx.style.paddingTop=parseFloat(s.paddingTop)+d+'px'}};
 if(nuit&&tb){cale();addEventListener('resize',cale)}
 [].forEach.call(hx.children,function(e){if(getComputedStyle(e).position==='static')e.style.position='relative';e.style.zIndex=1});
 paysage(hx,nuit?'nuit':'jour',function(W){return W<700?Math.min(470,hx.clientHeight*.5):Math.min(520,hx.clientHeight*.62)},true);flocons(hx,nuit);if(nuit)ciel(hx,true);
 pose(hx.querySelector('.hx-vid'),tel?11:15,20,11,.2);if(nuit)pose(hx.querySelector('.hx-search'),tel?8:9,18,23,1);pose(hx.querySelector('.hx-btn-p'),tel?8:9,14,31,1.6)}
if(sh){[].forEach.call(sh.children,function(e){if(!/st-aur/.test(e.className))e.style.zIndex=1});
 paysage(sh,'nuit',function(W){return W<700?250:380},true);flocons(sh,true,.8);ciel(sh,false);
 pose(sh.querySelector('.av-win'),10,14,17,.3)}
var fh=document.querySelector('.hero-card.hero-v3');if(fh&&fh.offsetWidth){var fi=fh.querySelector('.hero-inner');if(fi)fi.style.zIndex=1
 paysage(fh,'nuit',function(){return 340},true);flocons(fh,true,.8);ciel(fh,false)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',lancer);else lancer();
})();
