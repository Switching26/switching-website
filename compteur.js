// Compteur de visites du site : prévient le serveur quand une page est vraiment affichée.
// Ne dépose rien et ne lit rien dans l'appareil du visiteur (ni cookie, ni mémoire).
(function(){
 if(window.sfCompteur)return;window.sfCompteur=1;
 var q=new URLSearchParams(location.search),vue=0,timer=0;
 var base={p:location.pathname,r:/^https?:\/\/([^/]*\.)?switching-formation\.fr/.test(document.referrer)?'':document.referrer.slice(0,300),
  s:q.get('utm_source')||'',g:q.get('utm_campaign')||'',c:q.has('gclid')?'g':q.has('fbclid')?'fb':'',l:navigator.language||'',w:window.innerWidth,a:navigator.webdriver?1:0};
 function dire(e){var b=JSON.stringify(Object.assign({e:e},base));
  try{if(e==='fin'&&navigator.sendBeacon){navigator.sendBeacon('/api/v',new Blob([b],{type:'application/json'}));return}
   fetch('/api/v',{method:'POST',headers:{'Content-Type':'application/json'},body:b,keepalive:true}).catch(function(){})}catch(x){}}
 function debut(){if(document.visibilityState!=='visible')return;clearInterval(timer);
  if(!vue)setTimeout(function(){if(document.visibilityState==='visible')dire('la')},4000);dire(vue?'la':'vue');vue=1;timer=setInterval(function(){dire('la')},20000)}
 function pause(){clearInterval(timer);if(vue)dire('fin')}
 setTimeout(debut,1000);
 document.addEventListener('visibilitychange',function(){document.visibilityState==='visible'?setTimeout(debut,vue?0:1000):pause()});
 addEventListener('pagehide',pause);
})();
