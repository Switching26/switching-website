'use strict';

// Compteur de visites : une adresse IP = une personne = une visite par jour
// (heure de Paris). Alimenté par /compteur.js, donc seulement quand une page
// s'affiche vraiment dans un navigateur. Aucun cookie pour les visiteurs ;
// le seul cookie (sf_moi) marque les appareils de Samuel, pour ne pas le compter.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const dns = require('node:dns').promises;
const { isIP } = require('node:net');

const JOUR = 86400000, DIRECT_MS = 50000, PAUSE_MS = 30 * 60000, MAX_JOUR = 5000;
const BOT = /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|facebookexternalhit|curl|wget|python|monitor|uptime|phantom|selenium|puppeteer|playwright|verification|scan|^mozilla\/5\.0$/i;
const CENTRE = /google\.com$|googlebot|facebook|fbsv|tfbnw|linkedin|amazonaws|compute\.internal|googleusercontent|cloudapp|azure|ovh\.(net|ca|com)|ovhcloud|\.ip-\d+-\d+-\d+\.eu|vps-|scaleway|poneytelecom|online\.net|hetzner|your-server|digitalocean|linode|akamai|contabo|vultr|leaseweb|m247|datacamp|hosting|server|crawl|bot\b/i;
const OPERATEURS = [[/proxad|\.fbx\.|free\.fr/i, 'Free'], [/wanadoo|orange/i, 'Orange'], [/sfr\.net|numericable|ncnumericable|red-by/i, 'SFR'], [/bbox|bouygues|bytel/i, 'Bouygues']];
// Réseaux (numéro donné par Cloudflare) d'où ne vient aucun visiteur : Google, Meta, LinkedIn, X, ByteDance, Apple (robots), hébergeurs.
const RESEAUX_ROBOTS = new Set([15169, 396982, 32934, 14413, 13414, 396986, 138699, 714, 16509, 14618, 8075, 16276, 14061, 24940, 213230, 12876, 31898, 45102, 37963, 132203, 63949, 20473, 51167, 9009, 60068, 212238, 60781, 28753, 36352, 62567]);
const RESEAUX_FR = { 199636: 'Free', 12322: 'Free', 51207: 'Free', 3215: 'Orange', 15557: 'SFR', 5410: 'Bouygues' };
const SOURCES = [
  // Mail et IA avant Google : mail.google.com, gemini.google.com
  [/mail|outlook|android\.gm/, 'Mail'],
  [/chatgpt|openai|perplexity|claude\.ai|gemini|copilot|mistral/, 'IA'],
  [/(^|\.)google\.[a-z.]+$|googlequicksearchbox/, 'Google'], [/(^|\.)bing\.com$/, 'Bing'],
  [/duckduckgo|qwant|ecosia|yahoo|brave\.com/, 'Autre moteur'],
  [/instagram/, 'Instagram'], [/facebook|fb\.com|fb\.me|messenger/, 'Facebook'], [/linkedin|lnkd\.in/, 'LinkedIn'],
  [/youtube|youtu\.be/, 'YouTube'], [/tiktok/, 'TikTok'], [/whatsapp|wa\.me/, 'WhatsApp'],
  [/moncompteformation/, 'Mon Compte Formation'], [/francetravail|pole-emploi/, 'France Travail'],
];
const court = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : '');

function jourParis(t) { return new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }); }
function heureParis(t) { return Number(new Date(t).toLocaleString('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hour12: false }).slice(0, 2)) % 24; }

// IPv6 : une box ou un téléphone change souvent la fin de son adresse, pas les 64 premiers bits.
function cle(ip) {
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (v4) return v4[1];
  if (isIP(ip) !== 6) return ip;
  const [a, b] = ip.toLowerCase().split('%')[0].split('::');
  const g = a ? a.split(':') : [], f = b ? b.split(':') : [];
  const tout = ip.includes('::') ? [...g, ...Array(Math.max(0, 8 - g.length - f.length)).fill('0'), ...f] : g;
  return tout.slice(0, 4).map(x => parseInt(x || '0', 16).toString(16)).join(':') + '::/64';
}

function appareil(ua) {
  const type = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? 'Tablette' : /Mobi|iPhone/i.test(ua) ? 'Téléphone' : 'Ordinateur';
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'Autre';
  const nav = /Instagram/.test(ua) ? 'Appli Instagram' : /FBAN|FBAV/.test(ua) ? 'Appli Facebook' : /LinkedInApp/.test(ua) ? 'Appli LinkedIn' : /musical_ly|TikTok/i.test(ua) ? 'Appli TikTok' : /Edg/.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Autre';
  return { type, os, nav };
}

function provenance(ref, utm, clic, nav) {
  let hote = '';
  try { hote = new URL(ref).hostname.toLowerCase().replace(/^www\./, ''); } catch { /* adresse tapée */ }
  if (/(^|\.)switching-formation\.fr$/.test(hote)) hote = '';
  const nom = s => (SOURCES.find(([r]) => r.test(s)) || [])[1];
  const marque = utm.toLowerCase();
  if (marque) return { src: nom(marque) || { ig: 'Instagram', fb: 'Facebook', yt: 'YouTube' }[marque] || 'Lien marqué : ' + utm, hote };
  if (/^Appli /.test(nav)) return { src: nav.slice(6), hote };
  if (hote) return { src: nom(hote) || 'Autre site', hote };
  if (clic === 'fb') return { src: 'Facebook', hote };
  if (clic === 'g') return { src: 'Google', hote };
  return { src: 'Adresse tapée ou inconnue', hote };
}

function createVisites({ dossier, sitemap, token, maison = '', garderIpJours = 30, ipDe, now = Date.now, resoudre = ip => dns.reverse(ip), flushMs = 10000 }) {
  let actif = typeof token === 'string' && token.length >= 32;
  const sel = actif ? crypto.createHmac('sha256', token).update('visites').digest() : null;
  const codeMoi = actif ? crypto.createHmac('sha256', token).update('moi').digest('hex').slice(0, 20) : null;
  const maisons = new Set(maison.split(',').map(x => x.trim()).filter(Boolean).map(cle));
  const pages = new Map();     // chemin demandé → page du site
  const jours = new Map();     // jour → Map(clé → visite)
  const sales = new Set();     // mois à réécrire
  const moi = new Map();       // clé → jour où cette adresse a été reconnue comme Samuel
  const debits = new Map();
  let total = 0, minute = 0;

  if (actif) try {
    for (const m of fs.readFileSync(sitemap, 'utf8').matchAll(/<loc>\s*([^<\s]+)/g)) {
      let p = new URL(m[1]).pathname; if (p === '/index.html') p = '/';
      const c = p.replace(/\.html$/, ''); pages.set(c, c); pages.set(c + '.html', c);
    }
    // Pages cachées de Google (jeu Excel, suite du blog) : absentes du plan, mais comptées dès qu'elles chargent sf.js.
    const racine = path.dirname(sitemap);
    for (const f of fs.readdirSync(racine)) {
      if (!f.endsWith('.html') || f === '404.html' || pages.has('/' + f) || !fs.readFileSync(path.join(racine, f), 'utf8').includes('/sf.js')) continue;
      const c = '/' + f.slice(0, -5); pages.set(c, c); pages.set(c + '.html', c);
    }
    pages.set('/index', '/'); pages.set('/index.html', '/');
    fs.mkdirSync(dossier, { recursive: true });
    for (const f of fs.readdirSync(dossier)) {
      if (!/^visites-\d{4}-\d{2}\.json$/.test(f)) continue;
      let lu;
      try { lu = JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8')); }
      catch { fs.renameSync(path.join(dossier, f), path.join(dossier, f + '.illisible-' + now())); console.error('Visites : fichier illisible mis de côté', f); continue; }
      for (const v of lu) { if (CENTRE.test(v.ligne || '') && !v.operateur) v.robot = 1; if (!jours.has(v.j)) jours.set(v.j, new Map()); jours.get(v.j).set(v.k, v); }
    }
    purger();
  } catch (e) { actif = false; console.error('Compteur de visites arrêté, le site continue :', e.message); }

  // Après le délai, l'adresse et le nom de ligne disparaissent ; la visite reste comptée.
  function purger() {
    const limite = jourParis(now() - garderIpJours * JOUR);
    for (const [j, m] of jours) {
      if (j >= limite) continue;
      let change = false; const neuf = new Map();
      for (const v of m.values()) {
        if (v.ip || !v.k.startsWith('x')) { v.k = 'x' + crypto.randomBytes(8).toString('hex'); delete v.ip; delete v.ligne; change = true; }
        neuf.set(v.k, v);
      }
      if (change) { jours.set(j, neuf); sales.add(j.slice(0, 7)); }
    }
    for (const [k, j] of moi) if (j !== jourParis(now())) moi.delete(k);
  }
  function flush() {
    for (const mois of [...sales]) {
      try {
        const t = []; for (const [j, m] of jours) if (j.startsWith(mois)) t.push(...m.values());
        const f = path.join(dossier, `visites-${mois}.json`);
        fs.writeFileSync(f + '.tmp', JSON.stringify(t), { mode: 0o600 }); fs.renameSync(f + '.tmp', f); sales.delete(mois);
      } catch (e) { console.error('Visites non enregistrées, nouvel essai :', e.message); }
    }
  }
  const timers = actif ? [setInterval(flush, flushMs), setInterval(purger, 3600000)] : [];
  timers.forEach(t => t.unref());

  function cookieMoi(req) { return new RegExp('(^|;\\s*)sf_moi=' + codeMoi + '(;|$)').test(req.headers.cookie || ''); }
  function reconnaitre(k) {
    const j = jourParis(now()); moi.set(k, j);
    const v = jours.get(j)?.get(k); if (v && !v.moi) { v.moi = 1; sales.add(j.slice(0, 7)); }
  }
  function freine(k) {
    const m = Math.floor(now() / 60000); if (m !== minute) { minute = m; debits.clear(); total = 0; }
    const n = (debits.get(k) || 0) + 1; debits.set(k, n); return n > 60 || ++total > 1500;
  }

  function recevoir(req, res) {
    res.status(204).end();
    if (!actif) return;
    try {
      const h = req.headers, ua = court(h['user-agent'], 400), b = req.body || {};
      if (h['sec-fetch-site'] && h['sec-fetch-site'] !== 'same-origin') return;
      const page = pages.get(court(b.p, 200)); if (!page || !ua) return;
      const ip = ipDe(req) || ''; if (!isIP(ip)) return;
      const discret = h['sec-gpc'] === '1' || h.dnt === '1';
      const reseau = cle(ip);
      if (freine(reseau)) return;
      const k = discret ? 'd' + crypto.createHmac('sha256', sel).update(jourParis(now()) + reseau).digest('hex').slice(0, 16) : reseau;
      const t = now(), j = jourParis(t);
      if (!jours.has(j)) jours.set(j, new Map());
      const m = jours.get(j); let v = m.get(k);
      if (b.e === 'fin') { if (v) { v.fin = 1; v.sur = 1; v.vu = t; sales.add(j.slice(0, 7)); } return; }
      if (b.e !== 'vue' && b.e !== 'la') return;
      if (!v) {
        if (m.size >= MAX_JOUR) return;
        const a = appareil(ua), pr = provenance(court(b.r, 300), court(b.s, 40), b.c, a.nav);
        v = { k, j, deb: t, vu: t, duree: 0, passages: 1, src: pr.src, entree: page, pages: [], ...a };
        if (!discret) {
          Object.assign(v, { ip, ref: pr.hote, camp: court(b.g, 60), pays: court(h['cf-ipcountry'], 2), ville: ville(h['x-visite-ville'] || h['cf-ipcity']), langue: court(b.l, 8), ecran: Number.isInteger(b.w) && b.w > 0 && b.w < 10000 ? b.w : 0 });
          for (const x of ['ref', 'camp', 'ville']) if (!v[x]) delete v[x];
        }
        if (b.a || BOT.test(ua) || RESEAUX_ROBOTS.has(Number(h['x-visite-reseau']))) v.robot = 1;
        if (cookieMoi(req) || maisons.has(reseau) || moi.get(reseau) === j) v.moi = 1;
        m.set(k, v);
        if (!discret && !v.moi) nommerLigne(v);
      } else {
        const ecart = t - v.vu; v.sur = 1;
        if (ecart > PAUSE_MS) v.passages++; else if (ecart <= DIRECT_MS) v.duree += Math.round(ecart / 1000);
        if (cookieMoi(req)) v.moi = 1;
        if (b.a) v.robot = 1;
        if (b.e === 'vue' && v.src === 'Adresse tapée ou inconnue') { const pr = provenance(court(b.r, 300), court(b.s, 40), b.c, v.nav); if (pr.src !== v.src) { v.src = pr.src; if (pr.hote && !discret) v.ref = pr.hote; } }
        v.vu = t; delete v.fin;
      }
      const operateur = !discret && RESEAUX_FR[Number(h['x-visite-reseau'])];
      if (operateur && !v.operateur) v.operateur = operateur;
      if (b.e === 'vue' && v.pages.length < 100) v.pages.push([page, t]);
      v.page = page; sales.add(j.slice(0, 7));
    } catch (e) { console.error('Visite ignorée :', e.message); }
  }
  function ville(x) { try { return court(Buffer.from(x || '', 'latin1').toString('utf8'), 60); } catch { return ''; } }
  // Le nom de ligne dit l'opérateur, et trahit les robots logés dans des centres de serveurs.
  function nommerLigne(v) {
    Promise.resolve().then(() => resoudre(v.ip)).then(n => {
      const nom = court((n || [])[0], 120); if (!nom || !v.ip) return;
      v.ligne = nom; const o = OPERATEURS.find(([r]) => r.test(nom)); if (o) v.operateur = o[1]; else if (CENTRE.test(nom)) v.robot = 1;
      sales.add(v.j.slice(0, 7));
    }).catch(() => {});
  }

  function acces(req, res, next) {
    res.setHeader('Cache-Control', 'private, no-store'); res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (!actif) return res.status(503).json({ error: 'Compteur indisponible' });
    const d = x => crypto.createHash('sha256').update(String(x || '')).digest();
    if (!crypto.timingSafeEqual(d(req.headers['x-visites-token']), d(token))) return res.status(401).json({ error: 'Non autorisé' });
    // Qui lit les chiffres, c'est Samuel : son adresse du moment n'est pas une visite.
    const ip = ipDe(req); if (isIP(ip || '')) reconnaitre(cle(ip));
    next();
  }
  // Une page ouverte qui ne redonne jamais signe de vie (ni 4 s de lecture, ni départ) : un robot qui vérifie un lien.
  const vivante = v => v.sur || v.fin || v.duree > 0 || v.passages > 1 || v.pages.length > 1 || now() - v.vu <= DIRECT_MS;
  const robot = v => v.robot || !vivante(v);
  const vraies = j => [...(jours.get(j)?.values() || [])].filter(v => !v.moi && !robot(v));
  const nomPage = p => p === '/' ? 'Accueil' : p.replace(/^\//, '');
  function direct(req, res) {
    const t = now(), l = [jourParis(t), jourParis(t - 60000)].filter((x, i, a) => a.indexOf(x) === i).flatMap(vraies).filter(v => !v.fin && t - v.vu <= DIRECT_MS);
    res.json({ nombre: l.length, personnes: l.map(v => ({ page: nomPage(v.page), source: v.src, appareil: v.type, ville: v.ville || null, depuis: Math.round((t - v.deb) / 1000) })) });
  }
  function stats(req, res) {
    const ok = /^\d{4}-\d{2}-\d{2}$/, a = ok.test(req.query.a) ? req.query.a : jourParis(now()), de = ok.test(req.query.de) ? req.query.de : jourParis(now() - 29 * JOUR);
    const r = { de, a, depuis: [...jours.keys()].sort()[0] || null, visites: 0, robots: 0, moi: 0, jours: {}, heures: Array(24).fill(0), sources: {}, pages: {}, entrees: {}, appareils: {}, pays: {}, villes: {}, duree_moyenne: 0 };
    const plus = (o, x) => { if (x) o[x] = (o[x] || 0) + 1; }; let s = 0;
    for (const j of [...jours.keys()].sort()) {
      if (j < de || j > a) continue;
      for (const v of jours.get(j).values()) { if (v.moi) r.moi++; else if (robot(v)) r.robots++; }
      for (const v of vraies(j)) {
        r.visites++; plus(r.jours, j); r.heures[heureParis(v.deb)]++; plus(r.sources, v.src); plus(r.entrees, nomPage(v.entree));
        new Set(v.pages.map(x => x[0])).forEach(p => plus(r.pages, nomPage(p))); plus(r.appareils, v.type); plus(r.pays, v.pays); plus(r.villes, v.ville); s += v.duree;
      }
    }
    if (r.visites) r.duree_moyenne = Math.round(s / r.visites);
    res.json(r);
  }
  function jour(req, res) {
    const j = /^\d{4}-\d{2}-\d{2}$/.test(req.query.j) ? req.query.j : jourParis(now());
    res.json({ jour: j, visites: [...(jours.get(j)?.values() || [])].sort((x, y) => y.deb - x.deb).map(({ k, sur, ...v }) => ({ ...v, ...(v.robot || !vivante({ ...v, sur }) ? { robot: 1 } : {}), pages: v.pages.map(([p, t]) => [nomPage(p), t]) })) });
  }
  // Lien à ouvrir une fois sur chaque appareil de Samuel.
  function marquer(req, res) {
    res.setHeader('Cache-Control', 'private, no-store'); res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (!actif || req.query.c !== codeMoi) return res.status(404).send('Not found');
    res.setHeader('Set-Cookie', `sf_moi=${codeMoi}; Path=/; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax`);
    const ip = ipDe(req); if (isIP(ip || '')) reconnaitre(cle(ip));
    res.type('html').send('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><p style="font:18px system-ui;padding:40px 24px">C’est noté : les visites de cet appareil ne seront plus comptées.</p>');
  }
  function brancher(app) {
    app.post('/api/v', recevoir); app.get('/api/visites/moi', marquer);
    app.get('/api/visites/direct', acces, direct); app.get('/api/visites/lien', acces, (req, res) => res.json({ chemin: '/api/visites/moi?c=' + codeMoi })); app.get('/api/visites/stats', acces, stats); app.get('/api/visites/jour', acces, jour);
  }
  return { brancher, flush, purger, codeMoi, close() { timers.forEach(clearInterval); flush(); } };
}
module.exports = { createVisites, cle, provenance, appareil };
