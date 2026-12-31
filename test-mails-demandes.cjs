// Mails des demandes : chaque provenance, chaque financement, case vide comprise. Personnes inventées. node test-mails-demandes.cjs
const assert = require('assert'), fs = require('fs'), path = require('path'), m = require('./mails-demandes.cjs');
const txt = s => s.replace(/^[\s\S]*?<body/, '<body').replace(/<div style="display:none[\s\S]*?<\/div>/, '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/[\s\u00a0]+/g, ' ');
const pg = { slug: 'formation-excel-cpf', title: 'Formation Excel CPF', url: 'https://www.switching-formation.fr/formation-excel-cpf.html' };
const b = { source: 'formation', secteur: 'Formation Excel (RS7536)', prenom: 'Sylvie', nom: 'Carlin', email: 'sylvie.carlin@exemple.fr', indicatif: '+33', tel: '0639984240' };
const client = x => txt(m.mailClient({ ...b, ...x }, pg)), recu = x => txt(m.mailRecu({ ...b, ...x }, 'mercredi 30 décembre 2026 à 15 h 14', pg));

// Le conseil du client suit son financement ; rien de rempli = jamais Mon Compte Formation (Samuel, 31/12/2026).
for (const source of ['formation', 'accueil', 'documentation', 'inscription', 'chatbot', 'mmfcpf'])
  for (const financement of [undefined, null, '', 'Je ne sais pas', 'OPCO', 'France Travail', 'Personnel', 'Entreprise', 'financement personnel sans CPF'])
    { const t = client({ source, financement }); assert.ok(!/mon ?compte ?formation/i.test(t), source + ' / ' + financement); assert.match(t, /Pour gagner du temps|Bon à savoir/); }
assert.match(client({ financement: 'CPF' }), /moncompteformation\.gouv\.fr/);
for (const [f, x] of [['OPCO', 'convention collective'], ['France Travail', 'identifiant France Travail'], ['Entreprise', 'à lui remettre'], ['Personnel', 'plusieurs fois']]) assert.ok(client({ financement: f }).includes(x), f);
assert.match(client({ statut: 'Intermittent(e)', financement: 'OPCO' }), /dossier AFDAS/);
assert.ok(!/employeur/.test(client({ statut: 'Indépendant(e)', financement: 'OPCO' })));
for (const financement of ['CPF', null, 'OPCO', 'Personnel']) assert.ok(!/pendant l’appel|Un appel|vous appelle/.test(client({ tel: '', financement })), 'sans téléphone');
assert.ok(!client({}).includes('Non renseigné'), 'une case vide ne se montre jamais au client');

// Ce que nous recevons : tout est affiché, rempli ou non, avec la page.
const vide = recu({ financement: null, tel: '', message: '' });
for (const x of ['Statut Non renseigné', 'Financement Non renseigné', 'Modalité Non renseigné', 'Entreprise Non renseigné', 'Téléphone Non renseigné', 'Aucun message', 'Page du site Formation Excel CPF', 'Demande de devis', 'Sylvie CARLIN']) assert.ok(vide.includes(x), x);
assert.match(recu({ source: 'accueil', secteur: 'Compta / Paie' }), /formation exacte à demander/);
const pro = recu({ source: 'entreprise', entreprise: 'Atelier Vernoux', rappel: 'lundi 4 janvier, entre 10 h et 11 h', demande: 'Réserver un appel', secteur: undefined });
for (const x of ['Atelier Vernoux', 'À rappeler Lundi 4 janvier, entre 10 h et 11 h', 'Personnes à former Non renseigné']) assert.ok(pro.includes(x), x);
assert.match(txt(m.mailConversation(62, 'x', pg, [{ role: 'user', content: 'Bonjour' }, { role: 'assistant', content: 'Bonjour [BUTTONS: A | B]' }, { role: 'user', content: 'Et à distance ?' }])), /Sa première question Et à distance \?.*Pas encore donné/);

// Les objets lus par Iris, Friday et les relevés du matin.
assert.equal(m.objetRecu(b), '🎯 [Devis] Nouveau prospect — Sylvie Carlin — Formation Excel (RS7536)');
assert.equal(m.objetRecu({ ...b, source: 'accueil', secteur: '' }), '🎯 [Formulaire] Nouveau prospect — Sylvie Carlin — Non précisée');
assert.equal(m.objetRecu({ source: 'entreprise', entreprise: 'Atelier Vernoux', rappel: 'lundi 4 janvier, entre 10 h et 11 h' }), '🎯 [Entreprise] Nouveau prospect — Atelier Vernoux — rappel lundi 4 janvier, 10 h');
assert.equal(m.objetConversation(62), '💬 Nouvelle conversation — Visiteur #62');

// Rien de ce que tape un visiteur ne devient du code, et chaque image existe.
const X = '<img src=x onerror=alert(1)>"\'', piege = { ...b, prenom: X, nom: X, secteur: X, statut: X, financement: X, modalite: X, entreprise: X, message: X, email: 'a"><b>@exemple.fr', rappel: X, besoin: X, effectif: X, fonction: X, anciennete: X, ville: X };
for (const source of ['formation', 'accueil', 'documentation', 'entreprise', 'chatbot', 'mmfcpf'])
  for (const h of [m.mailRecu({ ...piege, source, _transcript: [{ role: 'user', content: X }] }, X, { slug: 'x', title: X, url: X }), m.mailClient({ ...piege, source }, { slug: 'x', title: X, url: X })])
    { assert.ok(!/<img src=x|<b>@/i.test(h), source); assert.ok(!/undefined|\[object|NaN/.test(h), source); for (const i of h.matchAll(/switching-formation\.fr\/(images\/[a-z0-9\/._-]+)/g)) assert.ok(fs.existsSync(path.join(__dirname, i[1])), i[1]); }
for (const k of Object.keys(m.GENRES)) assert.ok(fs.existsSync(path.join(__dirname, 'images/mails', k + '.png')), k);
for (const [, k] of [...m.PHOTOS, [0, 'equipe'], [0, 'conseiller']]) assert.ok(fs.existsSync(path.join(__dirname, 'images/mails', k + '.jpg')), k);
for (const [s, k] of [['Formation SILAE 20 h à distance', 'paie'], ['Titre professionnel Gestionnaire de paie', 'titrepaie'], ['Comptabilité / Paie', 'comptable'], ['Compta / Paie', 'comptable'], ['Secrétaire comptable', 'secretaire'], ['Excel VBA — Macros et automatisation', 'vba'], ['Anglais Niveaux 1, 2, 3 (A1 › C2)', 'anglais1'], ['Anglais Niveau 2 (B1 › B2)', 'anglais2'], ['Anglais Niveau 3 (C1 · C2)', 'anglais3'], ['Photoshop — Initiation à intermédiaire avec IA', 'photoshop'], ['IA conversationnelle dans le cycle de vente', 'ia'], ['Bilan de comp.', 'bilan'], ['Web & Digital', 'dev'], ['Langues', 'anglais1'], ['Graphisme', 'photoshop'], ['', 'conseiller']]) assert.equal(m.photoDe({ secteur: s }), k, s);
console.log('Mails des demandes : tout est bon');
