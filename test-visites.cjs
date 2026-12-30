'use strict';
const assert = require('node:assert/strict'); const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { createVisites, cle, provenance } = require('./visites.cjs');
const token = 'cle-de-test-du-compteur-de-visites-0001', dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'visites-'));
let t = Date.parse('2026-12-30T10:00:00Z');
const noms = { '5.6.7.8': 'ec2-5-6-7-8.eu-west-3.compute.amazonaws.com', '90.1.1.1': 'lfbn-idf1.w90-1.abo.wanadoo.fr' };
const faire = () => { const r = {}; const v = createVisites({ dossier, sitemap: path.join(__dirname, 'sitemap.xml'), token, maison: '82.0.0.1,2a01:e0a:1:2::1', now: () => t, ipDe: q => q.ip, resoudre: async ip => [noms[ip] || ''] }); v.brancher({ get: (p, ...f) => { r[p] = f; }, post: (p, ...f) => { r[p] = f; } }); return { v, r }; };
let { v, r } = faire();
const CH = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36';
function appel(url, { ip = '90.1.1.1', ua = CH, corps, h = {}, q = {} } = {}) {
  const out = { code: 200, tete: {} }; const res = { status(c) { out.code = c; return res; }, end() { return res; }, json(b) { out.b = b; return res; }, send(b) { out.b = b; return res; }, type() { return res; }, setHeader(k, x) { out.tete[k] = x; } };
  const f = r[url]; let i = 0; const next = () => f[i++]({ ip, headers: { 'user-agent': ua, ...h }, body: corps, query: q }, res, next); next(); return out;
}
const vue = (o = {}, c = {}) => appel('/api/v', { ...o, corps: { e: 'vue', p: '/', r: '', ...c } });
const lire = (u, q, ip = '82.0.0.1') => appel('/api/visites/' + u, { ip, q, h: { 'x-visites-token': token } }).b;
const attendre = () => new Promise(x => setTimeout(x, 20));
(async () => {
  // Même adresse, dix passages, deux navigateurs : une visite.
  for (let i = 0; i < 10; i++) { t += 40 * 60000 / 10; vue({ ua: i % 2 ? CH : CH.replace('Chrome', 'Firefox') }, { r: i ? '' : 'https://www.google.com/' }); }
  await attendre(); let s = lire('stats', {}); assert.equal(s.visites, 1); assert.equal(s.sources.Google, 1);
  assert.equal(lire('jour', {}).visites[0].operateur, 'Orange'); assert.equal(lire('jour', {}).visites[0].ip, '90.1.1.1');
  // Direct : présent, puis parti, puis silence.
  assert.equal(lire('direct', {}).nombre, 1); appel('/api/v', { corps: { e: 'fin', p: '/' } }); assert.equal(lire('direct', {}).nombre, 0);
  vue(); assert.equal(lire('direct', {}).nombre, 1); t += 60000; assert.equal(lire('direct', {}).nombre, 0);
  // Robots : navigateur piloté, nom connu, centre de serveurs. Page inconnue, autre site : rien.
  vue({ ip: '7.7.7.1' }, { a: 1 }); vue({ ip: '7.7.7.2', ua: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }); vue({ ip: '5.6.7.8' }); await attendre();
  vue({ ip: '7.7.7.3' }, { p: '/wp-login.php' }); vue({ ip: '7.7.7.4', h: { 'sec-fetch-site': 'cross-site' } });
  s = lire('stats', {}); assert.equal(s.visites, 1); assert.equal(s.robots, 3);
  // Samuel : box (v4, v6), appareil marqué, téléphone qui vient de lire les chiffres.
  vue({ ip: '82.0.0.1' }); vue({ ip: '2a01:e0a:1:2:aaaa::9' }); vue({ ip: '37.1.1.1', h: { cookie: 'x=1; sf_moi=' + v.codeMoi } });
  vue({ ip: '37.2.2.2' }); assert.equal(lire('stats', {}).visites, 2); lire('direct', {}, '37.2.2.2'); s = lire('stats', {}); assert.equal(s.visites, 1); assert.equal(s.moi, 4);
  assert.equal(appel('/api/visites/moi', { q: { c: 'faux' } }).code, 404); assert.match(appel('/api/visites/moi', { ip: '37.3.3.3', q: { c: v.codeMoi } }).tete['Set-Cookie'], /sf_moi=.*HttpOnly; Secure/);
  assert.equal(appel('/api/visites/lien').code, 401); assert.equal(lire('lien', {}).chemin, '/api/visites/moi?c=' + v.codeMoi); assert.equal(s.depuis, '2026-12-30');
  // IPv6 : même box, fin d'adresse changée = une personne. Signal « ne pas suivre » : compté, sans adresse.
  vue({ ip: '2a01:cb00:1:1::a' }); vue({ ip: '2a01:cb00:1:1:ffff::b' }); assert.equal(lire('stats', {}).visites, 2);
  vue({ ip: '91.1.1.1', h: { 'sec-gpc': '1', 'cf-ipcountry': 'FR' } }); vue({ ip: '91.1.1.1', h: { 'sec-gpc': '1' } }); assert.equal(lire('stats', {}).visites, 3);
  assert(!JSON.stringify(lire('jour', {})).includes('91.1.1.1'));
  // Vérificateurs de liens (Google, Meta) : réseau connu, ou page ouverte sans jamais redonner signe de vie. Opérateur mobile reconnu.
  const n1 = lire('stats', {});
  vue({ ip: '31.13.1.1', h: { 'x-visite-reseau': '32934' } }); assert.equal(lire('stats', {}).robots, n1.robots + 1);
  vue({ ip: '93.1.1.1' }, { s: 'youtube' }); vue({ ip: '93.2.2.2', h: { 'x-visite-reseau': '51207' } }, { s: 'instagram' }); assert.equal(lire('stats', {}).visites, n1.visites + 2);
  t += 4000; appel('/api/v', { ip: '93.2.2.2', corps: { e: 'la', p: '/' } }); t += 120000; { const s2 = lire('stats', {}), l = lire('jour', {}).visites;
    assert.equal(s2.visites, n1.visites + 1); assert.equal(s2.robots, n1.robots + 2); assert.equal(s2.sources.YouTube, undefined); assert.equal(s2.sources.Instagram, 1);
    assert.equal(l.find(x => x.ip === '93.1.1.1').robot, 1); assert.equal(l.find(x => x.ip === '93.2.2.2').operateur, 'Free'); assert.equal(l.find(x => x.ip === '93.2.2.2').robot, undefined); }
  // Provenances.
  const P = (ref, utm = '', c = '', nav = '') => provenance(ref, utm, c, nav).src;
  assert.deepEqual([P('https://l.instagram.com/'), P('', 'ig'), P('', '', '', 'Appli Instagram'), P('https://mail.google.com/'), P('https://gemini.google.com/'), P('android-app://com.google.android.gm/'), P('https://www.google.fr/'), P('https://www.moncompteformation.gouv.fr/x'), P('https://candidat.francetravail.fr/'), P('https://chatgpt.com/'), P('', '', 'fb'), P(''), P('https://blog.fr/')],
    ['Instagram', 'Instagram', 'Instagram', 'Mail', 'IA', 'Mail', 'Google', 'Mon Compte Formation', 'France Travail', 'IA', 'Facebook', 'Adresse tapée ou inconnue', 'Autre site']);
  // Jour de Paris : 23 h 30 UTC est déjà le lendemain ; la même personne y fait une nouvelle visite.
  t = Date.parse('2026-12-30T23:30:00Z'); vue(); t += 4000; appel('/api/v', { corps: { e: 'la', p: '/' } }); assert.equal(lire('stats', { de: '2026-12-31', a: '2026-12-31' }).visites, 1); assert.equal(lire('stats', {}).heures[0], 1);
  // Clé obligatoire ; redémarrage sans perte ; fichier privé.
  assert.equal(appel('/api/visites/stats', {}).code, 401); const avant = lire('stats', {}); v.close(); ({ v, r } = faire()); assert.deepEqual(lire('stats', {}), avant);
  const f = path.join(dossier, 'visites-2026-12.json'); assert.equal(fs.statSync(f).mode & 0o777, 0o600);
  // Après 30 jours : l'adresse disparaît, le total reste.
  t += 40 * 86400000; v.purger(); v.flush(); assert(!/90\.1\.1\.1|wanadoo|2a01/.test(fs.readFileSync(f, 'utf8'))); assert.equal(lire('stats', { de: '2026-12-01', a: '2026-12-31' }).visites, avant.visites);
  // Rafale : freinée. Fichier abîmé : mis de côté, le site continue.
  for (let i = 0; i < 200; i++) vue({ ip: '92.1.1.1' }); assert(lire('jour', {}).visites[0].pages.length <= 60);
  v.close(); fs.writeFileSync(f, '{abîmé'); ({ v, r } = faire()); vue(); assert.equal(appel('/api/v', { corps: {} }).code, 204); assert(fs.readdirSync(dossier).some(x => x.includes('illisible'))); v.close();
  // Pages cachées de Google : comptées (jeu Excel, suite du blog) ; 404 et administration : jamais.
  const total = () => lire('stats', {}).visites, n0 = total();
  vue({ ip: '96.1.1.1' }, { p: '/404' }); vue({ ip: '96.1.1.1' }, { p: '/admin' }); vue({ ip: '96.1.1.1' }, { p: '/invente' }); assert.equal(total(), n0);
  vue({ ip: '96.1.1.1' }, { p: '/jeu-excel.html', s: 'instagram' }); assert.equal(total(), n0 + 1);
  assert.equal(cle('::ffff:1.2.3.4'), '1.2.3.4'); fs.rmSync(dossier, { recursive: true }); console.log('compteur de visites : tout est bon');
})().catch(e => { console.error(e); process.exit(1); });
