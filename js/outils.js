// Petits gestes communs aux écrans : ouverture d'un plein écran, confettis, étoiles, annonces, typographie
import { ic } from './icons.js';
import { calme } from './plateau.js';
import { sfx, sleep } from './core.js';
import { vue } from './relief.js';
export const et = n => `<span class="et">${[1, 2, 3].map(i => ic(i <= n ? 'etoile' : 'etoile0', 24)).join('')}</span>`;
export const grosses = n => `<div class="gros">${[1, 2, 3].map(i => ic(i <= n ? 'etoile' : 'etoile0', 90)).join('')}</div>`;
export function confettis(n = 70) { if (calme()) return; const d = document.createElement('div'); d.className = 'conf'; const C = ['#ffc53a', '#ff5a6e', '#2fc6cf', '#fff3df', '#ff9a5c', '#c8102e']; d.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${C[i % 6]};animation-duration:${(1.8 + Math.random() * 2).toFixed(2)}s;animation-delay:${(Math.random() * .7).toFixed(2)}s;${i % 3 ? '' : 'border-radius:50%;height:10px'}"></i>`).join(''); document.body.append(d); setTimeout(() => d.remove(), 5000); }
export function plein(html = '') { const d = document.createElement('div'); d.className = 'tour'; d.innerHTML = `<div class="in">${html}</div>`; document.body.append(d); document.body.style.overflow = 'hidden'; return { el: d, in: d.firstElementChild, ferme() { d.remove(); document.querySelectorAll('.conf').forEach(x => x.remove()); if (!document.querySelector('.tour')) document.body.style.overflow = ''; } }; }
export const bulle = (qui, texte, cls = '') => `<div class="guide ${cls}"><img src="img/guide.webp" width="128" height="164" alt=""><div class="bulle"><b>${qui}</b>${texte}</div></div>`;
// Lok Ta annonce une nouveauté : une seule à la fois, un seul bouton
export function annonce({ titre, texte, img = '', bouton = 'Compris' }) {
  return new Promise(ok => { const P = plein(`<div class="annonce">${img ? `<div class="ouv">${vue(img.replace(/^img\/|\.webp$/g, ''))}</div>` : ''}<div class="ouvt"><p class="sur">Nouveau</p><h2>${titre}</h2>${bulle('Lok Ta', texte)}<button class="btn block">${bouton}</button></div></div>`); P.in.querySelector('.btn').onclick = () => { P.ferme(); ok(); }; });
}
// Espaces insécables devant ? ! : ; » et après «, partout où du texte français s'affiche
export function typographie() {
  const R = /[ ](?=[?!:;»])|(?<=«)[ ]/, G = new RegExp(R.source, 'g'), un = n => { if (R.test(n.data) && !/^(TEXTAREA|STYLE|SCRIPT)$/.test(n.parentNode?.nodeName)) n.data = n.data.replace(G, '\u00a0'); };
  const va = n => { if (n.nodeType === 3) return un(n); if (n.nodeType !== 1) return; const w = document.createTreeWalker(n, 4); while (w.nextNode()) un(w.currentNode); };
  va(document.body); new MutationObserver(L => L.forEach(m => m.addedNodes.forEach(va))).observe(document.body, { childList: true, subtree: true });
}

// Un nombre qui monte
export const compte = (el, a, b, forme = x => Math.round(x), ms = 700) => new Promise(ok => { if (!el) return ok(); if (calme()) { el.textContent = forme(b); return ok(); } const t0 = performance.now(), f = t => { const k = Math.min(1, (t - t0) / ms); el.textContent = forme(a + (b - a) * (1 - (1 - k) ** 3)); k < 1 && el.isConnected ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
// Le clap : l'écran se ferme comme une claquette, et rouvre sur la scène
export async function clapet(haut, bas) {
  if (calme()) return; const d = document.createElement('div'); d.className = 'claquette'; d.innerHTML = `<div class="ch"><i></i></div><div class="cb"><i></i><h2>${haut}</h2><p>${bas}</p></div>`; document.body.append(d); setTimeout(() => sfx('clash'), 330); await sleep(980); d.classList.add('ouvre'); setTimeout(() => d.remove(), 420);
}
