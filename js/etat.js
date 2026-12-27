// La partie : ce qui est gagné, tourné, posé. Rangée sur l'appareil, avec une copie de la veille.
const CLE = 'cine-khmer-1', COPIE = 'cine-khmer-1-veille';
const neuf = () => ({ v: 1, cree: Date.now(), riels: 0, pel: 0, scenes: {}, avp: {}, vu: {}, erreurs: [], salle: { siege: 'bois', a: ['bois'], obj: [] }, soir: { j: '', n: 0 }, etage: 2, opts: { sousTitres: false, musique: true, bruits: true } });
export let E = neuf();
const lire = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && o.v === 1 ? o : null; } catch { return null; } };
export function charger() {
  const o = lire(CLE) || lire(COPIE); if (o) E = { ...neuf(), ...o, salle: { ...neuf().salle, ...o.salle }, opts: { ...neuf().opts, ...o.opts } };
  const j = jour(); try { if (o && localStorage.getItem(COPIE + '-j') !== j) { localStorage.setItem(COPIE, JSON.stringify(o)); localStorage.setItem(COPIE + '-j', j); } } catch { }
  return E;
}
export function sauver() { E.maj = Date.now(); try { localStorage.setItem(CLE, JSON.stringify(E)); return true; } catch { return false; } }
export function remplacer(o) { if (!o || o.v !== 1 || !o.scenes) throw new Error('Ce code n\'est pas une partie de Ciné Khmer.'); E = { ...neuf(), ...o }; sauver(); }
export function recommencer() { try { localStorage.setItem(COPIE, JSON.stringify(E)); } catch { } E = neuf(); sauver(); }
export const jour = () => new Date().toLocaleDateString('fr-CA');
// Le prestige : ce que vaut ton cinéma. Il décide de la façade.
export const PRIX = { bois: 0, velours: 60000, or: 220000 };
export const OBJETS = { plante: ['Grande plante', 12000, 4], lampe: ['Lampadaire', 18000, 5], banc: ['Banc et coussin', 26000, 6], pancarte: ['Affiche sur pied', 32000, 7], mais: ['Machine à maïs', 48000, 10], camera: ['Caméra d\'époque', 64000, 12], juke: ['Juke-box', 90000, 15], trophee: ['Romdoul d\'or', 150000, 22] };
export const etoiles = () => Object.values(E.scenes).reduce((s, x) => s + x.e, 0);
export const prestige = () => 20 + etoiles() * 2 + Object.keys(E.avp).length * 20 + ({ bois: 0, velours: 14, or: 34 })[E.salle.siege] + E.salle.obj.reduce((s, o) => s + (OBJETS[o.k]?.[2] || 0), 0);
export const PALIERS = [0, 0, 20, 50, 260, 600];           // façade 1 à 5
export const etage = () => { let n = 1; PALIERS.forEach((p, i) => { if (i && prestige() >= p) n = i; }); return n; };
export const riel = n => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, '\u202f') + '\u00a0៛';
