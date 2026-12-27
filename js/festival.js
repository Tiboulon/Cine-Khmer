// Le Festival : l'examen de fin d'acte. Même DELK A1 que dans Azeroth Khmer : quatre épreuves sur 25, trois écoutes, une tentative par jour.
import { $, $$, esc, sfx, speak, shuffle, sleep, prefetchAudio } from './core.js';
import { E, sauver, riel, jour, prononce } from './etat.js';
import { kmHTML } from './ex.js';
import { ic } from './icons.js';
import { setScene } from './audio.js';
import { plein, bulle, confettis, compte } from './outils.js';
import { questions, preparer } from './tournage.js';
import { acteur } from './portraits.js';
import { vue } from './relief.js';
// Deux festivals, un par acte : même règlement, un autre sujet, d'autres prix
const FEST = {
  1: { cle: 'exam', data: 'delk-a1', nom: 'DELK A1', sur: 'DELK A1 · la fin de l\'acte 1', titre: 'Le Festival', img: 'fest_1', delf: 'DELF A1', objet: 'trophee', debut: 'Onze films, une troupe, et trois bobines réparées. Avant de les projeter, le jury du Festival veut t\'entendre. En khmer.', encore: 'Tu as déjà monté les marches. Le jury t\'attend si tu veux un plus beau prix.' },
  2: { cle: 'exam2', data: 'delk-a2', nom: 'DELK A2', sur: 'DELK A2 · la fin de l\'acte 2', titre: 'Le retour du jury', img: 'f32_6', delf: 'DELF A2', objet: 'cerfvolant', debut: 'Le scénario est complet. Pour tourner Le Cerf-volant, il faut l\'accord du jury, et le jury est revenu avec des questions plus longues. Lok Ta tient ton manteau.', encore: 'Le Cerf-volant a déjà volé. Le jury t\'attend si tu veux un plus beau prix.' }
};
const X = {}, donnees = async n => X[n] ||= await (await fetch(`data/${FEST[n].data}.json`)).json();
export const essai = (n = 1) => E[FEST[n].cle] ||= { best: null, notes: null, date: '', n: 0, admis: false, prix: [] };
const pts = x => String(Math.round(x * 2) / 2).replace('.', ',');
// La part des points d'une question : une fiche compte case par case, une dictée presque juste rapporte une partie
const lev = (a, b) => { const m = [...a], n = [...b]; let p = Array.from({ length: n.length + 1 }, (_, j) => j); for (let i = 1; i <= m.length; i++) { const q = [i]; for (let j = 1; j <= n.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (m[i - 1] === n[j - 1] ? 0 : 1)); p = q; } return p[n.length]; };
const net = s => s.replace(/[\s\u200b.,!?។៖«»]/g, '');
const part = (it, ok, info) => ok ? 1 : it.t === 'f' ? info.score || 0 : it.t === 'd' && info.typed ? (e => e <= 2 ? 2 / 3 : e <= 5 ? 1 / 3 : 0)(lev(net(info.typed), net(it.say))) : 0;
// Des annonces rangées par lettres khmères : en VF et en VOST, elles deviennent A, B, C, D
const LETTRES = { 'ក': 'A', 'ខ': 'B', 'គ': 'C', 'ឃ': 'D' }, lat = t => LETTRES[t] || t, latQ = q => q && { ...q, opts: q.opts?.map(lat), a: lat(q.a), km: q.km && { ...q.km, opts: q.km.opts?.map(lat), a: lat(q.km.a) } }, latDoc = d => ({ ...d, lines: d.lines?.map(l => l.replace(/^([កខគឃ])(?=\. )/, (_, c) => LETTRES[c])) });
function sujet(D, x, S, n) {
  const u = { id: 'a' + n, lexicon: Object.values(D.unites).flatMap(v => v.lexicon), quests: Object.values(D.unites).flatMap(v => v.quests) }, sc = { m: 'sela', f: 'bopha' };
  const co = S.co.flatMap(d => d.multi ? d.multi.map((m, i) => ({ t: 'l', say: m.say, v: d.v, q: m.q, opts: m.opts, a: m.a, km: m.km, pts: m.pts, noAuto: true, noEcho: true, maxPlays: 3, docTitle: `${d.title} · ${i + 1}/${d.multi.length}` })) : (L => d.qs.map(q => ({ t: 'cv', title: d.title, lines: L, say: d.say, v: d.v, q: q.q, opts: q.opts, a: q.a, km: q.km, pts: q.pts, noEcho: true, maxPlays: 3 })))(d.lines || [{ who: '', km: d.say, v: d.v }]));
  const ce = S.ce.map(d => prononce() ? { doc: latDoc(d.doc), qs: d.qs.map(latQ) } : d).flatMap((d, n) => d.qs.map((q, i) => ({ t: 'r', doc: d.doc, q: q.q, opts: q.opts, a: q.a, km: q.km, pts: q.pts, docTitle: `Document ${n + 1} · question ${i + 1}/${d.qs.length}` })));
  const pool = shuffle(x.sl.map(y => ({ ...y }))), sl = shuffle(Object.entries(x.slPick).flatMap(([t, n]) => pool.filter(y => y.t === t).slice(0, n))).map(y => ({ ...y, pts: x.slPts }));
  return Object.fromEntries(Object.entries({ co, ce, pe: S.pe, sl }).map(([k, L]) => [k, L.map(it => ({ ...preparer(it, u, sc), pts: it.pts }))]));
}
export async function festival(D, { va, retour }, acte = 1) {
  const x = await donnees(acte), T = FEST[acte], R = essai(acte), P = plein(), dispo = R.date !== jour() || window.__festival; setScene('film');
  P.in.innerHTML = `<div class="ouv">${vue(T.img)}<button class="x" style="position:absolute;z-index:3;left:12px;top:calc(10px + var(--haut))" aria-label="Retour">✕</button></div><div class="ouvt"><p class="sur">${T.sur}</p><h2>${T.titre}</h2>
    ${R.admis ? `<p style="font-size:1.12rem;margin-top:10px">${T.encore}</p>` : `<p style="font-size:1.12rem;margin-top:10px">${T.debut}</p>`}
    ${R.best != null ? `<div class="but">${ic('etoile', 26)}Meilleure note : ${pts(R.best)} / 100${R.admis ? ' · admis' : ''}</div>` : ''}
    <div class="epr">${x.epreuves.map((e, k) => `<div><img src="img/${e.img}.webp" alt=""><b>${esc(e.nom)}</b><em>${R.notes ? pts(R.notes[k]) : '–'} / 25</em></div>`).join('')}</div>
    <details class="vd"><summary><b>Les règles</b></summary><p>Quatre épreuves de 25 points, comme au ${T.delf}. Il faut 50 points sur 100, et au moins 5 dans chaque épreuve.</p><p>Une tentative par jour, et ta meilleure note est gardée. Quitter en route compte comme la tentative du jour.</p><p>En VF et en VOST, aucun clavier khmer n'est demandé. C'est l'examen du jeu, pas un diplôme officiel.</p></details>
    <h3 style="font-size:1.42rem;margin:14px 0 8px">Les prix</h3><div class="prix">${x.prix.map(p => `<div class="${R.prix.includes(p.id) ? 'eu' : ''}">${ic(R.prix.includes(p.id) ? 'etoile' : 'etoile0', 34)}<span><b>${esc(p.nom)}</b><small>${p.min} points · ${esc(p.mention)}</small></span><em>+${riel(p.riels)}</em></div>`).join('')}</div>
    <button class="btn rouge block" data-go ${dispo ? '' : 'disabled'} style="margin-top:16px">${dispo ? 'Monter les marches' : 'Reviens demain'}</button></div>`;
  $('.x', P.in).onclick = () => { P.ferme(); va(); }; $('[data-go]', P.in).onclick = () => { sfx('cheer'); P.ferme(); passe(D, x, { va, retour }, acte); };
}
async function passe(D, x, ctx, acte) {
  const R = essai(acte), S = sujet(D, x, x.sujets[R.n % 2 ? 'B' : 'A'], acte), notes = []; R.date = jour(); R.n++; sauver();
  for (const [k, e] of x.epreuves.entries()) {
    const L = S[e.id], P = plein(`<div class="ouv">${vue(e.img)}</div><div class="ouvt"><p class="sur">Épreuve ${k + 1} sur 4 · ${esc(e.lieu)}</p><h2>${esc(e.nom)}</h2><p style="font-size:1.12rem;margin-top:10px">${esc(e.txt)}</p><div class="but">${ic('clap', 26)}25 points · ${L.length} questions</div><button class="btn block">${k ? 'Continuer' : 'Commencer'}</button></div>${acteur(e.jury, 'parle', 'jury')}`);
    setScene('film'); prefetchAudio(L.map(i => i.say).filter(Boolean)); await new Promise(r => $('.btn', P.in).onclick = r); P.ferme();
    const n = await new Promise(ok => { let t = 0; questions({ items: L, examen: true, quitter: 'La tentative du jour sera perdue. Ta meilleure note, elle, reste.', annule: () => ok(null), surPoints: (it, bon, info) => t += it.pts * part(it, bon, info), fin: () => ok(Math.min(25, t)) }); });
    if (n == null) return ctx.va(); notes.push(Math.round(n * 2) / 2);
  }
  palmares(x, notes, ctx, acte);
}
async function palmares(x, notes, ctx, acte) {
  const R = essai(acte), T = notes.reduce((a, b) => a + b, 0), admis = T >= 50 && notes.every(n => n >= 5), premier = admis && !R.admis, gagnes = admis ? x.prix.filter(p => T >= p.min && !R.prix.includes(p.id)) : [], ri = gagnes.reduce((s, p) => s + p.riels, 0);
  if (R.best == null || T > R.best) { R.best = T; R.notes = notes; } if (admis) R.admis = true; gagnes.forEach(p => R.prix.push(p.id)); E.riels += ri; if (premier) E.salle.obj.push({ k: FEST[acte].objet, x: null }); sauver();
  const top = admis && x.prix.filter(p => T >= p.min).at(-1), P = plein(`<div class="ouvt" style="margin:auto 0;padding-top:30px"><p class="sur center">Le jury a délibéré</p><h2 class="center" data-m style="min-height:1.1em">…</h2><div class="notes">${x.epreuves.map((e, k) => `<div><span>${esc(e.nom)}</span><div class="tube"><i data-b="${k}" style="width:0"></i></div><b data-n="${k}">0</b></div>`).join('')}</div><p class="total"><span data-t>0</span><small> / 100</small></p><div data-f></div></div>`); setScene('film');
  for (let k = 0; k < 4; k++) { await sleep(350); $(`[data-b="${k}"]`, P.in).style.width = notes[k] * 4 + '%'; sfx('coin'); await compte($(`[data-n="${k}"]`, P.in), 0, notes[k], pts, 600); } await compte($('[data-t]', P.in), 0, T, pts, 900);
  $('[data-m]', P.in).textContent = admis ? top.nom : 'Pas cette fois'; sfx(admis ? 'epic' : 'ko'); if (admis) confettis(140);
  $('[data-f]', P.in).innerHTML = `<p class="center">${admis ? `Mention ${esc(top.mention)}. ${ri ? `Tu gagnes ${riel(ri)}.` : ''}` : T >= 50 ? 'Le total y est, mais une épreuve est sous 5 points. Le jury veut t\'entendre partout.' : `Il faut 50 points. Il t'en manque ${pts(50 - T)}. Revois tes scènes, et reviens demain.`}</p><button class="btn block">${premier ? 'Entrer dans la salle' : 'Continuer'}</button>`;
  await new Promise(r => $('.btn', P.in).onclick = r); P.ferme(); if (premier) { E.vu['acte' + acte + 'fin'] = 1; sauver(); await final(acte); } ctx.retour();
}
// La fin de l'acte : trois écrans, une projection
const FIN = {
  1: { salle: 'Le Festival', bas: 'Fin de l\'acte 1', bouton: 'Rentrer au cinéma', L: [['festfilm', 'La Robe rouge, 1966', 'La lumière s\'éteint. Trois bobines bout à bout, réparées image par image. Une jeune femme danse sous la pluie. Un cascadeur tombe du balcon, et se relève.'], ['fest_2', 'Une fois, il y a longtemps', 'Dans la salle, la vieille dame bouge les lèvres. Elle connaît chaque mot. Lok Ta se lève. « C\'est toi. Sophea. » L\'homme en noir ne dit rien : il regarde le film de son père. Elle, elle rit : « J\'avais prévenu. Une fois. »'], ['fest_3', 'Le Romdoul d\'or', 'Le prix est pour elle. Elle le regarde, puis te le met dans les mains. « Moi, j\'ai dansé. Toi, tu m\'as retrouvée. Et tu m\'as parlé dans ma langue. »']] },
  2: { salle: 'Sur le toit', bas: 'Fin de l\'acte 2', bouton: 'Redescendre au cinéma', L: [['fest2_1', 'Plein tarif', 'Neuf nuits de tournage, douze pages, zéro parking. Ce soir, l\'écran est sur le toit. À l\'entrée, un monsieur en costume blanc déchire les billets. Vorn a lu le scénario. Depuis, il a une poussière dans l\'œil.'], ['fest2_2', 'Le Cerf-volant', 'Sophea et Lok Ta ont voulu jouer leurs propres rôles. « Soixante ans trop tard », dit-il. « Juste à temps », dit-elle. Au premier rang, ils se regardent courir dans l\'herbe, et ils se tiennent par la manche.'], ['fest2_3', 'Un seul mot', 'Le dernier mot du scénario, toute la terrasse le dit avec eux. La liberté. Le cerf-volant monte au-dessus de Phnom Penh, et cette fois, personne ne tient le fil.', 'សេរីភាព']] }
};
export async function final(acte = 1) {
  const F = FIN[acte] || FIN[1];
  for (const [i, [im, t, r, km]] of F.L.entries()) { const P = plein(`<div class="ouv">${vue(im)}</div><div class="ouvt"><p class="sur">${i < 2 ? F.salle : F.bas}</p><h2>${t}</h2>${km ? `<div class="trouvee"><b class="t">Le dernier mot</b>${kmHTML(km, { translit: prononce() })}</div>` : ''}<p style="font-size:1.12rem;margin-top:10px">${r}</p><button class="btn block">${i < 2 ? 'Continuer' : F.bouton}</button></div>`); setScene('film'); sfx(['reelc', 'cheer', 'epic'][i]); if (i === 2) confettis(140); if (km) setTimeout(() => speak(km), 700); await new Promise(ok => $('.btn', P.in).onclick = ok); P.ferme(); }
}
