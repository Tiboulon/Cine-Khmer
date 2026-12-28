// La Salle : le décor calculé en 3D, les fauteuils, le public, et les objets que le joueur pose où il veut.
import { $, $$, esc, sfx, speak, toast, modal, sleep, shuffle } from './core.js';
import { ic } from './icons.js';
import { E, sauver, OBJETS, PRIX, riel, prestige, jour, prononce } from './etat.js';
import { kmHTML } from './ex.js';
import { Vue, calme } from './plateau.js';
import { confettis } from './outils.js';
import { murs } from './acte2.js';
let J = null; export const salleJSON = async () => J ||= await (await fetch('data/salle.json')).json();
const PL = { s: [150, 170], p: [190, 230], o: [230, 250] };
export class Salle extends Vue {
  constructor(el, j, cadre = { x: 60, y: 30, w: 1080, h: 960 }) { super(el, 'img/salle.webp', j, cadre); this.pub = []; this.places = j.rangs.flatMap((x, r) => j.col.map(y => [x, y, j.ht[r]])); }
  img(src, [w, h], x, y, z, ord, cls = '') { const [px, py] = this.pos(x, y, z), i = new Image(w, h); i.src = src; i.alt = ''; i.className = cls; i.style.cssText = `left:${px - w / 2}px;top:${py - h / 2}px;z-index:${Math.round(300 - (x + y) * 10) + ord}`; this.m.append(i); return i; }
  sieges(k = E.salle.siege) { $$('.sg', this.m).forEach(x => x.remove()); this.places.forEach(([x, y, h]) => this.img(`img/s_${k}.webp`, PL.s, x + .05, y, h + .5, 0, 'sg')); }
  // etats : pour chaque fauteuil, null ou [acteur 0-7, 'calme' | 'joie' | 'dort']
  public(etats) { etats.forEach((e, i) => { const a = this.pub[i]; if (a && e && a.e[0] === e[0]) { if (a.e[1] !== e[1]) { a.im.src = `img/p${e[0]}_${e[1]}.webp`; a.e = [...e]; if (!calme()) a.im.animate([{ translate: '0 0' }, { translate: '0 -10px' }, { translate: '0 0' }], 260); } return; } a?.im.remove(); this.pub[i] = null; if (e) { const [x, y, h] = this.places[i]; this.pub[i] = { e: [...e], im: this.img(`img/p${e[0]}_${e[1]}.webp`, PL.p, x - .1, y, h + .95, 1, 'pb') }; } }); }
  objets(sel) { $$('.ob', this.m).forEach(x => x.remove()); E.salle.obj.forEach((o, i) => { if (o.x == null) return; const im = this.img(`img/o_${o.k}.webp`, PL.o, o.x, o.y, .95, 2, 'ob'); im.dataset.i = i; im.draggable = false; if (sel) this.glisse(im, o, i, sel); }); }
  borne(x, y) { x = Math.max(.55, Math.min(8.6, x)); y = Math.max(.55, Math.min(7.3, y)); if (x > 1.75 && y > 1.65) { if (x - 1.75 < y - 1.65) x = 1.75; else y = 1.65; } return [x, y]; }
  glisse(im, o, i, sel) {
    im.addEventListener('pointerdown', e => { e.preventDefault(); im.setPointerCapture(e.pointerId); const r = this.m.getBoundingClientRect(), at = ev => this.sol((ev.clientX - r.left) / this.k, (ev.clientY - r.top) / this.k); const [x0, y0] = at(e), dx = o.x - x0, dy = o.y - y0; let bouge = false; im.classList.add('pris');
      const mv = ev => { const [x, y] = at(ev), [nx, ny] = this.borne(x + dx, y + dy); if (Math.hypot(nx - o.x, ny - o.y) > .04) bouge = true; o.x = nx; o.y = ny; const [px, py] = this.pos(nx, ny, .95); im.style.left = px - PL.o[0] / 2 + 'px'; im.style.top = py - PL.o[1] / 2 + 'px'; };
      const up = () => { im.removeEventListener('pointermove', mv); im.classList.remove('pris'); im.style.zIndex = Math.round(300 - (o.x + o.y) * 10) + 2; sauver(); sfx('tap'); sel(i, bouge); };
      im.addEventListener('pointermove', mv); im.addEventListener('pointerup', up, { once: true }); im.addEventListener('pointercancel', up, { once: true }); }); }
}
export const COUT = 20;
export async function pageSalle(el, ctx) {
  const j = await salleJSON(); let onglet = 'objets';
  el.innerHTML = `<div class="salle" data-s></div><div data-b></div>`;
  const S = new Salle($('[data-s]', el), j), B = $('[data-b]', el); let sel = null;
  const quelques = () => S.places.map((_, i) => [2, 6, 11].includes(i) ? [i % 8, i === 6 ? 'joie' : 'calme'] : null);
  const choisi = i => { sel = i; bas(); };
  const tout = () => { S.sieges(); S.public(quelques()); S.objets(choisi); };
  function bas() {
    const o = sel != null && E.salle.obj[sel], res = E.salle.obj.map((x, i) => [x, i]).filter(([x]) => x.x == null);
    B.innerHTML = `<div class="jauge">${ic('etoile', 26)}<span>Prestige <b>${prestige()}</b></span><div class="tube"><i style="width:${ctx.avance()}%"></i></div></div>
      ${o ? `<div class="regl" style="margin-top:8px"><img src="img/o_${o.k}.webp" height="52" alt=""><span>${esc(OBJETS[o.k][0])}<small>Fais-le glisser où tu veux.</small></span><button class="btn small ghost" data-range>Ranger</button></div>`
      : `<button class="btn rouge block" data-soir style="margin:10px 0 4px">Lancer la séance du soir</button><p class="small muted center">Une séance use ${COUT} m de pellicule. Il t'en reste ${E.pel}\u00a0m.</p>`}
      <h3 style="font-size:1.42rem;margin:18px 0 10px">Travaux</h3><div class="duo" style="margin-bottom:12px"><button class="btn small ${onglet === 'objets' ? '' : 'ghost'}" data-o="objets">Objets</button><button class="btn small ${onglet === 'sieges' ? '' : 'ghost'}" data-o="sieges">Fauteuils</button></div>
      <div class="rayon">${onglet === 'objets' ? res.map(([x, i]) => `<button class="art" data-pose="${i}"><img src="img/o_${x.k}.webp" alt="">${esc(OBJETS[x.k][0])}<em>En réserve</em></button>`).join('') + Object.entries(OBJETS).map(([k, [n, p, v]]) => p === 0 ? (E.salle.obj.some(o => o.k === k) || (k === 'cerfvolant' && !ctx.acte2) || (k === 'singe' && !E.bet?.n) ? '' : `<div class="art cher"><img src="img/o_${k}.webp" alt="" style="filter:brightness(.25)">???<em>Se gagne au ${k === 'singe' ? 'Bêtisier' : `Festival${k === 'cerfvolant' ? ' de l\'acte 2' : ''}`}</em></div>`) : `<button class="art ${p > E.riels ? 'cher' : ''}" data-achat="${k}"><img src="img/o_${k}.webp" alt="">${esc(n)}<small>+${v} prestige</small><em>${riel(p)}</em></button>`).join('')
      : [['bois', 'En bois'], ['velours', 'En velours rouge'], ['or', 'Du Palace']].map(([k, n]) => `<button class="art ${PRIX[k] > E.riels && !E.salle.a.includes(k) ? 'cher' : ''}" data-siege="${k}"><img src="img/s_${k}.webp" alt="">${n}<em>${E.salle.siege === k ? 'Installés' : E.salle.a.includes(k) ? 'À toi' : riel(PRIX[k])}</em></button>`).join('')}</div>`; if (ctx.acte2 && !o) murs(B, { hud: ctx.hud, refait: bas, grandit: ctx.grandit });
    $$('[data-o]', B).forEach(b => b.onclick = () => { onglet = b.dataset.o; bas(); });
    $('[data-range]', B)?.addEventListener('click', () => { E.salle.obj[sel].x = null; sel = null; sauver(); S.objets(choisi); bas(); });
    $$('[data-pose]', B).forEach(b => b.onclick = () => { const x = E.salle.obj[b.dataset.pose]; [x.x, x.y] = libre(); sauver(); S.objets(choisi); choisi(+b.dataset.pose); });
    $$('[data-achat]', B).forEach(b => b.onclick = () => { const k = b.dataset.achat, p = OBJETS[k][1]; if (p > E.riels) { sfx('ko'); return toast(`Il te manque ${riel(p - E.riels)}. Tourne une scène ou lance une séance du soir.`); } E.riels -= p; const [x, y] = libre(); E.salle.obj.push({ k, x, y }); sauver(); sfx('coin'); ctx.hud(); S.objets(choisi); choisi(E.salle.obj.length - 1); scrollTo({ top: 0, behavior: 'smooth' }); ctx.grandit(); });
    $$('[data-siege]', B).forEach(b => b.onclick = () => { const k = b.dataset.siege; if (!E.salle.a.includes(k)) { if (PRIX[k] > E.riels) { sfx('ko'); return toast(`Il te manque ${riel(PRIX[k] - E.riels)}.`); } E.riels -= PRIX[k]; E.salle.a.push(k); sfx('build'); } E.salle.siege = k; sauver(); ctx.hud(); S.sieges(); bas(); scrollTo({ top: 0, behavior: 'smooth' }); ctx.grandit(); });
    $('[data-soir]', B)?.addEventListener('click', soir);
  }
  const libre = () => { const T = [[7.4, 1.0], [5.9, 1.0], [4.4, 1.0], [2.9, 1.0], [1.0, 1.1], [1.0, 2.9], [1.0, 4.6], [1.0, 6.4], [8.5, 1.4]]; return T.find(([x, y]) => !E.salle.obj.some(o => o.x != null && Math.hypot(o.x - x, o.y - y) < 1)) || [4 + Math.random() * 2, 1]; };
  async function soir() {
    if (!Object.keys(E.avp).length) { sfx('ko'); return toast('Il te faut un film à montrer. Va jusqu\'à ton avant-première.', 3600); }
    if (E.pel < COUT) { sfx('ko'); return toast('Plus assez de pellicule. Tourne une scène pour en gagner.', 3200); }
    E.pel -= COUT; ctx.hud(); scrollTo({ top: 0, behavior: 'smooth' }); const n = Math.min(15, 6 + Math.floor(prestige() / 22) + (Math.random() * 3 | 0)), prix = { bois: 2000, velours: 3000, or: 5000 }[E.salle.siege], ordre = shuffle(S.places.map((_, i) => i)).slice(0, n), et = S.places.map(() => null);
    E.riels += n * prix; E.soir = { j: jour(), n: (E.soir.j === jour() ? E.soir.n : 0) + 1 }; sauver();   // la recette est rangée tout de suite : quitter la page ne fait rien perdre
    B.innerHTML = `<h3 class="center" style="font-size:1.7rem;margin-top:14px">${esc(ctx.film.titre)}</h3><p class="center muted" data-m>Le public arrive…</p><p class="center" style="font:400 2.2rem Calistoga;color:var(--or-vif)" data-r>${riel(0)}</p>`; S.public(et); let g = 0;
    for (const i of ordre) { et[i] = [Math.random() * 8 | 0, 'calme']; S.public(et); g += prix; const r = $('[data-r]', B); if (!r) return; r.textContent = riel(g); sfx('coin'); await sleep(calme() ? 10 : 190); }
    const box = $('[data-s]', el); if (!box) return; box.classList.add('noir'); $('[data-m]', B).textContent = 'Le film commence.'; await sleep(1100);
    for (let k = 0; k < 5; k++) { if (!box.isConnected) return; ordre.forEach(i => { if (Math.random() < .45) et[i] = [et[i][0], Math.random() < .75 ? 'joie' : 'calme']; }); S.public(et); await sleep(560); }
    speak('គេថាកុននេះល្អណាស់'); box.classList.remove('noir'); ordre.forEach(i => et[i] = [et[i][0], 'joie']); S.public(et); confettis(50); sfx('win'); ctx.hud(); await sleep(900);
    await modal(`<h2>Belle soirée !</h2><p>${n} spectateurs à ${riel(prix)}. Un spectateur, à la sortie :</p><p style="font-size:1.25rem">${kmHTML('គេថាកុននេះល្អណាស់', { translit: prononce() })}</p><p class="muted">« On dit que ce film est très bien. »</p><p style="font:400 1.7rem Calistoga;color:var(--or-vif);margin:0">+ ${riel(g)}</p>`, [{ t: 'Encaisser' }]); tout(); bas(); }
  tout(); bas();
}
