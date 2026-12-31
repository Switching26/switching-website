// Tous les mails du site, une seule famille : ceux que Switching reçoit (demande, conversation, alerte) et l'accusé envoyé au client.
// Fonctions pures : elles fabriquent le HTML, l'envoi reste dans server.js. Validé sur aperçu par Samuel le 31/12/2026.
// Une case vide s'affiche (« Non renseigné ») chez Switching, jamais chez le client. Essai : node test-mails-demandes.cjs
/** Genre de mail → son rond (images/mails/<genre>.png, le même dessin que dans Iris) et son nom. */
const GENRES={devis:'Demande de devis',accueil:'Demande depuis l’accueil',documentation:'Demande de documentation',entreprise:'Demande d’entreprise',chatbot:'Demande par l’assistant',conversation:'Conversation avec l’assistant',mmfcpf:'Demande Mes Meilleures Formations CPF',panne:'Alerte du site',revenu:'Alerte du site',plafond:'Alerte du site'};
const SITE='https://www.switching-formation.fr';
const IMG={logo:SITE+'/images/logo-switching.png',mm:'https://mesmeilleuresformationscpf.com/assets/logo-512.png',icone:k=>`${SITE}/images/mails/${k}.png`,photo:k=>`${SITE}/images/mails/${k}.jpg`};
const h=v=>String(v==null?'':v).replace(/ ([?!:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0').replace(/(\d) h (\d\d)\b/g,'$1\u00a0h\u00a0$2').replace(/(\d) h\b/g,'$1\u00a0h').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const maj=v=>v?v.charAt(0).toUpperCase()+v.slice(1):'';
const F='font-family:Arial,Helvetica,sans-serif;';
const SW={plein:'#0a8084',doux:'#e6f4f3',titre:'#33696b',fort:'#0b4a4d',trait:'#c5e2e0'},MM={plein:'#1B4F9C',doux:'#e8effa',titre:'#3f5f93',fort:'#12356b',trait:'#c9d8f0'};
const GRIS={doux:'#f5f5f7',titre:'#6e6e73',fort:'#1d1d1f',trait:'#e3e3e8'};
const marque=d=>d&&d.source==='mmfcpf'?MM:SW;
const VIDE=/^(non (précisée?|renseignée?)|aucun message|null|-)$/i,val=v=>{const s=String(v==null?'':v).trim();return VIDE.test(s)?'':s};
function numero(d){const ind=String(d.indicatif||'+33').replace(/[^+0-9]/g,'')||'+33';let n=String(d.tel||'').replace(/\D/g,'');if(!n)return{lien:'',texte:''};if(String(d.tel).trim().startsWith('+'))return{lien:'+'+n,texte:'+'+n};if(n.startsWith('00'))return{lien:'+'+n.slice(2),texte:'+'+n.slice(2)};const court=n.replace(/^0/,'');return{lien:ind+court,texte:ind==='+33'?('0'+court).replace(/(\d{2})(?=\d)/g,'$1 '):ind+' '+court}}
const nom=d=>[d.prenom,(d.nom||'').toUpperCase()].filter(Boolean).join(' ');
const p=(s,t)=>`<p style="${F}margin:0;${s}">${t}</p>`;
const bloc=(m,t)=>`<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:${m};">${t}</table>`;
function bouton(lien,texte,plein,c=SW){return`<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td align="center" bgcolor="${plein?c.plein:'#ececf0'}" style="border-radius:28px;"><a href="${h(lien)}" style="${F}display:block;padding:17px 14px;font-size:17px;line-height:22px;font-weight:bold;color:${plein?'#ffffff':'#1d1d1f'};text-decoration:none;border-radius:28px;">${texte}</a></td></tr></table>`}
const espace=n=>`<div style="height:${n}px;line-height:${n}px;font-size:${n}px;">&nbsp;</div>`;
const panneau=(a,b,c=SW,m='22px 0 14px')=>bloc(m,`<tr><td style="background:${c.doux};border-radius:20px;padding:18px 20px;">${p(`font-size:14px;line-height:18px;color:${c.titre};`,h(a))}${p(`padding-top:4px;font-size:21px;line-height:27px;font-weight:bold;letter-spacing:-.4px;color:${c.fort};`,h(b))}</td></tr>`);
const gris=(titre,corps)=>bloc('16px 0 0',`<tr><td style="${F}background:#f5f5f7;border-radius:20px;padding:17px 20px;font-size:15px;line-height:22px;color:#1d1d1f;"><span style="color:#6e6e73;">${h(titre)}</span><br>${corps}</td></tr>`);
const texte=v=>h(v).replace(/\r?\n/g,'<br>');
function page(corps,pied,d,resume,photo){const mm=d&&d.source==='mmfcpf';
 const logo=mm?`<img src="${IMG.mm}" width="44" height="44" alt="Mes Meilleures Formations CPF" style="display:block;border:0;">`:`<img src="${IMG.logo}" width="98" alt="Switching Formation" style="display:block;border:0;width:98px;height:auto;">`;
 return`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head><body style="margin:0;padding:0;background:#f5f5f7;">${resume?`<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${h(String(resume).replace(/\s+/g,' ').slice(0,180))}</div>`:''}<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f5f5f7;"><tr><td align="center" style="padding:22px 12px 30px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;"><tr><td style="padding:0 6px 16px;">${logo}</td></tr>${photo?`<tr><td style="border-radius:26px 26px 0 0;font-size:0;line-height:0;"><img src="${photo}" width="560" alt="" style="display:block;width:100%;height:auto;border:0;border-radius:26px 26px 0 0;"></td></tr>`:''}<tr><td style="background:#ffffff;border-radius:${photo?'0 0 26px 26px':'26px'};padding:26px 24px 28px;">${corps}</td></tr><tr><td style="${F}padding:16px 6px 0;font-size:12px;line-height:18px;color:#86868b;">${pied}</td></tr></table></td></tr></table></body></html>`}
/** Tête commune des mails reçus : le rond d'Iris, le genre de demande et l'heure, puis qui. */
const tete=(k,titre,sous,quand)=>`<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding-right:12px;"><img src="${IMG.icone(k)}" width="42" height="42" alt="" style="display:block;border:0;"></td><td style="${F}font-size:15px;line-height:20px;color:#1d1d1f;font-weight:bold;">${h(GENRES[k])}${quand?`<br><span style="font-weight:normal;font-size:14px;color:#6e6e73;">${h(maj(quand))}</span>`:''}</td></tr></table>${p('padding-top:18px;font-size:30px;line-height:35px;font-weight:bold;letter-spacing:-.8px;color:#1d1d1f;word-break:break-word;',h(titre))}${sous?p('padding-top:5px;font-size:16px;line-height:22px;color:#6e6e73;',h(sous)):''}`;
/** Une case : pleine et grise si on sait, blanche et cerclée si la personne n'a rien mis. */
const RIEN='Non renseigné';
const caseH=(a,b,plus='',rien=RIEN)=>{const v=val(b);return`<td valign="top" ${plus} style="${F}border-radius:18px;padding:13px 16px 14px;${v?'background:#f5f5f7;border:1px solid #f5f5f7;':'background:#ffffff;border:1px solid #e3e3e8;'}"><span style="font-size:13px;line-height:18px;color:#6e6e73;">${h(a)}</span><br><span style="font-size:15px;line-height:20px;word-break:break-word;${v?'font-weight:bold;color:#1d1d1f;':'color:#86868b;'}">${h(v||rien)}</span></td>`};
const vide='<tr><td colspan="3" style="height:8px;line-height:8px;font-size:8px;">&nbsp;</td></tr>';
/** Rangées de cases : [a, b] côte à côte, [a] sur toute la largeur. */
const cases=(R,m='20px 0 0',rien)=>bloc(m,R.map(r=>r.length>1?`<tr>${caseH(...r[0],'width="49%"',rien)}<td width="2%" style="font-size:1px;">&nbsp;</td>${caseH(...r[1],'width="49%"',rien)}</tr>`:`<tr>${caseH(...r[0],'colspan="3"',rien)}</tr>`).join(vide));
const paires=L=>{const R=[];for(let i=0;i<L.length;i+=2)R.push(L.slice(i,i+2));return R};
/** Grand panneau : la formation, une précision, et la page du site d'où vient la demande. */
const fiche=(a,b,note,page,c,m='20px 0 14px')=>bloc(m,`<tr><td style="background:${c.doux};border-radius:22px;padding:18px 20px;">${p(`font-size:14px;line-height:18px;color:${c.titre};`,h(a))}${p(`padding-top:4px;font-size:21px;line-height:27px;font-weight:bold;letter-spacing:-.4px;color:${c.fort};`,h(b))}${note?p(`padding-top:4px;font-size:14px;line-height:20px;color:${c.titre};`,h(note)):''}${page?`<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:14px;"><tr><td style="border-top:1px solid ${c.trait};padding-top:12px;">${p(`font-size:14px;line-height:18px;color:${c.titre};`,h(page[0]))}${p(`padding-top:2px;font-size:15px;line-height:21px;font-weight:bold;color:${c.fort};`,page[2]?`<a href="${h(page[2])}" style="color:${c.fort};text-decoration:underline;">${h(page[1])}</a>`:h(page[1]))}</td></tr></table>`:''}</td></tr>`);
const deux=(a,b)=>a&&b?`<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td width="58%" valign="top">${a}</td><td width="2%" style="font-size:1px;">&nbsp;</td><td width="40%" valign="top">${b}</td></tr></table>`:a||b||'';
const titrePage=pg=>!pg?null:pg.slug==='index'?'Page d’accueil':pg.title.replace(/\s*[|]\s*Switching.*$/,'').replace(/\s+—\s+/g,', ');

/* ─── Ce que Switching reçoit ─── */
const AVEC={Intra:'Intra, leurs équipes seules',Inter:'Inter, avec d’autres entreprises',Individuel:'Individuel, une personne à la fois','À voir ensemble':'À voir avec eux'};
const genre=d=>d.source==='entreprise'?'entreprise':d.source==='chatbot'?'chatbot':d.source==='mmfcpf'?'mmfcpf':d.source==='accueil'?'accueil':d.source==='documentation'?'documentation':'devis';
function sansPage(m){return String(m||'').replace(/\n*\s*Page consultée\s*:.*$/s,'').trim()}
function bulles(M){return (M||[]).map(m=>{const c=String(m.content||'').replace(/\[(BUTTONS?|SUBMIT|INPUT)\s*:\s*[^\]]*\]/gi,'').replace(/\*\*(.+?)\*\*/g,'$1').trim();if(!c)return'';
 return m.role==='user'?`<tr><td align="right" style="padding:5px 0 5px 44px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="${F}background:#f0f0f3;border-radius:20px;padding:10px 16px;font-size:15px;line-height:21px;color:#1d1d1f;">${texte(c)}</td></tr></table></td></tr>`:`<tr><td style="${F}padding:9px 24px 9px 0;font-size:15px;line-height:22px;color:#1d1d1f;">${texte(c)}</td></tr>`}).join('')}
const echange=(M)=>`${p('padding-top:24px;font-size:17px;line-height:22px;font-weight:bold;color:#1d1d1f;','La conversation')}${bloc('6px 0 0',bulles(M))}`;
function mailRecu(d,dateFR,pg){
 const c=marque(d),k=genre(d),t=numero(d),pro=k==='entreprise',form=val(d.secteur),fin=val(d.financement);
 const titre=pro?(d.entreprise||nom(d)):(nom(d)||d.email||'Sans nom');
 const role=/^(Dirigeant|Directeur|Responsable|Manager)/.test(d.fonction||'')?d.fonction.charAt(0).toLowerCase()+d.fonction.slice(1):'';
 const sujet=encodeURIComponent('Votre demande de formation'+(pro&&d.entreprise?', '+d.entreprise:'')),msg=sansPage(d.message);
 const page_=k==='mmfcpf'?['Site','mesmeilleuresformationscpf.com','https://mesmeilleuresformationscpf.com']:pg?[k==='chatbot'?'Page consultée':'Page du site',titrePage(pg),pg.url]:null;
 const note=pro?val(d.besoin):!form?'':(k==='accueil'||k==='documentation')?'Domaine choisi dans le formulaire, formation exacte à demander.':'';
 const n=String(t.texte);
 const appel=t.lien?bouton('tel:'+t.lien,`Appeler<br><span style="font-weight:normal;font-size:15px;white-space:nowrap;">${h(n)}</span>`,true,c):'';
 const ecrire=d.email?bouton('mailto:'+d.email+'?subject='+sujet,t.lien?'Répondre<br><span style="font-weight:normal;font-size:15px;">par mail</span>':'Répondre par mail',!t.lien,c):'';
 const L=pro?[['Personnes à former',d.effectif],['Modalité',d.modalite==='Dans vos locaux'?'Dans leurs locaux':d.modalite],['Organisation',AVEC[d.organisation]||d.organisation],['Taille de l’entreprise',d.taille],['Financement',fin],['Fonction du contact',d.fonction]]
  :k==='mmfcpf'?[['Statut',d.statut],['Financement',fin],['Travaille depuis',d.anciennete],['Modalité',d.modalite]]
  :[['Statut',d.statut],['Financement',fin],['Modalité',d.modalite],['Entreprise',d.entreprise],...(k==='documentation'?[['Ville',d.ville]]:[])];
 const corps=tete(k,titre,pro?[nom(d),role].filter(Boolean).join(', '):'',dateFR)
 +(pro?panneau('À rappeler',maj(d.rappel||'dès que possible'),c,'20px 0 10px')+fiche('Formation demandée',form||'Non précisée',note,page_,GRIS,'0 0 14px'):fiche('Formation demandée',form||'Non précisée',note,page_,c))
 +deux(appel,ecrire)
 +cases([...paires(L),...(t.lien?[]:[[['Téléphone','']]]),[['E-mail',d.email]]])
 +(msg?gris(k==='chatbot'?'Résumé de l’assistant':'Son message',texte(msg)).replace('16px 0 0','8px 0 0'):cases([[['Son message','']]],'8px 0 0','Aucun message'))
 +(pro?p('padding-top:20px;font-size:14px;line-height:21px;color:#6e6e73;','À demander pendant l’appel : les dates qui les arrangent et la convention collective (elle donne l’OPCO).'):'')
 +(k==='chatbot'&&d._transcript&&d._transcript.length?echange(d._transcript):'');
 return page(corps,'Mail automatique du site, envoyé dès que la demande arrive.',d,(pro?['À rappeler '+(d.rappel||'dès que possible'),[form,d.effectif].filter(Boolean).join(', ')]:[form,fin]).concat(msg).filter(Boolean).join(' · '))}
function mailConversation(id,dateFR,pg,M){const q=(M||[]).find(m=>m.role==='user'&&!/^\s*(bonjour|bonsoir|salut|hello|coucou|allo|allô)[\s!.,]*$/i.test(m.content));
 const pp=pg?['Page consultée',titrePage(pg),pg.url]:null;
 const corps=tete('conversation','Visiteur n° '+id,'',dateFR)+fiche('Sa première question',q?String(q.content).slice(0,160):'Seulement un bonjour pour l’instant',null,pp,SW)+bouton(SITE+'/admin','Suivre la conversation',true)
 +cases([[['Nom',''],['Téléphone','']],[['E-mail','']]],'20px 0 0','Pas encore donné')+echange(M);
 return page(corps,'Mail automatique du site, envoyé au début d’une conversation.',null,q&&q.content)}
function mailAlerte(g,x){const v=x.visiteurs,vu=v>1?`${v} visiteurs sont restés sans réponse.`:v===1?'Un visiteur est resté sans réponse.':'';
 const A={panne:['L’assistant ne répond plus','Depuis',maj(x.depuis),['Les visiteurs qui lui écrivent voient ton 06 95 à la place d’une réponse. Les formulaires du site marchent toujours.',vu,'Ouvre Orbit et demande : « L’assistant du site ne répond plus, répare-le ».']],
  revenu:['L’assistant répond de nouveau','En panne depuis',maj(x.depuis),['Tu n’as rien à faire.',vu]],
  plafond:['Trop de messages aujourd’hui','Reçus en 24 heures',x.limite+' messages',['C’est le maximum prévu pour protéger ton abonnement Claude. Les messages en trop sont refusés, et les visiteurs voient ton 06 95.','Les formulaires du site marchent toujours.']]}[g];
 return page(tete(g,A[0],'')+(A[2]?panneau(A[1],A[2],{doux:'#f5f5f7',titre:'#6e6e73',fort:'#1d1d1f'}):espace(14))+A[3].filter(Boolean).map((t,i)=>p(`padding-top:${i?12:4}px;font-size:16px;line-height:24px;color:#1d1d1f;`,h(t))).join(''),'Contrôle automatique du site, toutes les heures.',null,A[3][0])}

/* ─── Ce que le client reçoit ─── */
const SUITE={part:[['e-appel','Un appel pour faire le point','Votre niveau, vos objectifs, vos disponibilités. C’est aussi le moment de nous poser toutes vos questions.'],['e-devis','Votre programme et votre devis','Vous les recevez par mail, adaptés à votre projet.']],
 pro:[['e-appel','Un appel pour faire le point','Vos équipes, vos objectifs, vos contraintes. Nous construisons la formation autour de votre métier.'],['e-devis','Votre programme et votre devis','Vous les recevez par mail, sous 24 h après l’appel.']]};
/** La photo du haut (images/mails/<nom>.jpg) : celle de la formation demandée, sinon le conseiller. */
const PHOTOS=[[/titre pro/,'titrepaie'],[/secr[ée]taire/,'secretaire'],[/compta/,'comptable'],[/silae|paie/,'paie'],[/vba|macro/,'vba'],[/power ?bi/,'powerbi'],[/powerpoint/,'powerpoint'],[/\bword\b/,'word'],[/outlook|365|teams/,'m365'],[/excel|bureautique/,'excel'],[/niveaux? 1|a1/,'anglais1'],[/niveau 2|b1/,'anglais2'],[/niveau 3|c1/,'anglais3'],[/anglais|langue/,'anglais1'],[/photoshop|illustrator|indesign|canva|graphi/,'photoshop'],[/montage|vid[ée]o|premiere/,'montage'],[/marketing|seo|r[ée]seaux|publicit/,'marketing'],[/web|wordpress|d[ée]velopp|html/,'dev'],[/\bia\b|intelligence|chatgpt|copilot/,'ia'],[/bilan/,'bilan']];
const photoDe=d=>{if(d.source==='entreprise')return'equipe';const f=String(d.secteur||'').toLowerCase();return(PHOTOS.find(x=>x[0].test(f))||[0,'conseiller'])[1]};
/** Selon le financement choisi : l'étape 3 (titre, texte) et le conseil. Rien de rempli = texte général, jamais le CPF. */
const FI=d=>{const f=String(d.financement||''),s=String(d.statut||''),pro=d.source==='entreprise',TEMPS=numero(d).lien?'Pour gagner du temps pendant l’appel':'Pour gagner du temps';
 const conv=x=>[TEMPS,`Gardez sous la main le nom de votre convention collective : il permet de trouver ${x}.`],libre=[TEMPS,'Notez vos questions et vos disponibilités : nous en parlerons ensemble.'];
 if(pro)return/entreprise|direct|propre/i.test(f)&&!/opco/i.test(f)?['Le règlement','Votre entreprise finance la formation. Nous regardons aussi avec vous si votre OPCO peut participer.',conv('votre OPCO')]:['Le dossier OPCO, avec vous','Nous vous aidons à préparer la demande de financement et les justificatifs.',conv('votre OPCO')];
 if(/cpf/i.test(f)&&!/(sans|pas de|hors) cpf/i.test(f))return['Votre demande CPF','Nous vous guidons pas à pas pour la faire sur Mon Compte Formation.',[TEMPS,'Regardez le montant de vos droits sur moncompteformation.gouv.fr. Nous verrons ensemble ce qui est pris en charge.']];
 if(/opco|afdas/i.test(f))return/intermittent/i.test(s)?['Le dossier AFDAS, avec vous','Nous vous aidons à préparer votre demande de prise en charge.',libre]:/ind[ée]pendant/i.test(s)?['Le financement, avec vous','Nous cherchons le fonds de formation qui correspond à votre activité, puis nous vous aidons à préparer la demande.',libre]:['Le dossier OPCO, avec vous','Nous vous aidons à préparer la demande de financement avec votre employeur.',conv('l’OPCO de votre employeur')];
 if(/france travail|p[ôo]le emploi/i.test(f))return['Le dossier France Travail, avec vous','Nous préparons le devis pour France Travail et nous vous guidons dans les démarches.',[TEMPS,'Gardez sous la main votre identifiant France Travail.']];
 if(/entreprise|employeur/i.test(f))return['La prise en charge par votre employeur','Nous préparons le programme et le devis à lui remettre, et nous regardons si son OPCO peut participer.',conv('l’OPCO de votre employeur')];
 if(/personnel|perso/i.test(f))return['Le règlement','Vous financez vous-même votre formation : nous voyons ensemble les modalités de paiement.',['Bon à savoir','Un paiement en plusieurs fois peut être proposé. Le conseiller vous dira ce qui est possible pour votre projet.']];
 return['Le financement, avec vous','CPF, OPCO ou France Travail : nous cherchons la solution qui vous convient et nous vous aidons dans les démarches.',libre]};
function mailClient(d,pg){const c=marque(d),pro=d.source==='entreprise',mm=d.source==='mmfcpf',form=val(d.secteur),t=numero(d),fixe=pro&&d.rappel&&d.rappel!=='dès que possible';
 const quand=fixe?'Un conseiller vous appelle au moment que vous avez choisi.':pro?'Un conseiller vous appelle dès que possible, du lundi au vendredi, pour parler de votre projet.':t.lien?'Un conseiller vous appelle sous 24 h, du lundi au vendredi, pour parler de votre projet.':'Un conseiller vous répond par mail sous 24 h, du lundi au vendredi.';
 const L=(pro?[['Formation',form],['Personnes à former',d.effectif],['Lieu',d.modalite],['Organisation',{Intra:'Vos équipes seules',Inter:'Avec d’autres entreprises',Individuel:'Une personne à la fois'}[d.organisation]||d.organisation]]:[['Situation',d.statut],['Financement',d.financement],['Lieu',d.modalite],['Votre téléphone',t.texte]]).filter(x=>val(x[1]));
 const F=FI(d),S=[...SUITE[pro?'pro':'part'].slice(0,2),['e-aide',F[0],F[1]]].map((x,i)=>i||t.lien?x:[x[0],'Un échange pour faire le point',x[2]]),a=F[2],T2='padding-top:28px;font-size:19px;line-height:24px;font-weight:bold;letter-spacing:-.3px;color:#1d1d1f;';
 const etape=x=>`<tr><td valign="top" width="54" style="padding:14px 0 0;"><img src="${IMG.icone(x[0]+(mm?'-mm':''))}" width="42" height="42" alt="" style="display:block;border:0;"></td><td style="padding:14px 0 0;">${p('font-size:16px;line-height:22px;font-weight:bold;color:#1d1d1f;',h(x[1]))}${p('padding-top:2px;font-size:15px;line-height:21px;color:#6e6e73;',h(x[2]))}</td></tr>`;
 const corps=p('font-size:29px;line-height:34px;font-weight:bold;letter-spacing:-.8px;color:#1d1d1f;','Votre demande est bien arrivée.')
 +p('padding-top:16px;font-size:16px;line-height:25px;color:#1d1d1f;',`Bonjour${d.prenom?' '+h(nom(d)):''},`)
 +p('padding-top:10px;font-size:16px;line-height:25px;color:#1d1d1f;',`${pro?'Merci d’avoir pensé à nous pour former vos équipes.':'Merci d’avoir pensé à nous pour votre formation.'} ${quand}`)
 +(fixe?panneau('Votre appel',maj(d.rappel),c,'20px 0 0'):form?fiche('Votre formation',form,'',pg&&!mm&&pg.slug!=='index'?['Pour la revoir quand vous voulez','Ouvrir la page de la formation',pg.url]:null,c,'20px 0 0'):'')
 +p(T2,'Comment ça se passe')+bloc('0',S.map(etape).join(''))
 +(L.length?p(T2,'Ce que nous avons noté')+cases(paires(L),'14px 0 0'):'')
 +gris(a[0],h(a[1])).replace('16px 0 0',L.length?'8px 0 0':'24px 0 0')
 +(mm?espace(26)+bouton('https://mesmeilleuresformationscpf.com/#formations','Voir nos formations',true,c)
  :p('padding:26px 0 14px;font-size:16px;line-height:24px;color:#1d1d1f;','Une question d’ici là ? Répondez à ce mail ou appelez-nous, du lundi au vendredi, de 9 h à 19 h 30.')+bouton('tel:+33695185057','06 95 18 50 57',true,c))
 +p('padding-top:24px;font-size:16px;line-height:25px;color:#1d1d1f;',`Bien à vous,<br><b>L’équipe ${mm?'Mes Meilleures Formations CPF':'Switching Formation'}</b>`);
 return page(corps,(mm?'Mes Meilleures Formations CPF, un service de Switching Formation<br>':'Switching Formation, 18 rue Coriolis, 75012 Paris<br>')+'Organisme certifié Qualiopi, actions de formation et bilans de compétences',d,quand,IMG.photo(photoDe(d)))}
/* ─── Objets. 🚨 Ceux des demandes sont lus par Iris, Friday et les relevés du matin : ne pas les changer seuls. ─── */
const objetRecu=d=>{if(d.source==='entreprise'){const r=d.rappel?' — rappel '+String(d.rappel).replace(', entre ',', ').replace(/ et .*$/,''):'';return`🎯 [Entreprise] Nouveau prospect — ${d.entreprise||nom(d)}${r}`}
 const tag=d.source==='mmfcpf'?'MMFCPF':d.source==='chatbot'?'Chatbot':['inscription','devis','formation'].includes(d.source)?'Devis':'Formulaire';
 return`🎯 [${tag}] Nouveau prospect — ${d.prenom||''} ${d.nom||''} — ${d.secteur||'Non précisée'}`};
const objetConversation=id=>'💬 Nouvelle conversation — Visiteur #'+id;
const OBJET_CLIENT='Votre demande est bien arrivée';
const ALERTES={panne:'il ne répond plus',revenu:'il répond de nouveau',plafond:"trop de messages aujourd'hui"};
const objetAlerte=g=>'Assistant du site : '+(ALERTES[g]||ALERTES.panne);
module.exports={mailRecu,mailConversation,mailAlerte,mailClient,objetRecu,objetConversation,objetAlerte,OBJET_CLIENT,numero,GENRES,PHOTOS,photoDe};
