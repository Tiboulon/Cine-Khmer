// Le tournage : une scène = une leçon. Le moteur commun pose les questions, ce module les filme.
import { $, $$, esc, shuffle, sfx, speak, isKm, toast, modal, stopSeq } from './core.js';
import { renderItem, sayOf, answerText, kmHTML } from './ex.js';
import { setScene, listening } from './audio.js';
import { ic } from './icons.js';
import { TETES } from './portraits.js';
import { E, sauver } from './etat.js';
import { plein } from './outils.js';

const fac = v => v && typeof v === 'object' && !Array.isArray(v) ? v.A : v;
// Joueur qui n'écrit pas le khmer (option « Sous-titres ») : les réponses au clavier deviennent des choix
function sansClavier(it, unite) {
  if (!E.opts.sousTitres) return it;
  if (it.t === 't') { const a = it.a[0], o = shuffle(unite.lexicon.map(x => x[0]).filter(x => x !== a)).slice(0, 2); return { t: 'c', q: it.q.replace(/^Écris /, '').replace(/ en khmer\.$/, ' en khmer :'), opts: [a, ...o], a }; }
  if (it.t === 'd') { const L = unite.quests.flatMap(q => [...q.items, ...q.exam]).filter(x => x.t === 'd' && x.say !== it.say).map(x => x.say); return { t: 'l', say: it.say, v: it.v, q: 'Qu\'as-tu entendu ?', opts: [it.say, ...shuffle([...new Set(L)]).slice(0, 2)], a: it.say, hideOptTr: true }; }
  return it;
}
export function preparer(it, unite, sc) { const x = { ...sansClavier(it, unite) }; if (x.t === 'dlg') { const k = x.v === 'm' ? sc.m : sc.f; x.npc = TETES[k]; x._npc = { k, sex: x.v }; } return x; }
export function itemsDe(D, unite, q, sc) {
  const L = q.items.map((it, i) => ({ ...preparer(it, unite, sc), id: `${unite.id}.${q.id}.${i}` })), out = [L[0]];
  D.grammar.points.filter(g => g.unit === unite.id && g.quest === q.id).forEach(g => { out.push({ t: 'gram', g, withCheck: !!g.check }); if (g.check) out.push({ ...preparer(g.check, unite, sc), id: g.id }); });
  return [...out, ...L.slice(1)];
}
/* Une suite de questions. o : { items, reprise (les ratées reviennent), surReponse(ok), haut, fin({ juste, total, rates }) , quitter } */
export function questions(o) {
  const P = plein(), file = [...o.items], notes = file.filter(x => x.t !== 'gram' && x.t !== 'card'), etats = notes.map(() => ''); let i = 0, juste = 0, prise = 1, fini = false; const rates = [];
  setScene('scene');
  P.in.innerHTML = `<div class="regie"><button class="x" aria-label="Quitter">✕</button><div class="film" role="img" aria-label="Avancée de la scène"></div>${ic('clap', 40)}</div>${o.haut || ''}<div class="corps"></div>`;
  const corps = $('.corps', P.in), film = () => { const it = file[i], k = notes.indexOf(it?._de || it); $('.film', P.in).innerHTML = etats.map((e, j) => `<i class="${e} ${j === k ? 'la' : ''}"></i>`).join(''); };
  const sortir = () => { stopSeq(); P.ferme(); };
  $('.x', P.in).onclick = async () => { if (await modal(`<h2>Arrêter là ?</h2><p>${esc(o.quitter || 'La scène ne sera pas gardée. Tu pourras la reprendre depuis le début.')}</p>`, [{ t: 'Continuer', c: 'ghost' }, { t: 'Arrêter', c: 'rouge' }]) === 1) { sortir(); o.annule?.(); } };
  const suite = () => { listening(false); $('.pied', P.el)?.remove(); i++; if (i >= file.length) { if (fini) return; fini = true; sortir(); return o.fin({ juste, total: notes.length, rates }); } montre(); };
  function montre() {
    const it = file[i]; window.__cineItem = it; film(); P.el.scrollTop = 0; listening(['l', 'd', 'cv', 'dlg'].includes(it.t)); let vu = false;
    corps.innerHTML = '<div data-ex></div>';
    renderItem($('[data-ex]', corps), it, { translit: E.opts.sousTitres, fac, learn: true, peek: () => file.slice(i), onMiss: () => sfx('ko'), done(ok, info = {}) {
      if (vu) return; vu = true;
      if (it.t === 'gram' || it.t === 'card' || info.silent) { if (info.skipNext) { const n = file[i + 1], k = notes.indexOf(n); if (k >= 0) { etats[k] = 'ok'; juste++; } i++; } return suite(); }
      const src = it._de || it, k = notes.indexOf(src), refait = !!it._de;
      if (!refait) { etats[k] = ok ? 'ok' : 'ko'; if (ok) juste++; else { rates.push(src); if (o.reprise) file.push({ ...src, _de: src }); } } else if (ok) etats[k] = 'ok';
      film(); sfx(ok ? 'ok' : 'ko'); o.surReponse?.(ok, P);
      const rep = answerText(it), dit = ['l', 'd', 'dlg', 'o', 'p', 's'].includes(it.t) ? '' : sayOf(it); if (dit && isKm(dit)) setTimeout(() => speak(dit, { voice: it.v || 'f' }), 260);
      const f = document.createElement('div'); f.className = 'pied ' + (ok ? 'ok' : 'ko');
      f.innerHTML = `<h3>${ok ? `<img class="clap" src="img/ic_clap.webp" alt="">${['Elle est bonne !', 'Coupez, parfait !', 'On garde !', 'Dans la boîte !'][Math.random() * 4 | 0]}` : '✕ Coupez !'}</h3>${ok || !rep ? (info.note ? `<p>${esc(info.note)}</p>` : ok ? '' : '<p>On la refait à la fin.</p>') : `<p>${isKm(rep) ? kmHTML(rep, { translit: E.opts.sousTitres }) : esc(rep)}${o.reprise && !refait ? '<br><small>Une deuxième prise t\'attend à la fin.</small>' : ''}</p>`}<button class="btn block">Continuer</button>`;
      P.el.append(f); $('.btn', f).onclick = suite; $('.btn', f).focus({ preventScroll: true });
    } });
  }
  montre(); return P;
}
