// L'acte 2, « Le Remake » : le scénario perdu et ses douze pages, les murs du cinéma, et l'arrivée de Monsieur Vorn.
import { $, $$, esc, sfx, speak, sleep, toast } from './core.js';
import { kmHTML } from './ex.js';
import { E, sauver, riel, prononce, MURS, PRIX_MUR } from './etat.js';
import { setScene } from './audio.js';
import { ic } from './icons.js';
import { plein, bulle, confettis } from './outils.js';
import { acteur } from './portraits.js';
import { vue } from './relief.js';
const nu = km => km.replace(/[?!]/g, '').trim();
const attend = P => new Promise(ok => $('.btn', P.in).onclick = () => { sfx('tap'); P.ferme(); ok(); });
// L'ouverture : trois écrans, un bouton chacun
export async function ouverture() {
  const L = [['fest_2', '', 'Acte 2', 'Le film qu\'on n\'a pas tourné', 'Le lendemain du Festival, Lok Ta descend de la cabine avec une boîte à chaussures. Vide. « Il y avait un autre film, après La Robe rouge. Le Cerf-volant, 1967. Le scénario avait douze pages. On s\'est perdus de vue, et chacun a gardé la sienne. »', 'Et si on le tournait ?'],
    ['f23_2', 'vorn', 'Pendant ce temps', 'Un monsieur en costume blanc', 'Monsieur Vorn achète des murs. Il a déjà pris la pharmacie et le coiffeur. Il regarde ta façade en souriant. « Charmant. Ici, je vois un parking. Avec karaoké. »', 'On verra ça'],
    ['f22_2', '', 'Douze films, douze pages', 'À toi de jouer', 'Chaque film de l\'acte 2 mène à quelqu\'un de l\'ancienne équipe, et chaque avant-première te rend une page. Tes riels, eux, peuvent acheter les murs du cinéma, un par un, avant Monsieur Vorn : c\'est dans l\'onglet Salle.', 'Commencer l\'acte 2']];
  for (const [i, [im, qui, sur, t, r, b]] of L.entries()) { const P = plein(`<div class="ouv">${vue(im)}</div><div class="ouvt"><p class="sur">${sur}</p><h2>${t}</h2><p style="font-size:1.12rem;margin-top:10px">${r}</p><button class="btn block">${b}</button></div>${qui ? acteur(qui, 'joie', 'jury') : ''}`); setScene('film'); sfx(['reelc', 'horn', 'win'][i]); await attend(P); }
}
// En VOST et en VO, une fois : les consignes de l'acte 2 passent en khmer
export async function consignes() { const P = plein(`<div class="annonce"><div class="ouv">${vue('f24_3')}</div><div class="ouvt"><p class="sur">${E.opts.version === 'vo' ? 'Version originale' : 'Version sous-titrée'}</p><h2>Les questions aussi sont en khmer</h2>${bulle('Lok Ta', `Tu joues en ${E.opts.version.toUpperCase()} : à partir de l'acte 2, les consignes et les réponses passent en khmer. La traduction arrive après ta réponse. Tu peux les remettre en français dans Options.`)}<button class="btn block">Compris</button></div></div>`); await attend(P); }
/* ---------- Le scénario : une page par film, dans l'ordre ---------- */
export const trouvee = p => `<div class="trouvee"><b class="t">Page ${p.n} sur 12, retrouvée</b>${kmHTML(p.km, { translit: prononce() })}<p style="margin:4px 0 0">${esc(p.fr)}</p></div>`;
export const lisPage = p => speak(nu(p.km), { voice: 'f' });
export const pagesDe = F => F.filter(f => f.page).map((f, i) => ({ ...f.page, n: i + 1, f, eue: E.avp[f.u] != null }));
export function scenario(F) {
  const L = pagesDe(F), n = L.filter(p => p.eue).length, P = plein(`<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.7rem">Le Cerf-volant</h2></div><div style="padding:0 14px 30px"><p>Scénario, 1967. ${n === 12 ? 'Les douze pages sont là. Il ne reste qu\'à tourner.' : n ? `${n} page${n > 1 ? 's' : ''} sur 12. Touche une page pour l'écouter.` : 'Aucune page pour l\'instant. La première est à la campagne.'}</p><div class="pages">${L.map(p => p.eue ? `<button class="pagec" data-p="${p.n}"><span class="no"><small>page</small>${p.n}</span><span>${kmHTML(p.km, { translit: prononce() })}<p>${esc(p.fr)}<br><small>${esc(p.qui)}</small></p></span></button>` : `<div class="pagec nonlue"><span class="no"><small>page</small>${p.n}</span><span>???<p><small>${esc(p.f.code)}</small></p></span></div>`).join('')}</div></div>`);
  $('.x', P.in).onclick = () => P.ferme(); $$('[data-p]', P.in).forEach(b => b.onclick = () => lisPage(L[b.dataset.p - 1]));
}
/* ---------- Les murs : cinq parts à acheter avant Monsieur Vorn ---------- */
const DIT = ['« Un parking de trois étages. Avec ascenseur. Pour les voitures. »', '« Le toit ? Vous voulez le toit ? Bon. Mon parking sera à ciel ouvert. »', '« La façade aussi… Et mon enseigne “Karaoké”, je la mets où ? »', '« Vous savez, moi, enfant, je venais ici en cachette. Enfin. Pour voir le terrain. »', '« Il ne me reste que la cabine et… Dites, il joue quoi, ce soir ? »', '« C\'est à vous. Tout. Je peux… avoir un ticket ? Plein tarif. J\'insiste. »'];
export function murs(el, { hud, refait, grandit }) {
  const n = E.murs || 0, d = document.createElement('div'); d.className = 'murs';
  d.innerHTML = `<h3>${n < 5 ? 'Les murs du cinéma' : 'Le cinéma est à toi'}</h3><div class="deux">${acteur('vorn', n === 5 ? 'joie' : n > 2 ? 'rate' : 'calme')}<p style="align-self:center">${DIT[n]}<br><small class="muted">Monsieur Vorn</small></p></div><div class="parts">${MURS.map((m, i) => `<i class="${i < n ? 'eu' : ''}">${i < n ? '✓<br>' : ''}${m}</i>`).join('')}</div>${n < 5 ? `<button class="btn block ${E.riels < PRIX_MUR ? 'ghost' : ''}" data-mur>Acheter : ${MURS[n].toLowerCase()} · ${riel(PRIX_MUR)}</button><p class="small muted center" style="margin:10px 0 0">Chaque part donne 20 de prestige.</p>` : ''}`;
  el.querySelector('h3').before(d);
  $('[data-mur]', d)?.addEventListener('click', async () => { if (E.riels < PRIX_MUR) { sfx('ko'); return toast(`Il te manque ${riel(PRIX_MUR - E.riels)}. Tourne une scène ou lance une séance du soir.`, 3200); } E.riels -= PRIX_MUR; E.murs = n + 1; sauver(); hud(); sfx('build'); confettis(n === 4 ? 150 : 50); if (n === 4) sfx('epic'); d.remove(); refait(); await sleep(400); grandit(); });
}
