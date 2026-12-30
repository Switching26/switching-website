(function() {
  'use strict';
  if (window.sfAssistant) return;

  /* ═══ Assistant Switching Formation (refait le 30/12/2026, dans le style du site) ═══
     Chargé au premier toucher de la pastille « Une question ? » (#sfqc) par sf.js.
     - Sur téléphone (et Fold fermé, téléphone couché) : une feuille qui monte du bas, comme la fenêtre de devis.
       Sur grand écran : une fenêtre qui sort de la pastille. La place vient de l'écran VISIBLE (clavier compris).
     - Les champs restent des <textarea> : avec un <input>, Chrome Android affiche sa barre clé / carte / position.
     - Seuls transform, opacity et clip-path sont animés ; aucun flou. */

  /* ─── Constants ─── */
  var MAX_MESSAGES = 20;
  var STORAGE_KEY = 'sf-chat-messages';
  var STORAGE_COUNT_KEY = 'sf-chat-count';
  var PHONE = '06 95 18 50 57';
  var PHONE_HREF = 'tel:+33695185057';
  var WELCOME_TEXT = 'Bonjour ! Je suis l\'Assistant Switching Formation. Comment puis-je vous aider ?';
  var WELCOME_BUTTONS = ['Je cherche une formation', 'Question sur le financement', 'Demander un devis'];
  var WELCOME_ICONS = ['search', 'euro', 'doc'];
  var LIMIT_TEXT = 'Pour continuer, appelez-nous au ' + PHONE + '.';
  // Panne, plafond atteint, réseau coupé ou réponse trop longue : le visiteur garde toujours un moyen de nous joindre
  var PANNE_TEXT = 'Je n’arrive pas à vous répondre pour le moment. Vous pouvez nous appeler au ' + PHONE + ', du lundi au vendredi, de 9\u00a0h à 19\u00a0h\u00a030, ou réessayer dans un instant.';

  var VISITOR_STORAGE_KEY = 'sf-visitor-id';
  var CONV_STORAGE_KEY = 'sf-chat-conv-id';
  var visitorId = '';
  var conversationId = null;

  // Generate or retrieve visitor ID (persists across sessions via localStorage)
  try {
    visitorId = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!visitorId) {
      visitorId = 'v_' + Math.random().toString(36).substring(2, 10);
      localStorage.setItem(VISITOR_STORAGE_KEY, visitorId);
    }
  } catch(e) {
    visitorId = 'v_' + Math.random().toString(36).substring(2, 10);
  }

  // Retrieve conversation ID from session (resets on new tab/browser close)
  try {
    var storedConvId = sessionStorage.getItem(CONV_STORAGE_KEY);
    if (storedConvId) conversationId = parseInt(storedConvId, 10);
  } catch(e) {}

  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COURBE = 'cubic-bezier(.32,.72,0,1)';
  var H = document.documentElement;
  var pastille = document.getElementById('sfqc');
  function auDoigt() { return !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); }

  var style = document.createElement('style');
  style.textContent = `/* Feuille sur téléphone, fenêtre sur grand écran : la place est calculée par place(), jamais par une largeur fixe. */
.sf-chat-bubble{display:none!important}
.ia-o .qc{opacity:0!important;visibility:hidden!important;transition:none!important}
.sf-chat-backdrop{position:fixed;inset:0;z-index:9996;background:rgba(29,29,31,.42);opacity:0;visibility:hidden;touch-action:none;transition:opacity .3s,visibility 0s .3s}
.sf-chat-backdrop.ouvert{opacity:1;visibility:visible;transition:opacity .4s}
.sf-chat-panel{position:fixed;z-index:9997;left:0;top:0;visibility:hidden;outline:0;color:var(--ink);font:400 16px/1.5 Inter,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:-.011em;text-align:left;-webkit-tap-highlight-color:transparent}
.sf-chat-panel *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.sf-chat-panel.ouvert{visibility:visible}
.ia-corps{position:absolute;inset:0;overflow:hidden;overflow:clip;background:#fff;border-radius:32px;container-type:size}
.ia-ombre{position:absolute;inset:0;border-radius:32px;box-shadow:0 0 0 .5px rgba(0,0,0,.08),0 30px 80px -24px rgba(0,0,0,.36);opacity:0;transition:opacity .18s}
.ouvert .ia-ombre{opacity:1;transition:opacity .3s .22s}
.part .ia-ombre{opacity:0;transition:opacity .1s}
.ia-barre{display:none;position:absolute;left:50%;top:-15px;width:40px;height:5px;margin-left:-20px;border-radius:3px;background:#fff}
.feuille{transform:translateY(calc(100% + 30px));transition:transform .34s cubic-bezier(.4,0,.7,1),visibility 0s .34s}
.feuille.ouvert{transform:none;transition:transform .5s var(--ap)}
.feuille.tenu{transition:none}
.feuille .ia-corps{border-radius:32px 32px 0 0}.feuille .ia-ombre{display:none}.feuille:not(.clavier) .ia-barre{display:block}

/* La bulle : le même dessin que sur la pastille du site, deux calques qui tournent */
.sfc-orb{--s:112px;position:relative;display:block;width:var(--s);height:var(--s);flex:none;border-radius:50%}
.sfc-orb-in{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:#b9a7f3}
.sfc-orb-in i{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 70% 75%,#7fe0d8,transparent 55%),radial-gradient(circle at 25% 70%,#8fb4ff,transparent 60%);animation:sfc-tour 11s linear infinite}
.sfc-orb-in i+i{background:radial-gradient(circle at 74% 26%,rgba(127,224,216,.75),transparent 46%);animation-duration:17s;animation-direction:reverse}
.sfc-orb::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 32% 28%,#fff 0 8%,transparent 34%)}
.sfc-busy .sfc-orb-in{animation:sfc-tour 1.25s linear infinite}.sfc-busy{animation:sfc-bat 1.25s ease-in-out infinite}
.sfc-vol{position:fixed!important;z-index:9999;pointer-events:none;transform-origin:0 0}
@keyframes sfc-tour{to{transform:rotate(360deg)}}
@keyframes sfc-bat{0%,100%{transform:scale(1)}50%{transform:scale(.84)}}

/* Haut : deux éléments qui flottent, aucune barre */
.sf-chat-header{position:absolute;z-index:3;left:14px;right:14px;top:14px;display:flex;align-items:center;pointer-events:none}
.sf-chat-header::before{content:"";position:absolute;left:-14px;right:-14px;top:-14px;height:78px;background:linear-gradient(rgba(255,255,255,.96) 22%,rgba(255,255,255,0));opacity:0;transition:opacity .25s}.sf-chat-header.sfc-sc::before{opacity:1}
.sf-chat-header-pill,.sf-chat-header-close{position:relative;pointer-events:auto;height:46px;border-radius:23px;background:#fff;box-shadow:var(--omb)}
.sf-chat-header-pill{display:flex;align-items:center;gap:10px;padding:0 18px 0 8px;font-weight:600;font-size:16px;letter-spacing:-.02em;white-space:nowrap;transition:opacity .25s,transform .45s var(--ap)}
.sf-chat-header-pill .sfc-orb{--s:30px}
.sfc-welcome .sf-chat-header-pill{opacity:0;transform:translateX(-8px);pointer-events:none}
.sf-chat-header-close{width:46px;margin-left:auto;display:grid;place-items:center;transition:transform .35s var(--ap)}
.sf-chat-header-close svg{width:18px;height:18px;stroke:var(--ink);stroke-width:2;fill:none;stroke-linecap:round}
.sf-chat-header-close:active{transform:scale(1.05)}

.sf-chat-messages{position:absolute;inset:0;overflow-y:auto;overscroll-behavior:contain;padding:80px 20px calc(var(--bas,76px) + 22px);display:flex;flex-direction:column;gap:14px;scrollbar-width:none}
.sf-chat-messages::-webkit-scrollbar{display:none}
.sf-chat-messages>*{width:100%;max-width:620px;margin-left:auto;margin-right:auto;flex:none}

/* Accueil */
.sfc-welcome .sf-chat-messages{padding-top:66px}
.sfc-hero{flex:1 0 auto!important;display:flex;flex-direction:column}
.sfc-hero-top{flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 4px 26px}
.sfc-hero .sfc-orb{--s:clamp(64px,17cqh,132px);margin:0 0 clamp(16px,3.4cqh,28px) -4px}
.sfc-h1{font-weight:600;font-size:34px;line-height:1.08;letter-spacing:-.045em;text-wrap:balance}
.sfc-h1 span{display:block;color:var(--gr)}.sfc-h1 b{font-weight:inherit;white-space:nowrap}
.sfc-lead{margin-top:14px;max-width:24em;font-size:17px;line-height:1.42;color:var(--gr);text-wrap:pretty}
.sfc-sug{display:grid;gap:8px}
.sfc-s{display:flex;align-items:center;gap:14px;width:100%;min-height:60px;padding:10px 18px;border-radius:20px;background:var(--chf);font-weight:500;font-size:17px;line-height:1.2;letter-spacing:-.018em;transition:background .3s,transform .35s var(--ap)}
.sfc-s svg{width:22px;height:22px;flex:none;stroke:var(--ink);stroke-width:1.6;fill:none;stroke-linecap:round;stroke-linejoin:round}
.sfc-s span{flex:1}.sfc-s .sfc-s-ar{width:17px;height:17px;stroke:#8e8e93;stroke-width:2;transition:transform .35s var(--ap)}
.sfc-s:active{transform:scale(1.015);background:#eaeaee}

/* Messages */
.sf-chat-msg-bot{overflow-wrap:break-word;font-size:17px;line-height:1.5}
.sf-chat-msg-bot strong{font-weight:600}
.sf-chat-msg-bot a{color:var(--ac);font-weight:500;white-space:nowrap}
.sf-chat-msg-bot .sfc-tw{opacity:0;animation:sfc-mot .32s ease-out forwards}
@keyframes sfc-mot{to{opacity:1}}
.sf-chat-msg-user{display:flex;justify-content:flex-end;transform-origin:100% 100%}
.sf-chat-msg-user>span{max-width:84%;padding:11px 17px;border-radius:23px;background:var(--chf);font-size:17px;line-height:1.4;overflow-wrap:break-word;white-space:pre-wrap}
.sf-chat-msg-user.neuf{animation:sfc-part .42s var(--ap) both}
@keyframes sfc-part{from{opacity:0;transform:translateY(26px)}}
@keyframes sfc-vient{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.sf-chat-error{animation:sfc-vient .35s var(--ap) both}
.sf-chat-buttons{display:flex;flex-wrap:wrap;gap:8px}
.sf-chat-btn{min-height:46px;padding:10px 19px;border-radius:23px;background:color-mix(in srgb,var(--ac) 11%,#fff);color:#07585b;font-weight:500;font-size:16px;line-height:1.25;opacity:0;animation:sfc-vient .42s var(--ap) forwards;transition:background .3s}
.sf-chat-btn:active{background:color-mix(in srgb,var(--ac) 20%,#fff)}
.sf-chat-typing{display:flex;align-items:center;min-height:34px;padding-left:2px;animation:sfc-vient .35s var(--ap) both}
.sf-chat-typing .sfc-orb{--s:28px}
.sf-chat-inline-input{padding:18px;border-radius:26px;background:var(--pn);opacity:0;animation:sfc-vient .45s var(--ap) forwards}
.sf-chat-inline-label{display:block;margin:0 0 10px 4px;font-weight:500;font-size:16px;line-height:1.3}
.sf-chat-inline-row{position:relative;display:flex}
.sf-chat-inline-field{display:block;flex:1;min-width:0;width:100%;height:54px;padding:15px 58px 15px 18px;border:0;outline:0;border-radius:27px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.05);font:400 17px/24px Inter,sans-serif;letter-spacing:-.011em;color:var(--ink);resize:none;overflow:hidden;white-space:nowrap;transition:box-shadow .35s}
.sf-chat-inline-field:focus{box-shadow:var(--omb)}
.sf-chat-inline-submit{position:absolute;right:7px;top:7px}
.sf-chat-success{display:flex;align-items:center;gap:14px;padding:18px 20px;border-radius:26px;background:var(--pn);font-weight:500;font-size:17px;line-height:1.3;animation:sfc-vient .45s var(--ap) both}
.sf-chat-success svg{width:34px;height:34px;flex:none}
.sf-chat-success circle{fill:var(--ac)}
.sf-chat-success path{fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:20;stroke-dashoffset:20;animation:sfc-trait .4s .35s cubic-bezier(.5,0,.2,1) forwards}
@keyframes sfc-trait{to{stroke-dashoffset:0}}

/* Saisie : une capsule blanche qui flotte. Aucun contour de couleur, seule l'ombre change. */
.sf-chat-input-area{position:absolute;z-index:3;left:0;right:0;bottom:0;padding:0 12px 12px;pointer-events:none}
.feuille:not(.clavier) .sf-chat-input-area{padding-bottom:max(12px,env(safe-area-inset-bottom))}
.sf-chat-input-area{transition:opacity .2s,transform .35s var(--ap),visibility 0s}.champ .sf-chat-input-area{opacity:0;visibility:hidden;transform:translateY(20px);transition:opacity .15s,transform .3s var(--ap),visibility 0s .15s}.champ .sf-chat-messages{padding-bottom:20px}
.sfc-box{position:relative;display:flex;align-items:flex-end;max-width:644px;margin:0 auto;min-height:56px;padding:7px 7px 7px 21px;border-radius:28px;background:#fff;box-shadow:0 0 0 .5px rgba(0,0,0,.1),0 2px 5px rgba(0,0,0,.04),0 10px 24px -14px rgba(0,0,0,.22);pointer-events:auto;cursor:text;transition:box-shadow .35s}
.sfc-box:focus-within{box-shadow:0 0 0 .5px rgba(0,0,0,.12),0 3px 8px rgba(0,0,0,.06),0 18px 38px -14px rgba(0,0,0,.34)}
.sf-chat-input{display:block;flex:1;min-width:0;height:42px;max-height:138px;padding:9px 10px 9px 0;border:0;outline:0;resize:none;background:none;font:400 17px/24px Inter,sans-serif;letter-spacing:-.011em;color:var(--ink);overflow-y:auto;scrollbar-width:none}
.sf-chat-input::placeholder,.sf-chat-inline-field::placeholder{color:#6e6e73;opacity:1}
.sf-chat-send,.sf-chat-inline-submit{width:42px;height:42px;flex:none;border-radius:50%;display:grid;place-items:center;background:#e8e8ed;transition:background .3s,transform .4s var(--ap)}
.sf-chat-inline-submit{width:40px;height:40px}
.sf-chat-send svg,.sf-chat-inline-submit svg{width:20px;height:20px;stroke:#8e8e93;stroke-width:2.2;fill:none;stroke-linecap:round;stroke-linejoin:round;transition:stroke .3s}
.sf-chat-send.sf-chat-send-active,.sf-chat-inline-submit:not(:disabled){background:var(--ac)}
.sf-chat-send.sf-chat-send-active svg,.sf-chat-inline-submit:not(:disabled) svg{stroke:#fff}
.sf-chat-send.sf-chat-send-active:active,.sf-chat-inline-submit:not(:disabled):active{transform:scale(1.06)}
.sf-chat-inline-submit:disabled{cursor:default}
@media(hover:hover){.sfc-s:hover{background:#eaeaee}.sfc-s:hover .sfc-s-ar{transform:translateX(3px)}.sf-chat-btn:hover{background:color-mix(in srgb,var(--ac) 18%,#fff)}.sf-chat-header-close:hover{transform:scale(1.05)}}

/* La fenêtre rapetisse (clavier, écran bas) : l'accueil se resserre au lieu de disparaître */
@container (max-width:400px){.sfc-h1{font-size:30px}.sfc-s,.sfc-lead{font-size:16px}}
@container (max-height:640px){.sfc-lead{display:none}.sfc-hero-top{padding-bottom:20px}.sfc-s{min-height:54px}}
@container (max-height:560px){.sfc-hero .sfc-orb{--s:52px;margin-bottom:12px}.sfc-h1{font-size:28px}.sfc-hero-top{padding-bottom:14px}.sfc-welcome .sf-chat-messages{padding-top:30px}.sfc-s{min-height:50px}}
@container (max-height:500px){.sfc-hero .sfc-orb{display:none}.sfc-h1{font-size:26px}.sfc-welcome .sf-chat-messages{padding-top:22px}.sfc-hero-top{padding:0 52px 14px 4px}.sfc-s{min-height:48px;padding:8px 16px;font-size:16px}}
@container (min-width:600px) and (max-height:500px){.sf-chat-messages{padding-left:max(20px,calc(50cqw - 430px));padding-right:max(20px,calc(50cqw - 430px))}.sf-chat-messages>*{max-width:none}.sf-chat-msg-bot{max-width:660px!important;margin-left:0!important}.sfc-hero{flex-direction:row;align-items:center;gap:28px;max-width:860px!important}.sfc-box{max-width:860px}.sfc-hero-top{flex:0 1 38%;padding:0 0 0 4px}.sfc-sug{flex:1;padding-right:56px}.sfc-hero .sfc-orb{display:block;--s:64px;margin-bottom:14px}}
@container (max-width:599px) and (max-height:350px){.sfc-welcome .sf-chat-messages{padding-top:16px;padding-bottom:calc(var(--bas,76px) + 8px)}.sfc-h1{font-size:21px}.sfc-hero-top{padding-bottom:9px}.sfc-sug{gap:6px}.sfc-s{min-height:42px;border-radius:16px}}
@container (max-height:120px){.sf-chat-input-area.sf-chat-input-area{padding:0 74px 5px 12px}.sf-chat-header.sf-chat-header{top:auto;bottom:10px}}
@container (max-height:270px){.sf-chat-header-pill{display:none}.sfc-hero .sfc-orb{display:none!important}.sf-chat-messages{padding-top:16px!important}.sfc-s{min-height:42px}}
@container (min-width:600px) and (max-height:270px){.sfc-hero-top{display:none}.sfc-hero{align-items:flex-start}.sfc-sug{grid-auto-flow:column;grid-auto-columns:auto;justify-content:start}.sfc-s{padding:8px 16px;font-size:15px;gap:9px;border-radius:21px}.sfc-s .sfc-s-ar{display:none}.sfc-s svg{width:18px;height:18px}}

@media(prefers-reduced-motion:reduce){.sf-chat-panel,.sf-chat-panel *,.sf-chat-backdrop{animation-duration:.01s!important;animation-delay:0s!important;transition-duration:.01s!important;transition-delay:0s!important}.sfc-orb-in i,.sfc-orb-in,.sfc-busy{animation:none!important}}`;
  document.head.appendChild(style);

  /* ─── State ─── */
  var isOpen = false;
  var isSending = false;
  var messages = [];
  var userCount = 0;

  // Restore session
  try {
    var stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) messages = JSON.parse(stored);
    var cnt = sessionStorage.getItem(STORAGE_COUNT_KEY);
    if (cnt) userCount = parseInt(cnt, 10) || 0;
  } catch(e) {}
  if (!Array.isArray(messages)) messages = [];
  /* ─── Structure ─── */

  var ORBE = '<span class="sfc-orb-in"><i></i><i></i></span>';
  var ICONS = {
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
    euro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 6.6A7 7 0 1 0 17.5 17.4"/><path d="M4.5 10.2h9M4.5 13.8h9"/></svg>',
    doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
    arrow: '<svg class="sfc-s-ar" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5.500 6.500 6.500L9 18.500"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.500 11.500 12 5l6.500 6.500"/></svg>'
  };

  var backdrop = document.createElement('div');
  backdrop.className = 'sf-chat-backdrop';

  var panel = document.createElement('div');
  panel.className = 'sf-chat-panel';
  panel.tabIndex = -1;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Assistant Switching Formation');
  panel.innerHTML = '<span class="ia-ombre"></span><span class="ia-barre"></span><div class="ia-corps">\
<div class="sf-chat-messages" aria-live="polite"></div>\
<div class="sf-chat-header">\
  <div class="sf-chat-header-pill"><span class="sfc-orb">' + ORBE + '</span>Assistant</div>\
  <button type="button" class="sf-chat-header-close" aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>\
</div>\
<div class="sf-chat-input-area">\
  <div class="sfc-box">\
    <textarea class="sf-chat-input" name="sf-chat-message" rows="1" placeholder="Votre message" aria-label="Votre message" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" data-1p-ignore="true" data-lpignore="true"></textarea>\
    <button type="button" class="sf-chat-send" aria-label="Envoyer">' + ICONS.up + '</button>\
  </div>\
</div></div>';

  document.body.appendChild(backdrop);
  document.body.appendChild(panel);

  var corps = panel.querySelector('.ia-corps');
  var messagesEl = panel.querySelector('.sf-chat-messages');
  var inputEl = panel.querySelector('.sf-chat-input');
  var inputBox = panel.querySelector('.sfc-box');
  var inputArea = panel.querySelector('.sf-chat-input-area');
  var sendBtn = panel.querySelector('.sf-chat-send');
  var closeBtn = panel.querySelector('.sf-chat-header-close');
  var headerEl = panel.querySelector('.sf-chat-header');
  var headerOrb = headerEl.querySelector('.sfc-orb');

  // The chatbot never needs passwords, cards or address suggestions. Keep this
  // policy on both the main composer and fields injected later in the dialogue.
  function disableChatAutofill(field) {
    if (!field || !field.matches || !field.matches('input,textarea,[contenteditable="true"]')) return;
    field.setAttribute('autocomplete', 'off');
    field.setAttribute('data-1p-ignore', 'true');
    field.setAttribute('data-lpignore', 'true');
  }
  function disableChatAutofillIn(root) {
    if (!root) return;
    disableChatAutofill(root);
    if (root.querySelectorAll) root.querySelectorAll('input,textarea,[contenteditable="true"]').forEach(disableChatAutofill);
  }
  disableChatAutofillIn(panel);
  new MutationObserver(function(records) {
    records.forEach(function(record) {
      record.addedNodes.forEach(function(node) { disableChatAutofillIn(node); });
    });
  }).observe(panel, { childList: true, subtree: true });
  /* ─── Place à l'écran ─── */

  var vv = window.visualViewport;
  var feuille = false, largeurVue = 0, hauteurPleine = 0, dernierBas = 0;

  // Clavier d'Android : par défaut Chrome 159 donne une hauteur visible fausse (barre de gestes, barre d'adresse
  // ou barre du bas comptées de travers) et fait glisser l'écran sous la fenêtre. Assistant ouvert, on lui demande
  // donc de réduire lui-même la page au-dessus du clavier : la mesure devient juste, dans toutes ses variantes.
  var android = /Android/.test(navigator.userAgent), vue = document.querySelector('meta[name="viewport"]'), vueAvant = vue && vue.content;
  var pageY = null, hautAvant = 0, vu = '', garde = 0;
  function reduitPage() {
    var c = vueAvant + (isOpen ? ',interactive-widget=resizes-content' : '');
    if (android && vue && vue.content !== c) vue.content = c;
  }
  panel.addEventListener('pointerdown', reduitPage);

  function ecrit() { var a = document.activeElement; return panel.contains(a) && /TEXTAREA/.test(a.tagName); }
  function mesures() { return vv ? [vv.height, vv.offsetTop, window.innerHeight, H.clientWidth].join() : ''; }
  // Au premier champ touché : retenir la place de la page, que Chrome déplace pour montrer le champ ;
  // puis relire les mesures tant qu'on écrit, car il ne prévient pas toujours de la dernière
  function debutEcrit() {
    if (!android || !ecrit()) return;
    if (pageY === null) { pageY = window.scrollY; hautAvant = window.innerHeight; }
    clearInterval(garde);
    garde = setInterval(function() {
      if (!isOpen || !ecrit()) { clearInterval(garde); return; }
      if (vu !== mesures()) suit();
      remetPage();
    }, 250);
  }
  // La page retrouve sa place, sauf si le visiteur l'a fait défiler lui-même
  function remetPage() {
    if (pageY === null) return;
    var y = pageY;
    if (window.innerHeight >= hautAvant - 90 && (!isOpen || !ecrit())) pageY = null;
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
  }
  window.addEventListener('resize', function() { remetPage(); setTimeout(remetPage, 200); });
  ['touchmove', 'wheel'].forEach(function(n) {
    document.addEventListener(n, function(e) { if (!panel.contains(e.target) && !(isOpen && feuille)) pageY = null; }, { passive: true });
  });

  function place() {
    var L = H.clientWidth;
    var zoome = vv && vv.scale > 1.05;
    var vh = vv && !zoome ? vv.height : window.innerHeight;
    var vt = vv && !zoome ? vv.offsetTop : 0;
    var auClavier = auDoigt() && ecrit();
    vu = mesures();
    // la hauteur sans clavier décide de la forme : elle ne change pas pendant qu'on écrit
    if (L !== largeurVue || !auClavier) { largeurVue = L; hauteurPleine = Math.max(vh, auClavier ? window.innerHeight : 0, auClavier && android ? screen.height * .8 : 0); }
    var clavier = auClavier && hauteurPleine - vh > 100;
    feuille = L < 700 || hauteurPleine < 480;
    var x, y, w, h;
    if (feuille) {
      var haut = vh < 130 ? 0 : clavier || hauteurPleine < 480 ? 8 : 30;
      x = 0; w = L; y = vt + haut; h = vh - haut;
    } else {
      var m = L < 1000 ? 14 : 24, sous = L < 1000 ? 16 : 24;
      if (clavier) sous = 12;
      w = Math.min(auDoigt() ? 440 : 420, L - 2 * m);
      h = Math.min(720, vh - sous - 12);
      x = L - m - w; y = vt + vh - sous - h;
    }
    panel.classList.toggle('feuille', feuille);
    panel.classList.toggle('clavier', clavier);
    if (feuille) panel.setAttribute('aria-modal', 'true'); else panel.removeAttribute('aria-modal');
    backdrop.classList.toggle('ouvert', isOpen && feuille);
    panel.style.left = x + 'px'; panel.style.top = y + 'px';
    panel.style.width = w + 'px'; panel.style.height = h + 'px';
    return { x: x, y: y, w: w, h: h, bas: y + h };
  }

  // Au doigt, un seul champ à la fois : quand on remplit celui de la réponse, la capsule du bas s'efface
  function unSeulChamp() {
    var a = document.activeElement, oui = !!(a && a.className === 'sf-chat-inline-field' && auDoigt());
    if (oui !== panel.classList.contains('champ')) {
      var enBas = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 60;
      panel.classList.toggle('champ', oui);
      if (!oui && enBas && !panel.classList.contains('sfc-welcome')) messagesEl.scrollTop = messagesEl.scrollHeight;
    }
    if (oui) {
      var bas = a.getBoundingClientRect().bottom - messagesEl.getBoundingClientRect().bottom + 30;
      if (bas > 0) messagesEl.scrollTop += bas;
    }
  }
  panel.addEventListener('focusin', function() { unSeulChamp(); debutEcrit(); });
  panel.addEventListener('focusout', function() { setTimeout(unSeulChamp, 0); });

  // Clavier, rotation, Fold qu'on plie ou déplie : la fenêtre suit, la lecture reste où elle était
  function suit() {
    if (!isOpen) return;
    var enBas = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 60;
    var p = place();
    var d = dernierBas - p.bas;
    if (Math.abs(d) > 100 && !reduceMotion && inputArea.animate) {
      inputArea.animate([{ transform: 'translateY(' + (d > 0 ? Math.min(d, 90) : 0) + 'px)' }, { transform: 'none' }], { duration: 320, easing: COURBE });
    }
    dernierBas = p.bas;
    corps.scrollTop = 0;
    if (enBas && !panel.classList.contains('sfc-welcome')) messagesEl.scrollTop = messagesEl.scrollHeight;
    unSeulChamp();
  }
  window.addEventListener('resize', suit);
  if (vv) { vv.addEventListener('resize', suit); vv.addEventListener('scroll', suit); }
  if (window.ResizeObserver) new ResizeObserver(function() {
    var enBas = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 4;
    corps.style.setProperty('--bas', inputArea.offsetHeight + 'px');
    if (enBas && !panel.classList.contains('sfc-welcome')) messagesEl.scrollTop = messagesEl.scrollHeight;
  }).observe(inputArea);
  messagesEl.addEventListener('scroll', function() { headerEl.classList.toggle('sfc-sc', messagesEl.scrollTop > 6); }, { passive: true });

  /* ─── Helpers ─── */

  // Samuel, 19/11/2026 : aucun émoji dans l'assistant.
  function stripEmoji(text) {
    return String(text || '')
      .replace(/[ \t]*[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]+/gu, '')
      .replace(/^[ \t]+/gm, '')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
  }

  function formatMarkdown(text) {
    // Le texte reste du texte : aucune balise venue d'une réponse ne s'exécute. Puis la mise en forme.
    return text
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/__(.+?)__/g, '<strong>$1</strong>')
      .replace(/_(.+?)_/g, '<em>$1</em>')
      .split(PHONE).join('<a href="' + PHONE_HREF + '">' + PHONE + '</a>') // notre numéro se touche, partout où il est écrit
      .replace(/\n/g, '<br>');
  }

  function saveSession() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
      sessionStorage.setItem(STORAGE_COUNT_KEY, String(userCount));
    } catch(e) {}
  }

  function scrollToBottom(net) {
    requestAnimationFrame(function() {
      if (net === true || reduceMotion) messagesEl.scrollTop = messagesEl.scrollHeight;
      else messagesEl.scrollTo({ top: messagesEl.scrollHeight, behavior: 'smooth' });
    });
  }

  // Une réponse longue se lit depuis son début
  function montreReponse(el) {
    requestAnimationFrame(function() {
      var fin = messagesEl.scrollHeight - messagesEl.clientHeight;
      messagesEl.scrollTo({ top: Math.min(fin, el.offsetTop - 84), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  function stripMarkers(text) {
    return text
      .replace(/\[BUTTONS?:\s*[^\]]*\]/gi, '')
      .replace(/\[SUBMIT:\s*[^\]]*\]/gi, '')
      .replace(/\[INPUT:\s*[^\]]*\]/gi, '')
      .trim();
  }

  function isWelcome(msg) {
    if (!msg || msg.role !== 'bot') return false;
    return stripEmoji(msg.text) === stripEmoji(WELCOME_TEXT);
  }

  function inWelcomeMode() {
    return messages.length === 1 && isWelcome(messages[0]);
  }

  // Reveal the bot answer word by word (returns the duration in seconds)
  function typeIn(el) {
    if (reduceMotion) return 0;
    var nodes = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function(c) {
        if (c.nodeType === 3) nodes.push(c); else walk(c);
      });
    })(el);
    var total = 0;
    nodes.forEach(function(t) { total += t.nodeValue.split(/\s+/).length; });
    var step = Math.min(0.045, 1.1 / Math.max(total, 1));
    var n = 0;
    nodes.forEach(function(t) {
      var frag = document.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(function(part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var s = document.createElement('span');
        s.className = 'sfc-tw';
        s.style.animationDelay = (n++ * step).toFixed(3) + 's';
        s.textContent = part;
        frag.appendChild(s);
      });
      t.parentNode.replaceChild(frag, t);
    });
    return n * step;
  }

  function renderBotBubble(text, animate) {
    var div = document.createElement('div');
    div.className = 'sf-chat-msg sf-chat-msg-bot';
    div.innerHTML = formatMarkdown(stripEmoji(stripMarkers(text)));
    div._sfcDur = animate ? typeIn(div) : 0;
    return div;
  }

  function renderUserBubble(text) {
    var div = document.createElement('div');
    div.className = 'sf-chat-msg sf-chat-msg-user';
    var s = document.createElement('span');
    s.textContent = text;
    div.appendChild(s);
    return div;
  }

  function renderButtons(buttons, delay) {
    var wrap = document.createElement('div');
    wrap.className = 'sf-chat-buttons';
    buttons.forEach(function(raw, i) {
      var label = stripEmoji(raw);
      if (!label) return;
      var btn = document.createElement('button');
      btn.className = 'sf-chat-btn';
      btn.textContent = label;
      btn.style.animationDelay = ((delay || 0) + 0.05 + i * 0.05).toFixed(2) + 's';
      btn.addEventListener('click', function() {
        wrap.remove();
        sendMessage(label);
      });
      wrap.appendChild(btn);
    });
    return wrap;
  }

  function renderInputField(label, delay) {
    label = stripEmoji(label);
    var low = label.toLowerCase();
    var isMail = low.indexOf('email') !== -1 || low.indexOf('e-mail') !== -1 || low.indexOf('mail') !== -1;
    var isTel = low.indexOf('tel') !== -1 || low.indexOf('tél') !== -1 || low.indexOf('phone') !== -1 || low.indexOf('numero') !== -1 || low.indexOf('numéro') !== -1;
    var wrap = document.createElement('div');
    wrap.className = 'sf-chat-inline-input';
    wrap.style.animationDelay = (delay || 0).toFixed(2) + 's';
    var lbl = document.createElement('label');
    lbl.className = 'sf-chat-inline-label';
    lbl.textContent = label;
    var row = document.createElement('div');
    row.className = 'sf-chat-inline-row';
    // textarea d'une ligne : pas de barre clé / carte / position de Chrome Android
    var inp = document.createElement('textarea');
    inp.className = 'sf-chat-inline-field';
    inp.rows = 1;
    inp.placeholder = label;
    inp.setAttribute('inputmode', isMail ? 'email' : (isTel ? 'tel' : 'text'));
    inp.setAttribute('enterkeyhint', 'send');
    inp.setAttribute('autocapitalize', isMail || isTel ? 'none' : 'words');
    inp.setAttribute('aria-label', label);
    if (isMail || isTel) inp.spellcheck = false;
    disableChatAutofill(inp);
    var btn = document.createElement('button');
    btn.className = 'sf-chat-inline-submit';
    btn.setAttribute('aria-label', 'Valider');
    btn.innerHTML = ICONS.up;
    btn.disabled = true;
    inp.addEventListener('input', function() {
      if (/\n/.test(inp.value)) inp.value = inp.value.replace(/\n/g, ' ');
      btn.disabled = !inp.value.trim();
    });
    function submit() {
      var val = inp.value.trim();
      if (!val) return;
      wrap.remove();
      sendMessage(val);
    }
    inp.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
    });
    btn.addEventListener('pointerdown', function(e) { if (document.activeElement === inp) e.preventDefault(); });
    btn.addEventListener('click', submit);
    row.appendChild(inp);
    row.appendChild(btn);
    wrap.appendChild(lbl);
    wrap.appendChild(row);
    if (!auDoigt()) setTimeout(function() { inp.focus({ preventScroll: true }); }, (delay || 0) * 1000 + 150);
    return wrap;
  }

  function renderSuccess(text, delay) {
    var div = document.createElement('div');
    div.className = 'sf-chat-success';
    if (delay) div.style.animationDelay = delay.toFixed(2) + 's';
    div.innerHTML = '<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="15"/><path d="M9.5 15.5l3.6 3.6 7.4-7.6"/></svg><span>' + text + '</span>';
    return div;
  }
  function showTyping() {
    var div = document.createElement('div');
    div.className = 'sf-chat-typing';
    div.id = 'sf-chat-typing';
    div.setAttribute('role', 'status');
    div.setAttribute('aria-label', 'L’assistant prépare sa réponse');
    div.innerHTML = '<span class="sfc-orb sfc-busy">' + ORBE + '</span>';
    messagesEl.appendChild(div);
    scrollToBottom();
    return div;
  }

  function removeTyping() {
    var t = document.getElementById('sf-chat-typing');
    if (t) t.remove();
  }

  /* ─── Accueil ─── */

  function renderWelcome() {
    panel.classList.add('sfc-welcome');
    var hero = document.createElement('div');
    hero.className = 'sfc-hero';
    var sug = WELCOME_BUTTONS.map(function(label, i) {
      return '<button type="button" class="sfc-s" data-t="' + label + '">' + ICONS[WELCOME_ICONS[i]] + '<span>' + label + '</span>' + ICONS.arrow + '</button>';
    }).join('');
    hero.innerHTML = '<div class="sfc-hero-top"><span class="sfc-orb sfc-big">' + ORBE + '</span>'
      + '<div class="sfc-h1">Bonjour ! <span><b>Comment puis-je</b> <b>vous aider ?</b></span></div>'
      + '<p class="sfc-lead">Je suis l’assistant virtuel de Switching Formation.</p></div>'
      + '<div class="sfc-sug">' + sug + '</div>';
    messagesEl.appendChild(hero);
    hero.querySelectorAll('.sfc-s').forEach(function(b) {
      b.addEventListener('click', function() { sendMessage(b.getAttribute('data-t')); });
    });
  }

  /* ─── La bulle voyage : pastille → accueil → capsule du haut → pastille ─── */

  function vole(de, vers, duree, fin) {
    var g = Math.max(de.width, vers.width);
    var o = document.createElement('span');
    o.className = 'sfc-orb sfc-vol';
    o.innerHTML = ORBE;
    o.style.cssText = 'left:0;top:0;--s:' + g + 'px';
    document.body.appendChild(o);
    function t(r) { return 'translate(' + r.left + 'px,' + r.top + 'px) scale(' + r.width / g + ')'; }
    var a = o.animate([{ transform: t(de) }, { transform: t(vers) }], { duration: duree, easing: COURBE, fill: 'both' });
    a.onfinish = a.oncancel = function() { fin(o); };
  }
  function bulleVisible() {
    var b = panel.classList.contains('sfc-welcome') ? messagesEl.querySelector('.sfc-big') : headerOrb;
    return b && b.offsetWidth ? b : null;
  }
  // La pastille se réduit à son rond pendant le défilement (classe « defile ») : on part de ce qui se voit
  function rectPastille() {
    if (!pastille) return null;
    var r = pastille.getBoundingClientRect();
    if (!r.width) return null;
    var rond = H.classList.contains('defile') && H.clientWidth < 1000;
    return { left: rond ? r.right - 52 : r.left, top: r.top, right: r.right, bottom: r.bottom };
  }
  function rectBulle(p) { return { left: p.left + 7, top: p.top + 7, width: 38 }; }

  // Première question : la bulle quitte l'accueil et rejoint la capsule du haut
  function leaveWelcome(cb) {
    if (!panel.classList.contains('sfc-welcome')) { cb(); return; }
    var big = bulleVisible();
    var hero = messagesEl.querySelector('.sfc-hero');
    function vide() { panel.classList.remove('sfc-welcome'); messagesEl.innerHTML = ''; messagesEl.scrollTop = 0; }
    if (reduceMotion || !big || !isOpen || !headerOrb.offsetWidth || !big.animate) { vide(); cb(); return; }
    var a = big.getBoundingClientRect();
    var pill = headerOrb.parentNode;
    pill.style.transition = 'none';
    panel.classList.remove('sfc-welcome');
    var b = headerOrb.getBoundingClientRect();
    panel.classList.add('sfc-welcome');
    pill.getBoundingClientRect();
    pill.style.transition = '';
    panel.classList.remove('sfc-welcome');
    hero.style.marginTop = '-14px';
    big.style.visibility = 'hidden';
    headerOrb.style.visibility = 'hidden';
    hero.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, fill: 'forwards' }).onfinish = function() { messagesEl.innerHTML = ''; messagesEl.scrollTop = 0; cb(); };
    vole(a, b, 560, function(o) { headerOrb.style.visibility = ''; o.remove(); });
  }

  function renderAllMessages() {
    messagesEl.innerHTML = '';
    if (inWelcomeMode()) { renderWelcome(); return; }
    panel.classList.remove('sfc-welcome');
    messages.forEach(function(msg, i) {
      var last = i === messages.length - 1;
      if (msg.role === 'bot') {
        if (i === 0 && isWelcome(msg)) return;
        messagesEl.appendChild(renderBotBubble(msg.text, false));
        if (last && msg.buttons && msg.buttons.length) {
          messagesEl.appendChild(renderButtons(msg.buttons, 0));
        }
        if (last && msg.input) {
          messagesEl.appendChild(renderInputField(msg.input, 0));
        }
        if (msg.success) {
          messagesEl.appendChild(renderSuccess(msg.success));
        }
      } else {
        messagesEl.appendChild(renderUserBubble(msg.text));
      }
    });
    scrollToBottom();
  }
  /* ─── Ouvrir, fermer ─── */

  var veille = null, enCours = 0;

  function clipDepuis(p, r) {
    return 'inset(' + Math.max(0, p.top - r.y) + 'px ' + Math.max(0, r.x + r.w - p.right) + 'px ' + Math.max(0, r.bas - p.bottom) + 'px ' + Math.max(0, p.left - r.x) + 'px round 26px)';
  }

  function ouvre() {
    if (isOpen) return;
    isOpen = true;
    setTimeout(reduitPage, 650); // après l'ouverture, ou dès qu'on touche la fenêtre
    corps.getAnimations && corps.getAnimations().forEach(function(a) { a.cancel(); });
    panel.classList.remove('part', 'tenu');
    var tour = ++enCours;
    var depart = rectPastille();
    panel.style.transform = '';
    if (messages.length === 0) {
      messages.push({ role: 'bot', text: WELCOME_TEXT, buttons: WELCOME_BUTTONS });
      saveSession();
    }
    // tout est en place avant le mouvement : la fenêtre arrive déjà remplie
    var r = place();
    dernierBas = r.bas;
    renderAllMessages();
    messagesEl.scrollTop = panel.classList.contains('sfc-welcome') ? 0 : messagesEl.scrollHeight;
    var cible = bulleVisible();
    var arrivee = null;
    if (cible && depart && !reduceMotion && panel.animate) {
      panel.style.transition = 'none'; panel.style.transform = 'none';
      arrivee = cible.getBoundingClientRect();
      panel.style.transform = ''; panel.getBoundingClientRect(); panel.style.transition = '';
    }
    H.classList.add('ia-o');
    panel.classList.add('ouvert');
    if (!feuille && depart && !reduceMotion && corps.animate) {
      corps.animate([{ clipPath: clipDepuis(depart, r) }, { clipPath: 'inset(0px 0px 0px 0px round 32px)' }], { duration: 480, easing: COURBE });
    }
    if (arrivee) {
      cible.style.visibility = 'hidden';
      vole(rectBulle(depart), arrivee, 500, function(o) { cible.style.visibility = ''; o.remove(); });
    }
    if (window.CloseWatcher) {
      try { veille = new CloseWatcher(); veille.onclose = function() { veille = null; ferme(); }; } catch (e) { veille = null; }
    }
    // Au doigt, on montre d'abord l'accueil sans ouvrir le clavier
    if (auDoigt()) panel.focus({ preventScroll: true });
    else setTimeout(function() { if (isOpen && tour === enCours) inputEl.focus({ preventScroll: true }); }, 480);
  }

  function ferme() {
    if (!isOpen) return;
    isOpen = false;
    reduitPage();
    var tour = ++enCours;
    if (veille) { var v = veille; veille = null; v.onclose = null; v.destroy(); }
    var b = bulleVisible(), de = b && b.getBoundingClientRect();
    inputEl.blur();
    if (panel.contains(document.activeElement)) document.activeElement.blur();
    backdrop.classList.remove('ouvert');
    var arrivee = rectPastille();
    function rend() { if (tour === enCours) H.classList.remove('ia-o'); if (pastille && tour === enCours) pastille.focus({ preventScroll: true }); }
    if (reduceMotion || !corps.animate) { panel.classList.remove('ouvert'); panel.style.transform = ''; rend(); return; }
    if (feuille) {
      panel.classList.remove('tenu');
      panel.getBoundingClientRect();
      panel.classList.remove('ouvert'); panel.style.transform = '';
    } else {
      var r = panel.getBoundingClientRect();
      panel.classList.add('part');
      var fin = arrivee ? clipDepuis(arrivee, { x: r.left, y: r.top, w: r.width, bas: r.bottom }) : 'inset(100% 0px 0px 0px round 26px)';
      corps.animate([{ clipPath: 'inset(0px 0px 0px 0px round 32px)' }, { clipPath: fin }], { duration: 340, easing: COURBE, fill: 'forwards' }).onfinish = function() {
        if (tour === enCours) panel.classList.remove('ouvert');
        panel.classList.remove('part');
        this.cancel();
      };
    }
    if (de && arrivee) {
      b.style.visibility = 'hidden';
      vole(de, rectBulle(arrivee), 380, function(o) {
        b.style.visibility = ''; rend();
        setTimeout(function() { o.remove(); }, 260);
      });
    } else setTimeout(rend, 340);
  }

  closeBtn.addEventListener('click', ferme);
  backdrop.addEventListener('click', ferme);
  document.addEventListener('keydown', function(e) { if (e.key === 'Escape' && isOpen) ferme(); });
  // Clavier d'ordinateur alors que rien n'est choisi : ce qu'on tape va dans le champ, la page derrière ne défile pas
  panel.addEventListener('keydown', function(e) {
    if (e.target !== panel || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ') e.preventDefault();
    if (e.key.length === 1) inputEl.focus({ preventScroll: true });
  });
  // toucher la capsule à côté du texte donne la main au champ
  inputBox.addEventListener('click', function(e) { if (e.target === inputBox) inputEl.focus(); });

  /* ─── Au doigt : glisser vers le bas ferme la feuille, la page derrière ne bouge pas ─── */

  var g = null;
  panel.addEventListener('touchstart', function(e) {
    g = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, dansListe: messagesEl.contains(e.target), dy: 0, t: e.timeStamp, v: 0, etat: 0 } : null;
  }, { passive: true });
  panel.addEventListener('touchmove', function(e) {
    if (!g || e.touches.length !== 1) return;
    var y = e.touches[0].clientY, dy = y - g.y, dx = e.touches[0].clientX - g.x;
    if (!g.etat && Math.abs(dy) + Math.abs(dx) > 6) {
      var libre = !g.dansListe || messagesEl.scrollTop <= 0;
      g.etat = feuille && libre && dy > Math.abs(dx) * 1.2 && !panel.classList.contains('clavier') ? 2 : 1;
      if (g.etat === 2) panel.classList.add('tenu');
    }
    if (g.etat === 2) {
      if (e.cancelable) e.preventDefault();
      var dt = e.timeStamp - g.t; if (dt > 0) g.v = (dy - g.dy) / dt * .6 + g.v * .4;
      g.dy = dy; g.t = e.timeStamp;
      panel.style.transform = 'translateY(' + (dy > 0 ? dy : dy / 8) + 'px)';
    } else if (e.cancelable && !(e.target.closest && e.target.closest('textarea')) && (!g.dansListe || messagesEl.scrollHeight <= messagesEl.clientHeight + 1)) e.preventDefault();
  }, { passive: false });
  function lache() {
    if (!g || g.etat !== 2) { g = null; return; }
    var part = g.dy > panel.offsetHeight * .22 || (g.v > .55 && g.dy > 24);
    g = null;
    if (part) { ferme(); return; }
    panel.classList.remove('tenu'); panel.getBoundingClientRect(); panel.style.transform = '';
  }
  panel.addEventListener('touchend', lache);
  panel.addEventListener('touchcancel', lache);
  backdrop.addEventListener('touchmove', function(e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
  panel.addEventListener('wheel', function(e) { if (messagesEl.scrollHeight <= messagesEl.clientHeight + 1 || !messagesEl.contains(e.target)) e.preventDefault(); }, { passive: false });
  backdrop.addEventListener('wheel', function(e) { e.preventDefault(); }, { passive: false });

  /* ─── Input ─── */

  function autoGrow() {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 120) + 'px';
  }
  function updateSend() {
    if (inputEl.value.trim()) sendBtn.classList.add('sf-chat-send-active');
    else sendBtn.classList.remove('sf-chat-send-active');
  }

  inputEl.addEventListener('input', function() { autoGrow(); updateSend(); });

  inputEl.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      var text = inputEl.value.trim();
      if (text && !isSending) sendMessage(text);
    }
  });

  // Le clavier reste ouvert quand on touche « Envoyer »
  sendBtn.addEventListener('pointerdown', function(e) {
    if (document.activeElement === inputEl) e.preventDefault();
  });
  sendBtn.addEventListener('click', function() {
    var text = inputEl.value.trim();
    if (text && !isSending) sendMessage(text);
  });

  /* ─── Send Message ─── */

  function sendMessage(text) {
    if (isSending) return;

    // Check limit
    if (userCount >= MAX_MESSAGES) {
      leaveWelcome(function() {
        messages.push({ role: 'bot', text: LIMIT_TEXT, buttons: [] });
        saveSession();
        renderAllMessages();
      });
      return;
    }

    unSeulChamp();
    isSending = true;
    inputEl.value = '';
    autoGrow();
    updateSend();

    leaveWelcome(function() {
      // Add user message
      messages.push({ role: 'user', text: text });
      userCount++;
      saveSession();

      // Remove any leftover quick buttons and inline inputs
      var oldBtns = messagesEl.querySelectorAll('.sf-chat-buttons, .sf-chat-inline-input');
      oldBtns.forEach(function(b) { b.remove(); });

      var moi = renderUserBubble(text);
      moi.classList.add('neuf');
      messagesEl.appendChild(moi);
      scrollToBottom();

      setTimeout(function() { if (isSending) showTyping(); }, 250);

      // Build conversation history for API
      var history = messages.filter(function(m) {
        return m.role === 'user' || m.role === 'bot';
      }).map(function(m) {
        return { role: m.role === 'bot' ? 'assistant' : 'user', content: m.text };
      });

      // Simple JSON fetch with timeout
      var abortCtrl = new AbortController();
      var fetchTimeout = setTimeout(function() { abortCtrl.abort(); }, 30000);

      fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history,
          visitor_id: visitorId,
          conversation_id: conversationId,
          page: window.location.pathname.replace(/^\/|\.html$/g, '') || 'index'
        }),
        signal: abortCtrl.signal
      }).then(function(response) {
        clearTimeout(fetchTimeout);
        if (!response.ok) {
          return response.json().then(function(body) {
            throw new Error(body.details || body.error || 'HTTP ' + response.status);
          }).catch(function() { throw new Error('HTTP ' + response.status); });
        }
        return response.json();
      }).then(function(data) {
        isSending = false;
        removeTyping();

        var cleanText = stripMarkers(data.text || '');
        var botMsg = { role: 'bot', text: cleanText, buttons: data.buttons || [], success: '' };
        if (data.input) botMsg.input = data.input;
        messages.push(botMsg);

        var bubbleEl = renderBotBubble(cleanText, true);
        messagesEl.appendChild(bubbleEl);
        var dur = bubbleEl._sfcDur || 0;

        // Handle conversation_id from server
        if (data.conversation_id) {
          conversationId = data.conversation_id;
          try { sessionStorage.setItem(CONV_STORAGE_KEY, String(conversationId)); } catch(ex) {}
        }

        if (data.buttons && data.buttons.length) {
          messagesEl.appendChild(renderButtons(data.buttons, dur));
        }

        if (data.input) {
          messagesEl.appendChild(renderInputField(data.input, dur));
        }

        if (data.submit) {
          botMsg.success = 'Demande envoyée';
          messagesEl.appendChild(renderSuccess('Demande envoyée avec succès !', dur));
        }

        saveSession();
        montreReponse(bubbleEl);
      }).catch(function() {
        clearTimeout(fetchTimeout);
        isSending = false;
        removeTyping();
        messages.push({ role: 'bot', text: PANNE_TEXT, buttons: [] });
        saveSession();
        var errEl = renderBotBubble(PANNE_TEXT, false);
        errEl.classList.add('sf-chat-error');
        messagesEl.appendChild(errEl);
        scrollToBottom();
      });
    });
  }
  /* ─── Point d'entrée ─── */

  // ancien sf.js encore en mémoire d'un navigateur : il clique cette pastille cachée
  var relais = document.createElement('button');
  relais.className = 'sf-chat-bubble'; relais.type = 'button'; relais.tabIndex = -1; relais.setAttribute('aria-hidden', 'true');
  relais.addEventListener('click', ouvre);
  document.body.appendChild(relais);

  window.sfAssistant = { ouvre: ouvre, ferme: ferme };
  if (window._sfOuvre) { window._sfOuvre = 0; ouvre(); }
})();
