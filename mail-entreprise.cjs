// Mails de la page « Entreprises » : celui que reçoit Switching (rappel en évidence, bouton d'appel) et l'accusé envoyé à l'entreprise.
// Fonctions pures : elles ne font que fabriquer le HTML ; l'envoi reste dans server.js.
const SITE = 'https://www.switching-formation.fr';
const h = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const maj = (v) => (v ? v.charAt(0).toUpperCase() + v.slice(1) : '');
const F = "font-family:Arial,Helvetica,sans-serif;";

function numero(d) {
  const ind = String(d.indicatif || '+33').replace(/[^+0-9]/g, '') || '+33';
  let n = String(d.tel || '').replace(/\D/g, '');
  if (!n) return { lien: '', texte: '' };
  if (String(d.tel).trim().startsWith('+')) return { lien: '+' + n, texte: '+' + n };
  if (n.startsWith('00')) return { lien: '+' + n.slice(2), texte: '+' + n.slice(2) };
  const court = n.replace(/^0/, '');
  const texte = ind === '+33' ? ('0' + court).replace(/(\d{2})(?=\d)/g, '$1 ') : ind + ' ' + court;
  return { lien: ind + court, texte };
}
const nom = (d) => [d.prenom, (d.nom || '').toUpperCase()].filter(Boolean).join(' ');

function ligne(a, b, fin) {
  if (!b) return '';
  const s = fin ? '' : 'border-bottom:1px solid #ececf0;';
  return `<tr><td style="${F}font-size:14px;line-height:20px;color:#6e6e73;padding:13px 12px 13px 0;width:38%;vertical-align:top;${s}">${h(a)}</td><td style="${F}font-size:15px;line-height:20px;color:#1d1d1f;font-weight:bold;padding:13px 0;vertical-align:top;${s}">${h(b)}</td></tr>`;
}
function tableau(L) {
  const K = L.filter((x) => x[1]);
  return K.length ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">${K.map((x, i) => ligne(x[0], x[1], i === K.length - 1)).join('')}</table>` : '';
}
function bouton(lien, texte, plein) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td align="center" bgcolor="${plein ? '#0a8084' : '#ececf0'}" style="border-radius:28px;"><a href="${h(lien)}" style="${F}display:block;padding:17px 14px;font-size:17px;line-height:22px;font-weight:bold;color:${plein ? '#ffffff' : '#1d1d1f'};text-decoration:none;border-radius:28px;">${texte}</a></td></tr></table>`;
}
function page(corps, pied) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head><body style="margin:0;padding:0;background:#f5f5f7;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f5f5f7;"><tr><td align="center" style="padding:22px 12px 30px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;"><tr><td style="padding:0 6px 16px;"><img src="${SITE}/images/logo-switching.png" width="98" alt="Switching Formation" style="display:block;border:0;width:98px;height:auto;"></td></tr><tr><td style="background:#ffffff;border-radius:26px;padding:28px 24px 28px;">${corps}</td></tr><tr><td style="${F}padding:16px 6px 0;font-size:12px;line-height:18px;color:#86868b;">${pied}</td></tr></table></td></tr></table></body></html>`;
}

/* mêmes choix que la page, dits du point de vue de Switching */
const AVEC = { Intra: 'Intra, leurs équipes seules', Inter: 'Inter, avec d’autres entreprises', Individuel: 'Individuel, une personne à la fois', 'À voir ensemble': 'À voir avec eux' };
function objetAdmin(d) {
  const r = d.rappel ? ' — rappel ' + String(d.rappel).replace(', entre ', ', ').replace(/ et .*$/, '') : '';
  return `🎯 [Entreprise] Nouveau prospect — ${d.entreprise || nom(d)}${r}`;
}
function mailAdmin(d, dateFR) {
  const t = numero(d), appel = d.demande === 'Réserver un appel';
  const sujet = encodeURIComponent('Votre demande de formation, ' + (d.entreprise || 'Switching Formation'));
  const manque = [];
  if (!d.secteur && !d.besoin) manque.push('la formation souhaitée');
  if (!d.effectif) manque.push('le nombre de personnes');
  if (!d.taille) manque.push('le nombre de salariés');
  manque.push('la convention collective, pour trouver l’OPCO', 'les dates qui les arrangent');
  const corps = `<p style="${F}margin:0;font-size:15px;line-height:20px;color:#6e6e73;">${appel ? 'Une entreprise veut être appelée' : 'Une entreprise demande un devis'}</p>
<p style="${F}margin:6px 0 0;font-size:31px;line-height:36px;font-weight:bold;letter-spacing:-.8px;color:#1d1d1f;">${h(d.entreprise || nom(d))}</p>
<p style="${F}margin:7px 0 0;font-size:16px;line-height:22px;color:#1d1d1f;">${h(nom(d))}${d.fonction ? `<span style="color:#6e6e73;">, ${h(/^(Dirigeant|Directeur|Responsable|Manager)/.test(d.fonction) ? d.fonction.charAt(0).toLowerCase() + d.fonction.slice(1) : 'fonction non précisée')}</span>` : ''}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:22px 0 14px;"><tr><td style="background:#e6f4f3;border-radius:20px;padding:18px 20px;"><p style="${F}margin:0;font-size:14px;line-height:18px;color:#33696b;">À rappeler</p><p style="${F}margin:4px 0 0;font-size:22px;line-height:28px;font-weight:bold;letter-spacing:-.4px;color:#0b4a4d;">${h(maj(d.rappel || 'dès que possible'))}</p></td></tr></table>
${t.lien ? bouton('tel:' + t.lien, `Appeler l’entreprise<br><span style="font-weight:normal;font-size:15px;">${h(t.texte)}</span>`, true) : ''}
${d.email ? `<div style="height:10px;line-height:10px;font-size:10px;">&nbsp;</div>${bouton('mailto:' + d.email + '?subject=' + sujet, 'Répondre par mail', false)}` : ''}
${tableau([['Formation', d.secteur], ['Précision', d.besoin], ['À former', d.effectif], ['Lieu', d.modalite === 'Dans vos locaux' ? 'Dans leurs locaux' : d.modalite], ['Avec qui', AVEC[d.organisation] || d.organisation], ['Salariés', d.taille], ['Financement', d.financement], ['E-mail', d.email]]).replace('<table ', '<table data-projet ').replace('border-collapse:collapse;', 'border-collapse:collapse;margin-top:20px;')}
${d.message ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:14px;"><tr><td style="${F}background:#f5f5f7;border-radius:20px;padding:17px 20px;font-size:15px;line-height:22px;color:#1d1d1f;"><span style="color:#6e6e73;">Son message</span><br>${h(d.message).replace(/\n/g, '<br>')}</td></tr></table>` : ''}
<p style="${F}margin:20px 0 0;font-size:14px;line-height:21px;color:#6e6e73;">À demander pendant l’appel : ${h(manque.slice(0, -1).join(', ') + ' et ' + manque[manque.length - 1])}.</p>`;
  return page(corps, `Reçu le ${h(dateFR)}, depuis la page Entreprises du site.`);
}

const OBJET_CLIENT = 'Switching Formation — Votre demande a bien été reçue';
function mailClient(d) {
  const appel = d.demande === 'Réserver un appel', tot = !d.rappel || d.rappel === 'dès que possible';
  const corps = `<p style="${F}margin:0;font-size:29px;line-height:34px;font-weight:bold;letter-spacing:-.8px;color:#1d1d1f;">Votre demande est bien arrivée.</p>
<p style="${F}margin:16px 0 0;font-size:16px;line-height:24px;color:#1d1d1f;">Bonjour ${h(nom(d))},</p>
<p style="${F}margin:12px 0 0;font-size:16px;line-height:24px;color:#1d1d1f;">Merci pour votre demande. ${tot ? 'Un conseiller vous appelle dès que possible.' : 'Un conseiller vous appelle au moment que vous avez choisi.'}</p>
${tot ? '' : `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:20px 0 0;"><tr><td style="background:#e6f4f3;border-radius:20px;padding:18px 20px;"><p style="${F}margin:0;font-size:14px;line-height:18px;color:#33696b;">Votre appel</p><p style="${F}margin:4px 0 0;font-size:22px;line-height:28px;font-weight:bold;letter-spacing:-.4px;color:#0b4a4d;">${h(maj(d.rappel))}</p></td></tr></table>`}
${appel ? '' : `<p style="${F}margin:20px 0 2px;font-size:16px;line-height:24px;color:#1d1d1f;">Votre programme et votre devis suivent sous 24 h. Voici ce que nous avons noté :</p>${tableau([['Entreprise', d.entreprise], ['Formation', d.secteur], ['Précision', d.besoin], ['À former', d.effectif], ['Lieu', d.modalite], ['Avec qui', d.organisation]])}`}
<p style="${F}margin:22px 0 14px;font-size:16px;line-height:24px;color:#1d1d1f;">Un changement ou une question ? Appelez-nous, du lundi au vendredi, de 9 h à 19 h 30.</p>
${bouton('tel:+33695185057', '06 95 18 50 57', true)}`;
  return page(corps, 'Switching Formation, organisme de formation certifié Qualiopi<br>18 rue Coriolis, 75012 Paris');
}
module.exports = { mailAdmin, mailClient, objetAdmin, OBJET_CLIENT, numero };
