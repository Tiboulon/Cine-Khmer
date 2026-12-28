// La partie : ce qui est gagné, tourné, posé. Rangée sur l'appareil, avec une copie de la veille.
const CLE = 'cine-khmer-1', COPIE = 'cine-khmer-1-veille';
const neuf = () => ({ v: 1, cree: Date.now(), riels: 0, pel: 0, scenes: {}, avp: {}, vu: {}, gram: {}, erreurs: [], script: {}, lettres: [], write: { best: {} }, salle: { siege: 'bois', a: ['bois'], obj: [] }, soir: { j: '', n: 0 }, etage: 1, opts: { version: 'vf', musique: true, bruits: true } });
export let E = neuf();
const lire = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && o.v === 1 ? o : null; } catch { return null; } };
// Une partie de la 0.1 n'avait qu'une option « Sous-titres » : elle devient VOST, sinon VO
const adopte = o => { const n = neuf(), opts = { ...n.opts, ...o.opts }; if (!o.opts?.version) opts.version = o.opts?.sousTitres ? 'vost' : 'vo'; delete opts.sousTitres; const vu = { ...o.vu }; if (Object.keys(o.scenes || {}).length) Object.assign(vu, { accueil: 1, version: 1 }); return { ...n, ...o, vu, salle: { ...n.salle, ...o.salle }, write: { ...n.write, ...o.write }, opts }; };
export function charger() {
  const o = lire(CLE) || lire(COPIE); if (o) E = adopte(o);
  const j = jour(); try { if (o && localStorage.getItem(COPIE + '-j') !== j) { localStorage.setItem(COPIE, JSON.stringify(o)); localStorage.setItem(COPIE + '-j', j); } } catch { }
  return E;
}
export function sauver() { E.maj = Date.now(); try { localStorage.setItem(CLE, JSON.stringify(E)); return true; } catch { return false; } }
export function remplacer(o) { if (!o || o.v !== 1 || !o.scenes) throw new Error('Ce code n\'est pas une partie de Ciné Khmer.'); E = adopte(o); sauver(); }
export function recommencer() { try { localStorage.setItem(COPIE, JSON.stringify(E)); } catch { } E = neuf(); sauver(); }
export const jour = () => new Date().toLocaleDateString('fr-CA');
// Les versions : VF et VOST montrent la prononciation, VO non. Le clavier khmer n'est demandé qu'en VO.
export const prononce = () => E.opts.version !== 'vo';
// Le prestige : ce que vaut ton cinéma. Il décide de la façade.
export const PRIX = { bois: 0, velours: 120000, or: 600000 };
export const OBJETS = { plante: ['Grande plante', 12000, 4], lampe: ['Lampadaire', 18000, 5], banc: ['Banc et coussin', 26000, 6], pancarte: ['Affiche sur pied', 32000, 7], mais: ['Machine à maïs', 48000, 10], camera: ['Caméra d\'époque', 64000, 12], juke: ['Juke-box', 90000, 15], trophee: ['Romdoul d\'or', 0, 22], cerfvolant: ['Le cerf-volant', 0, 30], singe: ['Cabotin Ier', 0, 20] };
export const etoiles = () => Object.values(E.scenes).reduce((s, x) => s + x.e, 0);
export const prestige = () => etoiles() * 2 + Object.keys(E.avp).length * 20 + (E.exam?.admis ? 40 : 0) + (E.exam2?.admis ? 40 : 0) + (E.murs || 0) * 20 + (E.memT || 0) * 20 + ({ bois: 0, velours: 14, or: 34 })[E.salle.siege] + E.salle.obj.reduce((s, o) => s + (OBJETS[o.k]?.[2] || 0), 0);
export const MURS = ['Le toit', 'La façade', 'La salle', 'La cabine', 'Le terrain'], PRIX_MUR = 300000;
export const PALIERS = [0, 0, 20, 110, 270, 480, 900];      // façade 1 à 6 : le drap blanc devient une salle à la première avant-première
export const etage = () => { let n = 1; PALIERS.forEach((p, i) => { if (i && prestige() >= p) n = i; }); return Math.max(n, E.etage || 1); };
export const riel = n => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, '\u202f') + '\u00a0៛';
