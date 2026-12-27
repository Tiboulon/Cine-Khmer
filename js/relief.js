// Le relief : chaque image du jeu a été calculée avec sa carte de profondeur. Ici, elles s'animent : la caméra respire,
// les lampes scintillent, la poussière flotte dans la lumière, la pluie tombe. Sans WebGL, ou en mode calme, l'image reste fixe.
const calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const PLUIE = /f5_[56]|affiche05|festfilm|f22_5|f28_4|f30_4/, VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}';
const FS = `precision mediump float;varying vec2 v;uniform sampler2D im,pf;uniform vec2 c,d,ec;uniform float t,zo,pl;
float h(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){vec2 u=(v-.5)*c*zo+.5,p=u;for(int i=0;i<9;i++){p=u+d*(texture2D(pf,p).r-.42);}
vec3 q=texture2D(im,p).rgb;float l=smoothstep(.84,1.,min(q.r,q.g));q+=l*.10*(sin(t*2.1+p.x*38.)*sin(t*1.3+p.y*29.)+.2);
vec3 g=vec3(0.);for(int i=0;i<9;i++){float n=float(i)+1.;vec2 m=vec2(fract(h(n)+t*(h(n+9.)-.5)*.02),fract(h(n+3.)-t*(.006+.012*h(n+5.))));float r=.0025+.005*h(n+7.);vec2 e=(v-m)*ec;g+=vec3(1.,.86,.6)*smoothstep(r,0.,length(e))*(.35+.35*sin(t*.9+n*2.));}
q+=g*(1.-pl);
if(pl>.5){vec2 w=v*vec2(46.,1.6);w.x+=v.y*1.2;float k=floor(w.x),y=fract(-w.y*1.+t*(1.5+h(k))+h(k+4.)*7.);float s=smoothstep(.055,.0,y)*step(.42,fract(w.x))*step(fract(w.x),.56)*step(.45,h(k+floor(t*(1.5+h(k))-w.y+h(k+4.)*7.)));q+=vec3(.75,.88,1.)*s*.5;}
gl_FragColor=vec4(q,1.);}`;
let actifs = 0; const MAX = 3;
const charge = s => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = s; });
let px = 0, py = 0; addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }, { passive: true });
async function anime(img) {
  if (img._rl || calme() || actifs >= MAX) return; img._rl = 1; actifs++; let fini = false;
  const libere = () => { if (!fini) { fini = true; actifs--; } };
  try {
    const src = img.getAttribute('src'), [A, B] = await Promise.all([charge(src), charge(src.replace('.webp', '_z.webp'))]); if (!img.isConnected) return libere();
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return libere();
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    [A, B].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, x); });
    const U = n => gl.getUniformLocation(pr, n), u = { im: U('im'), pf: U('pf'), c: U('c'), d: U('d'), ec: U('ec'), t: U('t'), zo: U('zo'), pl: U('pl') }; gl.uniform1i(u.im, 0); gl.uniform1i(u.pf, 1); gl.uniform1f(u.pl, PLUIE.test(src) ? 1 : 0);
    cv.className = 'relief'; cv.setAttribute('aria-hidden', 'true'); img.after(cv); let W = 0, H = 0, sx = 0, sy = 0; const deb = performance.now(), ph = Math.random() * 6;
    const taille = () => { const w = img.offsetWidth, h = img.offsetHeight; if (w === W && h === H) return w; W = w; H = h; if (!w) return 0; const r = Math.min(devicePixelRatio || 1, 2, 1100 / w); cv.width = w * r; cv.height = h * r; cv.style.cssText = `left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${w}px;height:${h}px;border-radius:${getComputedStyle(img).borderRadius}`; gl.viewport(0, 0, cv.width, cv.height); const bi = A.naturalWidth / A.naturalHeight, bb = w / h; gl.uniform2f(u.c, Math.min(1, bb / bi), Math.min(1, bi / bb)); gl.uniform2f(u.ec, 1, h / w); return w; };
    const f = now => {
      if (!cv.isConnected || !img.isConnected || img.getAttribute('src') !== src) { cv.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); img._rl = 0; return libere(); }
      requestAnimationFrame(f); if (document.hidden) return; const r = img.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !taille()) return;
      const t = (now - deb) / 1000, e = Math.min(1, t / 1.6); sx += (px - sx) * .05; sy += (py - sy) * .05;
      gl.uniform1f(u.t, t); gl.uniform1f(u.zo, .955 - .012 * Math.sin(t * .21 + ph)); gl.uniform2f(u.d, e * (.021 * Math.sin(t * .55 + ph) + sx * .03), e * (.011 * Math.sin(t * .41 + ph * 2) + sy * .02)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }; requestAnimationFrame(f);
  } catch (e) { libere(); }
}
// Toute image marquée data-z prend vie dès qu'elle arrive à l'écran
const va = n => { if (n.nodeType !== 1) return; if (n.matches?.('img[data-z]')) anime(n); n.querySelectorAll?.('img[data-z]').forEach(anime); };
export function relief() { va(document.body); new MutationObserver(L => L.forEach(m => m.type === 'attributes' ? va(m.target) : m.addedNodes.forEach(va))).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] }); }
export const vue = (n, alt = '', plus = '') => `<img src="img/${n}.webp" data-z alt="${alt}" ${plus}>`;
