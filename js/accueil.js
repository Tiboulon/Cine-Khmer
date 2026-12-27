// Les deux premières minutes, sur le modèle d'Angkor 2050 : on joue tout de suite, une chose à la fois, et on commence par ce que le joueur sait déjà.
import { $, $$, sfx, speak, prefetchAudio } from './core.js';
import { setScene } from './audio.js';
import { E, sauver } from './etat.js';
import { ic } from './icons.js';
import { plein, bulle, confettis } from './outils.js';
import { questions } from './tournage.js';
import { choisir } from './version.js';
import { env, etapes, ETAPES, installable, installer } from './appareil.js';

// Des mots khmers venus du français : tout le monde les reconnaît à l'oreille
const CONNUS = [['កាហ្វេ', 'le café'], ['ម៉ូតូ', 'la moto'], ['ម៉ឺនុយ', 'le menu'], ['វ៉ាលី', 'la valise'], ['គីឡូ', 'le kilo']];
const ESSAI = [
  { t: 'l', say: 'កាហ្វេ', q: 'Qu\'as-tu entendu ?', opts: ['un café', 'une clé', 'un chapeau'], a: 'un café' },
  { t: 'l', say: 'ម៉ូតូ', q: 'Et là ?', opts: ['une moto', 'une photo', 'un marteau'], a: 'une moto' },
  { t: 'p', pairs: CONNUS }
];
const attend = (P, s = '.btn') => new Promise(ok => $$(s, P.in).forEach(b => b.onclick = () => { sfx('tap'); ok(b.dataset.r || ''); }));

export async function accueillir({ code }) {
  const e = env(); setScene('menu');
  for (;;) {
    const P = plein(`<div class="une1"><img class="fond" src="img/facade1.webp" alt=""><img class="logo" src="img/logo.webp" alt="Ciné Khmer"></div><div class="une2">
      <h2>Apprends le khmer en faisant vivre un cinéma</h2>${e.inside ? `<div class="avis"><b>Ouvre d'abord ${e.ios ? 'Safari' : 'ton navigateur'}</b><p>Cette page est ouverte dans une autre application, qui ne garderait pas ta partie.</p>${etapes([e.ios ? 'Touche <b>•••</b> ou la boussole, puis <b>Ouvrir dans Safari</b>.' : 'Touche <b>⋮</b>, puis <b>Ouvrir dans Chrome</b>.'])}</div>` : ''}
      <button class="btn block" data-r="va">Commencer</button><p class="small center muted" style="margin:12px 0 14px">Deux minutes pour essayer, sans inscription.</p>
      <ul class="rassure"><li>${ic('clap', 40)}<span><b>Tu connais les plateaux ? Tu connais les règles.</b>Une leçon est une scène. Une erreur, c'est une prise de plus.</span></li><li>${ic('ticket', 40)}<span><b>Une scène par jour suffit.</b>Dix minutes, et tu t'arrêtes quand tu veux.</span></li><li>${ic('projo', 40)}<span><b>Pas besoin de savoir lire le khmer.</b>Tu commences en VF.</span></li></ul>
      <button class="lien" data-r="code">J'ai déjà une partie</button></div>`);
    prefetchAudio(CONNUS.map(x => x[0]));
    const r = await attend(P, '[data-r]'); P.ferme(); if (r === 'va') break; if (await code()) return true;
  }
  await essai(); await choisir({ premier: true }); await poser(e);
  E.vu.accueil = 1; sauver(); return true;
}
async function essai() {
  const P = plein(`<div class="ouv"><img src="img/f0_4.webp" data-z alt=""></div><div class="ouvt">${bulle('Lok Ta, le projectionniste', 'Assieds-toi. Avant de tourner, une surprise : tu parles déjà khmer. Écoute bien.')}<button class="btn block" data-r="va">Écouter</button><button class="lien" data-r="non">Passer l'essai</button></div>`);
  const r = await attend(P, '[data-r]'); P.ferme(); if (r === 'non') return;
  await new Promise(fin => questions({ items: ESSAI.map(x => ({ ...x })), quitter: 'L\'essai s\'arrête là. Tu passes directement au choix de la version.', annule: fin, fin: async () => {
    const Q = plein(`<div class="ouv"><img src="img/f0_1.webp" data-z alt=""></div><div class="ouvt center"><h2>Cinq mots, déjà !</h2><p>Ces mots ont fait le voyage de Paris à Phnom Penh. Les autres viendront pareil : par l'oreille, une scène après l'autre.</p><div class="mots5">${CONNUS.map(([k, f]) => `<button data-k="${k}">${f}</button>`).join('')}</div><button class="btn block" data-r="va">Continuer</button></div>`);
    sfx('win'); confettis(50); $$('[data-k]', Q.in).forEach(b => b.onclick = () => speak(b.dataset.k)); await attend(Q, '[data-r]'); Q.ferme(); fin(); } }));
}
// iPhone : l'application posée sur l'écran d'accueil a sa propre mémoire, on l'installe donc avant le premier film
async function poser(e) {
  if (e.app || e.inside || !(e.ios || e.android) || E.vu.poser) return; E.vu.poser = 1;
  const P = plein(`<div class="ouvt" style="margin-top:calc(30px + var(--haut))"><img src="icons/icone-192.png" width="96" height="96" alt="" class="icone"><h2>Garde ton cinéma</h2><p>${e.ios ? 'Dans Safari, ta partie peut s\'effacer après une semaine sans jouer. Posé sur ton écran d\'accueil, le jeu la garde, et s\'ouvre en plein écran.' : 'Installé sur ton téléphone, le jeu s\'ouvre en plein écran et garde mieux ta partie.'}</p>${installable() ? '' : etapes(e.ios ? [...ETAPES.ios, 'Ouvre l\'icône <b>Ciné Khmer</b>. Tu pourras passer l\'essai.'] : ETAPES.android)}${installable() ? '<button class="btn block" data-r="pose">Installer</button>' : ''}<button class="${installable() ? 'lien' : 'btn ghost block'}" data-r="non">${e.ios ? 'Continuer ici quand même' : 'Plus tard'}</button></div>`);
  if (await attend(P, '[data-r]') === 'pose') await installer(); P.ferme();
}
