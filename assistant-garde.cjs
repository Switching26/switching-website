// Assistant du site : ses garde-fous. L'abonnement Claude de Samuel répond derrière cette porte publique :
// un usage plafonné, une conversation qui reste à son visiteur, et un mail quand l'assistant ne répond plus.
const { isIPv6 } = require('net');
const MINUTE = 60000, HEURE = 60 * MINUTE, JOUR = 24 * HEURE;

/** Une box ou un téléphone dispose de tout un bloc IPv6 (/64) : changer d'adresse dans ce bloc ne remet pas le compteur à zéro. */
function cleIp(ip) {
  const s = String(ip || '');
  if (!isIPv6(s) || /^::ffff:/i.test(s)) return s;
  const [debut, fin] = s.split('::').map(x => (x ? x.split(':') : []));
  const blocs = fin === undefined ? debut : [...debut, ...Array(Math.max(0, 8 - debut.length - fin.length)).fill('0'), ...fin];
  return blocs.slice(0, 4).map(b => parseInt(b, 16).toString(16)).join(':') + '::/64';
}

const LIMITES = { ipMinute: 10, minute: 60, ipJour: 100, jour: 300 };
/** `passer(ip)` rend null si la question peut partir, sinon la limite atteinte (« ipMinute », « minute », « ipJour », « jour »). */
function creerLimites(limites = LIMITES, maintenant = Date.now) {
  const vus = new Map();
  const garder = (cle, duree) => { const t = maintenant(), l = (vus.get(cle) || []).filter(x => t - x < duree); vus.set(cle, l); return l; };
  return {
    passer(ip) {
      const c = cleIp(ip), listes = {
        ipMinute: garder('m ' + c, MINUTE), minute: garder('m *', MINUTE), ipJour: garder('j ' + c, JOUR), jour: garder('j *', JOUR),
      };
      for (const nom of Object.keys(listes)) if (listes[nom].length >= limites[nom]) return nom;
      const t = maintenant();
      for (const l of Object.values(listes)) l.push(t);
      return null;
    },
    menage() { for (const [cle, l] of vus) { const t = maintenant(), d = cle[0] === 'm' ? MINUTE : JOUR; if (!l.some(x => t - x < d)) vus.delete(cle); } },
    taille: () => vus.size,
  };
}

const visiteur = v => (typeof v === 'string' && /^v_[a-z0-9]{4,40}$/i.test(v) ? v : null);
/** Numéro de la conversation à poursuivre, ou null pour en ouvrir une : on ne continue que la sienne. `proprietaire(id)` rend le visiteur inscrit en base. */
function conversationDuVisiteur(id, visitorId, proprietaire) {
  const n = Number(id), v = visiteur(visitorId);
  if (!v || (typeof id !== 'number' && typeof id !== 'string') || !Number.isSafeInteger(n) || n < 1) return null;
  return proprietaire(n) === v ? n : null;
}

/** Taille d'une conversation envoyée : large pour un vrai visiteur (20 échanges), trop petite pour vider l'abonnement. */
const conversationValide = m => Array.isArray(m) && m.length > 0 && m.length <= 80
  && m.every(x => x && ['user', 'assistant'].includes(x.role) && typeof x.content === 'string' && x.content.length <= 8000)
  && m.reduce((n, x) => n + x.content.length, 0) <= 40000;

/**
 * Veille : pose une petite question toutes les heures. Deux échecs de suite à dix minutes d'écart (ou un visiteur resté sans réponse,
 * puis un échec) = un mail ; un rappel par jour tant que ça dure ; un mail quand l'assistant répond de nouveau.
 */
function creerVeille({ essayer, prevenir, toutes = HEURE, reessai = 10 * MINUTE, rapide = MINUTE, rappel = JOUR, maintenant = Date.now, planifier = (f, ms) => { const t = setTimeout(f, ms); t.unref?.(); return t; }, annuler = clearTimeout }) {
  let echecs = 0, depuis = null, prevenu = 0, visiteurs = 0, prochain = null, enCours = false;
  const dans = ms => { annuler(prochain); prochain = planifier(tour, ms); };
  const mail = (genre, plus) => Promise.resolve().then(() => prevenir(genre, { depuis, visiteurs, ...plus })).then(() => true, () => false);
  async function tour() {
    if (enCours) return;
    enCours = true;
    let raison = null;
    try { await essayer(); } catch (e) { raison = (e && e.message) || 'sans réponse'; }
    enCours = false;
    if (raison === null) {
      if (prevenu) await mail('revenu');
      echecs = 0; depuis = null; prevenu = 0; visiteurs = 0;
      return dans(toutes);
    }
    depuis ??= maintenant();
    echecs++;
    if (echecs >= 2 && (!prevenu || maintenant() - prevenu >= rappel) && await mail('panne', { raison })) prevenu = maintenant();
    dans(reessai);
  }
  return {
    demarrer: () => dans(rapide),
    /** Un vrai visiteur n'a pas eu de réponse : on vérifie tout de suite au lieu d'attendre l'heure. */
    visiteurSansReponse() { visiteurs++; depuis ??= maintenant(); if (!echecs) { echecs = 1; dans(rapide); } },
    tour, etat: () => ({ echecs, depuis, prevenu: Boolean(prevenu), visiteurs }),
  };
}

module.exports = { cleIp, creerLimites, LIMITES, visiteur, conversationDuVisiteur, conversationValide, creerVeille };
