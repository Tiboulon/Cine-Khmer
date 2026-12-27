// Petits gestes communs aux écrans : ouverture d'un plein écran, confettis, étoiles
import { ic } from './icons.js';
import { calme } from './plateau.js';
export const et = n => `<span class="et">${[1, 2, 3].map(i => ic(i <= n ? 'etoile' : 'etoile0', 24)).join('')}</span>`;
export const grosses = n => `<div class="gros">${[1, 2, 3].map(i => ic(i <= n ? 'etoile' : 'etoile0', 90)).join('')}</div>`;
export function confettis(n = 70) { if (calme()) return; const d = document.createElement('div'); d.className = 'conf'; const C = ['#ffc53a', '#ff5a6e', '#2fc6cf', '#fff3df', '#ff9a5c', '#c8102e']; d.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${C[i % 6]};animation-duration:${(1.8 + Math.random() * 2).toFixed(2)}s;animation-delay:${(Math.random() * .7).toFixed(2)}s;${i % 3 ? '' : 'border-radius:50%;height:10px'}"></i>`).join(''); document.body.append(d); setTimeout(() => d.remove(), 5000); }
export function plein(html = '') { const d = document.createElement('div'); d.className = 'tour'; d.innerHTML = `<div class="in">${html}</div>`; document.body.append(d); document.body.style.overflow = 'hidden'; return { el: d, in: d.firstElementChild, ferme() { d.remove(); document.querySelectorAll('.conf').forEach(x => x.remove()); if (!document.querySelector('.tour')) document.body.style.overflow = ''; } }; }
