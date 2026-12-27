// Les acteurs : chaque réplique d'un exercice est jouée par un membre de la distribution du film
export const TETES = { dara: 'Dara', mealea: 'Mealea', noir: 'L\'homme en noir', vendeuse: 'La marchande', habitue: 'Un habitué', cliente: 'La guichetière', client: 'Un passant', lokta: 'Lok Ta', yeay: 'La vieille dame', bopha: 'Bopha', sok: 'Sok, le cuisinier', vannak: 'Vannak', srey: 'Srey, la vedette', doc: 'La docteure', chan: 'Monsieur Chan', pich: 'Pich', ming: 'La marchande', sela: 'Sela', coach: 'Le coach', vorn: 'Monsieur Vorn', chenda: 'Chenda, la voyante', tola: 'Tola, le voisin', phal: 'Phal, le menuisier', kim: 'Kim', kom: 'Kom' };
// Ceux qui ont aussi un corps : ils sautent de joie, se prennent la tête, défilent devant le cinéma
export const CORPS = ['dara', 'mealea', 'noir', 'lokta', 'yeay', 'bopha', 'sok', 'vannak', 'srey', 'doc', 'chan', 'pich', 'ming', 'sela', 'coach', 'vorn', 'chenda', 'tola', 'phal', 'kim', 'kom'];
const doublure = { vendeuse: 'ming', habitue: 'chan', cliente: 'bopha', client: 'sela' };
export const corps = k => CORPS.includes(k) ? k : doublure[k] || 'mealea';
export const acteur = (k, geste, cls = '') => `<img class="acteur ${cls}" src="img/a_${corps(k)}_${geste}.webp" width="300" height="380" alt="">`;
export const portrait = (info, name, { size = 56 } = {}) => { const k = info?.k && TETES[info.k] ? info.k : info?.sex === 'm' ? 'client' : 'cliente'; return `<img class="tete" data-tete="${k}" src="img/v_${k}.webp" width="${size}" height="${size}" alt="">`; };
// La bouche bouge tant que la voix parle
export function parle(el, voixOn) { const im = el.querySelector('[data-tete]'); if (!im) return; const a = im.getAttribute('src'), b = a.replace('.webp', '_p.webp'); new Image().src = b; let o = 0; const t = setInterval(() => { if (!im.isConnected) return clearInterval(t); o = voixOn() ? 1 - o : 0; const s = o ? b : a; if (im.getAttribute('src') !== s) im.setAttribute('src', s); im.classList.toggle('dit', !!voixOn()); }, 150); }
