// La répétition : avant chaque scène, ses mots, puis sa règle, comme les pages de lexique et les fiches de grammaire d'Azeroth Khmer.
// Et les deux bibliothèques, Lexique et Grammaire, par film ou pour tous les films.
import { $, $$, esc, sfx, speak, voiceEnd, isKm, stopSeq, hasAudio } from './core.js';
import { kmHTML, gramCardHTML, kmProse, wireSay } from './ex.js';
import { setScene, study } from './audio.js';
import { E, sauver, prononce } from './etat.js';
import { ic } from './icons.js';
import { plein } from './outils.js';

const textes = x => typeof x === 'string' ? [x] : Array.isArray(x) ? [...(x.length > 1 && x.every(w => typeof w === 'string') ? [x.join('')] : []), ...x.flatMap(textes)] : x && typeof x === 'object' ? Object.values(x).flatMap(textes) : [];
// Chaque mot du lexique va à la première scène qui l'emploie ; un mot qu'aucune question ne cite suit le mot d'avant
const cache = new Map();
export function motsDe(u, q) {
  if (!cache.has(u.id)) {
    const T = ['items', 'exam'].map(k => u.quests.map(x => textes(x[k]).filter(isKm).map(t => t.replace(/\s/g, '')))), M = u.quests.map(() => []); let d = 0;
    u.lexicon.forEach(l => { const k = l[0].replace(/\s/g, ''); for (const part of T) { const i = part.findIndex(L => L.some(t => t.includes(k))); if (i >= 0) { d = i; break; } } M[d].push(l); });
    cache.set(u.id, M);
  }
  return cache.get(u.id)[u.quests.findIndex(x => x.id === q)];
}
const chiffres = u => Object.fromEntries(u.quests.flatMap(q => q.items).filter(x => x.t === 'p').flatMap(x => x.pairs).filter(p => /^[០-៩]+$/.test(p[0])).map(p => [p[1], p[0]]));
const arabe = s => [...s].map(d => d.charCodeAt(0) - 0x17E0).join('');
const ligne = ([km, fr], C = {}) => `<button class="lx" data-mot="${esc(km)}"><span class="hp" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M3 9.500v5h4l5.500 4.500V5L7 9.500z" fill="currentColor"/><path d="M16 9a4.500 4.500 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2"/></svg></span><span class="grow">${kmHTML(km, { translit: true })}</span><span class="fr">${C[km] ? `<i class="chif">${arabe(C[km])}<span class="km">${C[km]}</span></i>` : ''}${prononce() ? kmProse(fr, true, true) : esc(fr)}</span></button>`;
// La liste de mots, avec les mêmes réglages que dans Azeroth Khmer : cacher la prononciation ou le français pour s'entraîner, toucher un mot pour vérifier
function lexique(el, mots, C) {
  const o = E.opts; let tr = o.lexTr ?? prononce(), fr = o.lexFr ?? true, jeton = 0;
  el.innerHTML = `<div class="lexo"><button class="btn small" data-tout>Tout écouter</button><button class="bascule" data-tr>Prononciation</button><button class="bascule" data-fr>Français</button></div><p class="small muted" data-aide></p><div class="lexl">${mots.map(m => ligne(m, C)).join('')}</div>`;
  const L = $('.lexl', el), sync = () => { L.classList.toggle('sans-tr', !tr); L.classList.toggle('sans-fr', !fr); $('[data-tr]', el).setAttribute('aria-pressed', tr); $('[data-fr]', el).setAttribute('aria-pressed', fr); $('[data-aide]', el).textContent = tr && fr ? 'Touche un mot pour l\'entendre, puis répète-le à voix haute.' : 'Devine, puis touche un mot pour vérifier.'; };
  $('[data-tr]', el).onclick = () => { tr = !tr; o.lexTr = tr; sauver(); $$('.vu', L).forEach(x => x.classList.remove('vu')); sync(); }; $('[data-fr]', el).onclick = () => { fr = !fr; o.lexFr = fr; sauver(); $$('.vu', L).forEach(x => x.classList.remove('vu')); sync(); };
  $$('.lx', L).forEach(b => b.onclick = () => { arrete(); b.classList.toggle('vu'); speak(b.dataset.mot); });
  const bt = $('[data-tout]', el), arrete = () => { jeton++; bt.textContent = 'Tout écouter'; $$('.dit', L).forEach(x => x.classList.remove('dit')); };
  bt.onclick = async () => { if (bt.textContent !== 'Tout écouter') { arrete(); stopSeq(); return; } const j = ++jeton; bt.textContent = 'Arrêter'; for (const b of $$('.lx', L)) { if (j !== jeton || !b.isConnected) return; $$('.dit', L).forEach(x => x.classList.remove('dit')); b.classList.add('dit'); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (hasAudio(b.dataset.mot)) speak(b.dataset.mot); await voiceEnd(900); await new Promise(r => setTimeout(r, 550)); } if (j === jeton) arrete(); };
  sync(); return arrete;
}
const theme = (D, g) => D.grammar.themes.find(t => t[0] === g.theme)?.[1];
export const fichesDe = (D, u, q) => D.grammar.points.filter(g => g.unit === u.id && (!q || g.quest === q));

// Renvoie null si le joueur renonce, sinon l'ensemble des fiches « déjà connues » (leur question de vérification est alors sautée)
export function repeter(D, f, s, u) {
  return new Promise(ok => {
    const G = fichesDe(D, u, s.q), pages = ['mots', ...G], connues = new Set(); let i = 0, stop = null; const P = plein(); setScene('study');
    const sortir = r => { stop?.(); stopSeq(); P.ferme(); ok(r); };
    const suite = () => { stop?.(); stopSeq(); if (++i < pages.length) return montre(); sfx('reelc'); sortir(connues); };
    function montre() {
      const g = pages[i], der = i === pages.length - 1; P.el.scrollTop = 0;
      P.in.innerHTML = `<div class="regie"><button class="x" aria-label="Quitter">✕</button><b class="grow">La répétition</b><span class="etap">${pages.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span></div><div class="corps" style="padding-bottom:20px">${g === 'mots' ? '<h2 class="hp2">Les mots de la scène</h2><div data-lex></div>' : `<h2 class="hp2">La règle de la scène</h2>${gramCardHTML(g, { translit: prononce() }, theme(D, g))}`}</div>
        <div class="bas">${g === 'mots' ? '' : '<button class="btn ghost" data-sais>Je connais déjà</button>'}<button class="btn ${der ? 'rouge' : ''}" data-ok>${der ? 'Moteur !' : g === 'mots' ? 'La règle' : 'J\'ai compris'}</button></div>`;
      $('.x', P.in).onclick = () => sortir(null); $('[data-ok]', P.in).onclick = () => { sfx('tap'); suite(); };
      if (g === 'mots') stop = lexique($('[data-lex]', P.in), motsDe(u, s.q), chiffres(u)); else { E.gram[g.id] = 1; sauver(); wireSay(P.in); $('[data-sais]', P.in).onclick = () => { connues.add(g.id); suite(); }; }
    }
    montre();
  });
}
/* ---------- Les bibliothèques ---------- */
function page(titre, sous) { const P = plein(`<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.7rem">${titre}</h2></div><div class="corps" style="padding-bottom:30px"><p class="muted small">${sous}</p><div data-c></div></div>`); setScene('study'); let stop = null; $('.x', P.in).onclick = () => { stop?.(); stopSeq(); P.ferme(); if (!document.querySelector('.tour')) setScene('menu'); }; return { P, c: $('[data-c]', P.in), garde: f => { stop = f; } }; }
export function ouvreLexique(D, films) {
  const U = films.map(f => D.unites[f.u]), n = U.reduce((s, u) => s + u.lexicon.length, 0), { c, garde } = page('Lexique', films.length > 1 ? `${n} mots, dans ${films.length} films.` : `${n} mots, scène par scène.`), C = Object.assign({}, ...U.map(chiffres));
  if (films.length === 1) return garde(lexique(c, U[0].quests.flatMap(q => motsDe(U[0], q.id)), C));
  c.innerHTML = '<input class="inp cherche" type="search" placeholder="Chercher en français" aria-label="Chercher un mot"><div data-l></div>'; const l = $('[data-l]', c), simple = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); let a = null;
  const dess = q => { a?.(); a = lexique(l, U.flatMap(u => u.lexicon).filter(([, fr]) => simple(fr).includes(simple(q))), C); garde(() => a?.()); }; $('.inp', c).oninput = e => dess(e.target.value.trim()); dess('');
}
export function ouvreGrammaire(D, films, seul = null) {
  const L = films.flatMap(f => fichesDe(D, D.unites[f.u]).map(g => [f, g])), { P, c } = page('Grammaire', `${L.filter(([, g]) => E.gram[g.id]).length} fiches découvertes sur ${L.length}.`), ou = (f, g) => { const s = f.scenes.find(x => x.q === g.quest); return `${f.code} · « ${s?.t || ''} »`; };
  const liste = () => { c.innerHTML = D.grammar.themes.map(([id, nom]) => { const T = L.filter(([, g]) => g.theme === id); return T.length ? `<h3 class="hth">${esc(nom)}</h3>${T.map(([f, g]) => E.gram[g.id] ? `<button class="regl" data-g="${g.id}">${ic('affiche', 40)}<span>${kmProse(g.title, true, prononce())}<small>${esc(ou(f, g))}</small></span></button>` : `<div class="regl off"><span>Fiche à découvrir<small>${esc(ou(f, g))}</small></span></div>`).join('')}` : ''; }).join(''); $$('[data-g]', c).forEach(b => b.onclick = () => { sfx('tap'); fiche(b.dataset.g); }); };
  const fiche = id => { const [f, g] = L.find(x => x[1].id === id); c.innerHTML = `<button class="btn ghost small" data-r style="margin-bottom:12px">Toutes les fiches</button>${gramCardHTML(g, { translit: prononce() }, theme(D, g))}<p class="small muted center" style="margin-top:12px">Vue dans ${esc(ou(f, g))}</p>`; wireSay(c); $('[data-r]', c).onclick = liste; P.el.scrollTop = 0; };
  seul ? fiche(seul) : liste();
}
