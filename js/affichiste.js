// L'atelier de l'affichiste : apprendre à lire et à écrire. Facultatif. Le contenu est celui de la zone d'écriture d'Azeroth Khmer (moteur/ecriture.js, moteur/write.js).
import { $, $$, esc, sfx, speak, speakSeq, stopSeq, toast, modal } from './core.js';
import { setScene } from './audio.js';
import { CHAPTERS, lessonsOf, lessonItems, chapterTest, chapterRecap, CONS_ROWS, alphabet, lettre, nomLecon, sylRead, rares, muettes, consInfo } from './ecriture.js';
import { writeOverlay, onMedal } from './write.js';
import { E, sauver, riel, prononce } from './etat.js';
import { ic } from './icons.js';
import { et, grosses, plein, confettis } from './outils.js';
import { questions } from './tournage.js';
import { choisir, applique } from './version.js';

onMedal((t, mode, m) => { if (!m) return; const k = `${t}|${mode}`; if (m > (E.write.best[k] || 0)) { E.write.best[k] = m; sauver(); } });
const fait = id => lessonsOf(id).every(L => E.script[L.id]), faites = id => lessonsOf(id).filter(L => E.script[L.id]).length;
export const lettresVues = () => { const A = alphabet(E.script, E.lettres); return `${A.have.length}/${A.all.length} lettres`; };
const medaille = m => ['', '🥉', '🥈', '🥇'][m || 0];

export function affichiste() {
  setScene('study'); const P = plein(), ferme = () => { P.ferme(); if (!document.querySelector('.tour')) setScene('menu'); };
  const accueil = () => {
    const A = alphabet(E.script, E.lettres), cons = A.cons.filter(A.got), la = CHAPTERS.findIndex(c => !fait(c.id)); P.el.scrollTop = 0;
    P.in.innerHTML = `<div class="ouv"><img src="img/affichiste.webp" data-z alt=""><button class="x" style="position:absolute;z-index:3;left:12px;top:calc(10px + var(--haut))" aria-label="Retour">✕</button></div><div class="ouvt" style="padding:0 14px 30px"><p class="sur">Facultatif</p><h2>L'atelier de l'affichiste</h2><p>Ici, on peint les enseignes à la main. Lettre après lettre, tu apprends à lire et à écrire le khmer, en partant de zéro.</p>
      <div class="duo" style="margin:14px 0"><button class="tuile" data-abc><span class="km">ក</span><b>Alphabet</b><small>${A.have.length} sur ${A.all.length}</small>${A.fresh.length ? `<em>${A.fresh.length}</em>` : ''}</button><button class="tuile ${cons.length ? '' : 'off'}" data-main><img src="img/ic_travaux.webp" alt=""><b>Peindre au doigt</b><small>${cons.length ? `${cons.length} consonne${cons.length > 1 ? 's' : ''}` : 'après ta 1re leçon'}</small></button></div>
      <div class="plans">${CHAPTERS.map((c, i) => `<button class="chap ${i === la ? 'la' : ''} ${fait(c.id) ? 'ok' : ''}" data-ch="${c.id}"><span class="km">${esc(c.glyph.length > 1 || /^[ក-ឳ៧]/.test(c.glyph) ? c.glyph : '◌' + c.glyph)}</span><span><h3>${i + 1}. ${esc(c.title)}</h3><small>${faites(c.id)}/${lessonsOf(c.id).length} leçon${lessonsOf(c.id).length > 1 ? 's' : ''}</small></span>${fait(c.id) ? '<b class="coche">✓</b>' : ''}</button>`).join('')}</div></div>`;
    $('.x', P.in).onclick = ferme; $('[data-abc]', P.in).onclick = () => panneau().then(accueil); $('[data-main]', P.in).onclick = () => cons.length ? main() : toast('Termine d\'abord une leçon de consonnes.'); $$('[data-ch]', P.in).forEach(b => b.onclick = () => { sfx('tap'); chapitre(b.dataset.ch); });
  };
  const chapitre = id => {
    const c = CHAPTERS.find(x => x.id === id), Ls = lessonsOf(id); let prec = true; P.el.scrollTop = 0;
    P.in.innerHTML = `<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.42rem">${esc(c.title)}</h2></div><div style="padding:0 14px 30px"><p>${esc(c.intro)}</p><div class="plans">${Ls.map((L, i) => { const n = E.script[L.id] || 0, o = prec || n; prec = !!n; return `<button class="chap ${o ? '' : 'ferme'} ${o && !n ? 'la' : ''}" data-l="${L.id}" ${o ? '' : 'disabled'}><span><h3>${Ls.length > 1 ? `Leçon ${i + 1}` : 'La leçon'}</h3>${L.set ? `<span class="km" style="font-size:1.42rem">${esc(L.title.replace(/^Leçon \d+ : /, ''))}</span>` : ''}</span>${n ? et(n) : ''}</button>`; }).join('')}</div>${Ls.length > 1 && !fait(id) ? '<button class="btn ghost block" data-ep>Je connais déjà : passer l\'épreuve</button>' : ''}</div>`;
    $('.x', P.in).onclick = accueil;
    $$('[data-l]', P.in).forEach(b => b.onclick = () => { const L = Ls.find(x => x.id === b.dataset.l); joue(id, [L.id], lessonItems(id, L.id), false); });
    $('[data-ep]', P.in)?.addEventListener('click', async () => { if (await modal(`<h2>L'épreuve</h2><p>D'abord un rappel à écouter, puis 12 questions. Avec 2 étoiles, tout le chapitre est validé.</p>`, [{ t: 'Retour', c: 'ghost' }, { t: 'Commencer' }]) === 1) joue(id, Ls.map(x => x.id), [...chapterRecap(id), ...chapterTest(id)], true); });
  };
  const joue = (id, ids, items, epreuve) => questions({ items: items.filter(x => x.t !== 't' || !prononce()), lettres: true, quitter: 'La leçon ne sera pas gardée.', annule: () => chapitre(id), fin: async ({ juste, total }) => {
    const p = juste / total, e = p >= .9 ? 3 : p >= .7 ? 2 : 1, valide = !epreuve || e >= 2, neuves = valide ? ids.filter(x => !E.script[x]) : [], avant = new Set(alphabet(E.script).have); if (valide) ids.forEach(x => { E.script[x] = Math.max(E.script[x] || 0, e); });
    const g = neuves.length ? 4000 * e * neuves.length : 1000, m = neuves.length * 8; E.riels += g; E.pel += m; sauver(); const L = alphabet(E.script).have.filter(l => !avant.has(l)); sfx(valide ? 'win' : 'ko'); if (neuves.length) confettis(50);
    await new Promise(ok => { const Q = plein(`<div class="ouvt center" style="margin:auto 0;padding-top:30px">${valide ? grosses(e) : ''}<h2>${!valide ? 'Pas encore' : epreuve ? 'Chapitre validé !' : 'Leçon terminée !'}</h2><p class="muted">${juste} bonnes réponses sur ${total}.${valide ? '' : ' Il en faut un peu plus : suis les leçons une par une.'}</p>${L.length ? `<p>Ces lettres rejoignent ton alphabet :</p><div class="neuves">${L.map(x => { const l = lettre(x); return `<button data-s="${esc(l.say[0])}"><span class="km">${esc(l.k)}</span><small>${esc(l.tr)}</small></button>`; }).join('')}</div>` : ''}<div class="gains" style="grid-template-columns:${m ? '1fr 1fr' : '1fr'}"><div>${ic('riel', 52)}+${riel(g)}</div>${m ? `<div>${ic('bobine', 52)}+${m} m</div>` : ''}</div><button class="btn block">Continuer</button></div>`); $$('[data-s]', Q.in).forEach(b => b.onclick = () => speak(b.dataset.s)); $('.btn', Q.in).onclick = () => { Q.ferme(); ok(); }; });
    await passer(); chapitre(id); } });
  // Quand les lettres suffisent, l'affichiste propose la version d'après : VOST après les voyelles, VO après le dernier chapitre
  const passer = async () => {
    const v = E.opts.version, cible = v === 'vf' && ['ch1', 'ch2', 'ch3'].every(fait) ? 'vost' : v === 'vost' && CHAPTERS.every(c => fait(c.id)) ? 'vo' : ''; if (!cible || E.vu['pas_' + cible]) return; E.vu['pas_' + cible] = 1; sauver();
    const r = await modal(cible === 'vost' ? '<h2>Tu lis des syllabes !</h2><p>Consonnes et voyelles : tu as l\'essentiel. Tu peux passer en <b>VOST</b> : l\'écriture khmère devant, la prononciation en sous-titre.</p>' : '<h2>Tu sais lire le khmer !</h2><p>Tu peux passer en <b>VO</b> : l\'écriture khmère, sans sous-titre.</p>', [{ t: `Rester en ${v.toUpperCase()}`, c: 'ghost' }, { t: `Passer en ${cible.toUpperCase()}` }]); if (r === 1) { E.opts.version = cible; delete E.opts.lexTr; sauver(); applique(); }
  };
  /* ---------- Peindre au doigt ---------- */
  const main = () => {
    const A = alphabet(E.script), L = A.cons.filter(A.got), jour = new Date().toLocaleDateString('fr-CA'), w = E.write, ok = w.jour === jour, med = l => w.best[`${l}|memory`] || 0, tr = l => consInfo(l).tr; let j = w.lettre?.[0] === jour && L.includes(w.lettre[1]) ? w.lettre[1] : null;
    if (!j && !ok) { let R = L.filter(l => !w.tour?.includes(l)); if (!R.length) { w.tour = []; R = L; } const m = Math.min(...R.map(med)); R = R.filter(l => med(l) === m); j = R[Math.random() * R.length | 0]; w.lettre = [jour, j]; sauver(); }
    P.el.scrollTop = 0; P.in.innerHTML = `<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.42rem">Peindre au doigt</h2></div><div style="padding:0 14px 30px"><div class="avis"><b>L'enseigne du jour</b><p>${ok ? 'Peinte aujourd\'hui. Reviens demain pour une autre lettre.' : 'Peins de mémoire la lettre du jour. Bronze ou mieux, et l\'affichiste te donne 5 mètres de pellicule.'}</p>${ok ? '' : '<button class="btn block" data-j>Peindre</button>'}</div><h3 class="hth">Tes consonnes</h3><p class="small muted">Touche une lettre pour la repasser, la recopier ou la peindre de mémoire.</p><div class="scribe">${CONS_ROWS.flat().map(l => L.includes(l) ? `<button data-c="${l}">${l}<i>${medaille(med(l))}</i></button>` : `<button disabled>${l}<i></i></button>`).join('')}</div></div>`;
    $('.x', P.in).onclick = accueil;
    $('[data-j]', P.in)?.addEventListener('click', async () => { const r = await writeOverlay({ mode: 'memory', target: j, label: tr(j), title: 'L\'enseigne du jour' }); if (!r.skipped) { if (r.m) { w.jour = jour; w.tour = [...(w.tour || []), j]; E.pel += 5; sauver(); sfx('win'); toast('+5 m de pellicule. À demain !'); } else toast('Pas encore : réessaie quand tu veux.'); } main(); });
    $$('[data-c]', P.in).forEach(b => b.onclick = async () => { const l = b.dataset.c, i = await modal(`<div class="center"><div class="wp-km" style="font-size:4rem">${l}</div><p>${esc(tr(l))}</p></div>`, [{ t: 'Repasser' }, { t: 'Recopier' }, { t: 'De mémoire' }, { t: 'Fermer', c: 'ghost' }]), mode = ['trace', 'copy', 'memory'][i]; if (!mode) return; await writeOverlay({ mode, target: l, label: tr(l), title: 'Peindre au doigt', skipLabel: 'Fermer' }); main(); });
  };
  accueil();
}
/* ---------- Le panneau de l'alphabet ---------- */
function panneau() {
  return new Promise(ok => {
    const S = alphabet(E.script, E.lettres), P = plein(), neuves = new Set(S.fresh); let volet = 'c', stop = null;
    const cell = l => { if (!S.got(l)) return `<button class="ab lock" data-l="${esc(l)}" aria-label="Lettre à découvrir">?</button>`; const L = lettre(l); return `<button class="ab ${L.ser ? 'ser-' + L.ser : ''} ${neuves.has(l) ? 'neuf' : ''}" data-l="${esc(l)}"><span class="km">${esc(L.k)}</span><span class="tr">${esc(L.tr)}</span></button>`; }, cpt = L => `${L.filter(S.got).length}/${L.length}`;
    const mot = (km, tr, fr, emo, tete) => `<button class="lx" data-s="${esc(km)}"><span class="grow">${tete} ${emo} <span class="km">${esc(km)}</span> <i>${esc(tr)}</i></span><span class="fr">${esc(fr)}</span></button>`;
    const dess = () => {
      P.in.innerHTML = `<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.42rem" class="grow">L'alphabet</h2><b class="small">${S.have.length}/${S.all.length}</b></div><div style="padding:0 14px 150px"><div class="duo" style="margin-bottom:12px"><button class="btn small ${volet === 'c' ? '' : 'ghost'}" data-v="c">Consonnes ${cpt(S.cons)}</button><button class="btn small ${volet === 'v' ? '' : 'ghost'}" data-v="v">Voyelles ${cpt([...S.vows, ...S.ind])}</button></div>${volet === 'c' ? `<p class="small center"><span class="sdot a"></span> série a (« â ») <span class="sdot o" style="margin-left:14px"></span> série o (« ô »)</p>${CONS_ROWS.map(r => `<div class="abrow">${r.map(cell).join('')}</div>`).join('')}` : `<div class="abgrid">${S.vows.map(cell).join('')}</div><h3 class="hth">Voyelles indépendantes</h3><div class="abgrid">${S.ind.map(cell).join('')}</div>`}</div><div class="bas abdet" data-d><p class="small muted" style="margin:0">${S.have.length ? 'Touche une lettre pour l\'entendre.' : 'Ton panneau est encore vide : chaque leçon y révèle ses lettres.'}</p></div>`;
      $('.x', P.in).onclick = () => { stop?.(); stopSeq(); E.lettres = [...new Set([...E.lettres, ...S.have])]; sauver(); P.ferme(); ok(); }; $$('[data-v]', P.in).forEach(b => b.onclick = () => { volet = b.dataset.v; dess(); });
      $$('[data-l]', P.in).forEach(b => b.onclick = () => {
        const l = b.dataset.l, d = $('[data-d]', P.in); $$('.ab', P.in).forEach(x => x.classList.toggle('sel', x === b)); stop?.();
        if (!S.got(l)) { d.innerHTML = `<p class="small" style="margin:0">À découvrir dans : <b>${esc(nomLecon(S.at[l]))}</b></p>`; return; }
        const L = lettre(l); if (L.say.length > 1) stop = speakSeq(L.say); else speak(L.say[0]);
        const tete = t => `<div class="abt"><span class="km ${L.ser ? 'ser-' + L.ser : ''}">${esc(L.k)}</span><span>${t}</span></div>`;
        if (L.kind === 'c') { const w = L.ci.word; d.innerHTML = tete(`<b>Série ${L.ser}</b>, se lit « ${esc(L.tr)} »${rares().includes(l) ? '<br><small class="muted">Lettre rare</small>' : ''}`) + (w ? mot(w[0], w[3], w[1], w[2], L.ci.initial ? 'Comme dans' : 'Dans') : ''); }
        else if (L.kind === 'v') { const x = L.v; d.innerHTML = tete(x[0] === x[1] ? `se lit « ${esc(x[0])} » dans les deux séries` : `« ${esc(x[0])} » en série a (${esc(x[2])}, ${esc(sylRead(x[2]))})<br>« ${esc(x[1])} » en série o (${esc(x[3])}, ${esc(sylRead(x[3]))})`) + (x[4] ? mot(x[4], x[7], x[5], x[6], 'Comme dans') : ''); }
        else { const x = L.ind; d.innerHTML = tete(muettes().includes(l) ? 'Elle ne se lit pas seule : on l\'entend dans son mot.' : 'Elle s\'écrit seule, sans consonne.') + mot(x[0], x[3], x[1], x[2], 'Comme dans'); }
        $$('[data-s]', d).forEach(q => q.onclick = () => speak(q.dataset.s));
      });
    };
    dess();
  });
}
