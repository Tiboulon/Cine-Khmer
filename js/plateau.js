// Le plateau de tournage : le quartier du marché en 3D (image calculée) et le tuk-tuk, posé par-dessus dans 24 directions.
import { $, sleep, esc, isKm, translit } from './core.js';
import { kmHTML } from './ex.js';
import { prononce } from './etat.js';
const R2 = Math.SQRT1_2, EL = Math.PI / 6;
export const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export class Vue {
  // j : { cx, cy, px, w, h } donné par le calcul 3D ; cadre : partie de l'image montrée { x, y, w, h }
  constructor(el, img, j, cadre) { this.j = j; this.c = cadre; this.el = el; el.innerHTML = `<div class="monde" style="width:${j.w}px;height:${j.h}px"><img src="${img}" width="${j.w}" height="${j.h}" alt=""></div>`; this.m = $('.monde', el); this.fit(); this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(el); }
  fit() { const W = this.el.clientWidth; if (!W) return; this.k = W / this.c.w; this.el.style.height = this.c.h * this.k + 'px'; this.m.style.transform = `scale(${this.k}) translate(${-this.c.x}px,${-this.c.y}px)`; }
  pos(x, y, z = 0) { const j = this.j; return [(x - y) * R2 * j.px - j.cx * j.px + j.w / 2, j.h / 2 - ((x + y) * Math.sin(EL) * R2 + z * Math.cos(EL) - j.cy) * j.px]; }
  sol(px, py) { const j = this.j, a = (px - j.w / 2) / j.px + j.cx, b = ((j.h / 2 - py) / j.px + j.cy) / (Math.sin(EL) * R2), d = a / R2; return [(b + d) / 2, (b - d) / 2]; }
}
const N = 24, S = 300;
export class Plateau extends Vue {
  constructor(el, j) { super(el, 'img/plateau.webp', j, { x: 45, y: 70, w: 1210, h: 850 }); this.r = document.createElement('div'); this.r.className = 'rem'; Object.assign(this.r.style, { width: S + 'px', height: S + 'px', left: 0, top: 0, backgroundImage: 'url(img/remork.webp)', backgroundSize: `${N * S}px ${S}px` }); this.m.append(this.r); this.jeton = 0;
    this.lots = (j.lots || []).map(l => { const i = new Image(l.w, l.h); i.src = `img/pl_${l.n}.webp`; i.alt = ''; i.style.cssText = `left:${l.x}px;top:${l.y}px;z-index:1`; this.m.append(i); return { b: l.b, i }; }); }
  place(x, y, a) { const [px, py] = this.pos(x, y, .55), f = ((Math.round(a / 360 * N) % N) + N) % N; this.r.style.transform = `translate(${px - S / 2}px,${py - S / 2}px)`; this.r.style.backgroundPosition = `${-f * S}px 0`; this.p = [x, y, a];
    this.lots.forEach(({ b, i }) => i.style.zIndex = x >= b[1] || y >= b[3] ? 3 : 1); }                    // ce qui est plus près que le tuk-tuk passe devant lui
  coule() { const [x, y] = this.p, [px, py] = this.pos(x, y, .55); this.gerbe(x, y); this.r.classList.add('coule'); this.r.style.transform = `translate(${px - S / 2}px,${py - S / 2 + 34}px)`; }
  sec() { this.r.classList.remove('coule'); }
  // pts : [x, y, cap] ; le cap 0 regarde vers le bas à droite, 90 vers le haut à droite, 180 vers le haut à gauche, 270 vers le bas à gauche
  roule(pts, ms = 1500) {
    const t = ++this.jeton; if (calme()) { this.place(...pts.at(-1)); return sleep(200); }
    const L = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]) + .35), tot = L.reduce((a, b) => a + b, 0);
    return new Promise(ok => { const t0 = performance.now(), f = now => { if (t !== this.jeton || !this.el.isConnected) return ok(); const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; let d = e * tot, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++]; const u = Math.min(1, d / L[i]), a = pts[i], b = pts[i + 1]; let da = ((b[2] - a[2] + 540) % 360) - 180; this.place(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + da * Math.min(1, u * 1.6)); k < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
  }
  gerbe(x, y) { const [px, py] = this.pos(x, y, .2), g = document.createElement('div'); g.className = 'gerbe'; g.style.cssText = `left:${px}px;top:${py}px`; g.innerHTML = Array.from({ length: 34 }, (_, i) => { const a = Math.random() * 6.28, d = 50 + Math.random() * 130; return `<i style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d * .55 - 70 * Math.random()).toFixed(0)}px;width:${8 + Math.random() * 20 | 0}px;height:${8 + Math.random() * 20 | 0}px;animation-delay:${(Math.random() * .12).toFixed(2)}s"></i>`; }).join(''); this.m.append(g); setTimeout(() => g.remove(), 1200); }
  titre(km, fr) { $('.st', this.el)?.remove(); if (km) this.el.insertAdjacentHTML('beforeend', `<div class="st">${kmHTML(km, { translit: prononce() })}<small>${esc(fr || '')}</small></div>`); }
}
// Le parcours du tuk-tuk dans le quartier. On roule à droite.
const G = -.52, D = [-4.9, G, 90], C = [-2.0, G, 90], M0 = [-.5, -2.3, 0], M1 = [-.5, -4.35, 0];
export const PLANS = [
  { fr: 'Le tuk-tuk file tout droit.', de: D, o: [['បត់ឆ្វេង', 'gauche'], ['ទៅត្រង់', 'droit'], ['ឈប់នៅភ្លើងស្តុប', 'feu']], a: 'droit', va: [D, C], mal: { gauche: [[D, [-4.1, G, 95], [-3.35, .3, 160], [-3.3, 1.4, 180], [-3.3, 4.4, 180]], 'Tu as dit « tourne à gauche ». Il a obéi. Plouf !', 1], feu: [[D, [-4.55, G, 90]], 'Tu as dit « arrête-toi au feu rouge ». Il s\'arrête et attend le feu.'] } },
  { fr: 'Au carrefour, il tourne à droite.', de: C, o: [['បត់ស្ដាំ', 'droite'], ['បត់ឆ្វេង', 'gauche'], ['ទៅត្រង់', 'droit']], a: 'droite', va: [C, [-1.0, G, 80], [-.55, -1.2, 10], M0], mal: { gauche: [[C, [0, G, 95], [.45, .4, 175], [.45, 3.0, 180], [.3, 4.5, 180]], '« À gauche », c\'était le ponton. L\'équipe repêche le chauffeur.', 1], droit: [[C, [1.4, G, 90], [4.9, G, 90]], '« Tout droit » : il a quitté l\'image, et l\'homme en noir aussi.'] } },
  { fr: 'Il s\'arrête en face du marché.', de: M0, o: [['ឈប់នៅខាងក្រោយធនាគារ', 'banque'], ['ឈប់នៅភ្លើងស្តុប', 'feu'], ['ឈប់នៅទល់មុខផ្សារ', 'marche']], a: 'marche', va: [M0, M1], mal: { banque: [[M0, [-.55, -3.0, 0], [-1.3, -3.6, 300], [-2.1, -4.0, 330], [-2.15, -4.4, 0]], '« Derrière la banque » : belle cachette, mais la caméra ne voit rien.'], feu: [[M0, [-.5, -2.0, 0]], '« Au feu rouge » : derrière lui, tout le quartier klaxonne.'] } }
];
