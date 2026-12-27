// Les pictogrammes que le moteur demande (haut-parleur, livre, aide). Les icônes du jeu, elles, sont des images 3D : img/ic_*.webp
const P = {
  speaker: '<path d="M3 9.500v5h4l5.500 4.500V5L7 9.500z" fill="currentColor"/><path d="M16 9a4.500 4.500 0 0 1 0 6M18.600 6.400a8 8 0 0 1 0 11.200" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  w_book: '<path d="M4 5.500C6.500 4 9.500 4 12 5.500 14.500 4 17.500 4 20 5.500V19c-2.500-1.300-5.500-1.300-8 0-2.500-1.300-5.500-1.300-8 0z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 5.500V19" stroke="currentColor" stroke-width="2"/>',
  w_help: '<path d="M9 9a3 3 0 1 1 4.200 2.800c-.9.4-1.200 1-1.200 2.200" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/><circle cx="12" cy="17.500" r="1.400" fill="currentColor"/>'
};
export const icon = (n, { size = 24 } = {}) => `<span class="gi-bare"><svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.w_help}</svg></span>`;
export const ic = (n, s = 32, cls = '') => `<img class="ic ${cls}" src="img/ic_${n}.webp" width="${s}" height="${s}" alt="">`;
