// film(nom, prepare, instants, colonnes, largeur) : joue la partie image par image et assemble les instants choisis (outil d'essai)
import {fige,envoie} from './essai.js';
export async function film(nom,prep,T,col=3,L=640,ech=.9){fige();const J=window.J,M=J.M,e0=M.ech;M.ech=ech;await prep();const hh=Math.round(L*M.cv.height/M.cv.width),c=document.createElement('canvas');c.width=L*col;c.height=hh*Math.ceil(T.length/col);const g=c.getContext('2d');let t=0,i=0;const dt=1/60;
  for(const f of T){while(t<f-1e-6){J.pas(dt);t+=dt;M.nPart=M.nT=0;J.scene(dt);}g.drawImage(M.cv,(i%col)*L,(i/col|0)*hh,L,hh);g.fillStyle='#fff';g.font='16px sans-serif';g.fillText(f.toFixed(2)+' s',(i%col)*L+8,(i/col|0)*hh+20);i++;await new Promise(r=>setTimeout(r));}M.ech=e0;return envoie(c,nom);}
