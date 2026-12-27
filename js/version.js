// VF, VOST, VO : ce que le joueur voit à l'écran, et ce qu'il apprend. Le choix se fait dès l'accueil et se change quand on veut.
import { $, $$, sfx, speak, toast } from './core.js';
import { setVersion } from './ex.js';
import { E, sauver } from './etat.js';
import { plein } from './outils.js';
export const VERSIONS = {
  vf: { nom: 'Version française', jeu: 'Chaque mot khmer s\'écrit comme il se prononce, avec nos lettres. Rien à lire en khmer, rien à écrire.', but: 'Tu apprends à comprendre et à parler.', vue: '<span class="tr">suosdei</span><span class="km">សួស្តី</span>' },
  vost: { nom: 'Version originale sous-titrée', jeu: 'L\'écriture khmère passe devant. La prononciation reste dessous, comme un sous-titre.', but: 'Tu apprends aussi à lire.', vue: '<span class="km">សួស្តី</span><span class="tr">suosdei</span>' },
  vo: { nom: 'Version originale', jeu: 'L\'écriture khmère, sans sous-titre. Tu réponds parfois au clavier khmer.', but: 'Tu apprends aussi à écrire.', vue: '<span class="km">សួស្តី</span>' }
};
export const sigle = v => v.toUpperCase();
export const applique = () => { setVersion(E.opts.version); document.body.dataset.v = E.opts.version; };
const APPREND = [['Comprendre et parler', 'vf vost vo'], ['Lire', 'vost vo'], ['Écrire', 'vo']];
export function choisir({ premier = false } = {}) {
  return new Promise(ok => {
    let v = E.opts.version; const P = plein(), cles = Object.keys(VERSIONS);
    const dess = () => {
      const x = VERSIONS[v];
      P.in.innerHTML = `${premier ? '' : '<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.7rem">Ta version</h2></div>'}<div class="vers ${premier ? 'une' : ''}">
        ${premier ? '<p class="sur">Comme au cinéma</p><h2>Dans quelle version ?</h2>' : ''}<p>L'histoire et les voix sont les mêmes. Ce qui change : ce que tu lis à l'écran, et ce que tu apprends.</p>
        <p class="vq">« Bonjour » à l'écran</p><div class="v3">${cles.map(k => `<button class="ver ${k === v ? 'la' : ''}" data-k="${k}" aria-pressed="${k === v}" aria-label="${VERSIONS[k].nom}"><b class="sig">${sigle(k)}</b><span class="vue ${k}">${VERSIONS[k].vue}</span></button>`).join('')}</div>
        <div class="vl tete"><span class="vq">Ce que tu apprends</span>${cles.map(k => `<b>${sigle(k)}</b>`).join('')}</div>${APPREND.map(([t, L]) => `<div class="vl"><span>${t}</span>${cles.map(k => `<i class="${L.split(' ').includes(k) ? 'oui' : ''} ${k === v ? 'la' : ''}" aria-label="${sigle(k)} : ${L.split(' ').includes(k) ? 'oui' : 'non'}">${L.split(' ').includes(k) ? '✓' : '·'}</i>`).join('')}</div>`).join('')}
        <div class="vd"><b>${sigle(v)}, ${x.nom.toLowerCase()}</b>${v === 'vf' ? '<em>Pour commencer sans savoir lire</em>' : ''}<p>${x.jeu} <strong>${x.but}</strong></p></div>
        <p class="small muted">Tu changes de version quand tu veux, sans rien perdre. Envie de lire un jour ? L'affichiste t'apprend les lettres une par une. C'est facultatif.</p></div>
        <div class="bas"><button class="btn block" data-ok>${premier ? 'Commencer' : 'Garder'} en ${sigle(v)}</button></div>`;
      $$('.ver', P.in).forEach(b => b.onclick = () => { v = b.dataset.k; const y = P.el.scrollTop; sfx('tap'); speak('សួស្តី'); dess(); P.el.scrollTop = y; });
      const fin = () => { P.ferme(); ok(v); }; $('.x', P.in)?.addEventListener('click', () => { v = E.opts.version; fin(); });
      $('[data-ok]', P.in).onclick = () => { const change = E.opts.version !== v; if (change) delete E.opts.lexTr; E.opts.version = v; E.vu.version = 1; sauver(); applique(); sfx(premier ? 'reelc' : 'tap'); fin(); if (change && !premier) toast(`Le jeu passe en ${sigle(v)}.`); };
    };
    dess();
  });
}
