const assert = require('node:assert/strict');
const { test } = require('node:test');
const g = require('./assistant-garde.cjs'), mail = require('./mails-demandes.cjs');

test('usage plafonné par minute, par jour et par bloc IPv6', () => {
  let t = 0; const l = g.creerLimites({ ipMinute: 2, minute: 5, ipJour: 3, jour: 6 }, () => t);
  assert.equal(l.passer('1.1.1.1'), null); assert.equal(l.passer('1.1.1.1'), null); assert.equal(l.passer('1.1.1.1'), 'ipMinute');
  t += 61000; assert.equal(l.passer('1.1.1.1'), null); t += 61000; assert.equal(l.passer('1.1.1.1'), 'ipJour');
  assert.equal(l.passer('2a01:e0a:1:2::5'), null); assert.equal(l.passer('2a01:e0a:1:2:aaaa::9'), null); assert.equal(l.passer('2a01:0e0a:1:2:b::1'), 'ipMinute');
  assert.equal(l.passer('2a01:e0a:1:3::5'), null); assert.equal(l.passer('9.9.9.9'), 'jour');
  t += 86400001; assert.equal(l.passer('9.9.9.9'), null); l.menage(); assert.equal(l.taille(), 4);
});
test('une conversation ne se poursuit que par son visiteur', () => {
  const p = id => (id === 57 ? 'v_abcd1234' : null);
  assert.equal(g.conversationDuVisiteur(57, 'v_abcd1234', p), 57); assert.equal(g.conversationDuVisiteur('57', 'v_abcd1234', p), 57);
  for (const [id, v] of [[57, 'v_autre123'], [57, null], [57, 'anonymous'], [58, 'v_abcd1234'], [-1, 'v_abcd1234'], ['57 OR 1=1', 'v_abcd1234'], [{}, 'v_abcd1234'], [[57], 'v_abcd1234'], [null, 'v_abcd1234'], [1.5, 'v_abcd1234']]) assert.equal(g.conversationDuVisiteur(id, v, p), null);
});
test('taille des conversations', () => {
  const m = (n, k = 1) => Array(k).fill({ role: 'user', content: 'a'.repeat(n) });
  assert.ok(g.conversationValide(m(8000))); assert.ok(g.conversationValide(m(500, 80)));
  for (const x of [null, [], 'x', m(8001), m(10, 81), m(8000, 6), [{ role: 'system', content: 'a' }], [{ role: 'user', content: [{}] }], [null]]) assert.ok(!g.conversationValide(x));
});
function banc(reponses) {
  let t = 1e12, prevu = null; const mails = [], v = g.creerVeille({ essayer: async () => { const r = reponses.length > 1 ? reponses.shift() : reponses[0]; if (r) throw new Error(r); },
    prevenir: async (genre, x) => { if (x.raison === 'gmail') throw new Error('boîte'); mails.push([genre, x.visiteurs]); }, maintenant: () => t, planifier: (f, ms) => (prevu = { f, ms }), annuler: () => { prevu = null; } });
  return { v, mails, avancer: async () => { const p = prevu; t += p.ms; await p.f(); return p.ms; } };
}
test('un raté isolé ne dérange personne', async () => {
  const b = banc([null, 'coupure', null]); b.v.demarrer();
  assert.equal(await b.avancer(), 60000); assert.equal(await b.avancer(), 3600000); assert.equal(await b.avancer(), 600000);
  assert.deepEqual(b.mails, []); assert.equal(b.v.etat().echecs, 0); assert.equal(await b.avancer(), 3600000);
});
test('une panne : un mail, un rappel par jour, un mail au retour', async () => {
  const r = ['panne']; const b = banc(r); b.v.demarrer();
  await b.avancer(); assert.equal(b.mails.length, 0); await b.avancer(); assert.deepEqual(b.mails, [['panne', 0]]);
  for (let i = 0; i < 143; i++) await b.avancer(); assert.equal(b.mails.length, 1); await b.avancer(); await b.avancer(); assert.equal(b.mails.length, 2);
  r[0] = null; await b.avancer(); assert.deepEqual(b.mails.at(-1), ['revenu', 0]); await b.avancer(); assert.equal(b.mails.length, 3);
});
test('un visiteur sans réponse fait vérifier tout de suite', async () => {
  const b = banc([null, 'panne']); b.v.demarrer(); await b.avancer();
  b.v.visiteurSansReponse(); b.v.visiteurSansReponse(); assert.equal(await b.avancer(), 60000); assert.deepEqual(b.mails, [['panne', 2]]);
});
test('un mail qui ne part pas est retenté', async () => {
  const b = banc(['gmail']); b.v.demarrer(); await b.avancer(); await b.avancer(); assert.equal(b.v.etat().prevenu, false); assert.equal(b.mails.length, 0);
});
test('les mails neutralisent ce qu’on leur donne', () => {
  for (const x of ['panne', 'revenu', 'plafond']) { const h = mail.mailAlerte(x, { depuis: '30/12/2026 à 09h13', visiteurs: 2, limite: 300, raison: '<script>x</script>' }); assert.ok(!h.includes('<script>') && !/undefined|null/.test(h) && mail.objetAlerte(x).startsWith('Assistant du site')); }
});
