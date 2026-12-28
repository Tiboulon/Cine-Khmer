// La Cinémathèque : la mémoire à long terme. Chaque mot répété revient juste avant d'être oublié (1 jour, 3 jours,
// 1 semaine, 3 semaines, 2 mois). Un mot est une image de pellicule : grise au début, en couleurs quand il tient.
// État : E.mem = { clé du mot : étape + jour du rappel (base 36) }, comme la Stèle d'Azeroth Khmer.
import { $, $$, esc, shuffle, sfx, speak, translit, hasAudio, modal } from './core.js';
import { kmHTML } from './ex.js';
import { E, sauver, riel, prononce } from './etat.js';
import { setScene } from './audio.js';
import { ic } from './icons.js';
import { plein, bulle, confettis, compte } from './outils.js';
import { motsDe } from './repetition.js';
import { questions, preparer } from './tournage.js';
import { vue } from './relief.js';

let D = null, WORDS = null, BY = null; export const setMemoire = d => { D = d; };
const NEXT = [1, 3, 7, 21, 60, 180];                     // jours avant le prochain rappel, selon l'étape atteinte
export const ETAPES = ['muette', 'grise', 'sépia', 'nette', 'en couleurs', 'en or'], SOLIDE = 3, SEANCE = 12;
export const RANGS = [[50, 'Ouvreur'], [150, 'Projectionniste'], [300, 'Archiviste'], [500, 'Conservateur'], [800, 'Trésor vivant']], CADEAU = 50000;
const jourN = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 864e5);
const nu = s => String(s).replace(/[\s\u200b]/g, '');
const cleMot = km => { let h = 2166136261; for (const c of nu(km)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return (h % 1679616).toString(36).padStart(4, '0'); };
const mots = () => {
  if (WORDS) return WORDS; WORDS = []; BY = new Map(); const F = D.films.filter(f => f.titre);
  F.forEach(f => { const u = D.unites[f.u]; f.scenes.forEach((s, i) => motsDe(u, s.q).forEach(([km, fr]) => { if (!/^[ក-៿\s\u200b]+$/.test(km) || [...km].length < 2) return; const k = cleMot(km); if (BY.has(k)) return; const w = { k, km, fr, f, u, s, i, trous: [] }; BY.set(k, w); WORDS.push(w); })); });
  F.forEach(f => { const u = D.unites[f.u]; f.scenes.forEach(s => { const q = u.quests.find(q => q.id === s.q); [...q.items, ...q.exam].forEach(it => { if (it.t === 'g') BY.get(cleMot(it.a))?.trous.push([it, u, s]); }); }); });   // les phrases à trou où le mot est la réponse
  return WORDS;
};
const lire = k => { const v = E.mem?.[k]; return v ? [+v[0], parseInt(v.slice(1), 36)] : null; }, ecrire = (k, s, d) => { E.mem[k] = s + Math.max(0, d).toString(36); };
const connus = () => mots().filter(w => E.mem?.[w.k]);
// Les mots des scènes tournées entrent en réserve. Une partie d'avant la Cinémathèque : ils reviennent peu à peu, les plus anciens d'abord.
export function ranger() {
  const t = jourN(), avant = !E.mem; if (avant) E.mem = {}; const L = mots().filter(w => !E.mem[w.k] && E.scenes[`${w.u.id}.${w.s.q}`]);
  if (avant && L.length > 30) L.forEach((w, i) => ecrire(w.k, 2, t + Math.floor(i / 12))); else L.forEach(w => ecrire(w.k, 0, t + 1));
  if (L.length || avant) sauver(); return L.length;
}
export const dus = () => { const t = jourN(); return connus().filter(w => lire(w.k)[1] <= t); };
export const solides = () => connus().filter(w => lire(w.k)[0] >= SOLIDE).length;
export const rang = () => RANGS[(E.memT || 0) - 1]?.[1] || '';
// Du plus fragile au plus solide : le Bêtisier y puise ses mots
export const fragiles = () => { const t = jourN(); return shuffle(connus()).map(w => { const [s, d] = lire(w.k); return { k: w.k, km: w.km, fr: w.fr, p: d <= t ? d - t - 10 : s }; }).sort((a, b) => a.p - b.p); };
export function reponse(k, ok) {
  const e = lire(k); if (!e) return 0; const t = jourN(), [s, d] = e;
  if (ok) { if (d > t) return 0; const n = Math.min(5, s + 1); ecrire(k, n, t + NEXT[n]); return 1; }
  ecrire(k, Math.max(0, s - 2), t + 1); return -1;
}
// Un mot retrouvé seul, dans une scène ou au Bêtisier, compte aussi
export function souvenir(it, ok) {
  if (it.mem) { const r = reponse(it.mem, ok); sauver(); return r; } if (!E.mem) return 0;
  const a = it.t === 't' ? it.a?.[0] : it.t === 'd' ? it.say : it.t === 'g' ? it.a : it.t === 'c' ? (/[ក-៿]/.test(it.a) ? it.a : null) : null; if (!a || typeof a !== 'string') return 0;
  mots(); const k = cleMot(a), w = BY.get(k); return w && nu(w.km) === nu(a) && E.mem[k] ? reponse(k, ok) : 0;
}
/* ---------- La séance ---------- */
const debutFr = s => s.split(/[,(]/)[0].trim(), pareil = (a, b) => a === b || debutFr(a) === debutFr(b);
const dist = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; };
function leurres(w, L, par, n = 3) { const ok = L.filter(x => x !== w && !pareil(x.fr, w.fr) && translit(x.km) !== translit(w.km)), out = [], vu = new Set([w[par]]); for (const x of [...shuffle(ok.filter(x => x.f === w.f)), ...shuffle(ok)]) { if (out.length >= n) break; if (!vu.has(x[par])) { vu.add(x[par]); out.push(x[par]); } } return out; }
const proches = (w, L) => { const f = prononce() ? translit : nu, a = f(w.km); return L.filter(x => x !== w && !pareil(x.fr, w.fr) && f(x.km) !== a).map(x => [dist(a, f(x.km)) + Math.random(), x.km]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]); };
export function seance(n = SEANCE, libre = false) {
  const t = jourN(), retard = w => { const [s, d] = lire(w.k); return (t - d) / NEXT[s]; }; let L = shuffle(dus()).sort((a, b) => retard(b) - retard(a)).slice(0, n);
  if (libre && L.length < n) L = [...L, ...shuffle(connus().filter(w => !L.includes(w))).sort((a, b) => lire(a.k)[0] - lire(b.k)[0]).slice(0, n - L.length)];
  const K = connus(), pool = K.length >= 8 ? K : mots().slice(0, 40); let ecrits = 0;
  return shuffle(L).map(w => {
    const s = lire(w.k)[0], b = { mem: w.k, _rep: `<span class="motfr">${kmHTML(w.km, { translit: prononce() })}<b>${esc(w.fr)}</b></span>` }, de = Math.random(), son = hasAudio(w.km);
    const ecoute = () => ({ ...b, t: 'l', say: w.km, q: 'Que veut dire ce mot ?', opts: shuffle([w.fr, ...leurres(w, pool, 'fr')]), a: w.fr }), lit = () => ({ ...b, t: 'c', q: w.km, opts: shuffle([w.fr, ...leurres(w, pool, 'fr')]), a: w.fr }), cherche = () => ({ ...b, t: 'c', q: `« ${w.fr} »`, opts: shuffle([w.km, ...proches(w, pool)]), a: w.km });
    const trou = () => { const [it, u, sc] = w.trous[Math.random() * w.trous.length | 0]; return { ...preparer(it, u, sc), ...b }; }, tape = () => ({ ...b, t: 't', q: `Écris « ${w.fr} » en khmer.`, a: [w.km, ...mots().filter(x => x !== w && x.fr === w.fr).map(x => x.km)] }), dictee = () => ({ ...b, t: 'd', say: w.km });
    if (s === 0) return son ? ecoute() : lit(); if (s === 1) return lit(); if (s === 2) return w.trous.length && de < .7 ? trou() : cherche();
    if (prononce() || ecrits >= 4) return w.trous.length && de < .5 ? trou() : de < .75 && son ? ecoute() : cherche();
    ecrits++; return s === 3 && son ? dictee() : tape();
  });
}
const quand = d => { const n = d - jourN(); return n <= 0 ? 'à raviver' : n === 1 ? 'revient demain' : n < 14 ? `revient dans ${n} jours` : n < 60 ? `revient dans ${Math.round(n / 7)} semaines` : `revient dans ${Math.round(n / 30)} mois`; };
const s_ = n => n > 1 ? 's' : '';
export function jouer({ libre = false, retour }) {
  const items = seance(SEANCE, libre), avant = Object.fromEntries(items.map(x => [x.mem, lire(x.mem)])); let im = null;
  questions({ items, cls: 'memo', troupe: ['lokta', 'mealea', 'yeay', 'dara'], haut: '<div class="restau"><img alt=""><i></i></div>', quitter: 'Les mots déjà ravivés le restent.', annule: retour,
    surQuestion(it, P) { const w = BY.get(it.mem), b = $('.restau', P.in); b.className = 'restau e' + lire(w.k)[0]; im = $('img', b); im.src = `img/${w.f.img}${w.i + 1}.webp`; },
    surReponse(ok, P) { $('.restau', P.in)?.classList.add(ok ? 'net' : 'brule'); },
    fin({ juste, total }) {
      const R = items.map(x => [BY.get(x.mem), avant[x.mem], ...lire(x.mem)]), mieux = R.filter(r => r[2] > r[1][0] || (r[2] === 5 && r[3] > r[1][1])).length, pel = libre && !mieux ? 4 : 6 + mieux * 2, ri = juste * 500, sol = solides(); let monte = null;
      while ((E.memT || 0) < RANGS.length && sol >= RANGS[E.memT || 0][0]) { monte = RANGS[E.memT || 0]; E.memT = (E.memT || 0) + 1; E.riels += CADEAU; } E.pel += pel; E.riels += ri; sauver();
      const P = plein(`<div class="ouv">${vue('cinematheque')}</div><div class="ouvt center" style="margin-top:-44px"><h2>${mieux ? `${mieux} mot${s_(mieux)} ravivé${s_(mieux)}` : 'Belle séance'}</h2><p class="muted">${juste} bonne${s_(juste)} réponse${s_(juste)} sur ${total}.</p>${monte ? `<div class="prime">${ic('etoile', 34)}<span>Nouveau rang : <b>${monte[1]}</b><br>${monte[0]} mots solides, +${riel(CADEAU)}, +20 de prestige</span></div>` : ''}<div class="gains" style="grid-template-columns:1fr 1fr"><div>${ic('bobine', 52)}<span data-cp>+0 m</span></div><div>${ic('riel', 52)}+${riel(ri)}</div></div><div class="photos">${R.map(([w, a, s, d]) => photo(w, s, d, true)).join('')}</div><button class="btn block" style="margin-top:16px">Continuer</button></div>`);
      sfx(monte ? 'epic' : 'win'); if (mieux) confettis(monte ? 120 : 45); setTimeout(() => compte($('[data-cp]', P.in), 0, pel, x => `+${Math.round(x)} m`, 800), 600); ecouteurs(P.in); $('.btn', P.in).onclick = () => { P.ferme(); retour(); };
    } });
}
/* ---------- L'écran ---------- */
const photo = (w, s, d, fr) => `<button class="cad e${s} ${d <= jourN() ? 'fane' : ''}" data-w="${w.k}">${kmHTML(w.km, { translit: prononce() })}${fr ? `<small>${esc(w.fr)}</small>` : ''}</button>`;
const ecouteurs = el => $$('[data-w]', el).forEach(b => b.onclick = () => speak(BY.get(b.dataset.w).km));
export function cinematheque({ retour, refait }) {
  ranger(); const K = connus(), du = dus(), t = jourN(), sol = solides(), nx = RANGS[E.memT || 0], F = [...new Set(K.map(w => w.f))]; let f = du[0]?.f || F.at(-1), sel = null; setScene('study');
  const P = plein(`<div class="ouv">${vue('cinematheque')}<button class="x" style="position:absolute;z-index:3;left:12px;top:calc(10px + var(--haut))" aria-label="Retour">✕</button></div><div class="ouvt"><p class="sur">${rang() || 'Les mots appris'}</p><h2>La Cinémathèque</h2>
    ${K.length ? `<p style="margin:8px 0 12px">${du.length ? `Une image qu'on ne projette plus s'efface. <b>${du.length}</b> mot${s_(du.length)} ${du.length > 1 ? 'pâlissent' : 'pâlit'} aujourd'hui.` : 'Rien ne s\'efface aujourd\'hui. Reviens demain : les mots reviennent juste avant d\'être oubliés.'}</p>
    <div class="etapes" role="img" aria-label="${sol} mots solides sur ${K.length}">${ETAPES.map((_, s) => { const n = K.filter(w => lire(w.k)[0] === s).length; return n ? `<i class="e${s}" style="flex:${n}"></i>` : ''; }).join('')}</div><p class="small center muted" style="margin:6px 0 14px"><b style="color:var(--or-vif)">${sol}</b> mot${s_(sol)} solide${s_(sol)} sur ${K.length}${nx ? `. Prochain rang à ${nx[0]} : ${nx[1]}` : ''}</p>
    <button class="btn block ${du.length ? '' : 'ghost'}" data-go>${du.length ? `Raviver ${Math.min(du.length, SEANCE)} mot${s_(Math.min(du.length, SEANCE))}` : 'S\'entraîner quand même'}</button>
    <div class="boitef"><button data-d="-1" aria-label="Film précédent">‹</button><span></span><button data-d="1" aria-label="Film suivant">›</button></div><p class="photoi" aria-live="polite"></p><div class="ruban"><div class="photos"></div></div><button class="lien" data-aide>Comment ça marche ?</button>` : bulle('Lok Ta', 'Les étagères sont vides. Tourne une scène : ses mots viendront s\'y ranger.')}</div>`);
  $('.x', P.in).onclick = () => { P.ferme(); retour(); }; if (!K.length) return;
  const info = () => { const e = $('.photoi', P.in), w = sel && BY.get(sel); if (!w) { e.innerHTML = '<span class="muted small">Touche un mot pour l\'entendre.</span>'; return; } const [s, d] = lire(w.k); e.innerHTML = `<b>${esc(w.fr)}</b><small class="muted">image ${ETAPES[s]}, ${quand(d)}</small>`; };
  const dess = () => { const i = F.indexOf(f), W = K.filter(w => w.f === f); $('.boitef span', P.in).innerHTML = `<small>${esc(f.code)}</small>${esc(f.titre)}`; $('[data-d="-1"]', P.in).disabled = i <= 0; $('[data-d="1"]', P.in).disabled = i >= F.length - 1; $('.photos', P.in).innerHTML = W.map(w => photo(w, ...lire(w.k))).join(''); $$('.photos [data-w]', P.in).forEach(b => b.onclick = () => { sel = b.dataset.w; $$('.photos .la', P.in).forEach(x => x.classList.remove('la')); b.classList.add('la'); speak(BY.get(sel).km); info(); }); info(); }; dess();
  $$('[data-d]', P.in).forEach(b => b.onclick = () => { f = F[F.indexOf(f) + +b.dataset.d]; sel = null; sfx('tap'); dess(); }); $('[data-go]', P.in).onclick = () => { sfx('reelc'); P.ferme(); jouer({ libre: !du.length, retour: refait }); };
  $('[data-aide]', P.in).onclick = () => modal(`<h2>La Cinémathèque</h2><p>Un mot appris revient après 1 jour, puis 3 jours, 1 semaine, 3 semaines et 2 mois. Ensuite, il est en or.</p><p>Réussi, il tient plus longtemps. Raté, il revient demain, un peu effacé.</p><p>Plus un mot est solide, plus l'exercice demande : écouter, lire, puis le retrouver${prononce() ? '' : ' et l\'écrire'}.</p><p>Un mot retrouvé pendant une scène compte aussi.</p><div class="etapes lg">${ETAPES.map((n, s) => `<i class="e${s}"></i><span>${n}</span>`).join('')}</div>`, [{ t: 'Compris' }]);
}
