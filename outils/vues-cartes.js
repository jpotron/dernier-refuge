// Mêmes vues, mêmes zombies à chaque fois : pour comparer l'image avant et après un changement du moteur (outil d'essai).
// await vuesCartes('nom') → captures/nom.jpg (six vues de la carte ouverte)
import {alea} from './vues-alea.js';import './essai.js';
export async function vuesCartes(nom,L=800,col=2,choix,tang){Math.random=alea(7);const J=window.J,E=window.E,C=J.C;J.opt.mode='mission';J.nouvelle();E.fige();J.reserve=[];J.C={...J.C,nb:0};
  const z3=v=>()=>{const H=J.horde,p=J.joueur;H.vide();let n=0;for(const [d,q]of[[3.2,-1.1],[5.5,1.3],[8.5,-.4],[13,1.6]]){const a=v.x+Math.sin(v.l)*d+Math.cos(v.l)*q,b=v.z-Math.cos(v.l)*d+Math.sin(v.l)*q;if(J.W.libre(a,b))H.ajoute(a,b,{type:n++*2%8});}for(let k=0;k<14;k++){J.pas(.02);p.pos=[v.x,J.W.sol(v.x,v.z),v.z];p.v=[0,0];p.lacet=v.l;p.tang=v.t||0;p.vie=100;J.effets.pas(.02);J.M.nPart=J.M.nT=0;}J.mal=0;};
  const S=C.survie,V=[...C.etapes.map(([x,z,l])=>({x,z,l})),{x:S.x,z:S.z,l:S.l+2.2}].map(v=>({...v,nu:1,n:6,f:z3(v)}));await E.planche(nom,choix?choix.map(i=>({...V[i],t:tang||0,f:z3({...V[i],t:tang||0})})):V,col,L);J.C=C;return[J.M.sc.w,J.M.sc.h,J.M.stats.dessins,Math.round(J.M.stats.tri),J.M.gl.getError()];}
window.vuesCartes=vuesCartes;
