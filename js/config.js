// Réglages propres à Ciné Khmer, lus par le moteur commun.
// Les voix khmères sont celles d'Azeroth Khmer, à la même adresse : rien n'est recopié.
const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
export const VERSION = '0.1.0';
export const CFG = {
  voix: (local && new URLSearchParams(location.search).get('voix')) || (local ? '/azeroth-khmer/audio/' : '/Azeroth-Khmer/audio/'),
  baseVoix: 'cine-voix',
  musique: 'son/',
  scenes: { menu: { m: 'generique', a: null }, scene: { m: null, a: null, focus: true }, film: { m: null, a: null }, quiet: { m: null, a: null }, study: { m: null, a: null, focus: true } }
};
