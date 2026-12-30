// Les mails de la veille de l'assistant, envoyés à contact@ : il ne répond plus, il répond de nouveau, ou il a trop servi dans la journée.
const OBJETS = {
  panne: 'Assistant du site : il ne répond plus',
  revenu: 'Assistant du site : il répond de nouveau',
  plafond: "Assistant du site : trop de messages aujourd'hui",
};
const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const visiteurs = n => (n > 1 ? `${n} visiteurs ont vu` : n === 1 ? 'Un visiteur a vu' : null);
function phrases(genre, x) {
  if (genre === 'revenu') return ["L'assistant de ton site répond de nouveau. Tu n'as rien à faire.", x.depuis && `Il était en panne depuis le ${x.depuis}.`, visiteurs(x.visiteurs) && `${visiteurs(x.visiteurs)} un message d'erreur pendant ce temps.`];
  if (genre === 'plafond') return [`L'assistant de ton site a reçu ${x.limite} messages en vingt-quatre heures, c'est le maximum prévu pour protéger ton abonnement Claude.`, "Il refuse les messages en trop. Les formulaires du site marchent toujours.", "Si ce sont de vrais visiteurs, demande à un agent d'augmenter ce maximum. Sinon, quelqu'un s'amuse avec : demande-lui de regarder d'où ça vient."];
  return ["L'assistant de ton site ne répond plus : les visiteurs qui lui écrivent voient un message d'erreur.", x.depuis && `Premier échec le ${x.depuis}, confirmé par un deuxième essai.`, visiteurs(x.visiteurs) && `${visiteurs(x.visiteurs)} cette erreur.`, 'Les formulaires du site marchent toujours.', "Pour le faire réparer, colle ce mail dans Orbit : l'agent regardera d'abord si le Mac est allumé, si l'abonnement Claude a encore du quota, puis la liaison entre le Mac et le CRM."];
}
const objet = genre => OBJETS[genre] || OBJETS.panne;
const corps = (genre, x = {}) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body style="margin:0"><div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#222;max-width:560px;padding:20px"><p style="margin:0 0 14px;font-size:18px;font-weight:700;color:#1d3557">${esc(objet(genre).replace(/^Assistant du site : (.)/, (_, c) => 'L\u2019assistant du site : ' + c))}</p>${phrases(genre, x).filter(Boolean).map(p => `<p style="margin:0 0 12px">${esc(p)}</p>`).join('')}<p style="margin:18px 0 0;font-size:12.5px;color:#777">Mail automatique du site.${x.raison ? ' Détail pour l\u2019agent : ' + esc(String(x.raison).slice(0, 200)) : ''}</p></div></body></html>`;
module.exports = { objet, corps };
