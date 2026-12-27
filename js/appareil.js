// Où tourne l'application, et comment l'installer. Vient de js/start.js d'Azeroth Khmer.
// Sur iPhone, l'app posée sur l'écran d'accueil a sa propre mémoire, séparée de Safari : il faut l'installer avant de commencer sa partie.
export function env(ua = navigator.userAgent) {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  const app = !!navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  // navigateur intégré à une autre app (Messenger, Telegram…) : sa mémoire n'est ni celle de Safari ni celle de Chrome
  const inside = !app && (/FBAN|FBAV|FB_IAB|Instagram|Messenger|\bLine\/|MicroMessenger|Snapchat|musical_ly|BytedanceWebview|TikTok|LinkedInApp|Twitter/i.test(ua) || (android && /; wv\)/.test(ua)) || (ios && !/Safari\//.test(ua)));
  return { ios, android, app, inside };
}
let demande = null;   // Android : la vraie fenêtre d'installation du navigateur
addEventListener('beforeinstallprompt', e => { e.preventDefault(); demande = e; });
export const installable = () => !!demande;
export async function installer() { const p = demande; demande = null; try { await p?.prompt(); } catch { } }
const partage = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-3px" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>`;
export const ETAPES = { ios: [`Touche <b>Partager</b> ${partage}. S'il n'est pas visible, touche d'abord <b>•••</b>.`, 'Choisis <b>Sur l\'écran d\'accueil</b> (descends dans la liste si besoin), puis <b>Ajouter</b>.'], android: ['Touche le menu <b>⋮</b> du navigateur.', 'Choisis <b>Installer l\'application</b> ou <b>Ajouter à l\'écran d\'accueil</b>.'] };
export const etapes = L => `<ol class="inst">${L.map(x => `<li><span>${x}</span></li>`).join('')}</ol>`;
