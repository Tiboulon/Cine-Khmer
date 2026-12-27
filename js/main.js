// Ciné Khmer : démarrage et écrans
import { $, $$, esc, sfx, speak, toast, modal, sleep, shuffle, isKm, loadAudioManifest, setTranslit, setRepeat, encodeHearth, decodeHearth, hasAudio, translit, prefetchAudio } from './core.js';
import { gramCardHTML, wireSay, kmHTML } from './ex.js';
import { audioSettings, setScene } from './audio.js';
import { ic } from './icons.js';
import { VERSION } from './config.js';
import { E, charger, sauver, remplacer, recommencer, etage, prestige, PALIERS, riel, etoiles } from './etat.js';
import { Plateau, PLANS } from './plateau.js';
import { et, grosses, confettis, plein } from './outils.js';
import { questions, itemsDe, preparer } from './tournage.js';
import { Salle, pageSalle, salleJSON } from './salle.js';
import { projeter } from './projection.js';

const D = { films: [], unites: {} }, json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const app = $('#app'); let onglet = 'cine';
const F = () => D.films.find(f => f.titre);                       // le film à l'affiche (un seul dans cette version)
const U = f => D.unites[f.u], cle = (f, s) => `${f.u}.${s.q}`, note = (f, s) => E.scenes[cle(f, s)]?.e || 0;
const faites = f => f.scenes.filter(s => note(f, s)).length, prete = f => faites(f) === f.scenes.length;
const prochaine = f => f.scenes.findIndex(s => !note(f, s));
const FACADES = ['', 'Le drap blanc', 'La salle de quartier', 'Le ciné du boulevard', 'Le Palace', 'Le Festival'];
const hudHTML = () => `<div class="hud"><span class="puce">${ic('riel', 28)}<span data-ri>${riel(E.riels)}</span></span><span class="puce">${ic('bobine', 28)}<span data-pe>${E.pel} m</span></span><span class="puce fin">${ic('etoile', 28)}${etoiles()}</span></div>`;
const hud = () => { const a = $('[data-ri]'), b = $('[data-pe]'); if (a) a.textContent = riel(E.riels); if (b) b.textContent = E.pel + ' m'; };
const avance = () => { const n = etage(), a = PALIERS[n], b = PALIERS[n + 1]; return b ? Math.round((prestige() - a) / (b - a) * 100) : 100; };
const nav = () => `<nav class="nav">${[['cine', 'ticket', 'Cinéma'], ['films', 'clap', 'Films'], ['salle', 'siege', 'Salle'], ['opt', 'travaux', 'Options']].map(([k, i, t]) => `<button data-nav="${k}" ${k === onglet ? 'aria-current="page"' : ''}>${ic(i, 36)}${t}</button>`).join('')}</nav>`;
function va(k) { onglet = k; setScene('menu'); app.className = k === 'cine' ? '' : 'fixe'; app.innerHTML = `${hudHTML()}<main></main>${nav()}`; $$('[data-nav]', app).forEach(b => b.onclick = () => { sfx('tap'); va(b.dataset.nav); }); scrollTo(0, 0); ({ cine: accueil, films: films, salle: salle, opt: options })[k]($('main', app)); }
const salle = el => { el.className = 'page'; pageSalle(el, { hud, avance, grandit }); };

/* ---------- Cinéma ---------- */
function mot(f) {
  const k = prochaine(f), n = faites(f);
  if (!n) return ['Lok Ta, le projectionniste', `Bienvenue ! Ce cinéma n'a plus de film. On en tourne un ensemble ?`];
  if (k >= 0) return ['Lok Ta', [`Belle prise. Il reste ${5 - n} scènes, et le public attend déjà dehors.`, 'Un bon film, c\'est comme une langue : une scène après l\'autre.', 'Dans ma jeunesse, on tournait la nuit. Il faisait moins chaud.'][n % 3]];
  if (E.avp[f.u] == null) return ['Lok Ta', 'Tout est tourné. J\'allume l\'enseigne : ce soir, c\'est l\'avant-première !'];
  return ['Lok Ta', 'Ton film tourne tous les soirs. Dans la boîte, il y avait une adresse… mais ça, c\'est une autre bobine.'];
}
function accueil(el) {
  const f = F(), n = etage(), k = prochaine(f), s = f.scenes[k], [qui, quoi] = mot(f), avp = k < 0 && E.avp[f.u] == null;
  el.innerHTML = `<div class="facade"><img src="img/facade${n}.webp" width="1080" height="1320" alt="${FACADES[n]}"><div class="lueur"></div></div>
   <div class="accueil"><div class="guide"><img src="img/guide.webp" width="128" height="164" alt=""><div class="bulle"><b>${qui}</b>${esc(quoi)}</div></div>
   <button class="suite"><img src="img/${f.img}${k >= 0 ? k + 1 : 6}.webp" alt=""><span class="tx"><small>${esc(f.titre)} · ${k >= 0 ? `scène ${k + 1} sur 5` : avp ? 'avant-première' : 'à l\'affiche'}</small><h3>${esc(k >= 0 ? s.t : avp ? 'Le grand soir' : 'Revoir ton film')}</h3><span class="btn block center">${k >= 0 ? 'Tourner la scène' : avp ? 'Ouvrir les portes' : 'Projeter'}</span></span></button>
   <div class="jauge">${ic('etoile', 26)}<span>${FACADES[n]}</span><div class="tube"><i style="width:${avance()}%"></i></div><b>${prestige()}${PALIERS[n + 1] ? ` / ${PALIERS[n + 1]}` : ''}</b></div><p class="small muted" style="margin:2px 0 0">Le prestige agrandit ton cinéma : tourne des scènes, décore ta salle.</p></div>`;
  $('.suite', el).onclick = () => { sfx('tap'); k >= 0 ? scene(f, k) : avp ? avantPremiere(f) : projeter(f); };
}
async function grandit() {                                         // la façade change quand le prestige passe un palier
  const n = etage(); if (n <= E.etage) return false; const a = E.etage; E.etage = n; sauver(); await sleep(500);
  const P = plein(`<div class="facade" style="aspect-ratio:1080/1320"><img data-a src="img/facade${a}.webp" alt=""><img data-b src="img/facade${n}.webp" alt="${FACADES[n]}" style="position:absolute;inset:0;opacity:0"></div><div class="center" style="padding:0 18px 20px;margin-top:-70px;position:relative"><p style="color:var(--or-vif);font-weight:700;margin:0">Ton cinéma s'agrandit</p><h2 style="font-size:2.300rem;margin-bottom:14px">${FACADES[n]}</h2><button class="btn block">Admirer</button></div>`);
  setTimeout(() => { const b = $('[data-b]', P.in); b.style.transition = 'opacity 1.6s'; b.style.opacity = 1; sfx('build'); setTimeout(() => { confettis(120); sfx('epic'); }, 1200); }, 900);
  return new Promise(ok => $('.btn', P.in).onclick = () => { P.ferme(); va('cine'); ok(true); });
}

/* ---------- Films ---------- */
function films(el) {
  const f = F(); el.className = 'page';
  el.innerHTML = `<h2>À l'affiche</h2><button class="alaffiche" data-f><span class="cadre"><img src="img/${f.affiche}.webp" width="720" height="960" alt=""></span><span><small style="color:var(--or-vif);font-weight:700">${f.code} · ${f.genre}</small><h3 style="font-size:1.7rem;margin:4px 0 8px">${esc(f.titre)}</h3><p class="small">${esc(f.pitch)}</p><span class="btn small" style="display:inline-block">Voir le film</span></span></button>
   ${E.erreurs.length ? `<button class="regl" data-bet>${ic('clap', 44)}<span>Le bêtisier<small>${E.erreurs.length} prise${E.erreurs.length > 1 ? 's' : ''} ratée${E.erreurs.length > 1 ? 's' : ''} à refaire</small></span><b style="color:var(--or-vif)">Refaire</b></button>` : ''}
   <h2 style="font-size:1.7rem;margin-top:20px">Le programme</h2><p class="small muted">Vingt-trois films, du premier « bonjour » au niveau A2. Les affiches se dévoilent une à une.</p>
   <div class="mur">${D.films.map(x => { const c = x.u.toUpperCase().replace('-0', '-'); return x.titre ? `<button class="cadre" data-f style="border:0"><img src="img/${x.affiche}.webp" alt="${esc(x.titre)}"></button>` : `<div class="vide">?<small>${c}</small></div>`; }).join('')}</div>`;
  $$('[data-f]', el).forEach(b => b.onclick = () => { sfx('tap'); film(f); }); $('[data-bet]', el)?.addEventListener('click', () => betisier());
}
function film(f) {
  const P = plein(), u = U(f);
  const dess = () => { const k = prochaine(f), fini = E.avp[f.u] != null; P.in.innerHTML = `<div class="regie"><button class="x" aria-label="Retour">✕</button><b>${f.code} · ${f.genre}</b></div><div style="padding:0 14px 20px"><div class="alaffiche" style="margin-bottom:8px"><span class="cadre"><img src="img/${f.affiche}.webp" alt=""></span><span><h2 style="font-size:2rem">${esc(f.titre)}</h2><p class="small" style="margin-top:8px">${esc(f.pitch)}</p></span></div>
    <div class="plans">${f.scenes.map((s, i) => { const n = note(f, s), o = n || i === k; return `<button class="plan ${o ? '' : 'ferme'} ${i === k ? 'la' : ''}" data-s="${i}" ${o ? '' : 'disabled'}><img class="vig" src="img/${f.img}${i + 1}.webp" alt=""><span><small class="muted">Scène ${i + 1}</small><h3>${o ? esc(s.t) : '???'}</h3>${o ? `<small>${esc(s.sert)}</small><br>` : ''}${n ? et(n) : ''}</span></button>`; }).join('')}
    <button class="plan ${prete(f) ? '' : 'ferme'} ${prete(f) && !fini ? 'la' : ''}" data-avp ${prete(f) ? '' : 'disabled'}><img class="vig" src="img/facade3.webp" alt=""><span><small class="muted">Dix questions nouvelles</small><h3>L'avant-première</h3><small>${fini ? `${E.avp[f.u]} spectateurs conquis sur 15` : 'Garde le public éveillé jusqu\'au bout.'}</small></span></button></div>
    <div class="duo"><button class="btn ghost small" data-script>Script</button><button class="btn ghost small" data-lex>Lexique</button></div>${fini ? '<button class="btn block" data-proj style="margin-top:14px">Projeter le film</button>' : ''}</div>`;
    $('.x', P.in).onclick = () => P.ferme(); $$('[data-s]', P.in).forEach(b => b.onclick = () => { P.ferme(); scene(f, +b.dataset.s); }); $('[data-avp]', P.in).onclick = () => { P.ferme(); avantPremiere(f); }; $('[data-proj]', P.in)?.addEventListener('click', () => projeter(f));
    $('[data-script]', P.in).onclick = () => liste('Script', 'Les points de grammaire du film.', D.grammar.points.filter(g => g.unit === f.u).map(g => gramCardHTML(g, { translit: E.opts.sousTitres })).join('<div style="height:12px"></div>'));
    $('[data-lex]', P.in).onclick = () => liste('Lexique', `${u.lexicon.length} mots, avec leur voix.`, u.lexicon.map(([k, fr]) => `<div class="lx"><button class="say sm" data-say="${esc(k)}" aria-label="Écouter">${'<svg width="20" height="20" viewBox="0 0 24 24"><path d="M3 9.500v5h4l5.500 4.500V5L7 9.500z" fill="currentColor"/><path d="M16 9a4.500 4.500 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>'}</button><span class="grow">${kmHTML(k, { translit: E.opts.sousTitres })}</span><span class="small muted" style="text-align:right">${esc(fr)}</span></div>`).join('')); };
  dess();
}
function liste(t, s, h) { const P = plein(`<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.7rem">${t}</h2></div><div style="padding:0 14px 30px"><p class="muted small">${s}</p>${h}</div>`); setScene('study'); wireSay(P.in); $('.x', P.in).onclick = () => { P.ferme(); setScene('menu'); }; }
function betisier() {
  const L = E.erreurs.slice(0, 10).map(id => { for (const f of D.films.filter(x => x.titre)) for (const s of f.scenes) { const q = U(f).quests.find(q => q.id === s.q), it = itemsDe(D, U(f), q, s).find(x => x.id === id); if (it) return it; } return null; }).filter(Boolean);
  if (!L.length) { E.erreurs = []; sauver(); return va('films'); }
  questions({ items: shuffle(L), quitter: 'Les prises déjà refaites resteront effacées.', annule: () => va('films'), fin: ({ rates, juste }) => { const r = new Set(rates.map(x => x.id)); E.erreurs = E.erreurs.filter(id => r.has(id) || !L.some(x => x.id === id)); E.pel += juste; sauver(); sfx('win'); toast(`${juste} prise${juste > 1 ? 's' : ''} rattrapée${juste > 1 ? 's' : ''}. +${juste} m de pellicule.`); va('films'); } });
}

/* ---------- Une scène ---------- */
function scene(f, i) {
  const s = f.scenes[i], u = U(f), q = u.quests.find(q => q.id === s.q), P = plein(`<div class="ouv"><img src="img/${f.img}${i + 1}.webp" alt=""><button class="x" style="position:absolute;z-index:3;left:12px;top:calc(10px + var(--haut))" aria-label="Retour">✕</button></div><div class="ouvt"><p style="color:var(--or-vif);font-weight:700;margin:0">${esc(f.titre)} · scène ${i + 1}</p><h2>${esc(s.t)}</h2><p style="font-size:1.12rem;margin-top:10px">${esc(s.r)}</p><div class="but">${ic('clap', 26)}${esc(s.sert)}</div><button class="btn rouge block" data-go>Moteur !</button></div>`);
  setScene('film'); prefetchAudio(q.items.flatMap(x => [x.say, x.line, isKm(x.a || '') && x.a].filter(v => typeof v === 'string')));
  $('.x', P.in).onclick = () => { P.ferme(); va(onglet); };
  $('[data-go]', P.in).onclick = () => { sfx('reelc'); P.ferme(); questions({ items: itemsDe(D, u, q, s), reprise: true, annule: () => va(onglet), fin: async r => { let ratees = 0; if (s.action === 'tuktuk') ratees = await action(); bilan(f, i, r, ratees); } }); };
}
function bilan(f, i, { juste, total, rates }, ratees) {
  const s = f.scenes[i], k = cle(f, s), p = juste / total, e = p >= .9 ? 3 : p >= .7 ? 2 : 1, neuf = !E.scenes[k], c = neuf ? 1 : .4, ri = Math.round((e * 6000 + juste * 500) * c / 500) * 500, pe = Math.round((e * 8 + juste) * c);
  E.scenes[k] = { e: Math.max(e, E.scenes[k]?.e || 0), n: (E.scenes[k]?.n || 0) + 1 }; E.riels += ri; E.pel += pe; rates.forEach(x => { if (x.id && !E.erreurs.includes(x.id)) E.erreurs.push(x.id); }); sauver();
  const P = plein(`<div class="ouv"><img src="img/${f.img}${i + 1}.webp" alt="" style="filter:saturate(1.1)"></div><div class="ouvt center" style="margin-top:-110px">${grosses(e)}<h2>${neuf ? 'Scène dans la boîte !' : 'Scène retournée !'}</h2><p class="muted">${juste} bonnes prises du premier coup sur ${total}.</p><div class="gains"><div>${ic('riel', 52)}+${riel(ri)}</div><div>${ic('bobine', 52)}+${pe} m</div><div>${ic('clap', 52)}${rates.length} au bêtisier</div></div><button class="btn block">Continuer</button></div>`);
  sfx(e === 3 ? 'epic' : 'win'); if (e > 1) confettis(e === 3 ? 90 : 45);
  $('.btn', P.in).onclick = async () => { P.ferme(); va('cine'); await grandit(); };
}
// La scène d'action : trois ordres à donner au chauffeur, joués à l'écran, justes ou faux
async function action() {
  const j = await json('data/plateau.json'), P = plein(`<div class="regie"><b class="grow">Scène d'action</b><span class="puce" data-pr></span></div><div class="scenea" data-sc></div><div class="corps" style="padding-top:14px"></div>`), pl = new Plateau($('[data-sc]', P.in), j), C = $('.corps', P.in); let ratees = 0; setScene('scene');
  for (let n = 0; n < PLANS.length; n++) {
    const p = PLANS[n]; let ok = false, prise = 1; const ferm = new Set();
    while (!ok) {
      pl.place(...p.de); $('[data-pr]', P.in).innerHTML = `${ic('clap', 28)}Plan ${n + 1}, prise ${prise}`;
      C.innerHTML = `<p class="prompt" style="margin-top:0">Le scénario dit : <b>« ${esc(p.fr)} »</b></p><div class="opts">${shuffle(p.o).map(([km, id]) => `<button class="opt" data-id="${id}" ${ferm.has(id) ? 'disabled style="opacity:.3"' : ''}>${kmHTML(km, { translit: E.opts.sousTitres })}</button>`).join('')}</div>`;
      const id = await new Promise(r => $$('.opt', C).forEach(b => b.onclick = () => r(b.dataset.id))); ok = id === p.a; const b = $(`[data-id="${id}"]`, C); $$('.opt', C).forEach(x => x.disabled = true); b.classList.add(ok ? 'ok' : 'ko'); speak(p.o.find(x => x[1] === id)[0], { voice: 'm' }); sfx('whoosh');
      const m = p.mal[id]; await pl.roule(ok ? p.va : m[0], ok ? 1700 : 2000); if (!ok && m[2]) { pl.coule(); sfx('splash'); } else sfx(ok ? 'ok' : 'horn');
      if (!ok) { ratees++; prise++; ferm.add(id); }
      C.insertAdjacentHTML('beforeend', `<div class="pied ${ok ? 'ok' : 'ko'}"><h3>${ok ? '<img class="clap" src="img/ic_clap.webp" alt="">Coupez ! Elle est bonne.' : '✕ Coupez !'}</h3>${ok ? '' : `<p>${esc(m[1])}</p>`}<button class="btn block">${ok ? n < 2 ? 'Plan suivant' : 'Voir la scène' : 'Refaire la prise'}</button></div>`);
      await new Promise(r => $('.pied .btn', C).onclick = r); pl.sec();
    }
  }
  $('[data-sc]', P.in).classList.add('bandes'); C.innerHTML = '<p class="center muted">Silence dans la salle…</p>'; $('[data-pr]', P.in).innerHTML = 'Projection'; pl.place(...PLANS[0].de); await sleep(500);
  for (const p of PLANS) { const km = p.o.find(x => x[1] === p.a)[0]; pl.titre(km, { droit: 'Tout droit !', droite: 'À droite !', marche: 'Arrête-toi en face du marché !' }[p.a]); speak(km, { voice: 'm' }); await pl.roule(p.va, 2100); await sleep(500); }
  await sleep(500); P.ferme(); return ratees;
}

/* ---------- L'avant-première ---------- */
async function avantPremiere(f) {
  const u = U(f), j = await salleJSON(), L = f.scenes.flatMap(s => shuffle(u.quests.find(q => q.id === s.q).exam.filter(x => ['c', 'l', 'dlg', 'g', 'e', 'o'].includes(x.t))).slice(0, 2).map(x => preparer(x, u, s)));
  const P0 = plein(`<div class="ouv"><img src="img/facade${etage()}.webp" alt="" style="aspect-ratio:16/13"></div><div class="ouvt"><p style="color:var(--or-vif);font-weight:700;margin:0">${esc(f.titre)}</p><h2>L'avant-première</h2><p style="font-size:1.12rem;margin-top:10px">Quinze spectateurs, dix questions nouvelles. À chaque erreur, deux d'entre eux s'endorment. Une bonne série en réveille un.</p><div class="but">${ic('ticket', 26)}Garde au moins 8 spectateurs éveillés.</div><button class="btn rouge block" data-go>Éteindre les lumières</button></div>`);
  setScene('film'); await new Promise(r => $('[data-go]', P0.in).onclick = r); P0.ferme();
  let S, serie = 0; const et_ = Array.from({ length: 15 }, (_, i) => [(i * 5 + 3) % 8, 'calme']);
  questions({ items: shuffle(L), haut: '<div class="salle" style="margin:0" data-av></div><p class="center small" style="margin:6px 0 0"><b data-n style="color:var(--or-vif)">15</b> spectateurs éveillés</p>', quitter: 'L\'avant-première sera annulée. Tu pourras la relancer quand tu veux.', annule: () => va(onglet),
    surReponse(ok, P) { const ev = shuffle(et_.map((_, i) => i).filter(i => et_[i][1] !== 'dort')), dor = shuffle(et_.map((_, i) => i).filter(i => et_[i][1] === 'dort')); if (ok) { serie++; ev.forEach((i, k) => et_[i][1] = k < 5 ? 'joie' : 'calme'); if (serie % 3 === 0 && dor.length) et_[dor[0]][1] = 'joie'; } else { serie = 0; ev.forEach(i => et_[i][1] = 'calme'); ev.slice(0, 2).forEach(i => et_[i][1] = 'dort'); } S.public(et_); $('[data-n]', P.in).textContent = et_.filter(e => e[1] !== 'dort').length; },
    fin({ juste }) {
      const n = et_.filter(e => e[1] !== 'dort').length, ok = n >= 8, neuf = E.avp[f.u] == null, g = ok ? n * 2500 * (neuf ? 2 : 1) : 0;
      if (ok) { E.avp[f.u] = Math.max(n, E.avp[f.u] || 0); E.riels += g; E.pel += neuf ? 60 : 10; sauver(); }
      const P = plein(ok ? `<div class="ouv"><img src="img/${f.img}6.webp" alt=""></div><div class="ouvt"><p style="color:var(--or-vif);font-weight:700;margin:0">${n} spectateurs conquis sur 15</p><h2>${esc(f.fin.t)}</h2><p style="font-size:1.12rem;margin-top:10px">${esc(f.fin.r)}</p><div class="gains" style="grid-template-columns:1fr 1fr"><div>${ic('riel', 52)}+${riel(g)}</div><div>${ic('bobine', 52)}+${neuf ? 60 : 10} m</div></div><button class="btn block" data-p>Projeter ton film</button></div>` : `<div class="ouvt center" style="margin:auto 0"><h2>Le public dort…</h2><p>${n} spectateurs encore éveillés, ${juste} bonnes réponses sur 10. On retourne au montage : rien n'est perdu.</p><button class="btn block" data-r>Rejouer l'avant-première</button><button class="btn ghost block" data-q style="margin-top:12px">Revoir mes scènes</button></div>`);
      sfx(ok ? 'cheer' : 'ko'); if (ok) confettis(90);
      $('[data-p]', P.in)?.addEventListener('click', async () => { P.ferme(); await projeter(f); va('cine'); await grandit(); }); $('[data-r]', P.in)?.addEventListener('click', () => { P.ferme(); avantPremiere(f); }); $('[data-q]', P.in)?.addEventListener('click', () => { P.ferme(); va('films'); film(f); });
    } });
  const box = $('[data-av]'); S = new Salle(box, j, { x: 150, y: 215, w: 900, h: 560 }); S.sieges(); S.public(et_); S.objets();
}

/* ---------- Options ---------- */
function options(el) {
  el.className = 'page'; const o = E.opts, sw = (k, t, s) => `<button class="regl" role="switch" aria-checked="${!!o[k]}" data-sw="${k}"><span>${t}<small>${s}</small></span><i class="int"></i></button>`;
  el.innerHTML = `<h2>Options</h2>${sw('sousTitres', 'Sous-titres', 'La prononciation sous le khmer. Les réponses au clavier deviennent des choix.')}${sw('musique', 'Musique', 'Dans les menus seulement, jamais pendant une scène.')}${sw('bruits', 'Bruitages', 'Clap, pièces, public.')}
   <button class="regl" data-code>${ic('ticket', 44)}<span>Code de sauvegarde<small>Pour garder ta partie ou changer de téléphone.</small></span></button><button class="regl" data-gal>${ic('affiche', 44)}<span>Visite de l'atelier<small>Les cinq cinémas, pour juger le dessin. Disparaîtra du jeu final.</small></span></button><button class="regl" data-raz>${ic('projo', 44)}<span>Recommencer<small>Efface la partie de cet appareil.</small></span></button>
   <p class="small muted" style="margin-top:18px">Ciné Khmer ${VERSION}, version d'essai. Voix : Microsoft Edge et enregistrements d'Azeroth Khmer. Images 3D originales. Polices Kantumruy Pro, Battambang et Calistoga (SIL OFL).</p>`;
  $$('[data-sw]', el).forEach(b => b.onclick = () => { const k = b.dataset.sw; o[k] = !o[k]; sauver(); sons(); sfx('tap'); options(el); });
  $('[data-gal]', el).onclick = () => { const P = plein(`<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.7rem">Les cinq cinémas</h2></div>${[1, 2, 3, 4, 5].map(n => `<figure style="margin:0 0 18px"><img src="img/facade${n}.webp" width="1080" height="1320" alt=""><figcaption style="padding:8px 16px;font:400 1.42rem Calistoga">${n}. ${FACADES[n]}</figcaption></figure>`).join('')}`); $('.x', P.in).onclick = () => P.ferme(); };
  $('[data-raz]', el).onclick = async () => { if (await modal('<h2>Tout effacer ?</h2><p>Tes scènes, tes riels et ta salle seront remis à zéro.</p>', [{ t: 'Garder', c: 'ghost' }, { t: 'Effacer', c: 'rouge' }]) === 1) { recommencer(); va('cine'); } };
  $('[data-code]', el).onclick = async () => { const c = (await encodeHearth(E)).replace(/^FOYER1/, 'CINE1'), P = plein(`<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.7rem">Code de sauvegarde</h2></div><div style="padding:0 16px"><p>Ton code :</p><textarea readonly data-c>${c}</textarea><button class="btn block" data-cp style="margin:12px 0 26px">Copier mon code</button><p>Reprendre une partie :</p><textarea data-in placeholder="Colle un code ici"></textarea><button class="btn ghost block" data-ok style="margin-top:12px">Restaurer</button></div>`);
    $('.x', P.in).onclick = () => P.ferme(); $('[data-cp]', P.in).onclick = async () => { try { await navigator.clipboard.writeText(c); toast('Code copié. Garde-le dans tes notes.'); } catch { $('[data-c]', P.in).select(); toast('Sélectionné : copie-le.'); } };
    $('[data-ok]', P.in).onclick = async () => { try { remplacer(await decodeHearth($('[data-in]', P.in).value.trim().replace(/^CINE1/, 'FOYER1'))); P.ferme(); va('cine'); toast('Ta partie est revenue.'); } catch { toast('Ce code n\'est pas une partie de Ciné Khmer, ou il est incomplet.'); } }; };
}
const sons = () => audioSettings({ mode: E.opts.musique ? 'moments' : 'off', sfx: E.opts.bruits ? .8 : 0, music: .5 });

/* ---------- Démarrage ---------- */
(async () => {
  charger();
  try {
    const [f, g, tr, rp] = await Promise.all(['data/films.json', 'data/grammar.json', 'data/translit.json', 'data/repeat.json'].map(json)); D.films = f; D.grammar = g; setTranslit(tr); setRepeat(rp);
    await Promise.all(D.films.filter(x => x.titre).map(async x => { D.unites[x.u] = await json(`data/units/${x.u}.json`); }));
  } catch (e) { app.innerHTML = `<p style="padding:30vh 24px;text-align:center">Le jeu n'a pas pu se charger. Vérifie ta connexion, puis rouvre la page.</p>`; throw e; }
  loadAudioManifest(); sons(); va('cine'); window.__cine = { E, D, va, scene, action, avantPremiere, projeter, grandit, F };
  if ('serviceWorker' in navigator && !/^(localhost|127\.)/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
