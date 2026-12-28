// Ciné Khmer : démarrage et écrans
import { $, $$, esc, sfx, speak, toast, modal, sleep, shuffle, isKm, loadAudioManifest, setTranslit, setRepeat, encodeHearth, decodeHearth, prefetchAudio } from './core.js';
import { kmHTML } from './ex.js';
import { audioSettings, setScene } from './audio.js';
import { setScript } from './ecriture.js';
import { ic } from './icons.js';
import { VERSION } from './config.js';
import { E, charger, sauver, remplacer, recommencer, etage, prestige, PALIERS, riel, etoiles, prononce } from './etat.js';
import { Plateau, PLANS } from './plateau.js';
import { et, grosses, confettis, plein, bulle, annonce, typographie, compte, clapet } from './outils.js';
import { relief, vue } from './relief.js';
import { ACTIONS as A1 } from './scenes.js';
import { ACTIONS2 } from './scenes2.js';
import { ouverture, consignes, scenario, pagesDe, trouvee, lisPage } from './acte2.js';
import { festival, final, essai } from './festival.js';
import { CORPS, corps, acteur } from './portraits.js';
import { questions, itemsDe, preparer, consignesKm, surMemoire } from './tournage.js';
import { repeter, ouvreLexique, ouvreGrammaire, fichesDe, motsDe } from './repetition.js';
import { choisir, applique, sigle, VERSIONS } from './version.js';
import { accueillir } from './accueil.js';
import { affichiste, lettresVues } from './affichiste.js';
import { amorce } from './amorce.js';
import { Salle, pageSalle, salleJSON } from './salle.js';
import { projeter } from './projection.js';
import { setMemoire, ranger, dus, cinematheque, souvenir, jouer } from './memoire.js';
import { setBetisier, betisier, prises } from './betisier.js';

const D = { films: [], unites: {} }, json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const app = $('#app'); let onglet = 'cine';
const ACTIONS = { ...A1, ...ACTIONS2 }, acteDe = f => +f.u[1], acte2 = () => essai(1).admis || !!E.opts.tout;      // l'acte 2 s'ouvre quand le premier Festival est gagné
const TOUS = () => D.films.filter(f => f.titre), FILMS = () => TOUS().filter(f => acteDe(f) === 1 || acte2()), F = () => FILMS().find(f => E.avp[f.u] == null) || FILMS().at(-1);   // le film en cours : le premier qui n'a pas eu son avant-première
const boucle = n => { const L = TOUS().filter(f => acteDe(f) === n); return L.length > 0 && L.every(f => E.avp[f.u] != null); }, fete = () => boucle(1) && !essai(1).admis ? 1 : boucle(2) && !essai(2).admis ? 2 : 0;   // le Festival qui attend
const ouvre = f => f.titre && (E.opts.tout || vus().includes(f));
const vus = () => FILMS().filter(f => faites(f) || E.avp[f.u] != null || f === F());                                   // ceux dont on montre le lexique et la grammaire
const U = f => D.unites[f.u], cle = (f, s) => `${f.u}.${s.q}`, note = (f, s) => E.scenes[cle(f, s)]?.e || 0;
const faites = f => f.scenes.filter(s => note(f, s)).length, prete = f => faites(f) === f.scenes.length;
const prochaine = f => f.scenes.findIndex(s => !note(f, s)), debut = () => !Object.keys(E.scenes).length;
const FACADES = ['', 'Le drap blanc', 'La salle de quartier', 'Le ciné du boulevard', 'Le Palace', 'Le Festival', 'Le Palace du toit'];
// Tout ne s'ouvre pas d'un coup : Films après la première scène, Salle quand le cinéma a ses murs
const ouverts = () => ['cine', ...(debut() ? [] : ['films']), ...(etage() >= 2 ? ['salle'] : []), 'opt'];
const hudHTML = () => `<div class="hud">${debut() ? '' : `<span class="puce">${ic('riel', 28)}<span data-ri>${riel(E.riels)}</span></span><span class="puce">${ic('bobine', 28)}<span data-pe>${E.pel} m</span></span>`}<button class="puce fin" data-version aria-label="Version ${sigle(E.opts.version)}. Changer">${sigle(E.opts.version)}</button></div>`;
const hud = () => { const a = $('[data-ri]'), b = $('[data-pe]'); if (a) a.textContent = riel(E.riels); if (b) b.textContent = E.pel + ' m'; };
const avance = () => { const n = etage(), a = PALIERS[n], b = PALIERS[n + 1]; return b ? Math.max(0, Math.round((prestige() - a) / (b - a) * 100)) : 100; };
const nav = () => { const L = [['cine', 'ticket', 'Cinéma'], ['films', 'clap', 'Films'], ['salle', 'siege', 'Salle'], ['opt', 'travaux', 'Options']].filter(x => ouverts().includes(x[0])); return `<nav class="nav" style="grid-template-columns:repeat(${L.length},1fr)">${L.map(([k, i, t]) => `<button data-nav="${k}" ${k === onglet ? 'aria-current="page"' : ''}>${ic(i, 36)}${t}</button>`).join('')}</nav>`; };
function va(k) { if (!ouverts().includes(k)) k = 'cine'; onglet = k; setScene('menu'); app.className = k === 'cine' ? '' : 'fixe'; app.innerHTML = `${hudHTML()}<main></main>${nav()}`; $$('[data-nav]', app).forEach(b => b.onclick = () => { sfx('tap'); va(b.dataset.nav); }); $('[data-version]', app).onclick = async () => { sfx('tap'); await choisir(); va(onglet); }; scrollTo(0, 0); ({ cine: accueil, films: films, salle: salle, opt: options })[k]($('main', app)); }
const salle = el => { el.className = 'page'; pageSalle(el, { hud, avance, grandit, acte2: acte2(), film: FILMS().filter(f => E.avp[f.u] != null).at(-1) }); };

/* ---------- Cinéma ---------- */
function mot(f) { const k = prochaine(f), n = faites(f), L = f.lokta; return !n ? L.debut : k >= 0 ? L.milieu[(n - 1) % L.milieu.length] : E.avp[f.u] == null ? L.avp : L.fin; }
function accueil(el) {
  const f = F(), n = etage(), N = f.scenes.length, k = prochaine(f), s = f.scenes[k], avp = k < 0 && E.avp[f.u] == null, fest = fete(), tout = boucle(1) && boucle(2) && !fest;
  el.innerHTML = `<div class="facade">${vue('facade' + n, FACADES[n], 'width="1080" height="1320"')}<div class="lueur"></div></div>
   <div class="accueil">${bulle(debut() ? 'Lok Ta, le projectionniste' : 'Lok Ta', esc(fest === 1 ? 'Onze films. J\'ai repassé ma chemise. Le jury du Festival t\'attend, et une certaine dame aussi.' : fest === 2 ? 'Douze pages. Le jury est en bas, il a demandé un café. Après toi, on tourne.' : tout ? 'Vingt-trois films, et le nôtre. Moi, j\'ai fini mon scénario. Toi, tu peux rejouer tes scènes : le public ne s\'en lasse pas, et moi non plus.' : mot(f)))}
   ${fest ? `<button class="suite" data-fest><img src="img/${fest === 1 ? 'fest_1' : 'f32_6'}.webp" data-z alt=""><span class="tx"><small>DELK A${fest} · la fin de l'acte ${fest}</small><h3>${fest === 1 ? 'Le Festival' : 'Le retour du jury'}</h3><span class="btn rouge block center">Monter les marches</span></span></button>` : ''}
   <button class="suite" data-suite ${fest ? 'style="margin-top:14px"' : ''}><img src="img/${f.img}${k >= 0 ? k + 1 : N + 1}.webp" data-z alt=""><span class="tx"><small>${esc(f.titre)} · ${k >= 0 ? `scène ${k + 1} sur ${N}` : avp ? 'avant-première' : 'à l\'affiche'}</small><h3>${esc(k >= 0 ? s.t : avp ? 'Le grand soir' : 'Revoir ton film')}</h3><span class="btn block center">${k >= 0 ? 'Tourner la scène' : avp ? 'Ouvrir les portes' : 'Projeter'}</span></span></button>
   ${debut() ? '' : `<div class="jauge">${ic('etoile', 26)}<span>${FACADES[n]}</span><div class="tube"><i style="width:${avance()}%"></i></div><b>${prestige()}${PALIERS[n + 1] ? ` / ${PALIERS[n + 1]}` : ''}</b></div>${n < 3 ? `<p class="small muted" style="margin:2px 0 0">Le prestige agrandit ton cinéma : tourne des scènes${n >= 2 ? ', décore ta salle' : ''}.</p>` : ''}${rappels()}`}${foule()}</div>`;
  $('[data-fest]', el)?.addEventListener('click', () => { sfx('tap'); leFestival(fest); }); brancheRappels(el);
  $('[data-suite]', el).onclick = () => { sfx('tap'); k >= 0 ? scene(f, k) : avp ? avantPremiere(f) : projeter(f); };
}
// La troupe défile sur le trottoir, sous le prestige : chaque film y amène ses acteurs
function foule() { if (debut()) return ''; const T = [...new Set(vus().filter(f => E.avp[f.u] != null || faites(f)).flatMap(f => f.scenes.flatMap(s => [s.m, s.f]).map(corps)))]; return `<div class="foule" aria-hidden="true">${shuffle(T).slice(0, 4).map((k, i) => `<span class="${i % 2 ? 'gauche' : ''}" style="--t:${17 + i * 3}s;--d:${-(i * 5.3 + 1).toFixed(1)}s;--e:${(1 - i * .07).toFixed(2)}"><img src="img/a_${k}_${i % 2 ? 'parle' : 'calme'}.webp" alt=""></span>`).join('')}</div>`; }
const leFestival = (n = 1) => festival(D, { va: () => va(onglet), retour }, n);
async function grandit() {                                         // la façade change quand le prestige passe un palier
  const n = etage(); if (n <= E.etage) return false; const a = E.etage; E.etage = n; sauver(); await sleep(500);
  const P = plein(`<div class="facade" style="aspect-ratio:1080/1320"><img data-a src="img/facade${a}.webp" alt=""><img data-b src="img/facade${n}.webp" alt="${FACADES[n]}" style="position:absolute;inset:0;opacity:0"></div><div class="center" style="padding:0 18px 20px;margin-top:-70px;position:relative"><p style="color:var(--or-vif);font-weight:700;margin:0">Ton cinéma s'agrandit</p><h2 style="font-size:2.300rem;margin-bottom:14px">${FACADES[n]}</h2><button class="btn block">Admirer</button></div>`);
  setTimeout(() => { const b = $('[data-b]', P.in); if (!b) return; b.style.transition = 'opacity 1.6s'; b.style.opacity = 1; sfx('build'); setTimeout(() => { confettis(120); sfx('epic'); }, 1200); }, 900);
  return new Promise(ok => $('.btn', P.in).onclick = () => { P.ferme(); va('cine'); ok(true); });
}
async function nouveautes() {                                      // chaque onglet est présenté le jour où il s'ouvre
  if (!debut() && !E.vu.films) { E.vu.films = 1; sauver(); await annonce({ titre: 'Tes films', img: 'img/affichiste.webp', texte: 'L\'onglet Films garde tes scènes, le lexique et la grammaire. Tu y trouveras aussi l\'affichiste : il apprend à lire et à écrire à ceux qui en ont envie.' }); va('cine'); }
  let dit = 0;
  if (essai(1).admis && !E.vu.acte2) { dit = 1; E.vu.acte2 = 1; sauver(); navigator.serviceWorker?.controller?.postMessage('acte2'); await ouverture(); va('cine'); }
  if (etage() >= 2 && !E.vu.salle) { dit = 1; E.vu.salle = 1; sauver(); await annonce({ titre: 'Ta salle', img: 'img/f0_4.webp', texte: 'Les riels servent à l\'aménager. La pellicule sert à projeter : chaque séance du soir te rapporte des riels.' }); va('cine'); }
  if (dit) return;                                                 // une présentation de plus attendra le prochain retour
  if (nAvp() >= 1 && !E.vu.bet) { E.vu.bet = 1; sauver(); await annonce({ titre: 'Le Bêtisier', img: 'img/betisier.webp', texte: 'Des singes ont volé tes prises ratées ! Ils se cachent sous le cinéma. Descends les reprendre : une bonne réponse, et l\'erreur est effacée.' }); va('cine'); }
  else if (nAvp() >= 2 && !E.vu.mem) { E.vu.mem = 1; ranger(); sauver(); await annonce({ titre: 'La Cinémathèque', img: 'img/cinematheque.webp', texte: 'Je garde ici chaque mot que tu as appris. Un mot qu\'on n\'utilise plus s\'efface, comme une vieille image. Passe les raviver : deux minutes, un jour sur deux.' }); va('cine'); }
}
const retour = async () => { va('cine'); await grandit(); await nouveautes(); };

/* ---------- Films ---------- */
const biblio = L => { const u = L.map(U), G = u.flatMap(x => fichesDe(D, x)); return `<button class="tuile" data-lex>${ic('ticket', 44)}<b>Lexique</b><small>${u.reduce((s, x) => s + x.lexicon.length, 0)} mots</small></button><button class="tuile" data-gram>${ic('affiche', 44)}<b>Grammaire</b><small>${G.filter(g => E.gram[g.id]).length} fiche${G.filter(g => E.gram[g.id]).length > 1 ? 's' : ''} sur ${G.length}</small></button>`; };
const brancheBiblio = (el, L) => { $('[data-lex]', el).onclick = () => { sfx('tap'); ouvreLexique(D, L); }; $('[data-gram]', el).onclick = () => { sfx('tap'); ouvreGrammaire(D, L); }; };
function films(el) {
  const f = F(); el.className = 'page';
  el.innerHTML = `<h2>À l'affiche</h2><button class="alaffiche" data-f="${f.u}"><span class="cadre"><img src="img/${f.affiche}.webp" width="720" height="960" alt=""></span><span><small style="color:var(--or-vif);font-weight:700">${f.code} · ${f.genre}</small><h3 style="font-size:1.7rem;margin:4px 0 8px;overflow-wrap:anywhere">${esc(f.titre)}</h3><p class="small">${esc(f.pitch)}</p><span class="btn small" style="display:inline-block">Voir le film</span></span></button>
   <div class="trio">${biblio(vus())}<button class="tuile" data-aff><span class="km">ក</span><b>Lire et écrire</b><small>Facultatif</small></button></div>
   ${acte2() ? `<button class="regl" data-scen><img src="img/j_page.webp" height="52" alt=""><span>Le scénario retrouvé<small>Le Cerf-volant : ${pagesDe(FILMS()).filter(p => p.eue).length} page${pagesDe(FILMS()).filter(p => p.eue).length > 1 ? 's' : ''} sur 12</small></span><b style="color:var(--or-vif)">Lire</b></button>` : ''}
   ${aBet() ? rappels(true) + '<div style="height:14px"></div>' : E.erreurs.length ? `<button class="regl" data-bet>${ic('clap', 44)}<span>Le bêtisier<small>${E.erreurs.length} prise${E.erreurs.length > 1 ? 's' : ''} ratée${E.erreurs.length > 1 ? 's' : ''} à refaire</small></span><b style="color:var(--or-vif)">Refaire</b></button>` : ''}
   <h2 style="font-size:1.7rem;margin-top:20px">Le programme</h2><p class="small muted">Vingt-trois films, du premier « bonjour » au niveau A2. Les affiches se dévoilent une à une.</p>
   ${[1, 2].map(n => `<h3 class="acteh">Acte ${n}<small>${n === 1 ? 'La Robe rouge' : acte2() ? 'Le Cerf-volant' : 'Après le Festival'}</small></h3><div class="mur">${D.films.filter(x => acteDe(x) === n).map(x => ouvre(x) ? `<button class="cadre" data-f="${x.u}" style="border:0"><img src="img/${x.affiche}.webp" alt="${esc(x.titre)}"></button>` : `<div class="vide">?<small>${x.u.toUpperCase().replace('-0', '-')}</small></div>`).join('')}</div>${boucle(n) || E.opts.tout ? `<button class="regl" data-fest="${n}" style="margin-top:14px">${ic('etoile', 44)}<span>${n === 1 ? 'Le Festival' : 'Le retour du jury'}<small>${essai(n).best != null ? `DELK A${n} : ${String(essai(n).best).replace('.', ',')} / 100` : `DELK A${n}, la fin de l'acte ${n}`}</small></span><b style="color:var(--or-vif)">Y aller</b></button>` : ''}`).join('')}`;
  $$('[data-fest]', el).forEach(b => b.onclick = () => { sfx('tap'); leFestival(+b.dataset.fest); }); $('[data-scen]', el)?.addEventListener('click', () => { sfx('tap'); scenario(FILMS()); }); $$('[data-f]', el).forEach(b => b.onclick = () => { sfx('tap'); film(D.films.find(x => x.u === b.dataset.f)); }); brancheRappels(el); brancheBiblio(el, vus()); $('[data-aff]', el).onclick = () => { sfx('tap'); affichiste(); };
}
function film(f) {
  const P = plein(), N = f.scenes.length, k = prochaine(f), fini = E.avp[f.u] != null;
  P.in.innerHTML = `<div class="regie"><button class="x" aria-label="Retour">✕</button><b>${f.code} · ${f.genre}</b></div><div style="padding:0 14px 20px"><div class="alaffiche" style="margin-bottom:12px"><span class="cadre"><img src="img/${f.affiche}.webp" alt=""></span><span><h2 style="font-size:2rem">${esc(f.titre)}</h2><p class="small" style="margin-top:8px">${esc(f.pitch)}</p></span></div>
    <div class="duo">${biblio([f])}</div>
    <div class="plans">${f.scenes.map((s, i) => { const n = note(f, s), o = n || i === k; return `<button class="plan ${o ? '' : 'ferme'} ${i === k ? 'la' : ''}" data-s="${i}" ${o ? '' : 'disabled'}><img class="vig" src="img/${f.img}${i + 1}.webp" alt=""><span><small class="muted">Scène ${i + 1}</small><h3>${o ? esc(s.t) : '???'}</h3>${o ? `<small>${esc(s.sert)}</small><br>` : ''}${n ? et(n) : ''}</span></button>`; }).join('')}
    <button class="plan ${prete(f) ? '' : 'ferme'} ${prete(f) && !fini ? 'la' : ''}" data-avp ${prete(f) ? '' : 'disabled'}><img class="vig" src="img/facade3.webp" alt=""><span><small class="muted">Dix questions nouvelles</small><h3>L'avant-première</h3><small>${fini ? `${E.avp[f.u]} spectateurs conquis sur 15` : 'Garde le public éveillé jusqu\'au bout.'}</small></span></button></div>${fini ? '<button class="btn block" data-proj style="margin-top:14px">Projeter le film</button>' : ''}</div>`;
  $('.x', P.in).onclick = () => P.ferme(); $$('[data-s]', P.in).forEach(b => b.onclick = () => { P.ferme(); scene(f, +b.dataset.s); }); $('[data-avp]', P.in).onclick = () => { P.ferme(); avantPremiere(f); }; $('[data-proj]', P.in)?.addEventListener('click', () => projeter(f)); brancheBiblio(P.in, [f]);
}
// Les prises à refaire, sans le jeu : la simple liste
function refaire() {
  const L = prises().rat.slice(0, 10); if (!L.length) return va('films');
  questions({ items: shuffle(L), quitter: 'Les prises déjà refaites resteront effacées.', annule: () => va('films'), fin: ({ rates, juste }) => { const r = new Set(rates.map(x => x.id)); E.erreurs = E.erreurs.filter(id => r.has(id) || !L.some(x => x.id === id)); E.pel += juste; sauver(); sfx('win'); toast(`${juste} prise${juste > 1 ? 's' : ''} rattrapée${juste > 1 ? 's' : ''}. +${juste} m de pellicule.`); va('films'); } });
}
// Les deux rendez-vous de révision : le Bêtisier après le premier film, la Cinémathèque après le deuxième
const nAvp = () => Object.keys(E.avp).length, aBet = () => E.opts.tout || nAvp() >= 1 && E.vu.bet, aMem = () => E.opts.tout || nAvp() >= 2 && E.vu.mem;
const revient = async () => { va(onglet); await grandit(); await nouveautes(); };   // on ressort là où on était entré
const cinemaTheque = () => cinematheque({ retour: revient, refait: cinemaTheque });
const brancheRappels = el => { $('[data-bet]', el)?.addEventListener('click', () => { sfx('tap'); aBet() ? betisier() : refaire(); }); $('[data-mem]', el)?.addEventListener('click', () => { sfx('tap'); cinemaTheque(); }); };
const s_ = n => n > 1 ? 's' : '', rappel = (k, img, t, s) => `<button class="rappel" data-${k}><img src="img/${img}.webp" alt=""><span><b>${t}</b><small>${s}</small></span></button>`;
function rappels(tous) {                                            // sur la page Cinéma, seulement s'il y a quelque chose à revoir
  const b = aBet() && (tous || E.erreurs.length), d = aMem() ? (ranger(), dus().length) : 0, m = aMem() && (tous || d); if (!b && !m) return '';
  return `<div class="rappels">${b ? rappel('bet', 'betisier', 'Le Bêtisier', E.erreurs.length ? `${E.erreurs.length} prise${s_(E.erreurs.length)} à reprendre` : 'Rien à reprendre') : ''}${m ? rappel('mem', 'cinematheque', 'La Cinémathèque', d ? `${d} mot${s_(d)} à raviver` : 'À jour') : ''}</div>`;
}

/* ---------- Une scène : la répétition (les mots, la règle), puis le tournage ---------- */
function scene(f, i) {
  const s = f.scenes[i], u = U(f), q = u.quests.find(q => q.id === s.q), deja = !!note(f, s), g = fichesDe(D, u, s.q).length, libre = deja || Object.keys(E.avp).length > 0;   // après le premier film, on peut tourner sans répéter
  const P = plein(`<div class="ouv">${vue(f.img + (i + 1))}<button class="x" style="position:absolute;z-index:3;left:12px;top:calc(10px + var(--haut))" aria-label="Retour">✕</button></div><div class="ouvt"><p style="color:var(--or-vif);font-weight:700;margin:0">${esc(f.titre)} · scène ${i + 1}</p><h2>${esc(s.t)}</h2><p style="font-size:1.12rem;margin-top:10px">${esc(s.r)}</p><div class="but">${ic('clap', 26)}${esc(s.sert)}</div>
    <ol class="deroule"><li><b>Répéter</b>${motsDe(u, s.q).length} mots${g ? `, ${g > 1 ? g + ' règles' : 'une règle'}` : ''}</li><li><b>Tourner</b>${q.items.length + g} questions</li>${s.action ? '<li><b>Jouer</b>la scène d\'action</li>' : ''}</ol>
    <button class="btn block" data-rep>${deja ? 'Répéter encore' : 'Répéter la scène'}</button>${libre ? '<button class="btn rouge block" data-go style="margin-top:14px">Tourner tout de suite</button>' : ''}</div>`);
  setScene('film'); prefetchAudio([...motsDe(u, s.q).map(x => x[0]), ...q.items.flatMap(x => [x.say, x.line, isKm(x.a || '') && x.a]).filter(v => typeof v === 'string')]);
  const joue = async a => a === 'tuktuk' ? (await action(), 3000) : a === 'amorce' ? Math.max(1500, 6000 - 750 * await amorce(f.img + (i + 1))) : ACTIONS[a]();
  const tourne = async connues => { await clapet(`Scène ${i + 1}`, `${esc(f.titre)}<br>prise ${(E.scenes[cle(f, s)]?.n || 0) + 1}`); questions({ troupe: [s.f, s.m], items: itemsDe(D, u, q, s, connues), reprise: true, annule: () => va(onglet), fin: async r => { if (s.action) { await clapet('Action !', 'la scène se joue maintenant'); r.prime = await joue(s.action); } bilan(f, i, r); } }); };
  $('.x', P.in).onclick = () => { P.ferme(); va(onglet); }; if (acteDe(f) === 2 && consignesKm() && !E.vu.kmq) { E.vu.kmq = 1; sauver(); consignes(); }
  $('[data-rep]', P.in).onclick = async () => { sfx('tap'); P.ferme(); const c = await repeter(D, f, s, u); c ? tourne(c) : va(onglet); };
  $('[data-go]', P.in)?.addEventListener('click', () => { sfx('reelc'); P.ferme(); fichesDe(D, u, s.q).forEach(g => E.gram[g.id] = 1); sauver(); tourne(); });
}
function bilan(f, i, { juste, total, rates, prime = 0 }) {
  const s = f.scenes[i], k = cle(f, s), p = juste / total, e = p >= .9 ? 3 : p >= .7 ? 2 : 1, neuf = !E.scenes[k], c = neuf ? 1 : .4, ri = Math.round((e * 6000 + juste * 500) * c / 500) * 500, pe = Math.round((e * 8 + juste) * c), une = debut(), pr = Math.round(prime * c / 500) * 500;
  E.scenes[k] = { e: Math.max(e, E.scenes[k]?.e || 0), n: (E.scenes[k]?.n || 0) + 1 }; E.riels += ri + pr; E.pel += pe; rates.forEach(x => { if (x.id && !E.erreurs.includes(x.id)) E.erreurs.push(x.id); }); sauver();
  const P = plein(`<div class="ouv">${vue(f.img + (i + 1))}</div><div class="ouvt center" style="margin-top:-110px">${grosses(e)}<h2>${neuf ? 'Scène dans la boîte !' : 'Scène retournée !'}</h2><p class="muted">${juste} bonnes prises du premier coup sur ${total}.</p><div class="gains"><div>${ic('riel', 52)}<span data-cr>+${riel(0)}</span></div><div>${ic('bobine', 52)}<span data-cp>+0 m</span></div><div>${ic('clap', 52)}${rates.length} au bêtisier</div></div>${pr ? `<p class="prime">${ic('clap', 34)}Prime de la scène d'action : <b>+${riel(pr)}</b></p>` : ''}${une ? '<p class="small muted">Garde les riels et la pellicule : ils serviront dès que ton cinéma aura ses murs. Le bêtisier range les prises à refaire.</p>' : ''}<button class="btn block">Continuer</button></div>`);
  sfx(e === 3 ? 'epic' : 'win'); if (e > 1) confettis(e === 3 ? 90 : 45); setTimeout(() => { compte($('[data-cr]', P.in), 0, ri, x => '+' + riel(x), 900); compte($('[data-cp]', P.in), 0, pe, x => `+${Math.round(x)} m`, 900); }, 700);
  P.in.insertAdjacentHTML('beforeend', `<div class="troupe">${[...new Set([s.f, s.m].map(corps))].map((q, j) => acteur(q, e > 1 ? 'joie' : 'calme', j ? 'd' : 'g')).join('')}</div>`);
  $('.btn', P.in).onclick = () => { P.ferme(); retour(); };
}
// La scène d'action : trois ordres à donner au chauffeur, joués à l'écran, justes ou faux
async function action() {
  const j = await json('data/plateau.json'), P = plein(`<div class="regie"><b class="grow">Scène d'action</b><span class="puce" data-pr></span></div><div class="scenea" data-sc></div><div class="corps" style="padding-top:14px"></div>`), pl = new Plateau($('[data-sc]', P.in), j), C = $('.corps', P.in); setScene('scene');
  for (let n = 0; n < PLANS.length; n++) {
    const p = PLANS[n]; let ok = false, prise = 1; const ferm = new Set();
    while (!ok) {
      pl.place(...p.de); $('[data-pr]', P.in).innerHTML = `${ic('clap', 28)}Plan ${n + 1}, prise ${prise}`;
      C.innerHTML = `<p class="prompt" style="margin-top:0">Le scénario dit : <b>« ${esc(p.fr)} »</b></p><div class="opts">${shuffle(p.o).map(([km, id]) => `<button class="opt" data-id="${id}" ${ferm.has(id) ? 'disabled style="opacity:.3"' : ''}>${kmHTML(km, { translit: prononce() })}</button>`).join('')}</div>`;
      const id = await new Promise(r => $$('.opt', C).forEach(b => b.onclick = () => r(b.dataset.id))); ok = id === p.a; const b = $(`[data-id="${id}"]`, C); $$('.opt', C).forEach(x => x.disabled = true); b.classList.add(ok ? 'ok' : 'ko'); speak(p.o.find(x => x[1] === id)[0], { voice: 'm' }); sfx('whoosh');
      const m = p.mal[id]; await pl.roule(ok ? p.va : m[0], ok ? 1700 : 2000); if (!ok && m[2]) { pl.coule(); sfx('splash'); } else sfx(ok ? 'ok' : 'horn');
      if (!ok) { prise++; ferm.add(id); }
      C.insertAdjacentHTML('beforeend', `<div class="pied ${ok ? 'ok' : 'ko'}"><h3>${ok ? '<img class="clap" src="img/ic_clap.webp" alt="">Coupez ! Elle est bonne.' : '✕ Coupez !'}</h3>${ok ? '' : `<p>${esc(m[1])}</p>`}<button class="btn block">${ok ? n < 2 ? 'Plan suivant' : 'Voir la scène' : 'Refaire la prise'}</button></div>`);
      await new Promise(r => $('.pied .btn', C).onclick = r); pl.sec();
    }
  }
  $('[data-sc]', P.in).classList.add('bandes'); C.innerHTML = '<p class="center muted">Silence dans la salle…</p>'; $('[data-pr]', P.in).innerHTML = 'Projection'; pl.place(...PLANS[0].de); await sleep(500);
  for (const p of PLANS) { const km = p.o.find(x => x[1] === p.a)[0]; pl.titre(km, { droit: 'Tout droit !', droite: 'À droite !', marche: 'Arrête-toi en face du marché !' }[p.a]); speak(km, { voice: 'm' }); await pl.roule(p.va, 2100); await sleep(500); }
  await sleep(500); P.ferme();
}

/* ---------- L'avant-première ---------- */
async function avantPremiere(f) {
  const u = U(f), j = await salleJSON(), n10 = Math.ceil(10 / f.scenes.length), L = shuffle(f.scenes.flatMap(s => shuffle(u.quests.find(q => q.id === s.q).exam.map((x, i) => [x, i]).filter(([x]) => ['c', 'l', 'dlg', 'g', 'e', 'o'].includes(x.t))).slice(0, n10).map(([x, i]) => ({ ...preparer(x, u, s), id: `${u.id}.${s.q}.x${i}` })))).slice(0, 10);
  const P0 = plein(`<div class="ouv haute">${vue('facade' + Math.max(2, etage()))}</div><div class="ouvt"><p style="color:var(--or-vif);font-weight:700;margin:0">${esc(f.titre)}</p><h2>L'avant-première</h2><p style="font-size:1.12rem;margin-top:10px">Quinze spectateurs, dix questions nouvelles. À chaque erreur, deux d'entre eux s'endorment. Une bonne série en réveille un.</p><div class="but">${ic('ticket', 26)}Garde au moins 8 spectateurs éveillés.</div><p class="small muted">Avant d'entrer, tu peux revoir les mots et les règles du film.</p><div class="duo" style="margin-bottom:14px">${biblio([f])}</div><button class="btn rouge block" data-go>Éteindre les lumières</button><button class="lien" data-x>Pas ce soir</button></div>`);
  setScene('film'); brancheBiblio(P0.in, [f]); const oui = await new Promise(r => { $('[data-go]', P0.in).onclick = () => r(1); $('[data-x]', P0.in).onclick = () => r(0); }); P0.ferme(); if (!oui) return va(onglet);
  let S, serie = 0; const et_ = Array.from({ length: 15 }, (_, i) => [(i * 5 + 3) % 8, 'calme']);
  await clapet('Avant-première', esc(f.titre)); questions({ items: L, troupe: [...new Set(f.scenes.flatMap(s => [s.f, s.m]))], haut: '<div class="salle" style="margin:0" data-av></div><p class="center small" style="margin:6px 0 0"><b data-n style="color:var(--or-vif)">15</b> spectateurs éveillés</p>', quitter: 'L\'avant-première sera annulée. Tu pourras la relancer quand tu veux.', annule: () => va(onglet),
    surReponse(ok, P) { const ev = shuffle(et_.map((_, i) => i).filter(i => et_[i][1] !== 'dort')), dor = shuffle(et_.map((_, i) => i).filter(i => et_[i][1] === 'dort')); if (ok) { serie++; ev.forEach((i, k) => et_[i][1] = k < 5 ? 'joie' : 'calme'); if (serie % 3 === 0 && dor.length) et_[dor[0]][1] = 'joie'; } else { serie = 0; ev.forEach(i => et_[i][1] = 'calme'); ev.slice(0, 2).forEach(i => et_[i][1] = 'dort'); } S.public(et_); $('[data-n]', P.in).textContent = et_.filter(e => e[1] !== 'dort').length; },
    fin({ juste, rates }) {
      rates.forEach(x => { if (!E.erreurs.includes(x.id)) E.erreurs.push(x.id); }); sauver(); const n = et_.filter(e => e[1] !== 'dort').length, ok = n >= 8, neuf = E.avp[f.u] == null, g = ok ? n * 2500 * (neuf ? 2 : 1) : 0;
      if (ok) { E.avp[f.u] = Math.max(n, E.avp[f.u] || 0); E.riels += g; E.pel += neuf ? 60 : 10; sauver(); }
      const page = f.page && pagesDe(TOUS()).find(p => p.f === f);
      const P = plein(ok ? `<div class="ouv">${vue(f.img + (f.scenes.length + 1))}</div><div class="ouvt"><p style="color:var(--or-vif);font-weight:700;margin:0">${n} spectateurs conquis sur 15</p><h2>${esc(f.fin.t)}</h2><p style="font-size:1.12rem;margin-top:10px">${esc(f.fin.r)}</p>${page ? trouvee(page) : ''}<div class="gains" style="grid-template-columns:1fr 1fr"><div>${ic('riel', 52)}+${riel(g)}</div><div>${ic('bobine', 52)}+${neuf ? 60 : 10} m</div></div><button class="btn block" data-p>Projeter ton film</button></div>` : `<div class="ouvt center" style="margin:auto 0"><h2>Le public dort…</h2><p>${n} spectateurs encore éveillés, ${juste} bonnes réponses sur 10. On retourne au montage : rien n'est perdu.</p><button class="btn block" data-r>Rejouer l'avant-première</button><button class="btn ghost block" data-q style="margin-top:12px">Revoir mes scènes</button></div>`);
      sfx(ok ? 'cheer' : 'ko'); if (ok) { confettis(90); if (page) setTimeout(() => lisPage(page), 1200); }
      $('[data-p]', P.in)?.addEventListener('click', async () => { P.ferme(); await projeter(f); await retour(); }); $('[data-r]', P.in)?.addEventListener('click', () => { P.ferme(); avantPremiere(f); }); $('[data-q]', P.in)?.addEventListener('click', () => { P.ferme(); va('films'); film(f); });
    } });
  const box = $('[data-av]'); S = new Salle(box, j, { x: 150, y: 215, w: 900, h: 560 }); S.sieges(); S.public(et_); S.objets();
}

/* ---------- Options ---------- */
function options(el) {
  el.className = 'page'; const o = E.opts; o.kmqAff = o.kmq !== false; const sw = (k, t, s) => `<button class="regl" role="switch" aria-checked="${!!o[k]}" data-sw="${k}"><span>${t}<small>${s}</small></span><i class="int"></i></button>`;
  el.innerHTML = `<h2>Options</h2><button class="regl" data-ver><b class="sig">${sigle(o.version)}</b><span>${VERSIONS[o.version].nom}<small>${VERSIONS[o.version].but}</small></span><b style="color:var(--or-vif)">Changer</b></button><button class="regl" data-aff><span class="km" style="font-size:1.7rem;width:44px;text-align:center;flex:none">ក</span><span>L'atelier de l'affichiste<small>Lire et écrire, facultatif. ${lettresVues()}.</small></span></button>${o.version !== 'vf' && acte2() ? sw('kmqAff', 'Consignes en khmer', 'Les questions de l\'acte 2, comme au tournage.') : ''}${sw('musique', 'Musique', 'Dans les menus seulement, jamais pendant une scène.')}${sw('bruits', 'Bruitages', 'Clap, pièces, public.')}
   <button class="regl" data-code>${ic('ticket', 44)}<span>Code de sauvegarde<small>Pour garder ta partie ou changer de téléphone.</small></span></button><button class="regl" data-gal>${ic('affiche', 44)}<span>Visite de l'atelier<small>Tout ouvrir pour essayer : films, scènes d'action, Festival. Disparaîtra du jeu final.</small></span></button><button class="regl" data-nouv>${ic('affiche', 44)}<span>Nouveautés<small>Version ${VERSION}.</small></span></button><button class="regl" data-raz>${ic('projo', 44)}<span>Recommencer<small>Efface la partie de cet appareil.</small></span></button>
   <p class="small muted" style="margin-top:18px">Ciné Khmer ${VERSION}, version d'essai. Voix : Microsoft Edge et enregistrements d'Azeroth Khmer. Images 3D originales. Polices Kantumruy Pro, Battambang et Calistoga (SIL OFL).</p>`;
  $$('[data-sw]', el).forEach(b => b.onclick = () => { const k = b.dataset.sw; o[k] = !o[k]; if (k === 'kmqAff') o.kmq = o[k]; sauver(); sons(); sfx('tap'); options(el); });
  $('[data-ver]', el).onclick = async () => { await choisir(); va('opt'); }; $('[data-aff]', el).onclick = () => affichiste();
  $('[data-gal]', el).onclick = () => { const P = plein(`<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.7rem">Visite de l'atelier</h2></div><div style="padding:0 14px"><button class="regl" role="switch" aria-checked="${!!E.opts.tout}" data-tout><span>Ouvrir tous les films<small>Dans l'onglet Films, pour essayer dans n'importe quel ordre.</small></span><i class="int"></i></button><h3 style="font-size:1.42rem;margin:16px 0 10px">Les jeux</h3><div class="duo">${TOUS().flatMap(f => f.scenes.map((s, i) => s.action ? `<button class="btn small ghost" data-act="${s.action}" data-im="${f.img}${i + 1}">${f.code} · ${esc({ amorce: 'L\'amorce', tuktuk: 'La poursuite', casting: 'Le casting', photo: 'La photo', panier: 'Le marché', pluie: 'La pluie', horloge: 'L\'horloge', lampe: 'La lampe', soin: 'La trousse', safari: 'Le safari', bureau: 'L\'avalanche', metamorphose: 'Les costumes', cerfvolant: 'Le cerf-volant', meubler: 'Les meubles', portrait: 'Le portrait-robot', decollage: 'La fusée', recette: 'La cuisine', triage: 'Le triage', regie: 'La régie', caisse: 'La caisse', riviere: 'La rivière', course: 'Les pirogues', affut: 'L\'affût' }[s.action])}</button>` : '')).join('')}<button class="btn small ghost" data-act="betisier">Le Bêtisier</button><button class="btn small ghost" data-act="cinematheque">La Cinémathèque</button><button class="btn small ghost" data-act="festival">Festival, acte 1</button><button class="btn small ghost" data-act="final">Fin de l'acte 1</button><button class="btn small ghost" data-act="ouverture">Début de l'acte 2</button><button class="btn small ghost" data-act="festival2">Festival, acte 2</button><button class="btn small ghost" data-act="final2">Fin de l'acte 2</button></div><h3 style="font-size:1.42rem;margin:22px 0 10px">Les six cinémas</h3></div>${[1, 2, 3, 4, 5, 6].map(n => `<figure style="margin:0 0 18px">${vue('facade' + n, '', 'width="1080" height="1320"')}<figcaption style="padding:8px 16px;font:400 1.42rem Calistoga">${n}. ${FACADES[n]}</figcaption></figure>`).join('')}`); $('.x', P.in).onclick = () => { P.ferme(); va('opt'); }; $('[data-tout]', P.in).onclick = e => { E.opts.tout = !E.opts.tout; sauver(); sfx('tap'); e.currentTarget.setAttribute('aria-checked', E.opts.tout); };
    $$('[data-act]', P.in).forEach(b => b.onclick = async () => { sfx('tap'); const a = b.dataset.act; if (a === 'betisier' || a === 'cinematheque') { P.ferme(); return a === 'betisier' ? betisier() : cinemaTheque(); } a === 'festival' ? leFestival(1) : a === 'festival2' ? leFestival(2) : a === 'final' ? await final(1) : a === 'final2' ? await final(2) : a === 'ouverture' ? await ouverture() : a === 'tuktuk' ? await action() : a === 'amorce' ? await amorce(b.dataset.im) : await ACTIONS[a](); setScene('menu'); }); };
  $('[data-raz]', el).onclick = async () => { if (await modal('<h2>Tout effacer ?</h2><p>Tes scènes, tes riels et ta salle seront remis à zéro.</p>', [{ t: 'Garder', c: 'ghost' }, { t: 'Effacer', c: 'rouge' }]) === 1) { recommencer(); demarre(); } };
  $('[data-code]', el).onclick = () => codes(true);
  $('[data-nouv]', el).onclick = async () => { const L = await json('data/nouveautes.json'), P = plein(`<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.7rem">Nouveautés</h2></div><div class="nouv" style="padding:0 16px 30px">${L.map(x => `<h3>${x.v}</h3><p class="small muted">${x.d}</p><ul>${x.l.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`).join('')}</div>`); $('.x', P.in).onclick = () => P.ferme(); };
}
// Code de sauvegarde : donner le sien, ou en reprendre un. Rend vrai si une partie est revenue.
async function codes(mien) {
  const c = mien ? (await encodeHearth(E)).replace(/^FOYER1/, 'CINE1') : '', P = plein(`<div class="regie"><button class="x" aria-label="Retour">✕</button><h2 style="font-size:1.7rem">Code de sauvegarde</h2></div><div style="padding:0 16px">${mien ? `<p>Ton code :</p><textarea readonly data-c>${c}</textarea><button class="btn block" data-cp style="margin:12px 0 26px">Copier mon code</button>` : ''}<p>Reprendre une partie :</p><textarea data-in placeholder="Colle un code ici"></textarea><button class="btn ghost block" data-ok style="margin-top:12px">Restaurer</button></div>`);
  return new Promise(ok => {
    $('.x', P.in).onclick = () => { P.ferme(); ok(false); }; $('[data-cp]', P.in)?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(c); toast('Code copié. Garde-le dans tes notes.'); } catch { $('[data-c]', P.in).select(); toast('Sélectionné : copie-le.'); } });
    $('[data-ok]', P.in).onclick = async () => { try { remplacer(await decodeHearth($('[data-in]', P.in).value.trim().replace(/^CINE1/, 'FOYER1'))); P.ferme(); applique(); va('cine'); toast('Ta partie est revenue.'); ok(true); } catch { toast('Ce code n\'est pas une partie de Ciné Khmer, ou il est incomplet.'); } };
  });
}
const sons = () => audioSettings({ mode: E.opts.musique ? 'moments' : 'off', sfx: E.opts.bruits ? .8 : 0, music: .5 });

/* ---------- Démarrage ---------- */
async function demarre() { applique(); sons(); if (!E.vu.accueil) { app.innerHTML = ''; await accueillir({ code: () => codes(false) }); } va('cine'); if (!debut()) nouveautes(); }
(async () => {
  charger(); typographie(); relief();
  try {
    const [f, g, tr, rp, sc] = await Promise.all(['data/films.json', 'data/grammar.json', 'data/translit.json', 'data/repeat.json', 'data/script.json'].map(json)); D.films = f; D.grammar = g; setTranslit(tr); setRepeat(rp); setScript(sc);
    // les phrases françaises qui parlent d'Azeroth sont adaptées au film, sans toucher au khmer
    const adapte = (x, L = []) => JSON.parse(L.reduce((t, [a, b]) => t.replaceAll(a, b), JSON.stringify(x)));
    await Promise.all(TOUS().map(async x => { D.unites[x.u] = adapte(await json(`data/units/${x.u}.json`), x.adapte); })); D.grammar.points = D.grammar.points.map(p => { const x = TOUS().find(y => y.u === p.unit && y.adapte); return x ? adapte(p, x.adapte) : p; });
  } catch (e) { app.innerHTML = `<p style="padding:30vh 24px;text-align:center">Le jeu n'a pas pu se charger. Vérifie ta connexion, puis rouvre la page.</p>`; throw e; }
  loadAudioManifest(); window.__cine = { get E() { return E; }, D, va, scene, action, amorce, ACTIONS, leFestival, final, avantPremiere, projeter, grandit, F, film, affichiste, FILMS, TOUS, ouverture, scenario: () => scenario(FILMS()), betisier, cinematheque: cinemaTheque, jouer, prises, dus, nouveautes }; setMemoire(D); surMemoire(souvenir); setBetisier(D, { fini: revient, simple: refaire }); demarre();
  if ('serviceWorker' in navigator && (!/^(localhost|127\.)/.test(location.hostname) || location.search.includes('sw'))) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => setTimeout(() => { if (!navigator.connection?.saveData) r.active?.postMessage(acte2() ? 'acte2' : 'reste'); }, 6000)).catch(() => {});
})();
