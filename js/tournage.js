// Le tournage : une scène = une leçon. Le moteur commun pose les questions, ce module les filme.
import { $, $$, esc, shuffle, sfx, speak, isKm, toast, modal, stopSeq, voiceOn } from './core.js';
import { renderItem, sayOf, answerText, kmHTML } from './ex.js';
import { setScene, listening } from './audio.js';
import { ic } from './icons.js';
import { TETES, acteur, parle } from './portraits.js';
import { E, prononce } from './etat.js';
import { plein, confettis } from './outils.js';

const fac = v => v && typeof v === 'object' && !Array.isArray(v) ? v.A : v;
// En VF et en VOST, personne ne demande de clavier khmer : les réponses à écrire deviennent des choix.
// En VF, une dictée se répond à l'oreille : on choisit parmi des prononciations.
function sansClavier(it, unite) {
  if (!prononce()) return it;
  if (it.t === 't') { const a = it.a[0], o = shuffle(unite.lexicon.map(x => x[0]).filter(x => x !== a)).slice(0, 2); return { t: 'c', q: it.q.replace(/^Écris (« [^»]+ »)/, 'Comment dit-on $1').replace('en lettres khmères', 'en khmer').replace(/ ?\.$/, ' ?'), opts: [a, ...o], a }; }
  if (it.t === 'd') { const L = unite.quests.flatMap(q => [...q.items, ...q.exam]).filter(x => x.t === 'd' && x.say !== it.say).map(x => x.say); return { t: 'l', say: it.say, v: it.v, q: 'Qu\'as-tu entendu ?', opts: [it.say, ...shuffle([...new Set(L)].sort((a, b) => Math.abs(a.length - it.say.length) - Math.abs(b.length - it.say.length)).slice(0, 7)).slice(0, 2)], a: it.say, hideOptTr: E.opts.version === 'vost' }; }
  return it;
}
export const consignesKm = () => E.opts.version !== 'vf' && E.opts.kmq !== false;
// En VOST et en VO, à l'acte 2, la question et ses réponses sont en khmer ; le français revient après la réponse
const enKhmer = it => { const k = it.km; if (!k || (prononce() && 'ts'.includes(it.t))) return { ...it, _km: 1 }; const n = (k.opts || []).length === (it.opts || []).length; return { ...it, ...(k.q ? { q: k.q } : {}), ...(k.a && n ? { opts: k.opts, a: k.a } : {}), ...(k.fr ? { fr: k.fr } : {}), ...(k.ctx ? { ctx: k.ctx } : {}), ...(k.cats ? { cats: k.cats } : {}), _km: 1, _fr: it.t === 'l' || it.t === 'r' || it.t === 'cv' ? `${it.q} ${it.a[0].toUpperCase()}${it.a.slice(1)}.` : it.fr || it.ctx || (it.t === 'c' ? it.q : '') }; };
export function preparer(it0, unite, sc) { const it = consignesKm() && /^a2/.test(unite.id || '') ? enKhmer(it0) : it0, x = { ...sansClavier(it, unite) }; if (x.t === 'dlg') { const k = x.v === 'm' ? sc.m : sc.f; x.npc = TETES[k]; x._npc = { k, sex: x.v }; } return x; }
// Les questions d'une scène. Les fiches ont été lues pendant la répétition : seule leur question de vérification est posée ici, après les paires.
export function itemsDe(D, unite, q, sc, connues = new Set()) {
  const L = q.items.map((it, i) => ({ ...preparer(it, unite, sc), id: `${unite.id}.${q.id}.${i}` })); let n = L.findIndex(x => x.t !== 'p'); if (n < 0) n = 0;
  const V = D.grammar.points.filter(g => g.unit === unite.id && g.quest === q.id && g.check && !connues.has(g.id)).map(g => ({ ...preparer(g.check, unite, sc), id: g.id }));
  return [...L.slice(0, n), ...V, ...L.slice(n)];
}
const KIND = { 'Choisis la bonne réponse': 'ជ្រើសរើសចម្លើយត្រឹមត្រូវ', 'Complète la phrase': 'បំពេញឃ្លា', 'Écoute': 'ស្ដាប់', 'Dialogue': 'សន្ទនា', 'Relie les paires': 'ផ្គូផ្គងពាក្យ', 'Remets les mots dans l\'ordre': 'រៀបពាក្យតាមលំដាប់', 'Écris en khmer': 'សរសេរជាភាសាខ្មែរ', 'Dictée': 'សរសេរតាមការអាន', 'Classe les mots': 'ចាត់ពាក្យជាក្រុម', 'Trouve le mot fautif': 'រកពាក្យខុស', 'Lis le document': 'អានឯកសារ', 'Écoute la conversation': 'ស្ដាប់ការសន្ទនា' };
// Une consigne de plus, la première fois qu'un type d'exercice se présente
const AIDE = { p: 'Touche un mot à gauche, puis sa traduction à droite.', o: 'Touche les mots dans l\'ordre. Touche un mot posé pour le reprendre.', g: 'Une phrase, un trou : touche le mot qui manque.', dlg: 'On te parle. Écoute, puis choisis ta réplique.', e: 'Un seul mot est de trop ou se trompe. Touche-le.', l: 'Réécoute autant que tu veux, avec le gros bouton.', t: 'Il te faut un clavier khmer. Tu peux l\'ajouter dans les réglages de ton téléphone, ou passer en VOST dans Options.', d: 'Écris ce que tu entends, au clavier khmer.' };
// À l'acte 2, en VOST et en VO : le type d'exercice et la consigne s'affichent en khmer
const enKm = (corps, it, tr) => { if (it._km) { const K = $('.kind', corps); if (K && KIND[K.textContent]) { K.textContent = KIND[K.textContent]; K.classList.add('km'); } $$('.prompt, .ctx', corps).forEach(e => { if (e.querySelector('.km')) return; const w = document.createTreeWalker(e, 4), N = []; while (w.nextNode()) if (isKm(w.currentNode.data)) N.push(w.currentNode); N.forEach(n => { const s = document.createElement('span'); s.innerHTML = kmHTML(n.data.trim(), { translit: tr }); n.replaceWith(s); }); }); } };
// La Cinémathèque écoute : un mot retrouvé pendant une scène compte comme un rappel
let memoire = () => {}; export const surMemoire = f => { memoire = f; };
// Une seule question, posée dans une boîte (le Bêtisier). Rend { ok, rep, fr }
export const une = (el, it) => new Promise(res => { let vu = false; const tr = prononce(); window.__cineItem = it; listening(['l', 'd', 'cv', 'dlg'].includes(it.t)); renderItem(el, it, { translit: tr, fac, learn: true, peek: () => [it], onMiss: () => sfx('ko'), done(ok, info = {}) { if (vu) return; vu = true; listening(false); ok = ok || !!info.skipped; memoire(it, ok); const rep = answerText(it), dit = ['l', 'd', 'dlg', 'o', 'p', 's', 'cv', 'r', 'f'].includes(it.t) ? '' : sayOf(it); if (dit && isKm(dit)) setTimeout(() => speak(dit, { voice: it.v || 'f' }), 200); res({ ok, rep: rep ? isKm(rep) ? kmHTML(rep, { translit: tr }, it) : esc(rep) : '', fr: it._fr || (isKm(rep || '') && ['g', 'o', 'd', 'dlg'].includes(it.t) ? it.fr || '' : '') }); } }); enKm(el, it, tr); if (it.t === 'dlg') parle(el, voiceOn); });
/* Une suite de questions. o : { items, reprise (les ratées reviennent), surReponse(ok), haut, fin({ juste, total, rates }) , quitter } */
export function questions(o) {
  const P = plein(); if (o.cls) P.el.classList.add(o.cls); const file = [...o.items], notes = file.filter(x => !['gram', 'card', 'wr'].includes(x.t)), etats = notes.map(() => ''); let i = 0, juste = 0, serie = 0, fini = false; const rates = [];
  setScene(o.lettres ? 'study' : 'scene'); const tr = !!o.lettres || prononce();
  P.in.innerHTML = `<div class="regie"><button class="x" aria-label="Quitter">✕</button><div class="film" role="img" aria-label="Avancée de la scène"></div>${ic('clap', 40)}</div>${o.haut || ''}<div class="corps"></div>`;
  const corps = $('.corps', P.in), film = () => { const it = file[i], k = notes.indexOf(it?._de || it); $('.film', P.in).innerHTML = etats.map((e, j) => `<i class="${e} ${j === k ? 'la' : ''}"></i>`).join(''); };
  const sortir = () => { stopSeq(); P.ferme(); };
  $('.x', P.in).onclick = async () => { if (await modal(`<h2>Arrêter là ?</h2><p>${esc(o.quitter || 'La scène ne sera pas gardée. Tu pourras la reprendre depuis le début.')}</p>`, [{ t: 'Continuer', c: 'ghost' }, { t: 'Arrêter', c: 'rouge' }]) === 1) { sortir(); o.annule?.(); } };
  const suite = () => { listening(false); $('.pied', P.el)?.remove(); i++; if (i >= file.length) { if (fini) return; fini = true; sortir(); return o.fin({ juste, total: notes.length, rates }); } montre(); };
  function montre() {
    const it = file[i]; window.__cineItem = it; film(); if (!(it.t === 'cv' && file[i - 1]?.t === 'cv' && file[i - 1].lines === it.lines)) P.el.scrollTop = 0; listening(['l', 'd', 'cv', 'dlg'].includes(it.t)); let vu = false;
    corps.innerHTML = '<div data-ex></div>'; corps.style.paddingBottom = ''; o.surQuestion?.(it, P);
    renderItem($('[data-ex]', corps), it, { translit: tr, fac, learn: true, peek: () => file.slice(i), onMiss: () => sfx('ko'), done(ok, info = {}) {
      if (vu) return; vu = true;
      if (['gram', 'card', 'wr'].includes(it.t) || info.silent) { if (info.skipNext) { const n = file[i + 1], k = notes.indexOf(n); if (k >= 0) { etats[k] = 'ok'; juste++; } i++; } return suite(); }
      const src = it._de || it, k = notes.indexOf(src), refait = !!it._de;
      if (!refait) memoire(it, ok);
      if (!refait) { etats[k] = ok ? 'ok' : 'ko'; if (ok) juste++; else { rates.push(src); if (o.reprise) file.push({ ...src, _de: src }); } } else if (ok) etats[k] = 'ok';
      film(); sfx(ok ? 'ok' : 'ko'); o.surReponse?.(ok, P); o.surPoints?.(it, ok, info); serie = ok ? serie + 1 : 0; if (serie > 2) { const s = document.createElement('div'); s.className = 'serie'; s.innerHTML = `<b>${serie}</b> d'affilée !`; P.el.append(s); setTimeout(() => s.remove(), 1500); if (serie % 5 === 0) confettis(26); }
      const rep = answerText(it), dit = ['l', 'd', 'dlg', 'o', 'p', 's', 'cv', 'r', 'f'].includes(it.t) ? '' : sayOf(it); if (dit && isKm(dit)) setTimeout(() => speak(dit, { voice: it.v || 'f' }), 260);
      const f = document.createElement('div'); f.className = 'pied ' + (ok ? 'ok' : 'ko');
      const qui = it._npc?.k || (o.lettres ? 'mealea' : o.troupe ? o.troupe[i % o.troupe.length] : 'dara');
      f.innerHTML = `<div class="scenette">${acteur(qui, ok ? 'joie' : 'rate')}</div><h3>${ok ? `<img class="clap" src="img/ic_clap.webp" alt="">${o.cls === 'memo' ? 'L\'image revient !' : ['Elle est bonne !', 'On la garde !', 'C\'est dans la boîte !', 'Parfait, on enchaîne !'][Math.random() * 4 | 0]}` : o.cls === 'memo' ? '✕ L\'image pâlit' : '✕ Coupez !'}</h3>${it._rep ? `<p>${it._rep}</p>` : ok || !rep ? (info.note ? `<p>${esc(info.note)}</p>` : ok && it._fr ? `<p class="small">${esc(it._fr)}</p>` : ok ? '' : '<p>On la refait à la fin.</p>') : `<p>${isKm(rep) ? kmHTML(rep, { translit: tr }, it) : esc(rep)}${o.reprise && !refait ? '<br><small>Une deuxième prise t\'attend à la fin.</small>' : ''}</p>${it._fr ? `<p class="small">${esc(it._fr)}</p>` : ''}`}<button class="btn block">Continuer</button>`;
      P.el.append(f); const bon = $('.opt.ok', corps), bas = bon && !$('.pairs', corps) ? bon.getBoundingClientRect().bottom + 16 - (innerHeight - f.offsetHeight) : 0; if (bas > 0) { corps.style.paddingBottom = f.offsetHeight + 40 + 'px'; P.el.scrollBy({ top: bas, behavior: 'smooth' }); } $('.btn', f).onclick = suite; $('.btn', f).focus({ preventScroll: true });
    } });
    enKm(corps, it, tr);
    if (it.t === 'dlg') parle(corps, voiceOn);
    const cle = 'x_' + it.t; if (!o.lettres && !o.examen && !o.cls && AIDE[it.t] && !E.vu[cle]) { E.vu[cle] = 1; $('.kind', corps)?.insertAdjacentHTML('afterend', `<p class="aide">${AIDE[it.t]}</p>`); }
  }
  montre(); return P;
}
