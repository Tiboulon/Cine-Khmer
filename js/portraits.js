// Les acteurs : chaque réplique d'un exercice est jouée par un membre de la distribution du film
export const TETES = { dara: 'Dara', mealea: 'Mealea', noir: 'L\'homme en noir', vendeuse: 'La marchande', habitue: 'Un habitué', cliente: 'La guichetière', client: 'Un passant', lokta: 'Lok Ta' };
export const portrait = (info, name, { size = 56 } = {}) => `<img class="tete" src="img/v_${info?.k && TETES[info.k] ? info.k : info?.sex === 'm' ? 'client' : 'cliente'}.webp" width="${size}" height="${size}" alt="">`;
