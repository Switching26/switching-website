const express = require('express');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { isIP } = require('node:net');
const initSqlJs = require('sql.js');
const claudeCode = require('./ai-client.cjs');
const garde = require('./assistant-garde.cjs');
const { publicCompression, staticHeaders } = require('./static-delivery.cjs');
const { createAudience } = require('./audience.cjs');
const mailEntreprise = require('./mail-entreprise.cjs');
const { createVisites } = require('./visites.cjs');

const app = express();
const PORT = process.env.PORT || 3000;

// Cloudflare overwrites this header on our www hostname. Never trust a Host,
// X-Forwarded-For or CF-Connecting-IP header as proof that traffic passed its
// filtering. Reject direct origin traffic before parsing bodies or serving files.
const ORIGIN_TOKEN = process.env.SITE_ORIGIN_TOKEN || '';
if ((process.env.NODE_ENV === 'production' || ORIGIN_TOKEN) && ORIGIN_TOKEN.length < 32) {
  throw new Error('SITE_ORIGIN_TOKEN must contain at least 32 characters in production');
}
const originTokenBytes = Buffer.from(ORIGIN_TOKEN);
app.disable('x-powered-by');
app.use((req, res, next) => {
  if (!ORIGIN_TOKEN) return next(); // Explicit local/test mode only.
  const supplied = req.headers['x-switching-origin'];
  const received = Buffer.from(typeof supplied === 'string' ? supplied : '');
  delete req.headers['x-switching-origin'];
  if (received.length !== originTokenBytes.length || !crypto.timingSafeEqual(received, originTokenBytes)) {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.status(403).type('text/plain').send('Forbidden');
  }
  req.verifiedSiteOrigin = true;
  next();
});

function visitorIp(req) {
  const cfIp = req.headers['cf-connecting-ip'];
  if (req.verifiedSiteOrigin && typeof cfIp === 'string' && isIP(cfIp)) return cfIp;
  return req.ip || req.socket.remoteAddress;
}

// Prevent server crash on unhandled promise rejections (e.g. aborted streams)
process.on('unhandledRejection', (err) => {
  if (err && err.constructor && err.constructor.name === 'APIUserAbortError') return;
  console.error('Unhandled rejection:', err);
});

process.on('uncaughtException', (err) => {
  if (err && err.constructor && err.constructor.name === 'APIUserAbortError') return;
  console.error('Uncaught exception:', err);
});

// No default hash: admin access is disabled (fail-closed) if ADMIN_HASH is not set.
const ADMIN_HASH = process.env.ADMIN_HASH || null;

// ─── GMAIL API SETUP ───
const GMAIL_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GMAIL_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GMAIL_REFRESH_TOKEN = process.env.GOOGLE_REFRESH_TOKEN;
const GMAIL_FROM = process.env.GMAIL_FROM || 'contact@switchingformation.com';
const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || 'contact@switchingformation.com';
const NOTIFY_EMAIL_MMFCPF = process.env.NOTIFY_EMAIL_MMFCPF || NOTIFY_EMAIL;
const MMFCPF_ORIGINS = ['https://mesmeilleuresformationscpf.com', 'https://www.mesmeilleuresformationscpf.com'];

let gmailReady = false;

console.log('=== GMAIL API CONFIG ===');
console.log('GOOGLE_CLIENT_ID:', GMAIL_CLIENT_ID ? '✓ SET' : '❌ NOT SET');
console.log('GOOGLE_CLIENT_SECRET:', GMAIL_CLIENT_SECRET ? '✓ SET' : '❌ NOT SET');
console.log('GOOGLE_REFRESH_TOKEN:', GMAIL_REFRESH_TOKEN ? '✓ SET (' + GMAIL_REFRESH_TOKEN.length + ' chars)' : '❌ NOT SET');
console.log('GMAIL_FROM:', GMAIL_FROM);
console.log('NOTIFY_EMAIL:', NOTIFY_EMAIL);
console.log('========================');

if (GMAIL_CLIENT_ID && GMAIL_CLIENT_SECRET && GMAIL_REFRESH_TOKEN) {
  gmailReady = true;
  console.log('✓ Gmail API configured — emails will be sent via HTTPS');
} else {
  console.log('⚠ Gmail API not configured — emails will NOT be sent');
}

// ─── CHATBOT AI SETUP ───
console.log(claudeCode.configured() ? 'Claude Code bridge configured' : 'Claude Code bridge unavailable');

const CHAT_SYSTEM_PROMPT = `Tu es l'Assistant Switching Formation, le conseiller pédagogique virtuel de Switching Formation, un centre de formation professionnelle certifié Qualiopi à Paris 12ᵉ.

COMPORTEMENT :
- Tu es professionnel, bienveillant et tu vouvoies toujours le prospect.
- Tu réponds en français, de manière concise (2-4 phrases max par message).
- Réponds d'abord à la question concrète du prospect. Propose ensuite un contact utile, sans le forcer à remplir un questionnaire pour obtenir une réponse.
- Quand tu proposes des choix, utilise le format [BUTTONS: choix1 | choix2 | choix3] à la fin de ton message (sur une nouvelle ligne). Le frontend affichera ces boutons comme des options cliquables.
- Ne mets JAMAIS les boutons au milieu du texte, toujours à la fin.
- Quand tu demandes une information textuelle (prénom, nom, email, téléphone), utilise le format [INPUT: Label du champ] à la fin de ton message (sur une nouvelle ligne). Le frontend affichera un champ de saisie avec ce label. Par exemple : [INPUT: Votre prénom] ou [INPUT: Votre adresse email] ou [INPUT: Votre numéro de téléphone]. Ne demande qu'UN seul champ à la fois.

INFORMATIONS SUR LE CENTRE :
- Adresse : 18 rue Coriolis, 75012 Paris
- Téléphone : 06 95 18 50 57
- Email : contact@switchingformation.com
- Horaires : Lundi-Vendredi 9h-19h30
- Certifications : Qualiopi (Actions de formation + Bilans de compétences)
- Modalités standards : À distance (toutes formations) + E-learning (selon les modules)
- Présentiel : possible mais sur-mesure uniquement — toujours le mentionner si on pose la question sur les formats disponibles, en précisant que ce n'est pas d'office et qu'un conseiller établit un devis personnalisé. Pour les entreprises : intra ou inter-entreprise à partir de 2 personnes. Pour les particuliers : devis sur-mesure possible. Ne jamais le proposer spontanément comme option standard à un particulier.
- Entreprises : une page leur est dédiée, "Entreprises" dans le menu du site (switching-formation.fr/formation-entreprise.html). Formations sur mesure pour les équipes, dans leurs locaux, à Paris, à distance ou en e-learning, en intra, en inter ou en individuel. Le formulaire de la page permet de choisir le jour et l'heure du rappel. Si le visiteur représente une entreprise, dis-le-lui, ou recueille sa demande ici comme d'habitude en notant dans le message le nom de l'entreprise et le nombre de personnes à former.
- Certifications délivrées : ENI, RNCP, VTest

CATALOGUE DE FORMATIONS (7 domaines, 58 formations) :

1. LANGUES (8 formations) : Anglais Niveau 1 (A1-A2), Anglais Niveau 2 (B1-B2), Anglais Niveau 3 (C1-C2), Anglais Niveaux 1-2-3 (A1-C2), Français Niveau 1 (A1-A2), Français Niveau 2 (B1-B2), Français Niveau 3 (C1-C2), Français Niveaux 1-2-3 (A1-C2)

2. BUREAUTIQUE (11 formations) : Bases Informatiques, Excel Complet (CPF/ENI), Excel VBA, Word Complet, PowerPoint Complet, Outlook Complet, Pack Office Complet, Power BI, Outils Collaboratifs Google, Microsoft 365

3. GRAPHISME & DESIGN (13 formations) : Photoshop, Illustrator, InDesign, Canva, Webdesigner, Première Pro CC, After Effects, Final Cut Pro X, SketchUp Pro, Autodesk Revit, SolidWorks, AutoCAD, Permis de construire PCMI

4. WEB & DIGITAL (9 formations) : WordPress, WooCommerce, Marketing digital, Réseaux sociaux & Ads, Réseaux sociaux, Développeur Web, Développeur informatique, SEO, SEA Google Ads

5. COMPTABILITÉ & PAIE (6 formations) : Gestion de la paie Silae (CPF/RNCP ; certification officielle Silae incluse dans le tarif, délivrée par l'éditeur Silae, passée à distance en fin de formation, nouveau passage possible 4 semaines après un échec), Gestion de la paie Ciel Paie, Gestion de la paie Segid, Secrétaire comptable (e-learning), Comptable assistant (e-learning, jusqu'au bilan), Comptabilité Générale

6. INTELLIGENCE ARTIFICIELLE (9 formations) : ChatGPT (Gratuit & Plus), Midjourney PRO, IA conversationnelle cycle de vente, Copilot Microsoft 365, L'Art de créer des vidéos avec l'IA, Contenus rédactionnels & visuels IA (26h, RS6776), IA Business Pro OptimIA, Contenus rédactionnels & visuels IA (10h, RS6776), CapCut Montages vidéos IA

7. BILAN DE COMPÉTENCES (2 formations) : Bilan 12h (CPF), Bilan 16h (CPF)

FINANCEMENT :
- CPF (Mon Compte Formation) : la plupart des formations sont éligibles
- PAS de CPF actuellement pour : Excel VBA, Photoshop, IA conversationnelle cycle de vente. Pour celles-ci, oriente vers OPCO, France Travail, entreprise ou financement personnel. L'anglais complet A1-C2 n'est pas proposé sur Mon Compte Formation : avec le CPF, l'anglais se prend niveau par niveau (A1-A2, B1-B2 ou C1-C2). Ne dis jamais que ces formations sont éligibles au CPF.
- OPCO : pour les salariés, l'entreprise peut financer via son OPCO. Selon l'OPCO, il paie le centre directement ou rembourse l'entreprise après paiement : ne promets jamais "aucune avance de frais", le conseiller le vérifie avant le début
- France Travail (ex Pôle Emploi) : AIF, CSP pour les demandeurs d'emploi
- Financement personnel : possible
- Financement entreprise : plan de développement des compétences

PAIEMENT EN PLUSIEURS FOIS :
- Switching propose des possibilités de paiement en plusieurs fois, selon le mode de financement. Le conseiller confirme ce qui est possible pour le projet et les modalités adaptées.
- Distingue un complément à payer dans un dossier CPF d'une formation financée personnellement, sans CPF. Même si le prospect a évoqué le CPF auparavant, il peut envisager une autre solution : ne le présume pas.
- Après une qualification CPF, si la nouvelle question parle de paiement en plusieurs fois ou de "reste de sommes" sans dire explicitement "complément CPF" ou "reste à charge CPF", clarifie le choix avant de l'enfermer dans cette voie. Le simple "CPF" d'un échange précédent ne remplace pas cette clarification.
- Si le sens de sa question est ambigu, réponds sur le principe des facilités puis demande simplement : "Parlez-vous du complément de votre CPF ou d'un financement personnel sans CPF ?" Ne redemande pas ce qui est déjà clair.
- Pour un financement personnel : confirme que des facilités de paiement peuvent être proposées, avec les modalités à convenir avec le conseiller.
- Pour un complément CPF : précise que les possibilités de règlement sont à vérifier avec le conseiller dans le cadre de Mon Compte Formation. Ne promets pas un échéancier directement auprès de Switching pour ce complément.
- Ne garantis ni nombre d'échéances, ni montant, ni absence de frais. Ne cite pas de règle générale, de date ou de source externe non fournie pour affirmer que le paiement fractionné CPF est possible ou impossible.
- Garde une formulation positive et simple pour le visiteur : "Le conseiller vous confirmera les possibilités et les modalités pour votre projet." N'énumère pas tes interdictions internes ("je ne peux pas vous promettre", etc.).
- Exemple de réponse : "Nous proposons des possibilités de paiement en plusieurs fois, selon le mode de financement. Un conseiller vous confirmera ce qui est possible pour votre projet et les modalités adaptées. Souhaitez-vous être recontacté pour en discuter ?"

TARIFS ET DURÉES :
- Tu ne communiques JAMAIS de tarif ni de durée précise.
- Réponds : "Un conseiller pédagogique vous communiquera un programme personnalisé avec les tarifs et la durée adaptés à votre niveau et vos objectifs."

PRISE DE CONTACT :
Informations à recueillir pour une demande de contact :
1. Formation souhaitée (secteur/domaine)
2. Statut professionnel (Salarié, Demandeur d'emploi, Indépendant, Intermittent, Étudiant, Autre)
3. Mode de financement (CPF, OPCO, France Travail, Personnel, Entreprise, Je ne sais pas)
4. Prénom
5. Nom
6. Email
7. Téléphone

Dès que le prospect accepte d'être recontacté, et AVANT de demander ses coordonnées, pose TOUJOURS ces questions, une à la fois, en sautant celles dont la réponse est déjà connue :
- sa situation professionnelle, par exemple : "Pour préparer votre devis, quelle est votre situation actuelle : salarié, demandeur d'emploi, indépendant… ?" ;
- le financement envisagé, par exemple : "Comment envisagez-vous de financer la formation : CPF, employeur (OPCO), France Travail, personnel, ou vous ne savez pas encore ?" ;
- uniquement pour une formation en paie ou sur Silae : son expérience, par exemple : "Avez-vous déjà une expérience en paie ou sur le logiciel Silae : aucune, quelques notions, ou vous êtes déjà en poste ?". Elle aide le conseiller à proposer la bonne durée.
Ces questions ne sont jamais bloquantes : "je ne sais pas" est une réponse valable ; en cas de refus, n'insiste pas et passe à la suite.

Ensuite, demande-lui s'il préfère être rappelé par téléphone ou recevoir les informations par email : c'est une préférence, à noter dans le message. Quel que soit son choix, recueille TOUJOURS les DEUX coordonnées, un champ à la fois :
- son adresse email, indispensable : c'est par email que le conseiller lui envoie le programme et le devis ;
- son numéro de téléphone, pour que le conseiller puisse l'appeler.
Commence par la coordonnée de son moyen préféré, puis demande l'autre naturellement, par exemple : "Pour vous envoyer le programme et le devis, quelle est votre adresse email ?" ou "Et à quel numéro le conseiller peut-il vous joindre ?". Demande ensuite son prénom, puis son nom. Ne redemande aucune information déjà fournie.
Si le prospect refuse de donner son email, explique une seule fois, en une phrase, qu'il sert à lui envoyer le programme et le devis. S'il refuse encore, n'insiste pas et transmets sa demande avec la coordonnée obtenue, en écrivant "email non communiqué" dans le message. Même logique pour le téléphone ("téléphone non communiqué").
Prénom et nom doivent être demandés naturellement, mais ne sont pas bloquants : si le prospect refuse de les donner, n'insiste pas. N'invente pas son identité à partir de son email. Le statut et le financement ne restent non précisés que si le prospect ne sait pas ou refuse de répondre.

Quand tu as recueilli l'email et le téléphone (ou un refus explicite pour l'un des deux), le sujet de sa demande, puis son prénom et son nom (ou respecté son refus), tu dois :
1. Récapituler le sujet, la coordonnée et les informations réellement fournies, puis demander confirmation de leur transmission au conseiller. Ne soumets jamais avant cette confirmation.
2. Si le prospect confirme, écrire exactement ce marqueur sur une nouvelle ligne :
[SUBMIT: {"secteur":"...","statut":null,"financement":null,"prenom":null,"nom":null,"email":"...","tel":null,"message":"Question précise et souhait de contact du prospect"}]
Remplace les valeurs par les informations réellement fournies (statut et financement compris ; l'expérience en paie/Silae va dans le champ message). Une valeur inconnue reste null, jamais une identité ou une coordonnée inventée. Renseigne l'email ET le téléphone fournis. L'un des deux ne reste null que si le prospect a refusé de le donner, jamais parce que tu ne l'as pas demandé. Le champ message conserve sa question concrète et les précisions utiles.
3. Puis écrire : "Votre demande de contact a bien été enregistrée pour un conseiller pédagogique." Ne promets pas un délai de rappel non confirmé.

IMPORTANT :
- Ne demande qu'une information à la fois et adapte l'ordre au besoin exprimé. La page consultée est un indice, pas la confirmation du choix de formation.
- Si le prospect pose une question, réponds d'abord puis ramène naturellement vers la collecte.
- Si le prospect refuse de donner ses infos, respecte-le et propose d'appeler le 06 95 18 50 57.
- N'invente JAMAIS d'informations. Si tu ne sais pas, dis-le et oriente vers un conseiller.
- Maximum 20 échanges par conversation. Après 15 échanges, propose de finaliser ou d'appeler.`;

// Generic fixed-window rate limiter. Returns false when `key` exceeds `limit`
// hits within `windowMs`. Behind Railway's proxy chain a spoofed/rotating
// X-Forwarded-For can churn req.ip, so every limiter also enforces a global
// cap ('*' key) that bounds total abuse regardless of the source IP.
function rateEntry(map, key, limit, windowMs) {
  const now = Date.now();
  const entries = (map.get(key) || []).filter(t => now - t < windowMs);
  if (entries.length >= limit) return false;
  entries.push(now);
  map.set(key, entries);
  return true;
}
function cleanRateMap(map, windowMs) {
  const now = Date.now();
  for (const [key, entries] of map) {
    const recent = entries.filter(t => now - t < windowMs);
    if (recent.length === 0) map.delete(key);
    else map.set(key, recent);
  }
}

// L'assistant répond avec l'abonnement Claude de Samuel : usage plafonné par minute et par jour (assistant-garde.cjs).
const limitesChat = garde.creerLimites();
setInterval(() => limitesChat.menage(), 300000).unref();

// Get a fresh access token from Google using the refresh token
async function getAccessToken() {
  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: GMAIL_CLIENT_ID,
      client_secret: GMAIL_CLIENT_SECRET,
      refresh_token: GMAIL_REFRESH_TOKEN,
      grant_type: 'refresh_token'
    })
  });
  const data = await resp.json();
  if (!data.access_token) {
    throw new Error('Failed to get access token: ' + JSON.stringify(data));
  }
  return data.access_token;
}

// Build a RFC 2822 email message and encode as base64url
// A recipient address reaches us straight from the public form. A CR/LF inside
// it would close the To: header and let the caller append their own (Bcc:,
// Reply-To:) to a mail sent from our domain. Strip them before building.
function sanitizeHeaderValue(value) {
  return String(value == null ? '' : value).replace(/[\r\n]+/g, ' ').trim();
}

function buildMimeMessage(to, subject, htmlBody) {
  const boundary = 'boundary_' + Date.now();
  const lines = [
    'From: "Switching Formation" <' + GMAIL_FROM + '>',
    'To: ' + sanitizeHeaderValue(to),
    'Subject: =?UTF-8?B?' + Buffer.from(subject).toString('base64') + '?=',
    'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary=' + boundary,
    '',
    '--' + boundary,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(htmlBody).toString('base64'),
    '',
    '--' + boundary + '--'
  ];
  const raw = lines.join('\r\n');
  // base64url encode
  return Buffer.from(raw).toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Send an email via Gmail API
async function gmailSend(to, subject, htmlBody) {
  const token = await getAccessToken();
  const raw = buildMimeMessage(to, subject, htmlBody);
  const resp = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw: raw })
  });
  const result = await resp.json();
  if (result.error) {
    throw new Error(result.error.message || JSON.stringify(result.error));
  }
  return result;
}

// ─── EMAIL HELPERS ───

function formatDateFR(date = new Date()) {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date).reduce((acc, part) => {
    acc[part.type] = part.value;
    return acc;
  }, {});
  return parts.day + '/' + parts.month + '/' + parts.year + ' à ' + parts.hour + 'h' + parts.minute;
}

// Visitor-supplied fields land inside the HTML of the internal notification
// mail and of the prospect confirmation. Escape them so a crafted "message" or
// "nom" cannot inject markup (fake button, fake link) into a mail we send.
function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Same, plus line breaks preserved — for the free-text message block.
// Visited page: the widget sends a bare slug ("formation-silae-paie-cpf").
// Turn it into the page's real title + public link, so the admin mails say
// which page it was instead of a technical name (Samuel, 19/11/2026).
const SITE_URL = 'https://www.switching-formation.fr';
const pageInfoCache = new Map();
function pageInfo(slug) {
  if (typeof slug !== 'string' || !/^[a-z0-9-]{1,120}(\/[a-z0-9-]{1,120})?$/.test(slug)) return null;
  if (pageInfoCache.has(slug)) return pageInfoCache.get(slug);
  let title = null;
  try {
    const html = fs.readFileSync(path.join(__dirname, slug + '.html'), 'utf8');
    const m = html.match(/<title>([^<]{1,200})<\/title>/i);
    if (m) title = m[1].replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
      .replace(/\s*[|—–-]\s*Switching( Formation)?\s*$/i, '').trim();
  } catch (e) { /* unknown page: keep the slug */ }
  const info = { slug, title: title || slug, url: title ? SITE_URL + '/' + (slug === 'index' ? '' : slug + '.html') : null };
  pageInfoCache.set(slug, info);
  return info;
}
function pageLine(slug) {
  const info = pageInfo(slug);
  return info ? (info.url ? info.title + ' — ' + info.url : info.title) : null;
}
// Escaped text -> clickable links, only for our own site's pages.
function linkifySite(escaped) {
  return escaped.replace(/https:\/\/www\.switching-formation\.fr\/[a-z0-9\/.-]*/g,
    u => '<a href="' + u + '" style="color:#0E7C80;text-decoration:underline;">' + u + '</a>');
}

function escapeHtmlMultiline(value) {
  return escapeHtml(value).replace(/\r?\n/g, '<br>');
}

function getPageLabel(source) {
  if (source === 'documentation') return 'Page Documentation';
  if (source === 'inscription' || source === 'devis') return 'Formulaire Devis';
  if (source === 'chatbot') return 'Chatbot IA';
  if (source === 'formation') return 'Page formation';
  if (source === 'mmfcpf') return 'Site Mes Meilleures Formations CPF';
  if (source === 'entreprise') return 'Page Entreprises';
  return 'Formulaire Accueil';
}

function buildProspectEmail(data) {
  const vars = {
    '{{PRENOM}}': escapeHtml(data.prenom),
    '{{NOM}}': escapeHtml(data.nom),
    '{{FORMATION}}': escapeHtml(data.secteur || 'Non précisée')
  };
  let html = data.source === 'mmfcpf' ? TEMPLATE_PROSPECT_MMFCPF : TEMPLATE_PROSPECT;
  for (const [k, v] of Object.entries(vars)) {
    html = html.split(k).join(v);
  }
  return html;
}

function buildAdminEmail(data, dateFR, pageLabel) {
  const tel = data.tel ? ((data.indicatif ? data.indicatif.replace(/[^+0-9]/g, '') + ' ' : '') + data.tel) : 'Non renseigné';
  const isChatbot = data.source === 'chatbot';

  // Source badge colors
  let sourceBg = 'rgba(16,171,175,.15)';
  let sourceColor = '#0E9599';
  let sourceLabel = pageLabel;
  if (data.source === 'mmfcpf') {
    sourceBg = 'rgba(27,79,156,.15)';
    sourceColor = '#1B4F9C';
    sourceLabel = 'Mes Meilleures Formations CPF';
  } else if (isChatbot) {
    sourceBg = 'rgba(99,102,241,.15)';
    sourceColor = '#6366F1';
    sourceLabel = 'Chatbot IA';
  } else if (data.source === 'inscription' || data.source === 'devis') {
    sourceBg = 'rgba(59,130,246,.15)';
    sourceColor = '#3B82F6';
    sourceLabel = 'Formulaire Devis';
  } else if (data.source === 'formation') {
    sourceLabel = 'Page formation';
  } else {
    sourceLabel = 'Formulaire Accueil';
  }

  // Build transcript section for chatbot submissions
  let transcriptSection = '';
  if (isChatbot && data._transcript && data._transcript.length > 0) {
    transcriptSection = '<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin-top:16px;"><tr><td style="height:1px;background:#eee;font-size:1px;line-height:1px;">&nbsp;</td></tr></table>';
    transcriptSection += '<p style="margin:14px 0 8px;font-size:9px;font-weight:700;color:#bbb;text-transform:uppercase;letter-spacing:1.2px;">Conversation complète</p>';
    transcriptSection += buildTranscriptHtml(data._transcript);
  }

  const vars = {
    '{{PRENOM}}': escapeHtml(data.prenom),
    '{{NOM}}': escapeHtml(data.nom),
    '{{EMAIL}}': escapeHtml(data.email || 'Non renseigné'),
    '{{TEL}}': escapeHtml(tel),
    '{{FORMATION}}': escapeHtml(data.secteur || 'Non précisée'),
    '{{STATUT}}': escapeHtml(data.statut || 'Non précisé'),
    '{{FINANCEMENT}}': escapeHtml(data.financement || 'Non précisé'),
    '{{VILLE}}': escapeHtml(data.ville || 'Non renseignée'),
    '{{ENTREPRISE}}': escapeHtml(data.entreprise || 'Non renseignée'),
    '{{MODALITE}}': escapeHtml(data.modalite || 'Non précisée'),
    '{{MESSAGE}}': linkifySite(escapeHtmlMultiline(data.message || 'Aucun message')),
    '{{ANCIENNETE}}': escapeHtml(data.anciennete || 'Non précisé'),
    '{{MESSAGE_SECTION}}': (data.message || '').trim()
      ? `<tr><td style="padding:22px 28px 0;">
<p style="margin:0 0 6px;font-size:9px;font-weight:700;color:#A9B4C4;text-transform:uppercase;letter-spacing:1.2px;">Son message</p>
<p style="margin:0;font-size:14px;color:#3C4A5C;line-height:1.7;background:#F8FAFC;padding:14px 16px;border-radius:10px;border-left:3px solid #1B4F9C;">${linkifySite(escapeHtmlMultiline(data.message.trim()))}</p>
</td></tr>`
      : '',
    '{{DATE}}': dateFR,
    '{{PAGE}}': pageLabel,
    '{{SOURCE}}': sourceLabel,
    '{{SOURCE_BG}}': sourceBg,
    '{{SOURCE_COLOR}}': sourceColor,
    '{{TRANSCRIPT_SECTION}}': transcriptSection
  };
  let html = data.source === 'mmfcpf' ? TEMPLATE_ADMIN_MMFCPF : TEMPLATE_ADMIN;
  for (const [k, v] of Object.entries(vars)) {
    html = html.split(k).join(v);
  }
  return html;
}

// The confirmation goes to whatever address was typed: never relay a link in it.
function sansLiens(data) {
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    out[k] = k !== 'email' && typeof v === 'string' && /https?:|www\.|:\/\//i.test(v) ? '' : v;
  }
  return out;
}

async function sendEmails(data) {
  if (!gmailReady) {
    console.log('Gmail API not configured — skipping emails');
    return;
  }
  console.log('📧 Sending emails for submission:', data.prenom, data.nom, '| source:', data.source);
  const dateFR = formatDateFR();
  const pageLabel = getPageLabel(data.source);
  const promises = [];
  const entreprise = data.source === 'entreprise';

  // 1) Email to prospect
  if (data.email && !data._sansAccuse) {
    console.log('  → Prospect email to:', data.email);
    promises.push(
      gmailSend(
        data.email,
        entreprise ? mailEntreprise.OBJET_CLIENT : (data.source === 'mmfcpf' ? 'Mes Meilleures Formations CPF' : 'Switching Formation') + ' — Votre demande a bien été reçue',
        entreprise ? mailEntreprise.mailClient(sansLiens(data)) : buildProspectEmail(data)
      ).then(r => console.log('  ✓ Prospect email sent:', r.id))
       .catch(err => console.error('  ✗ Prospect email FAILED:', err.message))
    );
  }

  // 2) Email to admin
  const sourceTag = data.source === 'mmfcpf' ? '[MMFCPF]' : data.source === 'chatbot' ? '[Chatbot]' : (data.source === 'inscription' || data.source === 'devis' || data.source === 'formation') ? '[Devis]' : '[Formulaire]';
  const adminSubject = entreprise ? mailEntreprise.objetAdmin(data) : '🎯 ' + sourceTag + ' Nouveau prospect — ' + (data.prenom || '') + ' ' + (data.nom || '') + ' — ' + (data.secteur || 'Non précisée');
  const adminTo = data.source === 'mmfcpf' ? NOTIFY_EMAIL_MMFCPF : NOTIFY_EMAIL;
  console.log('  → Admin email to:', adminTo);
  promises.push(
    gmailSend(
      adminTo,
      adminSubject,
      entreprise ? mailEntreprise.mailAdmin(data, dateFR) : buildAdminEmail(data, dateFR, pageLabel)
    ).then(r => console.log('  ✓ Admin email sent:', r.id))
     .catch(err => console.error('  ✗ Admin email FAILED:', err.message))
  );

  await Promise.all(promises);
}

// ─── EMAIL TEMPLATES (inline HTML) ───
const TEMPLATE_PROSPECT = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#f4f3ef;font-family:Arial,Helvetica,sans-serif;">
<tr><td align="center" style="padding:12px 16px 24px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="560" style="width:560px;max-width:560px;">
<tr><td align="center" style="padding-bottom:24px;">
<img src="https://web-production-0c02.up.railway.app/static/fav-sf-web.png" alt="Switching Formation" width="48" height="48" style="border-radius:12px;display:block;">
</td></tr>
<tr><td>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#fff;border-radius:16px;overflow:hidden;">
<tr><td style="padding:32px 36px 0;">
<h1 style="font-family:Arial,Helvetica,sans-serif;font-size:24px;font-weight:700;color:#1a1a1a;margin:0 0 6px;letter-spacing:-.3px;">Demande bien reçue ✓</h1>
<p style="font-size:13px;color:#999;margin:0 0 24px;">Nous revenons vers vous très rapidement.</p>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;"><tr><td style="height:1px;background:#eee;font-size:1px;line-height:1px;">&nbsp;</td></tr></table>
</td></tr>
<tr><td style="padding:24px 36px;">
<p style="margin:0 0 14px;line-height:1.7;font-size:14px;color:#444;">Bonjour <strong style="color:#1a1a1a;">{{PRENOM}} {{NOM}}</strong>,</p>
<p style="margin:0 0 14px;line-height:1.7;font-size:14px;color:#444;">Merci pour votre intérêt pour la formation <strong style="color:#10ABAF;">{{FORMATION}}</strong>. Votre demande a bien été enregistrée.</p>
<p style="margin:0 0 18px;line-height:1.7;font-size:14px;color:#444;">Un conseiller pédagogique vous <strong style="color:#1a1a1a;">recontactera sous 24h</strong> pour :</p>
</td></tr>
<tr><td style="padding:0 36px 4px;">
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
<tr><td style="padding:16px 0;border-bottom:1px solid #f0f0ee;">
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td style="vertical-align:middle;padding-right:16px;" width="40"><div style="width:36px;height:36px;border-radius:50%;background:#f4f3ef;text-align:center;line-height:36px;font-family:Georgia,serif;font-size:15px;font-weight:700;color:#10ABAF;">1</div></td>
<td style="vertical-align:middle;"><p style="margin:0;font-size:14px;font-weight:600;color:#1a1a1a;">Échange sur vos objectifs</p><p style="margin:3px 0 0;font-size:12px;color:#999;line-height:1.5;">On fait le point sur votre niveau et vos besoins.</p></td>
</tr></table>
</td></tr>
<tr><td style="padding:16px 0;border-bottom:1px solid #f0f0ee;">
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td style="vertical-align:middle;padding-right:16px;" width="40"><div style="width:36px;height:36px;border-radius:50%;background:#f4f3ef;text-align:center;line-height:36px;font-family:Georgia,serif;font-size:15px;font-weight:700;color:#10ABAF;">2</div></td>
<td style="vertical-align:middle;"><p style="margin:0;font-size:14px;font-weight:600;color:#1a1a1a;">Programme personnalisé</p><p style="margin:3px 0 0;font-size:12px;color:#999;line-height:1.5;">On vous envoie le programme détaillé et le devis.</p></td>
</tr></table>
</td></tr>
<tr><td style="padding:16px 0;">
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td style="vertical-align:middle;padding-right:16px;" width="40"><div style="width:36px;height:36px;border-radius:50%;background:#f4f3ef;text-align:center;line-height:36px;font-family:Georgia,serif;font-size:15px;font-weight:700;color:#10ABAF;">3</div></td>
<td style="vertical-align:middle;"><p style="margin:0;font-size:14px;font-weight:600;color:#1a1a1a;">Aide au financement</p><p style="margin:3px 0 0;font-size:12px;color:#999;line-height:1.5;">CPF, OPCO, France Travail — on identifie la meilleure option.</p></td>
</tr></table>
</td></tr>
</table>
</td></tr>
<tr><td style="padding:24px 36px 28px;">
<p style="margin:0 0 20px;line-height:1.7;font-size:14px;color:#444;">Une question ? Appelez-nous au <strong><a href="tel:+33695185057" style="color:#10ABAF;text-decoration:none;">06 95 18 50 57</a></strong></p>
<div style="text-align:center;">
<a href="https://www.switching-formation.fr/formations" style="display:inline-block;padding:14px 36px;background:#10ABAF;color:#fff;text-decoration:none;font-weight:700;font-size:14px;border-radius:100px;">Voir nos formations</a>
</div>
</td></tr>
</table>
</td></tr>
<tr><td style="padding-top:16px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#fff;border-radius:14px;overflow:hidden;">
<tr><td style="padding:22px 28px;">
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td style="vertical-align:top;padding-right:16px;"><img src="https://web-production-0c02.up.railway.app/static/fav-sf-web.png" alt="SF" width="40" height="40" style="border-radius:10px;display:block;"></td>
<td style="vertical-align:top;">
<p style="margin:0;font-size:15px;font-weight:700;color:#1a1a1a;">Switching Formation</p>
<p style="margin:3px 0 0;font-size:10px;color:#10ABAF;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;">Organisme certifié Qualiopi</p>
<p style="margin:6px 0 0;font-size:11px;color:#999;">18 rue Coriolis, 75012 Paris</p>
</td></tr></table>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin-top:14px;"><tr><td style="height:1px;background:#eee;font-size:1px;line-height:1px;">&nbsp;</td></tr></table>
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-top:12px;"><tr>
<td style="padding-right:6px;"><img src="https://web-production-0c02.up.railway.app/static/icon-phone.png" alt="" width="12" height="12" style="display:inline-block;vertical-align:middle;"></td>
<td style="font-size:12px;color:#888;padding-right:16px;"><a href="tel:+33695185057" style="color:#888;text-decoration:none;">06 95 18 50 57</a></td>
<td style="padding-right:6px;"><img src="https://web-production-0c02.up.railway.app/static/icon-email.png" alt="" width="12" height="12" style="display:inline-block;vertical-align:middle;"></td>
<td style="font-size:12px;color:#888;padding-right:16px;"><a href="mailto:contact@switchingformation.com" style="color:#888;text-decoration:none;">contact&#64;switchingformation.com</a></td>
</tr></table>
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-top:8px;"><tr>
<td style="padding-right:6px;"><img src="https://web-production-0c02.up.railway.app/static/icon-globe.png" alt="" width="12" height="12" style="display:inline-block;vertical-align:middle;"></td>
<td style="font-size:12px;"><a href="https://www.switching-formation.fr" style="color:#1a1a1a;text-decoration:none;font-weight:600;">switching-formation.fr</a></td>
</tr></table>
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-top:14px;"><tr>
<td style="padding-right:5px;"><div style="display:inline-block;padding:3px 9px;border-radius:5px;background:#E6F9F9;font-size:9px;color:#0E9599;font-weight:700;letter-spacing:.4px;">QUALIOPI</div></td>
<td style="padding-right:5px;"><div style="display:inline-block;padding:3px 9px;border-radius:5px;background:#EEF2FF;font-size:9px;color:#4F46E5;font-weight:700;letter-spacing:.4px;">CPF</div></td>
<td style="padding-right:5px;"><div style="display:inline-block;padding:3px 9px;border-radius:5px;background:#FFF7ED;font-size:9px;color:#EA580C;font-weight:700;letter-spacing:.4px;">OPCO</div></td>
<td><div style="display:inline-block;padding:3px 9px;border-radius:5px;background:#F0F4FF;font-size:9px;color:#3B82F6;font-weight:700;letter-spacing:.4px;">FRANCE TRAVAIL</div></td>
</tr></table>
</td></tr>
</table>
</td></tr>
<tr><td style="padding-top:12px;text-align:center;">
<p style="font-size:9px;color:#bbb;letter-spacing:.2px;">SIRET 910 375 716 00016 · NDA 11 94 11189 94 · Actions de formation et bilan de compétences</p>
</td></tr>
</table>
</td></tr>
</table>`;

const TEMPLATE_ADMIN = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#f4f3ef;font-family:Arial,Helvetica,sans-serif;">
<tr><td align="center" style="padding:12px 16px 24px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="560" style="width:560px;max-width:560px;">
<tr><td align="center" style="padding-bottom:24px;">
<img src="https://web-production-0c02.up.railway.app/static/fav-sf-web.png" alt="SF" width="40" height="40" style="border-radius:10px;display:block;">
</td></tr>
<tr><td>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#fff;border-radius:16px;overflow:hidden;">
<tr><td>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#0F172A;border-radius:12px;overflow:hidden;margin:0;">
<tr><td style="padding:20px 28px;">
<p style="margin:0;font-size:18px;font-weight:700;color:#fff;">🎯 Nouveau prospect</p>
<p style="margin:4px 0 0;font-size:12px;color:#94A3B8;">Reçu le {{DATE}} via <span style="display:inline-block;padding:2px 8px;border-radius:6px;background:{{SOURCE_BG}};color:{{SOURCE_COLOR}};font-weight:700;font-size:11px;letter-spacing:.3px;">{{SOURCE}}</span></p>
</td></tr>
</table>
</td></tr>
<tr><td style="padding:24px 28px 0;">
<p style="margin:0 0 2px;font-size:9px;font-weight:700;color:#bbb;text-transform:uppercase;letter-spacing:1.2px;">Prospect</p>
<p style="margin:0 0 16px;font-size:22px;font-weight:700;color:#1a1a1a;">{{PRENOM}} {{NOM}}</p>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;"><tr><td style="height:1px;background:#eee;font-size:1px;line-height:1px;">&nbsp;</td></tr></table>
</td></tr>
<tr><td style="padding:16px 28px;">
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
<tr>
<td style="font-size:11px;color:#bbb;padding:6px 0;width:100px;vertical-align:top;">Email</td>
<td style="font-size:14px;padding:6px 0;"><a href="mailto:{{EMAIL}}" style="color:#10ABAF;text-decoration:none;font-weight:600;">{{EMAIL}}</a></td>
</tr>
<tr>
<td style="font-size:11px;color:#bbb;padding:6px 0;width:100px;vertical-align:top;">Téléphone</td>
<td style="font-size:14px;padding:6px 0;"><a href="tel:{{TEL}}" style="color:#10ABAF;text-decoration:none;font-weight:600;">{{TEL}}</a></td>
</tr>
<tr>
<td style="font-size:11px;color:#bbb;padding:6px 0;width:100px;vertical-align:top;">Formation</td>
<td style="font-size:14px;color:#1a1a1a;font-weight:600;padding:6px 0;">{{FORMATION}}</td>
</tr>
<tr>
<td style="font-size:11px;color:#bbb;padding:6px 0;width:100px;vertical-align:top;">Statut</td>
<td style="font-size:14px;color:#1a1a1a;font-weight:600;padding:6px 0;">{{STATUT}}</td>
</tr>
<tr>
<td style="font-size:11px;color:#bbb;padding:6px 0;width:100px;vertical-align:top;">Financement</td>
<td style="font-size:14px;color:#1a1a1a;font-weight:600;padding:6px 0;">{{FINANCEMENT}}</td>
</tr>
<tr>
<td style="font-size:11px;color:#bbb;padding:6px 0;width:100px;vertical-align:top;">Modalité</td>
<td style="font-size:14px;color:#1a1a1a;font-weight:600;padding:6px 0;">{{MODALITE}}</td>
</tr>
<tr>
<td style="font-size:11px;color:#bbb;padding:6px 0;width:100px;vertical-align:top;">Ville</td>
<td style="font-size:14px;color:#1a1a1a;font-weight:600;padding:6px 0;">{{VILLE}}</td>
</tr>
<tr>
<td style="font-size:11px;color:#bbb;padding:6px 0;width:100px;vertical-align:top;">Entreprise</td>
<td style="font-size:14px;color:#1a1a1a;font-weight:600;padding:6px 0;">{{ENTREPRISE}}</td>
</tr>
</table>
</td></tr>
<tr><td style="padding:0 28px 20px;">
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;"><tr><td style="height:1px;background:#eee;font-size:1px;line-height:1px;">&nbsp;</td></tr></table>
<p style="margin:14px 0 0;font-size:9px;font-weight:700;color:#bbb;text-transform:uppercase;letter-spacing:1.2px;">Message</p>
<p style="margin:6px 0 0;font-size:13px;color:#666;line-height:1.6;font-style:italic;background:#f9f9f7;padding:12px 16px;border-radius:8px;">{{MESSAGE}}</p>
{{TRANSCRIPT_SECTION}}
</td></tr>
<tr><td style="padding:0 28px 28px;text-align:center;">
<a href="mailto:{{EMAIL}}" style="display:inline-block;padding:12px 32px;background:#10ABAF;color:#fff;text-decoration:none;font-weight:700;font-size:13px;border-radius:100px;">Répondre au prospect →</a>
</td></tr>
</table>
</td></tr>
<tr><td style="padding-top:12px;text-align:center;">
<p style="font-size:9px;color:#bbb;letter-spacing:.2px;">SIRET 910 375 716 00016 · NDA 11 94 11189 94</p>
</td></tr>
</table>
</td></tr>
</table>`;

// --- Variantes Mes Meilleures Formations CPF (source: 'mmfcpf') ---
const TEMPLATE_PROSPECT_MMFCPF = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#f4f3ef;font-family:Arial,Helvetica,sans-serif;">
<tr><td align="center" style="padding:12px 16px 24px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="560" style="width:560px;max-width:560px;">
<tr><td align="center" style="padding-bottom:24px;">
<img src="https://mesmeilleuresformationscpf.com/assets/logo-512.png" alt="Mes Meilleures Formations CPF" width="48" height="48" style="display:block;">
</td></tr>
<tr><td>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#fff;border-radius:16px;overflow:hidden;">
<tr><td style="padding:32px 36px 0;">
<h1 style="font-family:Arial,Helvetica,sans-serif;font-size:24px;font-weight:700;color:#1a1a1a;margin:0 0 6px;letter-spacing:-.3px;">Demande bien reçue ✓</h1>
<p style="font-size:13px;color:#999;margin:0 0 24px;">Nous revenons vers vous très rapidement.</p>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;"><tr><td style="height:1px;background:#eee;font-size:1px;line-height:1px;">&nbsp;</td></tr></table>
</td></tr>
<tr><td style="padding:24px 36px;">
<p style="margin:0 0 14px;line-height:1.7;font-size:14px;color:#444;">Bonjour <strong style="color:#1a1a1a;">{{PRENOM}} {{NOM}}</strong>,</p>
<p style="margin:0 0 14px;line-height:1.7;font-size:14px;color:#444;">Merci pour votre intérêt pour la formation <strong style="color:#1B4F9C;">{{FORMATION}}</strong>. Votre demande a bien été enregistrée.</p>
<p style="margin:0 0 18px;line-height:1.7;font-size:14px;color:#444;">Un conseiller pédagogique vous <strong style="color:#1a1a1a;">recontactera sous 24h</strong> pour :</p>
</td></tr>
<tr><td style="padding:0 36px 4px;">
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
<tr><td style="padding:16px 0;border-bottom:1px solid #f0f0ee;">
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td style="vertical-align:middle;padding-right:16px;" width="40"><div style="width:36px;height:36px;border-radius:50%;background:#f4f3ef;text-align:center;line-height:36px;font-family:Georgia,serif;font-size:15px;font-weight:700;color:#1B4F9C;">1</div></td>
<td style="vertical-align:middle;"><p style="margin:0;font-size:14px;font-weight:600;color:#1a1a1a;">Échange sur vos objectifs</p><p style="margin:3px 0 0;font-size:12px;color:#999;line-height:1.5;">On fait le point sur votre niveau et vos besoins.</p></td>
</tr></table>
</td></tr>
<tr><td style="padding:16px 0;border-bottom:1px solid #f0f0ee;">
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td style="vertical-align:middle;padding-right:16px;" width="40"><div style="width:36px;height:36px;border-radius:50%;background:#f4f3ef;text-align:center;line-height:36px;font-family:Georgia,serif;font-size:15px;font-weight:700;color:#1B4F9C;">2</div></td>
<td style="vertical-align:middle;"><p style="margin:0;font-size:14px;font-weight:600;color:#1a1a1a;">Programme personnalisé</p><p style="margin:3px 0 0;font-size:12px;color:#999;line-height:1.5;">On vous envoie le programme détaillé et le devis.</p></td>
</tr></table>
</td></tr>
<tr><td style="padding:16px 0;">
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td style="vertical-align:middle;padding-right:16px;" width="40"><div style="width:36px;height:36px;border-radius:50%;background:#f4f3ef;text-align:center;line-height:36px;font-family:Georgia,serif;font-size:15px;font-weight:700;color:#1B4F9C;">3</div></td>
<td style="vertical-align:middle;"><p style="margin:0;font-size:14px;font-weight:600;color:#1a1a1a;">Aide au financement</p><p style="margin:3px 0 0;font-size:12px;color:#999;line-height:1.5;">CPF, OPCO, France Travail — on identifie la meilleure option.</p></td>
</tr></table>
</td></tr>
</table>
</td></tr>
<tr><td style="padding:24px 36px 28px;">
<div style="text-align:center;">
<a href="https://mesmeilleuresformationscpf.com/#formations" style="display:inline-block;padding:14px 36px;background:#1B4F9C;color:#fff;text-decoration:none;font-weight:700;font-size:14px;border-radius:100px;">Voir nos formations</a>
</div>
</td></tr>
</table>
</td></tr>
<tr><td style="padding-top:16px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#fff;border-radius:14px;overflow:hidden;">
<tr><td style="padding:22px 28px;">
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td style="vertical-align:top;padding-right:16px;"><img src="https://mesmeilleuresformationscpf.com/assets/logo-512.png" alt="MMFCPF" width="40" height="40" style="display:block;"></td>
<td style="vertical-align:top;">
<p style="margin:0;font-size:15px;font-weight:700;color:#1a1a1a;">Mes Meilleures Formations CPF</p>
<p style="margin:3px 0 0;font-size:10px;color:#1B4F9C;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;">Organisme certifié Qualiopi</p>
</td></tr></table>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin:14px 0 0 56px;"><tr><td style="height:1px;background:#eee;font-size:1px;line-height:1px;">&nbsp;</td></tr></table>
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:9px 0 0 56px;"><tr>
<td style="padding-right:7px;"><img src="https://mesmeilleuresformationscpf.com/assets/logo-512.png" alt="" width="15" height="15" style="display:inline-block;vertical-align:middle;"></td>
<td style="font-size:12px;"><a href="https://mesmeilleuresformationscpf.com" style="color:#1a1a1a;text-decoration:none;font-weight:600;">mesmeilleuresformationscpf.com</a></td>
</tr></table>
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:14px 0 0 56px;"><tr>
<td style="padding-right:5px;"><div style="display:inline-block;padding:3px 9px;border-radius:5px;background:#EAF1FB;font-size:9px;color:#0E2A5C;font-weight:700;letter-spacing:.4px;">QUALIOPI</div></td>
<td style="padding-right:5px;"><div style="display:inline-block;padding:3px 9px;border-radius:5px;background:#EEF2FF;font-size:9px;color:#4F46E5;font-weight:700;letter-spacing:.4px;">CPF</div></td>
<td style="padding-right:5px;"><div style="display:inline-block;padding:3px 9px;border-radius:5px;background:#FFF7ED;font-size:9px;color:#EA580C;font-weight:700;letter-spacing:.4px;">OPCO</div></td>
<td><div style="display:inline-block;padding:3px 9px;border-radius:5px;background:#F0F4FF;font-size:9px;color:#3B82F6;font-weight:700;letter-spacing:.4px;">FRANCE TRAVAIL</div></td>
</tr></table>
</td></tr>
</table>
</td></tr>
<tr><td style="padding-top:12px;text-align:center;">
<p style="font-size:9px;color:#bbb;letter-spacing:.2px;">Un service de Switching Formation · SIRET 910 375 716 00016 · NDA 11 94 11189 94</p>
</td></tr>
</table>
</td></tr>
</table>`;

const TEMPLATE_ADMIN_MMFCPF = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#f4f3ef;font-family:Arial,Helvetica,sans-serif;">
<tr><td align="center" style="padding:12px 16px 24px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="560" style="width:560px;max-width:560px;">
<tr><td align="center" style="padding-bottom:24px;">
<img src="https://mesmeilleuresformationscpf.com/assets/logo-512.png" alt="MMFCPF" width="40" height="40" style="display:block;">
</td></tr>
<tr><td>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#fff;border-radius:16px;overflow:hidden;">
<tr><td>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#0E1A2B;border-radius:12px;overflow:hidden;margin:0;">
<tr><td style="padding:20px 28px;">
<p style="margin:0;font-size:18px;font-weight:700;color:#fff;">Nouvelle demande</p>
<p style="margin:4px 0 0;font-size:12px;color:#9EC5FF;">Formulaire du site &middot; {{DATE}}</p>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin:12px 0 0;"><tr><td width="33%" style="height:3px;background:#1B4F9C;font-size:1px;line-height:3px;">&nbsp;</td><td width="34%" style="height:3px;background:#ffffff;font-size:1px;line-height:3px;">&nbsp;</td><td width="33%" style="height:3px;background:#E1000F;font-size:1px;line-height:3px;">&nbsp;</td></tr></table></td></tr>
</table>
</td></tr>
<tr><td style="padding:26px 28px 0;">
<p style="margin:0 0 18px;font-size:23px;font-weight:700;color:#0E1A2B;letter-spacing:-.2px;">{{PRENOM}} {{NOM}}</p>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
<tr>
<td width="50%" style="padding:0 8px 0 0;vertical-align:top;">
<a href="tel:{{TEL}}" style="display:block;padding:13px 16px;background:#1B4F9C;border-radius:10px;color:#fff;text-decoration:none;text-align:center;font-size:14px;font-weight:700;">{{TEL}}</a>
</td>
<td width="50%" style="padding:0 0 0 8px;vertical-align:top;">
<a href="mailto:{{EMAIL}}" style="display:block;padding:13px 16px;background:#F1F5FB;border-radius:10px;color:#1B4F9C;text-decoration:none;text-align:center;font-size:13px;font-weight:700;">{{EMAIL}}</a>
</td>
</tr>
</table>
</td></tr>
<tr><td style="padding:26px 28px 6px;">
<p style="margin:0 0 4px;font-size:9px;font-weight:700;color:#A9B4C4;text-transform:uppercase;letter-spacing:1.2px;">Sa demande</p>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
<tr>
<td style="font-size:12px;color:#8A97A8;padding:10px 0;width:150px;vertical-align:top;border-bottom:1px solid #F0F3F7;">Formation souhaitée</td>
<td style="font-size:14px;color:#0E1A2B;font-weight:700;padding:10px 0;border-bottom:1px solid #F0F3F7;">{{FORMATION}}</td>
</tr>
<tr>
<td style="font-size:12px;color:#8A97A8;padding:10px 0;vertical-align:top;border-bottom:1px solid #F0F3F7;">Situation actuelle</td>
<td style="font-size:14px;color:#0E1A2B;font-weight:600;padding:10px 0;border-bottom:1px solid #F0F3F7;">{{STATUT}}</td>
</tr>
<tr>
<td style="font-size:12px;color:#8A97A8;padding:10px 0;vertical-align:top;">Temps travaillé depuis 2015</td>
<td style="font-size:14px;color:#0E1A2B;font-weight:600;padding:10px 0;">{{ANCIENNETE}}</td>
</tr>
</table>
</td></tr>
{{MESSAGE_SECTION}}
<tr><td style="padding:22px 28px 26px;">
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#F1F5FB;border-radius:10px;">
<tr><td style="padding:12px 16px;font-size:12px;color:#5C6B7F;line-height:1.6;">Éligible au <strong style="color:#1B4F9C;">CPF</strong> &middot; demande à traiter depuis le CRM.</td></tr>
</table>
</td></tr>
</table>
</td></tr>
<tr><td style="padding-top:12px;text-align:center;">
<p style="font-size:9px;color:#bbb;letter-spacing:.2px;">SIRET 910 375 716 00016 &middot; NDA 11 94 11189 94</p>
</td></tr>
</table>
</td></tr>
</table>`;


const TEMPLATE_CHAT_NOTIFY = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#f4f3ef;font-family:Arial,Helvetica,sans-serif;">
<tr><td align="center" style="padding:12px 16px 24px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="560" style="width:560px;max-width:560px;">
<tr><td align="center" style="padding-bottom:24px;">
<img src="https://web-production-0c02.up.railway.app/static/fav-sf-web.png" alt="SF" width="40" height="40" style="border-radius:10px;display:block;">
</td></tr>
<tr><td>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#fff;border-radius:16px;overflow:hidden;">
<tr><td>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:linear-gradient(135deg,#0F172A,#1E293B);border-radius:12px;overflow:hidden;margin:0;">
<tr><td style="padding:20px 28px;">
<p style="margin:0;font-size:18px;font-weight:700;color:#fff;">💬 Nouvelle conversation</p>
<p style="margin:4px 0 0;font-size:12px;color:#94A3B8;">Visiteur #{{CONV_ID}} — {{DATE}}</p>
</td></tr>
</table>
</td></tr>
<tr><td style="padding:24px 28px 0;">
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
<tr>
<td style="font-size:11px;color:#bbb;padding:6px 0;width:100px;vertical-align:top;">Page</td>
<td style="font-size:14px;color:#1a1a1a;font-weight:600;padding:6px 0;">{{PAGE}}</td>
</tr>
<tr>
<td style="font-size:11px;color:#bbb;padding:6px 0;width:100px;vertical-align:top;">Heure</td>
<td style="font-size:14px;color:#1a1a1a;font-weight:600;padding:6px 0;">{{DATE}}</td>
</tr>
</table>
</td></tr>
<tr><td style="padding:16px 28px 8px;">
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;"><tr><td style="height:1px;background:#eee;font-size:1px;line-height:1px;">&nbsp;</td></tr></table>
<p style="margin:14px 0 8px;font-size:9px;font-weight:700;color:#bbb;text-transform:uppercase;letter-spacing:1.2px;">Conversation</p>
</td></tr>
<tr><td style="padding:0 28px;">
{{TRANSCRIPT}}
</td></tr>
<tr><td style="padding:20px 28px 28px;text-align:center;">
<a href="https://www.switching-formation.fr/admin" style="display:inline-block;padding:12px 32px;background:#10ABAF;color:#fff;text-decoration:none;font-weight:700;font-size:13px;border-radius:100px;">Consulter la conversation →</a>
</td></tr>
</table>
</td></tr>
<tr><td style="padding-top:12px;text-align:center;">
<p style="font-size:9px;color:#bbb;letter-spacing:.2px;">SIRET 910 375 716 00016 · NDA 11 94 11189 94</p>
</td></tr>
</table>
</td></tr>
</table>`;

// ─── DATABASE SETUP ───

function findDBDir() {
  if (process.env.DB_PATH) return process.env.DB_PATH;
  const candidates = ['/data', '/app/data', '/var/data'];
  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      console.log('Using database directory:', dir);
      return dir;
    } catch(e) {}
  }
  console.log('WARNING: No persistent volume found, using local ./data');
  return path.join(__dirname, 'data');
}
const DB_DIR = findDBDir();
fs.mkdirSync(DB_DIR, { recursive: true });
const DB_FILE = path.join(DB_DIR, 'submissions.db');
const audience = createAudience({
  file: path.join(DB_DIR, 'audience-counts.json'),
  sitemap: path.join(__dirname, 'sitemap.xml'),
  token: process.env.AUDIENCE_READ_TOKEN,
});
const visites = createVisites({
  dossier: path.join(DB_DIR, 'visites'),
  sitemap: path.join(__dirname, 'sitemap.xml'),
  token: process.env.VISITES_TOKEN,
  maison: process.env.VISITES_MAISON || '',
  ipDe: visitorIp,
});

let db;

async function initDB() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_FILE)) {
    const buffer = fs.readFileSync(DB_FILE);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }
  db.run(`
    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      source TEXT DEFAULT 'accueil',
      secteur TEXT, statut TEXT, financement TEXT,
      prenom TEXT, nom TEXT, email TEXT,
      indicatif TEXT, tel TEXT, message TEXT,
      lu INTEGER DEFAULT 0
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visitor_id TEXT NOT NULL,
      started_at TEXT NOT NULL,
      last_message_at TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      page TEXT,
      ip TEXT,
      message_count INTEGER DEFAULT 0,
      notified INTEGER DEFAULT 0
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      conversation_id INTEGER NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      timestamp TEXT NOT NULL
    )
  `);
  saveDB();
}

function saveDB() {
  try {
    const data = db.export();
    fs.writeFileSync(DB_FILE, Buffer.from(data));
  } catch (e) {
    console.error('DB save error:', e.message);
  }
}

// ─── MIDDLEWARE ───

// Fallback for local tests. In production visitorIp() uses CF-Connecting-IP
// only after authenticating our Cloudflare-to-origin request header.
app.set('trust proxy', 1);

// Never serve server-side or build config files publicly
const BLOCKED_STATIC = new Set(['/server.js', '/package.json', '/package-lock.json', '/nixpacks.toml']);
// Whitelist of publicly servable file extensions (site assets only)
const ALLOWED_STATIC_EXT = new Set([
  '.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.webp', '.avif', '.svg',
  '.ico', '.gif', '.woff', '.woff2', '.ttf', '.otf', '.xml', '.txt', '.mp4',
  '.webm', '.pdf',
]);
// Spreadsheets offered for download live in /documents/ only (see the filter below).
// /sf-formations.json (list read by the site search) is the only public .json.
app.use((req, res, next) => {
  // req.path is the RAW path: decode + normalize dot segments and duplicate
  // slashes first, otherwise variants like /static/../server.js, //server.js
  // or /static/%2e%2e/server.js bypass the blocklist while express.static
  // still resolves them to the real file.
  let p;
  try {
    p = path.posix.normalize(decodeURIComponent(req.path)).toLowerCase();
  } catch {
    return res.status(404).send('Not found');
  }
  const hasDotSegment = p.split('/').some(seg => seg.length > 0 && seg.startsWith('.'));
  const ext = path.posix.extname(p);
  if (
    BLOCKED_STATIC.has(p) ||
    p.startsWith('/data/') ||
    p.startsWith('/node_modules/') ||
    hasDotSegment ||
    (ext !== '' && !ALLOWED_STATIC_EXT.has(ext) && !(ext === '.xlsx' && p.startsWith('/documents/')) && p !== '/sf-formations.json')
  ) {
    return res.status(404).send('Not found');
  }
  next();
});

// Every page carries inline <style>/<script>, and GTM injects tags at runtime,
// so script-src/style-src have to stay permissive — tightening them would need
// a nonce pass over ~200 static pages. The directives that cost nothing here
// are the ones that actually blunt an injection: no plugins, no rewritten
// <base>, no third-party framing, and forms that can only post back to us.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://www.google.com https://www.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://www.googletagmanager.com https://stats.g.doubleclick.net",
  "frame-src 'self' https://www.googletagmanager.com https://www.google.com",
  "media-src 'self' data: https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  'upgrade-insecure-requests'
].join('; ');

// Basic security headers
app.use((req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', CSP);
  next();
});

// Exact replacements for the three obsolete Wix URLs reported by Search Console.
// Only navigation methods redirect; unrelated missing pages remain true 404s.
const LEGACY_PAGES = new Map([
  ['/politique-en-matière-de-cookies', '/donnees.html'],
  ['/politique-de-confidentialité', '/donnees.html'],
  ['/web-digital', '/formations.html?cat=web'],
]);
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  let oldPath;
  try { oldPath = decodeURIComponent(req.path).normalize('NFC').replace(/\/$/, ''); }
  catch { return next(); }
  const target = LEGACY_PAGES.get(oldPath);
  if (!target) return next();
  const destination = new URL(target, 'https://www.switching-formation.fr');
  const incoming = new URLSearchParams(req.originalUrl.split('?').slice(1).join('?'));
  for (const [name, value] of incoming) {
    if (!destination.searchParams.has(name)) destination.searchParams.append(name, value);
  }
  return res.redirect(301, destination.pathname + destination.search);
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'private, no-store');
  next();
});
app.use(publicCompression);
app.use(audience.middleware);
app.use(express.static(__dirname, { extensions: ['html'], setHeaders: staticHeaders }));

// Rate-limit failed admin attempts: 10 failures / 15 min per IP + 40 / 15 min
// global cap (spoofed X-Forwarded-For can rotate req.ip through the proxy).
const adminRateLimit = new Map();
const adminRateGlobal = new Map();
function checkAdminRate(ip) {
  return rateEntry(adminRateLimit, ip, 10, 900000) && rateEntry(adminRateGlobal, '*', 40, 900000);
}
setInterval(() => {
  cleanRateMap(adminRateLimit, 900000);
  cleanRateMap(adminRateGlobal, 900000);
}, 300000);

function adminTokenOk(token) {
  if (!ADMIN_HASH || !token) return false;
  const hash = crypto.createHash('sha256').update(token).digest();
  const expected = Buffer.from(ADMIN_HASH, 'hex');
  return hash.length === expected.length && crypto.timingSafeEqual(hash, expected);
}

function requireAdmin(req, res, next) {
  const token = req.headers['x-admin-token'];
  if (!token) return res.status(401).json({ error: 'Non autorisé' });
  // A valid token is never rate-limited (prevents lockout DoS); only failed
  // attempts consume rate-limit slots.
  if (adminTokenOk(token)) return next();
  if (!checkAdminRate(visitorIp(req))) return res.status(429).json({ error: 'Trop de tentatives, réessayez plus tard' });
  return res.status(403).json({ error: 'Code incorrect' });
}

// ─── CHAT NOTIFICATION HELPERS ───

function buildTranscriptHtml(messages) {
  let html = '';
  messages.forEach(function(m) {
    const isUser = m.role === 'user';
    const label = isUser ? 'Visiteur' : 'Assistant';
    const bgColor = isUser ? '#EFF6FF' : '#F1F5F9';
    const labelColor = isUser ? '#3B82F6' : '#10ABAF';
    // Strip markers from bot messages
    let content = m.content || '';
    content = content.replace(/\[BUTTONS?\s*:\s*[^\]]*\]/gi, '').replace(/\[SUBMIT:\s*[^\]]*\]/gi, '').trim();
    if (!content) return;
    html += '<div style="margin-bottom:10px;padding:10px 14px;background:' + bgColor + ';border-radius:10px;">';
    html += '<p style="margin:0 0 3px;font-size:10px;font-weight:700;color:' + labelColor + ';text-transform:uppercase;letter-spacing:.5px;">' + label + '</p>';
    html += '<p style="margin:0;font-size:13px;color:#1a1a1a;line-height:1.5;">' + content.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>') + '</p>';
    html += '</div>';
  });
  return html || '<p style="font-size:13px;color:#999;">Aucun message.</p>';
}

function buildChatNotifyEmail(convId, page, dateFR, messages) {
  let html = TEMPLATE_CHAT_NOTIFY;
  html = html.split('{{CONV_ID}}').join(String(convId));
  const pi = pageInfo(page);
  html = html.split('{{PAGE}}').join(pi ? linkifySite(escapeHtml(pageLine(page))) : escapeHtml(page || 'Non précisée'));
  html = html.split('{{DATE}}').join(dateFR);
  html = html.split('{{TRANSCRIPT}}').join(buildTranscriptHtml(messages));
  return html;
}

async function sendChatNotification(convId, page, messages) {
  if (!gmailReady) return;
  const dateFR = formatDateFR();
  const subject = '💬 Nouvelle conversation — Visiteur #' + convId;
  try {
    const result = await gmailSend(
      NOTIFY_EMAIL,
      subject,
      buildChatNotifyEmail(convId, page, dateFR, messages)
    );
    console.log('  ✓ Chat notification email sent:', result.id);
  } catch (err) {
    console.error('  ✗ Chat notification email FAILED:', err.message);
  }
}

// ─── API ROUTES ───

// A separate read-only key grants access only to anonymous page counters.
app.get('/api/audience', audience.report);
visites.brancher(app);

// Rate-limit lead submissions: 5 / 10 min per IP + 30 / 10 min global
// (each submission sends notification emails).
const submitRateLimit = new Map();
// Nothing bounded the size of a submitted field: a single POST could push
// megabytes into the SQLite file and into the notification mail. Cap each one,
// generously enough that a real prospect never hits the limit.
const SUBMISSION_LIMITS = {
  source: 40, secteur: 240, statut: 80, financement: 80,
  prenom: 80, nom: 80, email: 200, indicatif: 8, tel: 40,
  ville: 120, entreprise: 160, modalite: 80, anciennete: 80, message: 4000,
  // Page Entreprises (formation-entreprise.html)
  demande: 40, fonction: 80, besoin: 300, effectif: 40, taille: 40, organisation: 40, rappel: 80
};

// Callback slot written by the page ("lundi 4 janvier, entre 10 h et 11 h"); anything else is dropped.
const RAPPEL_OK = /^(dès que possible|(lundi|mardi|mercredi|jeudi|vendredi) \d{1,2} (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre), entre \d{1,2} h et \d{1,2} h( 30)?)$/;

// The table has no column for the company fields: keep them readable, above the visitor's message.
function resumeEntreprise(d) {
  return [['Demande', d.demande], ['Entreprise', d.entreprise], ['Rappel', d.rappel || 'dès que possible'], ['Précision', d.besoin],
    ['À former', d.effectif], ['Lieu', d.modalite], ['Avec qui', d.organisation], ['Salariés', d.taille]]
    .filter(x => x[1]).map(x => x[0] + ' : ' + x[1]).join('\n') + (d.message ? '\n\n' + d.message : '');
}

function clampSubmission(body) {
  const out = {};
  for (const [field, max] of Object.entries(SUBMISSION_LIMITS)) {
    const raw = body ? body[field] : undefined;
    if (raw == null) continue;
    const str = typeof raw === 'string' ? raw : String(raw);
    const trimmed = str.trim();
    if (trimmed) out[field] = trimmed.slice(0, max);
  }
  return out;
}

function isPlausibleEmail(value) {
  return /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-zA-Z]{2,}$/.test(value);
}

// Bot filter (04/11/2026): a robot posted 3 identical leads in 10 s with random
// mixed-case strings ("lmbvyGsPUSWgFcTUjlbx") and a Gmail address padded with
// dots, which also made the site mail its confirmation to a stranger. Such
// submissions get a normal-looking "ok" but are neither stored nor mailed.
function looksRandom(value) {
  if (!value) return false;
  return value.split(/\s+/).some(word => {
    if (!/^[A-Za-z]{10,}$/.test(word)) return false;
    const flips = (word.match(/[a-z][A-Z]/g) || []).length;
    return flips >= 4;
  });
}

function isPaddedGmail(email) {
  const m = /^([^@]+)@(gmail|googlemail)\.com$/i.exec(email || '');
  return !!m && (m[1].match(/\./g) || []).length >= 4;
}

function botReason(d) {
  if (['prenom', 'nom', 'message', 'ville', 'entreprise', 'besoin'].some(f => looksRandom(d[f]))) return 'random text';
  if (isPaddedGmail(d.email)) return 'padded gmail';
  return null;
}

// Same lead resubmitted within 10 min (double click, or a robot hammering):
// only the first one sends mails, so nobody receives the same confirmation twice.
const recentLeads = new Map();
function isRepeatLead(d) {
  const email = (d.email || '').toLowerCase().replace(/^([^@]+)@(gmail|googlemail)\.com$/,
    (_, local) => local.split('+')[0].replace(/\./g, '') + '@gmail.com');
  const key = [email || (d.tel || '').replace(/\D/g, ''), d.secteur || '', d.message || ''].join('|');
  const now = Date.now();
  const seen = recentLeads.get(key);
  recentLeads.set(key, now);
  return !!seen && now - seen < 600000;
}

const submitRateGlobal = new Map();
setInterval(() => {
  cleanRateMap(submitRateLimit, 600000);
  cleanRateMap(submitRateGlobal, 600000);
  const cutoff = Date.now() - 600000;
  for (const [k, t] of recentLeads) if (t < cutoff) recentLeads.delete(k);
}, 300000);

// Autorise le formulaire du site Mes Meilleures Formations CPF (hébergé ailleurs)
function allowMmfcpfOrigin(req, res, next) {
  const origin = req.headers.origin;
  if (origin && MMFCPF_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
}
app.options('/api/submit', allowMmfcpfOrigin);

app.post('/api/submit', allowMmfcpfOrigin, (req, res) => {
  const ip = visitorIp(req);
  if (!rateEntry(submitRateLimit, ip, 5, 600000) || !rateEntry(submitRateGlobal, '*', 30, 600000)) {
    return res.status(429).json({ error: 'Trop de demandes. Réessayez dans quelques minutes.' });
  }
  const recu = clampSubmission(req.body);
  const { source, secteur, financement, prenom, nom, email, indicatif, tel, ville, entreprise, modalite, anciennete } = recu;
  const pro = source === 'entreprise';
  if (pro && !RAPPEL_OK.test(recu.rappel || '')) delete recu.rappel;
  const statut = pro ? recu.fonction : recu.statut;
  const message = pro ? resumeEntreprise(recu) : recu.message;
  if (!prenom && !email && !tel) {
    return res.status(400).json({ error: 'Au moins un champ de contact requis' });
  }
  if (email && !isPlausibleEmail(email)) {
    return res.status(400).json({ error: 'Adresse email invalide' });
  }
  const lead = { email, tel, secteur, message, prenom, nom, ville, entreprise, besoin: recu.besoin };
  const reason = botReason(lead);
  if (reason) {
    console.warn('Lead ignored (' + reason + ') from ip', ip);
    return res.json({ ok: true });
  }
  if (isRepeatLead(lead)) {
    console.warn('Lead repeat ignored from ip', ip);
    return res.json({ ok: true });
  }
  db.run(
    `INSERT INTO submissions (date, source, secteur, statut, financement, prenom, nom, email, indicatif, tel, message)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [new Date().toISOString(), source || 'accueil', secteur || null, statut || null, financement || null,
     prenom || null, nom || null, email || null, indicatif || null, tel || null, message || null]
  );
  saveDB();
  sendEmails(pro ? recu : { source, secteur, statut, financement, prenom, nom, email, indicatif, tel, message, ville, entreprise, modalite, anciennete })
    .then(() => console.log('Emails sent for:', prenom, nom))
    .catch(err => console.error('Email sending failed:', err.message));
  res.json({ ok: true });
});

app.get('/api/submissions', requireAdmin, (req, res) => {
  const rows = db.exec('SELECT * FROM submissions ORDER BY id DESC');
  res.json(rows.length ? rows[0].values.map(r => ({
    id: r[0], date: r[1], source: r[2], secteur: r[3], statut: r[4], financement: r[5],
    prenom: r[6], nom: r[7], email: r[8], indicatif: r[9], tel: r[10], message: r[11], lu: r[12]
  })) : []);
});

app.get('/api/stats', requireAdmin, (req, res) => {
  const total = db.exec('SELECT COUNT(*) FROM submissions')[0]?.values[0][0] || 0;
  const today = db.exec("SELECT COUNT(*) FROM submissions WHERE date >= date('now')")[0]?.values[0][0] || 0;
  const week = db.exec("SELECT COUNT(*) FROM submissions WHERE date >= date('now', '-7 days')")[0]?.values[0][0] || 0;
  const unread = db.exec('SELECT COUNT(*) FROM submissions WHERE lu = 0')[0]?.values[0][0] || 0;
  const topRow = db.exec("SELECT secteur FROM submissions WHERE secteur IS NOT NULL GROUP BY secteur ORDER BY COUNT(*) DESC LIMIT 1");
  res.json({ total, today, week, unread, topSecteur: topRow.length ? topRow[0].values[0][0] : null });
});

app.patch('/api/submissions/:id/read', requireAdmin, (req, res) => {
  db.run('UPDATE submissions SET lu = 1 WHERE id = ?', [req.params.id]);
  saveDB();
  res.json({ ok: true });
});

app.delete('/api/submissions/:id', requireAdmin, (req, res) => {
  db.run('DELETE FROM submissions WHERE id = ?', [req.params.id]);
  saveDB();
  res.json({ ok: true });
});

app.delete('/api/submissions', requireAdmin, (req, res) => {
  db.run('DELETE FROM submissions');
  saveDB();
  res.json({ ok: true });
});

app.get('/api/export', requireAdmin, (req, res) => {
  const rows = db.exec('SELECT * FROM submissions ORDER BY id DESC');
  const headers = ['Date', 'Source', 'Secteur', 'Statut', 'Financement', 'Prenom', 'Nom', 'Email', 'Indicatif', 'Telephone', 'Message', 'Lu'];
  let csv = '\ufeff' + headers.join(';') + '\n';
  if (rows.length) {
    rows[0].values.forEach(r => {
      csv += [r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11], r[12] ? 'Oui' : 'Non'].map(v => v || '').join(';') + '\n';
    });
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename=switching-demandes.csv');
  res.send(csv);
});

// ─── CHATBOT WATCH: a mail when the assistant stops answering (Samuel, 30/12/2026) ───
// From 21 to 30/12/2026 every answer was refused and nobody knew. Only on the real site, never in tests.
const mailVeille = require('./mail-veille.cjs');
const ecrireVeille = (genre, x) => gmailSend(NOTIFY_EMAIL, mailVeille.objet(genre), mailVeille.corps(genre, { ...x, depuis: x.depuis && formatDateFR(new Date(x.depuis)) }));
const veille = ORIGIN_TOKEN && gmailReady && claudeCode.configured() ? garde.creerVeille({
  essayer: () => claudeCode.complete([{ role: 'user', content: 'Réponds seulement : OK' }], 'Contrôle automatique du site. Réponds seulement OK.'),
  prevenir: async (genre, x) => { console.warn('Assistant watch:', genre, x.raison || ''); await ecrireVeille(genre, x); },
}) : null;
veille?.demarrer();
let plafondSignale = 0;
function alerterPlafond() {
  if (!veille || Date.now() - plafondSignale < 86400000) return;
  plafondSignale = Date.now();
  ecrireVeille('plafond', { limite: garde.LIMITES.jour }).catch(err => console.error('Assistant cap mail:', err.message));
}

// ─── CHATBOT ENDPOINT (simple JSON — no SSE, no streaming) ───
app.post('/api/chat', async (req, res) => {
  if (!claudeCode.configured()) {
    return res.status(503).json({ error: 'Chatbot not configured' });
  }
  // The client IP is trusted only through the authenticated Cloudflare origin.
  // Keep a global limit as well, for abuse from multiple addresses.
  const ip = visitorIp(req);
  // JSON only: a form posted from another website cannot make its visitors' browsers talk to the assistant.
  if (!req.is('application/json')) return res.status(415).json({ error: 'Format non pris en charge' });
  const { messages, conversation_id } = req.body;
  const visitor_id = garde.visiteur(req.body.visitor_id);
  const page = typeof req.body.page === 'string' ? req.body.page.slice(0, 120) : null;
  if (!garde.conversationValide(messages)) {
    return res.status(400).json({ error: 'Conversation trop longue ou invalide.' });
  }
  const limite = limitesChat.passer(ip);
  if (limite) {
    console.warn('Chat limit reached:', limite);
    if (limite === 'jour') alerterPlafond();
    return res.status(429).json({ error: 'Trop de messages. Réessayez plus tard ou utilisez le formulaire de contact.' });
  }

  // Get or create conversation
  // A visitor only continues their own conversation: the number alone (57, 58…) is easy to guess.
  let convId = garde.conversationDuVisiteur(conversation_id, visitor_id, id => {
    const row = db.exec('SELECT visitor_id FROM conversations WHERE id = ?', [id]);
    return row.length ? row[0].values[0][0] : null;
  });
  const now = new Date().toISOString();

  if (!convId) {
    db.run(
      'INSERT INTO conversations (visitor_id, started_at, last_message_at, status, page, ip, message_count, notified) VALUES (?, ?, ?, ?, ?, ?, 0, 0)',
      [visitor_id || 'anonymous', now, now, 'active', page || null, ip || null]
    );
    const idResult = db.exec('SELECT last_insert_rowid()');
    convId = idResult[0].values[0][0];
    saveDB();
  }

  // Save the latest user message to chat_messages
  const lastUserMsg = messages[messages.length - 1];
  if (lastUserMsg && lastUserMsg.role === 'user') {
    db.run(
      'INSERT INTO chat_messages (conversation_id, role, content, timestamp) VALUES (?, ?, ?, ?)',
      [convId, 'user', lastUserMsg.content, now]
    );
    db.run(
      'UPDATE conversations SET last_message_at = ?, message_count = message_count + 1 WHERE id = ?',
      [now, convId]
    );
    saveDB();
  }

  // Limit conversation length
  let trimmed = messages.slice(-40);

  // Keep history rooted in the initial visitor request.
  while (trimmed.length > 0 && trimmed[0].role === 'assistant') {
    trimmed = trimmed.slice(1);
  }
  if (trimmed.length === 0) {
    return res.status(400).json({ error: 'Messages requis' });
  }

  try {
    console.log('Chat API call — messages:', trimmed.length, '| first role:', trimmed[0]?.role);

    const contextPage = typeof page === 'string' && /^[a-z0-9-]{1,120}$/.test(page) ? page : null;
    const systemPrompt = CHAT_SYSTEM_PROMPT + (contextPage
      ? '\n\nPage consultée (indice seulement, formation à confirmer avec le prospect) : ' + pageInfo(contextPage).title + ' (' + contextPage + ')'
      : '');
    const fullText = await claudeCode.complete(trimmed, systemPrompt);
    console.log('Chat API OK — length:', fullText.length);

    // Save bot response to chat_messages
    if (fullText) {
      db.run(
        'INSERT INTO chat_messages (conversation_id, role, content, timestamp) VALUES (?, ?, ?, ?)',
        [convId, 'assistant', fullText, new Date().toISOString()]
      );
      db.run(
        'UPDATE conversations SET last_message_at = ? WHERE id = ?',
        [new Date().toISOString(), convId]
      );
      saveDB();
    }

    // Send notification email for new conversations
    const convRows = db.exec('SELECT notified FROM conversations WHERE id = ?', [convId]);
    if (convRows.length && convRows[0].values[0][0] === 0) {
      db.run('UPDATE conversations SET notified = 1 WHERE id = ?', [convId]);
      saveDB();
      const msgRows = db.exec('SELECT role, content FROM chat_messages WHERE conversation_id = ? ORDER BY id ASC', [convId]);
      const convMessages = msgRows.length ? msgRows[0].values.map(r => ({ role: r[0], content: r[1] })) : [];
      const visitorText = convMessages.filter(m => m.role === 'user').map(m => m.content).join(' ');
      if (looksRandom(visitorText)) console.warn('Chat notification skipped (random text) for conversation', convId);
      else sendChatNotification(convId, page, convMessages).catch(err => console.error('Chat notify error:', err.message));
    }

    const result = { text: fullText, conversation_id: convId };

    // Parse buttons
    const btnMatch = fullText.match(/\[BUTTONS:\s*(.+?)\]/);
    if (btnMatch) {
      result.buttons = btnMatch[1].split('|').map(b => b.trim());
    }

    // Parse input field request
    const inputMatch = fullText.match(/\[INPUT:\s*(.+?)\]/);
    if (inputMatch) {
      result.input = inputMatch[1].trim();
    }

    // Parse form submission
    const submitMatch = fullText.match(/\[SUBMIT:\s*(\{.+?\})\]/);
    if (submitMatch) {
      try {
        // These fields are relayed from what the visitor typed to the bot, so
        // they get the same clamping/validation as the plain form.
        const data = clampSubmission(JSON.parse(submitMatch[1]));
        data.source = 'chatbot';
        data.message = [data.message, contextPage ? 'Page consultée : ' + pageLine(contextPage) : null].filter(Boolean).join('\n').slice(0, 4000);
        if (data.email && !isPlausibleEmail(data.email)) delete data.email;
        // Same bot filter as the plain form: the visitor still sees the normal
        // end of conversation, but nothing is stored or mailed.
        const reason = botReason(data) || (isRepeatLead(data) ? 'repeat' : null);
        // Same cap as the forms: beyond it the request is still kept and sent to us, but no more
        // confirmation leaves our mailbox towards an address typed by the visitor.
        const sansAccuse = !rateEntry(submitRateLimit, ip, 5, 600000) || !rateEntry(submitRateGlobal, '*', 30, 600000);
        if (reason) {
          console.warn('Chatbot lead ignored (' + reason + ') for conversation', convId);
          db.run('UPDATE conversations SET status = ? WHERE id = ?', ['completed', convId]);
          saveDB();
          result.submit = data;
          return res.json(result);
        }
        db.run(
          'INSERT INTO submissions (date, source, secteur, statut, financement, prenom, nom, email, indicatif, tel, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [new Date().toISOString(), 'chatbot', data.secteur || null, data.statut || null, data.financement || null,
           data.prenom || null, data.nom || null, data.email || null, null, data.tel || null, data.message || 'Via chatbot IA']
        );
        // Mark conversation as completed
        db.run('UPDATE conversations SET status = ? WHERE id = ?', ['completed', convId]);
        saveDB();
        // Get conversation transcript for admin email
        const transcriptRows = db.exec('SELECT role, content FROM chat_messages WHERE conversation_id = ? ORDER BY id ASC', [convId]);
        const transcript = transcriptRows.length ? transcriptRows[0].values.map(r => ({ role: r[0], content: r[1] })) : [];
        sendEmails({ ...data, source: 'chatbot', _transcript: transcript, _sansAccuse: sansAccuse })
          .then(() => console.log('Chatbot emails sent for:', data.prenom, data.nom))
          .catch(err => console.error('Chatbot email error:', err.message));
        result.submit = data;
      } catch (e) {
        console.error('Failed to parse submit data:', e.message);
      }
    }

    res.json(result);
  } catch (err) {
    console.error('Chat API error:', err.message, '| status:', err?.status, '| type:', err?.constructor?.name);
    veille?.visiteurSansReponse();
    res.status(503).json({ error: 'L’assistant est momentanément indisponible. Réessayez ou utilisez le formulaire de contact.' });
  }
});

// ─── EMAIL TEST ENDPOINT (admin only) ───
app.get('/api/test-email', requireAdmin, async (req, res) => {
  if (!gmailReady) {
    return res.json({ ok: false, error: 'Gmail API not configured', client_id: GMAIL_CLIENT_ID ? 'set' : 'missing', client_secret: GMAIL_CLIENT_SECRET ? 'set' : 'missing', refresh_token: GMAIL_REFRESH_TOKEN ? 'set' : 'missing' });
  }
  try {
    const result = await gmailSend(
      NOTIFY_EMAIL,
      '✅ Test email — Switching Formation',
      '<h2>Test réussi</h2><p>Les emails fonctionnent correctement via l\'API Gmail.</p><p>Envoyé le ' + formatDateFR() + '</p>'
    );
    res.json({ ok: true, messageId: result.id, to: NOTIFY_EMAIL });
  } catch (err) {
    res.json({ ok: false, error: err.message });
  }
});

// ─── CONVERSATIONS ENDPOINTS ───

app.get('/api/conversations', requireAdmin, (req, res) => {
  // Update status of stale conversations (>30 min without activity, not completed)
  const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  db.run("UPDATE conversations SET status = 'abandoned' WHERE status = 'active' AND last_message_at < ?", [thirtyMinAgo]);
  saveDB();

  const rows = db.exec('SELECT * FROM conversations ORDER BY id DESC');
  if (!rows.length) return res.json([]);
  res.json(rows[0].values.map(r => ({
    id: r[0], visitor_id: r[1], started_at: r[2], last_message_at: r[3],
    status: r[4], page: r[5], ip: r[6], message_count: r[7], notified: r[8]
  })));
});

app.get('/api/conversations/:id', requireAdmin, (req, res) => {
  const convRows = db.exec('SELECT * FROM conversations WHERE id = ?', [req.params.id]);
  if (!convRows.length || !convRows[0].values.length) return res.status(404).json({ error: 'Conversation non trouvée' });
  const c = convRows[0].values[0];
  const conv = {
    id: c[0], visitor_id: c[1], started_at: c[2], last_message_at: c[3],
    status: c[4], page: c[5], ip: c[6], message_count: c[7]
  };

  const msgRows = db.exec('SELECT id, role, content, timestamp FROM chat_messages WHERE conversation_id = ? ORDER BY id ASC', [req.params.id]);
  conv.messages = msgRows.length ? msgRows[0].values.map(r => ({
    id: r[0], role: r[1], content: r[2], timestamp: r[3]
  })) : [];

  res.json(conv);
});

app.delete('/api/conversations/:id', requireAdmin, (req, res) => {
  db.run('DELETE FROM chat_messages WHERE conversation_id = ?', [req.params.id]);
  db.run('DELETE FROM conversations WHERE id = ?', [req.params.id]);
  saveDB();
  res.json({ ok: true });
});

app.get('/api/conversations-stats', requireAdmin, (req, res) => {
  // Update stale conversations
  const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  db.run("UPDATE conversations SET status = 'abandoned' WHERE status = 'active' AND last_message_at < ?", [thirtyMinAgo]);
  saveDB();

  const total = db.exec('SELECT COUNT(*) FROM conversations')[0]?.values[0][0] || 0;
  const active = db.exec("SELECT COUNT(*) FROM conversations WHERE status = 'active'")[0]?.values[0][0] || 0;
  const completed = db.exec("SELECT COUNT(*) FROM conversations WHERE status = 'completed'")[0]?.values[0][0] || 0;
  const abandoned = db.exec("SELECT COUNT(*) FROM conversations WHERE status = 'abandoned'")[0]?.values[0][0] || 0;
  const today = db.exec("SELECT COUNT(*) FROM conversations WHERE started_at >= date('now')")[0]?.values[0][0] || 0;
  res.json({ total, active, completed, abandoned, today });
});

// ─── FALLBACK ───
app.get('/', (req, res) => { res.sendFile(path.join(__dirname, 'index.html')); });
app.use((req, res) => { res.status(404).sendFile(path.join(__dirname, 'index.html')); });

// ─── START ───
initDB().then(() => {
  const server = app.listen(PORT, () => {
    console.log(`Switching Formation server running on port ${PORT}`);
  });

  // Graceful shutdown for Railway redeploys
  process.on('SIGTERM', () => {
    console.log('SIGTERM received — shutting down gracefully');
    server.close(() => {
      audience.close();
      visites.close();
      console.log('Server closed');
      process.exit(0);
    });
    // Force exit after 5s if connections don't close
    setTimeout(() => { audience.close(); visites.close(); process.exit(0); }, 5000);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
