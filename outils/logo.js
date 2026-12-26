// Prend la photo du logo dans le jeu lui-même (page carrée ouverte avec ?test&q=ultra&carte=ville) :
//   const l=await import('./outils/logo.js');await l.pret();return l.trois()   → trois images PNG (textes « data: »), à passer ensuite à outils/logo.py
// type : zombie ; x, z, cap : où il est et vers où il regarde ; a, r, h : place de la caméra autour de lui ; vise : hauteur visée ; fov ; att : geste d'attaque (0 à 1)
export async function pret() { const t = Date.now(); while (window.J?.etat !== 'menu' && Date.now() - t < 180000) await new Promise(r => setTimeout(r, 200)); await import('./essai.js'); window.E.fige(); document.querySelectorAll('.ecran,#hud').forEach(e => e.style.visibility = 'hidden'); }
// les trois photos du logo : serrée (icône), moyenne (icône découpée en rond), large (avant-plan Android)
export const trois = () => { const P = o => photo({ autres: [[3.4, -1.45, 2], [4.6, 1.45, 1], [7, -.7, 4], [7.5, 2.5, 0], [9, -2.8, 5]], type: 3, graine: 31, h: 1.15, fov: .7, lampe: 1.1, att: .45, garde: 1, ...o }); P({ r: 1.62, vise: 1.42, vx: -.03, garde: 0 }); return { serree: P({ r: 1.86, vise: 1.4, vx: .05 }), moyenne: P({ r: 2.2, vise: 1.36, vx: .02 }), large: P({ r: 2.75, vise: 1.32, vx: .02 }) }; };
export function photo(o = {}) {
  const J = window.J, H = J.horde, W = J.W, M = J.M, q = { type: 0, x: 97.5, z: -187.35, cap: Math.PI / 2 - .12, a: 0, r: 2.1, h: 1.45, vise: 1.45, fov: .62, att: -1, graine: 5, n: 34, roulis: 0, lampe: 0, pause: 1.4, vx: 0, vy: 0, autres: [], ...o }; // garde : même scène que la photo d'avant, seule la caméra bouge
  const p = J.joueur, sol = W.sol(q.x, q.z), S = Math.sin(q.cap + q.a), C = Math.cos(q.cap + q.a), cx = q.x + S * q.r, cz = q.z + C * q.r;
  if (!q.garde) {
  let g = q.graine; Math.random = () => (g = (g * 16807) % 2147483647) / 2147483647; J.t = 10; H.n = 0; // toujours la même pose pour la même graine
  J.opt.mode = 'mission'; J.nouvelle(); J.reserve = []; H.vide(); p.pos = [cx, W.sol(cx, cz), cz];
  const k = H.ajoute(q.x, q.z, { type: q.type, cap: q.cap }); k.vmax = .01; const A = q.autres.map(([d, e, t]) => { const x = q.x - S * d + C * e, z = q.z - C * d - S * e, b = H.ajoute(x, z, { type: t, cap: q.cap }); b.vmax = .01; return b; });
  for (let i = 0; i < q.n; i++) { J.tApp = 9; J.pas(.02); p.pos = [cx, p.pos[1], cz]; p.lacet = Math.atan2(-S, C); }
  if (q.att >= 0) { k.att = q.att; H.corps.pose(k, .001, J.t); } if (q.regle) q.regle(k, J, A); }
  const but = [q.x, sol + q.vise, q.z], cam = [cx, sol + q.h, cz], N = v => { const l = Math.hypot(...v); return v.map(c => c / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], t = Math.tan(q.fov / 2) * q.r;
  let d = N(but.map((v, i) => v - cam[i])), dr = N(X(d, [0, 1, 0])), ht = X(dr, d); d = N(but.map((v, i) => v - cam[i] - dr[i] * q.vx * t - ht[i] * q.vy * t)); dr = N(X(d, [Math.sin(q.roulis) * dr[0], 1, Math.sin(q.roulis) * dr[2]])); ht = X(dr, d);
  J.chute = .7; J.cam = cam; p.dir = d; J.droite = dr; J.haut = ht; J.fov = q.fov; M.ech = 1; J.mal = 0; J.expoVite = true; J.scene(q.pause); J.expoVite = true; J.scene(.001); if (q.expo) M.lum.expo *= q.expo; J.lampe = q.lampe; J.scene(.001); J.lampe = q.lampe; J.scene(.001); return M.cv.toDataURL('image/png');
}
