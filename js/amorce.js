// Scène d'action du premier film : l'amorce, le compte à rebours qui précède un film. Le joueur dicte les nombres, de dix à un.
import { $, $$, esc, sfx, speak, shuffle, sleep, voiceEnd } from './core.js';
import { kmHTML } from './ex.js';
import { audioCtx, sfxBus, setScene } from './audio.js';
import { prononce } from './etat.js';
import { ic } from './icons.js';
import { plein, confettis } from './outils.js';
import { calme } from './plateau.js';
import { vue } from './relief.js';
const N = ['មួយ', 'ពីរ', 'បី', 'បួន', 'ប្រាំ', 'ប្រាំមួយ', 'ប្រាំពីរ', 'ប្រាំបី', 'ប្រាំបួន', 'ដប់'], K = ['១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩', '១០'];
// Le « bip » unique d'une vraie amorce, deux secondes avant l'image
function bip() { try { const A = audioCtx(), o = A.createOscillator(), g = A.createGain(); o.frequency.value = 1000; g.gain.setValueAtTime(.12, A.currentTime); g.gain.setValueAtTime(0, A.currentTime + .09); o.connect(g).connect(sfxBus()); o.start(); o.stop(A.currentTime + .1); } catch { } }
export async function amorce(img) {
  const P = plein(`<div class="regie"><b class="grow">Scène d'action</b><span class="puce" data-pr>${ic('bobine', 28)}L'amorce</span></div><div class="amorce"><i class="tour1"></i><i class="tour2"></i><span class="nb">?</span></div><div class="corps" style="padding-top:14px"></div>`), A = $('.amorce', P.in), C = $('.corps', P.in), nb = $('.nb', A); let ratees = 0, n = 10; setScene('scene');
  C.innerHTML = `<p class="prompt" style="margin-top:0" data-q>Avant l'image, on compte à l'envers. <b>Touche dix, puis neuf, jusqu'à un.</b></p><div class="nombres">${shuffle(N.map((w, i) => [w, i + 1])).map(([w, v]) => `<button class="opt" data-n="${v}">${kmHTML(w, { translit: prononce() })}</button>`).join('')}</div>`;
  await new Promise(fin => $$('[data-n]', C).forEach(b => b.onclick = () => {
    const v = +b.dataset.n; if (v !== n) { ratees++; sfx('ko'); A.classList.remove('saute'); void A.offsetWidth; A.classList.add('saute'); b.classList.add('ko'); setTimeout(() => b.classList.remove('ko'), 500); speak(N[v - 1], { voice: 'm' }); $('[data-q]', C).innerHTML = `La pellicule saute : tu as dit <b>${v}</b>. Il faut <b>${n}</b>.`; return; }
    speak(N[v - 1], { voice: 'm' }); if (v === 2) bip(); b.classList.add('ok'); b.disabled = true; nb.innerHTML = `${v}<small class="km">${K[v - 1]}</small>`; if (!calme()) { A.classList.remove('va'); void A.offsetWidth; A.classList.add('va'); } n--; $('[data-q]', C).innerHTML = n ? `Au suivant : <b>${n}</b>.` : '<b>Un !</b> L\'image arrive.'; if (!n) fin();
  }));
  await voiceEnd(900); A.innerHTML = vue(img); A.classList.add('image'); sfx('cheer'); confettis(40); $('[data-pr]', P.in).textContent = 'Projection';
  C.innerHTML = `<p class="prompt center">${ratees ? 'Le film part. La pellicule a un peu sauté, le public adore ça.' : 'Un compte à rebours parfait. Le film part.'}</p><button class="btn block">Continuer</button>`; await new Promise(r => $('.btn', C).onclick = r); P.ferme(); return ratees;
}
