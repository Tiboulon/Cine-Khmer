// La projection : le film que le joueur vient de tourner, avec ses images, ses voix et ses sous-titres.
import { $, esc, speak, voiceEnd, sleep, sfx } from './core.js';
import { setScene } from './audio.js';
import { plein } from './outils.js';
import { kmHTML } from './ex.js';
import { prononce } from './etat.js';
import { calme } from './plateau.js';
export async function projeter(f) {
  const P = plein(); setScene('film'); P.el.style.background = '#000'; let stop = false;
  P.in.innerHTML = `<div style="margin:auto 0;position:relative;overflow:hidden;aspect-ratio:4/3.6;background:#000" class="scenea bandes"><div data-im style="position:absolute;inset:0"></div><div data-st></div></div><button class="btn ghost small" style="position:fixed;right:14px;top:calc(12px + env(safe-area-inset-top,0px))">Passer</button>`;
  $('.btn', P.in).onclick = () => { stop = true; }; const im = $('[data-im]', P.in), st = $('[data-st]', P.in); let cur = '';
  const image = (n, k) => { if (cur === n) return; cur = n; const i = new Image(); i.src = `img/${f.img}${n}.webp`; i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; im.append(i); if (!calme()) { i.animate([{ opacity: 0 }, { opacity: 1 }], 420); i.animate([{ transform: `scale(1.04) translateX(${k % 2 ? 1.5 : -1.5}%)` }, { transform: `scale(1.18) translateX(${k % 2 ? -2 : 2}%)` }], { duration: 9000, fill: 'forwards' }); } while (im.children.length > 2) im.firstChild.remove(); };
  const carton = (a, b) => { st.innerHTML = ''; im.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-content:center;text-align:center;background:#12050b"><h2 style="font-size:2.200rem;color:#ffd75e">${esc(a)}</h2><p>${esc(b)}</p></div>`; cur = ''; };
  carton(f.titre, 'Un film de ton cinéma'); sfx('reelc'); await sleep(1700);
  for (let k = 0; k < f.projection.length && !stop; k++) { const [n, [km, v, fr]] = f.projection[k]; image(n, k); st.innerHTML = `<div class="st">${kmHTML(km, { translit: prononce() })}<small>${esc(fr)}</small></div>`; await sleep(380); if (stop) break; speak(km.replace(/[?!]/g, ''), { voice: v }); await Promise.race([voiceEnd(1700), new Promise(r => { const t = setInterval(() => { if (stop) { clearInterval(t); r(); } }, 120); setTimeout(() => clearInterval(t), 9000); })]); await sleep(stop ? 0 : 300); }
  if (!stop) { carton('Fin', 'ចប់'); sfx('cheer'); await sleep(1500); } P.ferme(); setScene('menu');
}
