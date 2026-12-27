// Les scènes d'action : une par film, chacune son jeu. Toutes marchent pareil : une voix khmère donne un ordre, on agit sur l'image.
// Une erreur ne bloque rien : on entend ce qu'on a touché, la traduction apparaît, on recommence.
import { $, $$, esc, sfx, speak, sleep, shuffle, voiceEnd, voiceOn } from './core.js';
import { kmHTML } from './ex.js';
import { setScene } from './audio.js';
import { prononce } from './etat.js';
import { ic } from './icons.js';
import { Vue, calme } from './plateau.js';
import { plein, confettis } from './outils.js';
import { vue } from './relief.js';
import { acteur, corps } from './portraits.js';
let J = null; const zones = async () => J ||= await (await fetch('data/scenes.json')).json();
const dit = (km, v = 'f') => speak(km.replace(/[?!]/g, '').trim(), { voice: v }), mot = km => kmHTML(km, { translit: prononce() });
const HP = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.500v5h4l5.500 4.500V5L7 9.500z" fill="currentColor"/><path d="M16 9a4.500 4.500 0 0 1 0 6M18.600 6.400a8 8 0 0 1 0 11.200" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

class Scene {
  constructor(titre, icone = 'clap') {
    this.P = plein(`<div class="regie"><b class="grow act">${titre}</b><span class="puce" data-pr></span><button class="btn ghost small" data-passe>Passer</button></div><div class="scenea jeu" data-sc></div><div class="corps" style="padding-top:12px"></div>`); setScene('scene');
    this.sc = $('[data-sc]', this.P.in); this.C = $('.corps', this.P.in); this.ic = icone; this.rates = 0; this.serie = 0; this.fini = new Promise(r => this.finir = r); $('[data-passe]', this.P.in).onclick = () => this.finir(null); window.__scene = this;
  }
  // Celui qui donne les ordres : il parle, saute de joie ou se prend la tête
  souffleur(k) { this.k = corps(k); $('.souffle', this.P.in)?.remove(); this.C.insertAdjacentHTML('afterend', `<div class="souffle">${acteur(k, 'calme')}</div>`); const im = $('.souffle img', this.P.in); ['parle', 'joie', 'rate'].forEach(g => new Image().src = `img/a_${this.k}_${g}.webp`); this.humeur = (g, ms = 1000) => { this.hum = g; this.fh = performance.now() + ms; }; clearInterval(this.ti); this.ti = setInterval(() => { if (!im.isConnected) return clearInterval(this.ti); const g = performance.now() < (this.fh || 0) ? this.hum : voiceOn() ? 'parle' : 'calme', u = `img/a_${this.k}_${g}.webp`; if (im.getAttribute('src') !== u) { im.setAttribute('src', u); im.parentNode.dataset.g = g; } }, 120); }
  puce(t) { $('[data-pr]', this.P.in).innerHTML = `${ic(this.ic, 28)}${t}`; }
  // Le décor vide, et par-dessus chaque personnage ou objet découpé, qui respire
  async decor(n) {
    const j = (await zones())[n]; this.j = j; const vide = j.z.some(z => z.w); this.v = new Vue(this.sc, `img/x${n}${vide ? '_vide' : ''}.webp`, j, { x: 0, y: 0, w: j.w, h: j.h }); this.m = this.v.m; this.n = n; this.z = {};
    await Promise.all(j.z.map(async (z, i) => { this.z[z.n] = z; z.cx = z.w ? z.x + z.w / 2 : z.x; z.cy = z.w ? z.y + z.h / 2 : z.y; if (!z.w) return; const d = document.createElement('div'); d.className = 'lot'; d.dataset.n = z.n; d.style.cssText = `left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px;z-index:${Math.round((z.y + z.h) / 10)};--r:${(i * .37 % 2).toFixed(2)}s`; d.innerHTML = `<i></i><img src="img/x${n}_${z.n}.webp" width="${z.w}" height="${z.h}" alt="">`; this.m.append(d); z.el = d; const im = d.lastChild; try { await im.decode(); const c = document.createElement('canvas'); c.width = Math.ceil(z.w / 4); c.height = Math.ceil(z.h / 4); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height); z.a = x.getImageData(0, 0, c.width, c.height); } catch { } }));
    this.sc.addEventListener('pointerdown', e => { if (!this.surTouche) return; const [x, y] = this.pt(e), z = this.vise(x, y); if (z) this.surTouche(z, x, y); });
  }
  pt(e) { const r = this.m.getBoundingClientRect(); return [(e.clientX - r.left) / this.v.k, (e.clientY - r.top) / this.v.k]; }
  // Ce que vise le doigt : la chose touchée exactement, sinon la plus proche
  vise(x, y) { let m = null, s = 2; Object.values(this.z).forEach(z => { if (z.parti) return; let q; if (!z.w) q = Math.hypot(x - z.x, y - z.y) / Math.max(z.r, 60); else { const i = Math.round((x - z.x) / 4), k = Math.round((y - z.y) / 4), d = Math.hypot(Math.max(z.x - x, 0, x - z.x - z.w), Math.max(z.y - y, 0, y - z.y - z.h)); q = z.a && i >= 0 && k >= 0 && i < z.a.width && k < z.a.height && z.a.data[(k * z.a.width + i) * 4 + 3] > 60 ? 0 : .5 + d / 60; } if (q < s) { s = q; m = z; } }); return m; }
  ordre(qui, km, v, fr, aide = '') { this.C.innerHTML = `<p class="prompt" style="margin:0 0 8px">${qui}</p><button class="ordre" data-dit><span class="hp2b">${HP}</span><span class="grow">${mot(km)}</span></button><p class="center" data-fr style="min-height:26px;margin:8px 0 0">${aide}</p>`; $('[data-dit]', this.C).onclick = () => dit(km, v); this.fr = fr; dit(km, v); }
  indice(t) { const p = $('[data-fr]', this.C); if (p) p.innerHTML = t; }
  eclats(x, y, n = 14, c = ['#ffd75e', '#fff3df', '#ff8a5a']) { if (calme()) return; const d = document.createElement('div'); d.className = 'ecl'; d.style.cssText = `left:${x}px;top:${y}px`; d.innerHTML = Array.from({ length: n }, (_, i) => { const a = i / n * 6.28 + Math.random(), r = 90 + Math.random() * 150; return `<i style="--x:${(Math.cos(a) * r).toFixed(0)}px;--y:${(Math.sin(a) * r - 40).toFixed(0)}px;background:${c[i % c.length]};animation-delay:${(Math.random() * .1).toFixed(2)}s"></i>`; }).join(''); this.m.append(d); setTimeout(() => d.remove(), 1100); }
  texte(x, y, t, cls = '') { const d = document.createElement('div'); d.className = 'volant ' + cls; const g = this.marge || 170; d.style.cssText = `left:${Math.max(g, Math.min((this.marge ? this.m.clientWidth : this.j.w) - g, x))}px;top:${Math.max(g * .7, y)}px`; d.textContent = t; this.m.append(d); setTimeout(() => d.remove(), 1500); }
  geste(z, g) { const d = z.el; if (!d) return; d.classList.remove('saute', 'non'); void d.offsetWidth; d.classList.add(g); setTimeout(() => d.classList.remove(g), 900); }
  flash() { const d = document.createElement('div'); d.className = 'eclair'; this.sc.append(d); sfx('clink'); setTimeout(() => d.remove(), 600); }
  secoue() { this.sc.classList.remove('secoue'); void this.sc.offsetWidth; this.sc.classList.add('secoue'); }
  juste(x, y) { this.serie++; this.humeur?.('joie'); sfx('ok'); this.eclats(x, y); this.texte(x, y - 90, this.serie > 1 ? `${['Oui !', 'Encore !', 'Quel œil !', 'Magnifique !'][Math.min(3, this.serie - 2)]} ×${this.serie}` : 'Oui !', 'bon'); }
  faux() { this.humeur?.('rate', 1300); this.serie = 0; this.rates++; sfx('ko'); }
  async bilan(titre, texte) { if (this.passe) return; sfx('win'); this.humeur?.('joie', 1e6); confettis(this.rates ? 40 : 90); this.surTouche = null; this.puce('Dans la boîte'); this.C.innerHTML = `<h2 class="center" style="font-size:1.7rem;margin-bottom:8px">${titre}</h2><p class="center">${texte}</p><button class="btn block">Continuer</button>`; await new Promise(r => { $('.btn', this.C).onclick = r; }); }
}
// Lance un jeu ; rend la prime en riels (0 si on a passé la scène)
async function tourne(titre, icone, jeu) {
  const S = new Scene(titre, icone); S.puce(''); const p = jeu(S).then(() => 1, e => { if (!S.passe) console.error(e); return 1; }), r = await Promise.race([p, S.fini]); S.passe = r === null; window.__scene = null; S.P.ferme(); return S.passe ? 0 : Math.max(1500, 6000 - S.rates * 750);
}
// Le jeu le plus courant : une voix nomme, on touche. R : [khmer, zone, français]
async function touche(S, { qui, v = 'f', aide, R, bien, mal }) {
  for (let i = 0; i < R.length; i++) {
    const [km, n, fr] = R[i], z = S.z[n]; S.attendu = n; S.puce(`${i + 1} / ${R.length}`); S.ordre(qui, km, v, fr, i ? '' : `<span class="muted small">${aide}</span>`);
    await new Promise(ok => { S.surTouche = async (t, x, y) => {
      if (t !== z) { S.faux(); S.geste(t, 'non'); S.texte(x, y - 60, 'Non !'); const autre = (R.find(r => r[1] === t.n) || [])[0]; if (autre) setTimeout(() => dit(autre, v), 250); S.indice(`${autre ? `Ça, c'est ${mot(autre)}. ` : ''}Cherche : <b>${esc(fr)}</b>.`); mal?.(t); return; }
      S.surTouche = null; S.juste(z.cx, z.cy); S.indice(`<b style="color:var(--ok)">${esc(fr)}</b>`); await bien?.(z, i, km); await sleep(calme() ? 250 : 750); ok();
    }; });
  }
}
const tirage = (L, n) => shuffle(L).slice(0, n);

/* A1-1 : le casting. On appelle les gens comme dans une famille */
const casting = () => tourne('Le casting', 'projo', async S => {
  S.souffleur('mealea'); await S.decor(1); const R = shuffle([['យាយ', 'yeay', 'grand-mère'], ['តា', 'ta', 'grand-père'], ['ពូ', 'pou', 'oncle'], ['មីង', 'ming', 'tante'], ['ក្មួយ', 'kmouy', 'neveu'], ['បង', 'bang', 'grand frère']]); const halo = document.createElement('div'); halo.className = 'halo'; S.m.append(halo);
  await touche(S, { qui: 'Mealea appelle :', aide: 'Touche la bonne personne. Son âge t\'aide : une dame âgée, un monsieur, un enfant…', R, bien: async z => { S.geste(z, 'saute'); halo.style.background = `radial-gradient(circle at ${z.cx}px ${z.cy}px,transparent 130px,#12050bd0 260px)`; halo.style.opacity = 1; setTimeout(() => halo.style.opacity = 0, 1000); } });
  Object.values(S.z).forEach(z => S.geste(z, 'saute')); await S.bilan('Tout le monde a un rôle', S.rates ? 'Une seule personne a boudé. Elle jouera la méchante.' : 'Personne ne s\'est vexé. Au Cambodge, c\'est déjà un grand film.');
});
/* A1-2 : la photo de famille, en costumes de métier */
const photo = () => tourne('La photo', 'projo', async S => {
  S.souffleur('chan'); await S.decor(2); const R = shuffle([['ចុងភៅ', 'chongphov', 'cuisinier'], ['គ្រូពេទ្យ', 'kroupet', 'médecin'], ['ទាហាន', 'teahean', 'soldat'], ['ប៉ូលិស', 'polis', 'policier'], ['គ្រូបង្រៀន', 'krou', 'professeur'], ['កសិករ', 'kaksekor', 'agriculteur']]);
  await touche(S, { qui: 'Le photographe demande :', aide: 'Regarde les costumes, et touche le bon métier.', R, bien: async z => { S.geste(z, 'saute'); setTimeout(() => S.flash(), 180); } });
  S.puce('On ne bouge plus'); S.C.innerHTML = '<p class="prompt center">Trois, deux, un… la photo de groupe !</p>'; await sleep(700); Object.values(S.z).forEach((z, i) => setTimeout(() => S.geste(z, 'saute'), i * 40)); await sleep(280); S.flash(); S.sc.classList.add('encadre'); await S.bilan('Clic !', 'Six métiers, un seul flash, et personne n\'a fermé les yeux. À vérifier.');
});
/* A1-3 : le panier. Trois clients, trois commandes ; la dernière se retient à l'oreille */
const panier = () => tourne('Le marché', 'riel', async S => {
  S.souffleur('mealea'); await S.decor(3); const T = [['ត្រី', 'trey', 'poisson'], ['សាច់មាន់', 'moan', 'poulet'], ['ពងមាន់', 'pong', 'œufs'], ['ម្ទេស', 'mtes', 'piment'], ['នំបុ័ង', 'nompang', 'pain'], ['បន្លែ', 'banlae', 'légumes'], ['ចេក', 'chek', 'banane'], ['ស្វាយ', 'svay', 'mangue'], ['អង្ករ', 'angkor', 'riz'], ['សាច់គោ', 'sachko', 'bœuf']], L = shuffle(T), Q = [['Mealea', L.slice(0, 2), 'mealea'], ['Sok, le cuisinier,', L.slice(2, 5), 'sok'], ['Pich, le petit cousin,', L.slice(5, 8), 'pich']];
  for (let i = 0; i < 3; i++) {
    const [qui, C, k] = Q[i], reste = new Set(C.map(x => x[1])), oreille = i === 2; S.puce(`Client ${i + 1} / 3`); S.souffleur(k);
    S.C.innerHTML = `<p class="prompt" style="margin:0 0 8px">${qui} veut :${oreille ? ' <span class="small muted">de mémoire, celle-ci !</span>' : ''}</p><div class="liste">${C.map(([km, n]) => `<button class="ordre" data-c="${n}"><span class="hp2b">${HP}</span><span class="grow">${oreille ? '<b class="cache">Écoute…</b>' : mot(km)}</span></button>`).join('')}</div><p class="center" data-fr style="min-height:26px;margin:8px 0 0">${i ? '' : '<span class="muted small">Touche les produits sur l\'étal. L\'ordre ne compte pas.</span>'}</p>`;
    const ligne = n => $(`[data-c="${n}"]`, S.C); C.forEach(([km, n]) => ligne(n).onclick = () => dit(km)); (async () => { for (const [km] of C) { if (!S.C.isConnected) return; dit(km); await voiceEnd(700); await sleep(250); } })();
    await new Promise(ok => { S.surTouche = async z => {
      S.attendu = [...reste][0]; const c = T.find(x => x[1] === z.n);
      if (!reste.has(z.n)) { S.faux(); S.geste(z, 'non'); dit(c[0]); S.indice(`${mot(c[0])} : ${esc(c[2])}. Ce n'est pas sur la liste.`); if (oreille) C.forEach(([km, n]) => { if (reste.has(n)) $('.grow', ligne(n)).innerHTML = mot(km); }); return; }
      reste.delete(z.n); S.attendu = [...reste][0]; S.juste(z.cx, z.cy); dit(c[0]); z.parti = 1; ligne(z.n).classList.add('fait'); $('.grow', ligne(z.n)).innerHTML = `${mot(c[0])}<small>${esc(c[2])}</small>`; z.el.classList.add('panier'); if (!reste.size) { S.surTouche = null; sfx('coin'); await sleep(900); ok(); }
    }; S.attendu = [...reste][0]; });
    Object.values(S.z).forEach(z => { if (z.parti) { z.parti = 0; z.el.classList.remove('panier'); } });
  }
  await S.bilan('Le panier est plein', S.rates ? 'La marchande t\'a vu hésiter. Elle a ajouté un piment. Offert, dit-elle.' : 'Aucune erreur. La marchande te regarde autrement. Elle va peut-être baisser ses prix. Non.');
});
/* A1-5 : le grand numéro. Les parapluies tombent du ciel, on attrape la bonne couleur */
const COUL = [['ពណ៌ក្រហម', 0, 'rouge'], ['ពណ៌ខៀវ', 1, 'bleu'], ['ពណ៌បៃតង', 2, 'vert'], ['ពណ៌លឿង', 3, 'jaune'], ['ពណ៌ខ្មៅ', 4, 'noir'], ['ពណ៌ស', 5, 'blanc'], ['ពណ៌ប្រផេះ', 6, 'gris']];
const pluie = () => tourne('Le grand numéro', 'clap', async S => {
  S.souffleur('srey'); S.sc.classList.add('ciel'); S.sc.innerHTML = `${vue('f5_5')}<div class="ciel2"></div>`; const ciel = $('.ciel2', S.sc); S.m = ciel; S.marge = 60; let L = [], but = null, vite = 1, pause = false;
  const R = tirage(COUL, 7), W = () => ciel.clientWidth, H = () => ciel.clientHeight, fixe = calme(); let t0 = 0, naissance = 0, voie = 0;
  const pose = (c, x, y) => { const b = document.createElement('button'); b.className = 'parap'; b.dataset.c = c; b.setAttribute('aria-label', 'Parapluie'); b.innerHTML = `<img src="img/pr_${c}.webp" alt="">`; ciel.append(b); const o = { c, x, y, b, r: Math.random() * 6, v: 44 + Math.random() * 16 }; b.addEventListener('pointerdown', e => { e.preventDefault(); S.prend?.(o); }); b.onclick = () => S.prend?.(o); L.push(o); return o; };
  const boucle = now => { if (!ciel.isConnected) return; const dt = Math.min(.05, (now - (t0 || now)) / 1000); t0 = now; if (!fixe) { naissance -= dt; if (naissance <= 0 && !pause) { naissance = 1.05 / vite; const la = L.some(o => o.c === but && o.y < H() * .55); voie = (voie + 1 + (Math.random() * 3 | 0)) % 5; pose(!la && Math.random() < .6 ? but : COUL[Math.random() * 7 | 0][1], (voie + .5) / 5 * W(), -90); }
    L = L.filter(o => { if (o.pris) return false; o.y += o.v * vite * dt * (pause ? .3 : 1); o.b.style.transform = `translate(${o.x - 48}px,${o.y}px) rotate(${(Math.sin(now / 700 + o.r) * 13).toFixed(1)}deg)`; if (o.y > H() + 20) { o.b.remove(); return false; } return true; }); } requestAnimationFrame(boucle); };
  if (fixe) COUL.forEach(([, c], i) => { const o = pose(c, 0, 0); o.b.style.transform = `translate(${W() * ((i % 4) + .5) / 4 - 48}px,${20 + (i / 4 | 0) * 120}px)`; }); requestAnimationFrame(boucle);
  for (let i = 0; i < R.length; i++) {
    const [km, c, fr] = R[i]; but = c; S.attendu = c; vite = 1 + i * .09; S.puce(`${i + 1} / ${R.length}`); S.ordre('Srey chante :', km, 'f', fr, i ? '' : '<span class="muted small">Touche un parapluie de la bonne couleur.</span>');
    await new Promise(ok => S.prend = async o => {
      const r = o.b.getBoundingClientRect(), q = ciel.getBoundingClientRect(), x = r.left - q.left + 48, y = r.top - q.top + 40; if (o.c !== c) { S.faux(); o.b.classList.add('non'); setTimeout(() => o.b.classList.remove('non'), 450); const a = COUL.find(k => k[1] === o.c); dit(a[0]); S.indice(`${mot(a[0])} : ${a[2]}. Cherche : <b>${fr}</b>.`); return; }
      S.prend = null; S.serie++; S.humeur('joie'); sfx('ok'); S.eclats(x, y, 12); S.texte(x, y - 20, S.serie > 1 ? `×${S.serie} ♪` : '♪', 'bon'); if (!fixe) { o.pris = 1; L = L.filter(z => z !== o); o.b.classList.add('envol'); setTimeout(() => o.b.remove(), 900); } S.indice(`<b style="color:var(--ok)">${fr}</b>`); await sleep(850); ok();
    });
  }
  pause = true; await S.bilan('Quel final !', S.rates ? 'Une couleur de travers, mais sous la pluie, tout le monde chante quand même.' : 'Sept couleurs, zéro fausse note. Le quartier réclame un rappel.');
});
/* A1-6 : régler l'horloge */
const horloge = () => tourne('L\'horloge', 'clap', async S => {
  S.souffleur('dara'); S.sc.classList.add('mur6'); S.sc.innerHTML = '<div class="reveil"><img src="img/horloge.webp" width="640" height="700" alt=""><i class="gr"></i><i class="pt"></i><b></b></div>'; const O = $('.reveil', S.sc), g = $('.gr', O), p = $('.pt', O); S.m = S.sc; S.marge = 60; let h = 6, m = 0, prend = 0, actif = false;
  const dess = () => { g.style.transform = `rotate(${(h % 12) * 30 + m / 2}deg)`; p.style.transform = `rotate(${m * 6}deg)`; const a = $('[data-num]', S.C); if (a) a.textContent = `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}`; }, sens = () => { sfx('tap'); dess(); };
  const angle = e => { const r = O.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * .547; return [(Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, Math.hypot(x, y) / r.width]; }, ecart = (a, b) => Math.abs((a - b + 540) % 360 - 180);
  O.addEventListener('pointerdown', e => { if (!actif) return; e.preventDefault(); O.setPointerCapture(e.pointerId); const [a, d] = angle(e), eh = ecart(a, (h % 12) * 30 + m / 2), em = ecart(a, m * 6); prend = d < .2 ? 1 : eh < 22 && em > 22 ? 1 : 2; bouge(e); }); const bouge = e => { if (!prend) return; const [a] = angle(e); if (prend === 1) { const n = Math.round((a - m / 2) / 30 + 12) % 12 || 12; if (n !== h) { h = n; sens(); } } else { const n = Math.round(a / 5 / 6) * 5 % 60; if (n !== m) { m = n; sens(); } } }; O.addEventListener('pointermove', bouge); ['pointerup', 'pointercancel'].forEach(k => O.addEventListener(k, () => prend = 0));
  const R = [['ម៉ោងប្រាំបី', 8, 0], ['ម៉ោងបីកន្លះ', 3, 30], ...tirage([['ម៉ោងប្រាំបីដប់ប្រាំនាទី', 8, 15], ['ម៉ោងដប់ម្ភៃនាទី', 10, 20], ['ម៉ោងដប់', 10, 0], ['ម៉ោងបួន', 4, 0]], 2), ['ម៉ោងប្រាំពីរយប់', 7, 0]]; dess();
  for (let i = 0; i < R.length; i++) {
    const [km, H, M] = R[i], fr = `${H} h${M ? ' ' + M : ''}`; S.attendu = [H, M]; S.puce(`${i + 1} / ${R.length}`); S.ordre(i === R.length - 1 ? 'Le film commence à :' : 'Mets la pendule à :', km, 'f', fr, i ? '' : '<span class="muted small">Tourne les aiguilles avec le doigt, ou sers-toi des boutons.</span>');
    S.C.insertAdjacentHTML('beforeend', '<div class="regle"><button class="btn ghost small" data-h="-1" aria-label="Une heure de moins">− 1 h</button><button class="btn ghost small" data-h="1" aria-label="Une heure de plus">+ 1 h</button><b data-num></b><button class="btn ghost small" data-m="-5" aria-label="Cinq minutes de moins">− 5 min</button><button class="btn ghost small" data-m="5" aria-label="Cinq minutes de plus">+ 5 min</button></div><button class="btn block" data-ok>Faire sonner</button>'); dess(); actif = true;
    $$('[data-h]', S.C).forEach(b => b.onclick = () => { h = (h + +b.dataset.h + 11) % 12 + 1; sens(); }); $$('[data-m]', S.C).forEach(b => b.onclick = () => { m = (m + +b.dataset.m + 60) % 60; sens(); });
    await new Promise(ok => $('[data-ok]', S.C).onclick = async () => { if (!actif) return; if (h !== H || m !== M) { S.faux(); S.secoue(); S.indice(`Tu as réglé ${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}. Écoute encore : <b>${fr}</b>.`); dit(km); return; } actif = false; S.serie++; O.classList.add('sonne'); S.humeur('joie', 1300); sfx('bell'); S.indice(`<b style="color:var(--ok)">${fr}</b>`); await sleep(calme() ? 400 : 1300); O.classList.remove('sonne'); ok(); });
  }
  await S.bilan('Dix-neuf heures !', S.rates ? 'La pendule a fait quelques tours de trop. Dara a vieilli de deux jours.' : 'Réglée comme une horloge. Mercredi existe, finalement.');
});
/* A1-7 : la lampe de poche. Mealea souffle où se cache le fantôme */
const lampe = () => tourne('La lampe', 'projo', async S => {
  S.souffleur('mealea'); await S.decor(7); const nuit = document.createElement('div'); nuit.className = 'nuit'; S.m.append(nuit); const L = (x, y) => { nuit.style.setProperty('--x', x + 'px'); nuit.style.setProperty('--y', y + 'px'); }; L(600, 420); let bas = null;
  const T = shuffle([['នៅលើគ្រែ', 'surlit', 'sur le lit'], ['នៅក្រោមគ្រែ', 'souslit', 'sous le lit'], ['នៅលើតុ', 'surtable', 'sur la table'], ['នៅក្រោមតុ', 'soustable', 'sous la table'], ['នៅក្បែរបង្អួច', 'fenetre', 'à côté de la fenêtre'], ['នៅក្រោមសាឡុង', 'souscanape', 'sous le canapé']]);
  S.sc.style.touchAction = 'none'; S.sc.addEventListener('pointerdown', e => { bas = S.pt(e); L(...bas); }); S.sc.addEventListener('pointermove', e => { if (bas || e.pointerType === 'mouse') L(...S.pt(e)); }); let cherche = null; S.sc.addEventListener('pointerup', e => { const p = S.pt(e), t = bas && Math.hypot(p[0] - bas[0], p[1] - bas[1]) < 60; bas = null; if (t) cherche?.(S.vise(...p), ...p); }); S.clique = z => { L(S.z[z].x, S.z[z].y); cherche?.(S.z[z], S.z[z].x, S.z[z].y); };
  for (let i = 0; i < T.length; i++) {
    const [km, n, fr] = T[i], z = S.z[n], der = i === T.length - 1; S.attendu = n; S.puce(`${i + 1} / ${T.length}`); S.ordre('Mealea chuchote :', km, 'f', fr, i ? '' : '<span class="muted small">Promène la lumière avec le doigt, puis touche la cachette.</span>');
    await new Promise(ok => cherche = async (t, x, y) => {
      if (t !== z) { S.faux(); sfx('creak'); S.texte(x, y - 50, t ? 'Personne…' : 'Un courant d\'air.'); const a = t && T.find(k => k[1] === t.n); if (a) { dit(a[0]); S.indice(`${mot(a[0])} : ${a[2]}. Va voir <b>${fr}</b>.`); } else S.indice(`Va voir <b>${fr}</b>.`); return; }
      cherche = null; const g = document.createElement('img'); g.className = 'spectre'; g.src = `img/${der ? 'chat' : i % 2 ? 'fantome_oh' : 'fantome_rire'}.webp`; g.alt = ''; g.style.cssText = `left:${z.x - 130}px;top:${z.y - 190}px`; S.m.append(g); S.juste(z.x, z.y); sfx(der ? 'win' : 'shadow'); L(z.x, z.y - 40); S.indice(`<b style="color:var(--ok)">${der ? 'Un chat !' : 'Bouh !'} ${fr}</b>`); await sleep(calme() ? 400 : 1250); if (!der) { g.classList.add('fuit'); setTimeout(() => g.remove(), 700); } ok();
    });
  }
  nuit.style.opacity = 0; await S.bilan('Ce n\'était que ça ?', S.rates ? 'Cinq fantômes, un chat, et une lampe presque vide.' : 'Tous trouvés du premier coup. Les fantômes demandent une augmentation.');
});
/* A1-8 : la trousse du champion */
const soin = () => tourne('La trousse', 'travaux', async S => {
  S.souffleur('doc'); await S.decor(8); const R = tirage([['ក្បាល', 'tete', 'la tête'], ['ត្រចៀក', 'oreille', 'l\'oreille'], ['ច្រមុះ', 'nez', 'le nez'], ['ពោះ', 'ventre', 'le ventre'], ['ដៃ', 'main', 'la main, le bras'], ['ជង្គង់', 'genou', 'le genou'], ['ជើង', 'pied', 'le pied, la jambe']], 7).sort((a, b) => (a[1] === 'genou') - (b[1] === 'genou'));
  await touche(S, { qui: 'La docteure soigne :', aide: 'Colle le pansement au bon endroit.', R, bien: async z => { const d = document.createElement('div'); d.className = 'pans'; d.style.cssText = `left:${z.x}px;top:${z.y}px;--a:${(Math.random() * 70 - 35).toFixed(0)}deg;--s:${z.n === 'nez' || z.n === 'oreille' ? .62 : 1}`; S.m.append(d); }, mal: () => { S.secoue(); } });
  await S.bilan('Prêt pour le round !', S.rates ? 'Il y a un pansement là où il n\'avait pas mal. Maintenant, il a mal.' : 'Sept pansements, sept au bon endroit. Même la docteure applaudit.');
});
/* A1-9 : le safari photo. Chaque prise devient un polaroïd */
const safari = () => tourne('Le safari', 'projo', async S => {
  S.souffleur('dara'); await S.decor(9); S.sc.classList.add('jungle'); S.sc.insertAdjacentHTML('afterend', '<div class="album"></div>'); const A = $('.album', S.P.in), viseur = document.createElement('div'); viseur.className = 'viseur'; S.m.append(viseur);
  const R = tirage([['ក្រពើ', 'krapeu', 'le crocodile'], ['ស្វា', 'sva', 'le singe'], ['សត្វស្លាប', 'satslap', 'l\'oiseau'], ['ផ្កា', 'phka', 'la fleur'], ['ទឹកធ្លាក់', 'teuk', 'la cascade'], ['ដើមឈើ', 'daemchheu', 'l\'arbre'], ['ទូក', 'touk', 'le bateau']], 6);
  await touche(S, { qui: 'Pour l\'affiche, il me faut :', aide: 'Touche ce que tu dois photographier.', R, bien: async (z, i, km) => { const c = Math.max(z.w, z.h) * .62 + 40, x = Math.max(c, Math.min(S.j.w - c, z.cx)), y = Math.max(c, Math.min(S.j.h - c, z.cy)); viseur.style.cssText = `left:${x - c}px;top:${y - c}px;width:${c * 2}px;height:${c * 2}px;opacity:1`; S.geste(z, 'saute'); await sleep(260); S.flash(); viseur.style.opacity = 0; const k = 78 / (c * 2); A.insertAdjacentHTML('beforeend', `<div class="polar" style="--a:${(Math.random() * 10 - 5).toFixed(1)}deg"><i style="background:url(img/x9.webp) ${-(x - c) * k}px ${-(y - c) * k}px/${S.j.w * k}px"></i>${prononce() ? mot(km) : `<span class="km">${esc(km)}</span>`}</div>`); A.scrollLeft = 9999; } });
  await S.bilan('La pellicule est pleine', S.rates ? 'Six photos, dont une très floue du crocodile. Tu courais, on comprend.' : 'Six photos parfaites. Le singe demande la sienne en grand.');
});
/* A1-10 : l'avalanche. Le chef réclame, la pile penche */
const bureau = () => tourne('L\'avalanche', 'affiche', async S => {
  S.souffleur('chan'); await S.decor(10); const R = shuffle([['កុំព្យូទ័រ', 'kompyuto', 'l\'ordinateur'], ['ទូរស័ព្ទ', 'tourosap', 'le téléphone'], ['ឯកសារ', 'eksar', 'les documents'], ['សៀវភៅ', 'siavphov', 'les livres'], ['កាហ្វេ', 'kafe', 'le café'], ['សំបុត្រ', 'somboth', 'la lettre'], ['នាឡិកា', 'nealika', 'l\'horloge']]);
  S.sc.insertAdjacentHTML('afterend', '<div class="pile"><span class="small">La pile penche…</span><div class="tube"><i></i></div></div>'); const b = $('.pile i', S.P.in), T = 15000; let t = 0, j = 0; const feuilles = () => { if (calme()) return; for (let i = 0; i < 16; i++) { const f = document.createElement('i'); f.className = 'feuille'; f.style.cssText = `left:${Math.random() * 1150}px;animation-delay:${(Math.random() * .5).toFixed(2)}s`; S.m.append(f); setTimeout(() => f.remove(), 2600); } };
  const lance = fr => { clearTimeout(t); const k = ++j; b.style.transition = 'none'; b.style.width = '100%'; void b.offsetWidth; b.style.transition = `width ${T}ms linear`; b.style.width = '0%'; t = setTimeout(() => { if (k !== j || !b.isConnected) return; S.rates++; S.serie = 0; feuilles(); sfx('whoosh'); S.secoue(); S.indice(`Patatras ! Il voulait : <b>${esc(fr)}</b>.`); lance(fr); }, T); };
  const o = S.ordre.bind(S); S.ordre = (q, km, v, fr, a) => { o(q, km, v, fr, a); lance(fr); };
  await touche(S, { qui: 'Le chef réclame :', aide: 'Vite, mais sans panique : si la pile tombe, on la ramasse.', R, bien: async z => { clearTimeout(t); j++; b.style.transition = 'none'; b.style.width = '100%'; S.geste(z, 'saute'); } }); clearTimeout(t); j++;
  await S.bilan('Dix-sept heures !', S.rates ? 'Le bureau est sous la neige. Le chef parle de « bonne ambiance ».' : 'La pile tient encore. Le chef aussi. On va peut-être t\'augmenter. Non.');
});
export { tourne, touche, tirage, mot, dit, HP };
export const ACTIONS = { casting, photo, panier, pluie, horloge, lampe, soin, safari, bureau };
