// Moments à regarder après un changement du moteur : tir, explosion, épave, blessé, portail ouvert, menu, changement de carte (outil d'essai).
import './essai.js';
export async function scenes(nom,L=800){const J=window.J,E=window.E,M=J.M;J.opt.mode='mission';J.nouvelle();E.fige();J.reserve=[];const p=J.joueur,vide=()=>{M.nPart=M.nT=0;},pose=(x,z,l,t=0)=>{p.pos=[x,J.W.sol(x,z),z];p.v=[0,0];p.lacet=l;p.tang=t;p.vie=100;},tourne=(n,d=.02)=>{for(let k=0;k<n;k++){const q=[...p.pos],l=p.lacet,t=p.tang;J.pas(d);p.pos=q;p.lacet=l;p.tang=t;J.effets.pas(d);if(k<n-1)vide();}};
  const o=J.expl.l.filter(o=>o.t!=='bidon'&&o.t!=='oxygene'&&J.W.libre(o.p[0],o.p[2]+6))[0]||J.expl.l[0],b=J.expl.l.find(o=>(o.t==='bidon'||o.t==='oxygene')&&J.W.libre(o.p[0],o.p[2]+5))||o,V=[],S=J.C.etapes;
  const devant=(o,d)=>{for(let a=0;a<6.28;a+=.4){const x=o.p[0]-Math.sin(a)*d,z=o.p[2]+Math.cos(a)*d;if(J.W.libre(x,z))return[x,z,a];}return[o.p[0],o.p[2]+d,0];};
  V.push({f:()=>{J.horde.vide();const [x,z,l]=S[0];pose(x,z,l);J.horde.ajoute(x+Math.sin(l)*4-1*Math.cos(l),z-Math.cos(l)*4,{});tourne(10);J.souris=true;tourne(6);J.souris=false;}});
  V.push({f:()=>{const [x,z,a]=devant(b,6);J.horde.vide();pose(x,z,a,-.1);tourne(4);J.expl.explose(b);tourne(7);}});
  V.push({f:()=>{const [x,z,a]=devant(o,7);pose(x,z,a,-.1);tourne(4);J.expl.explose(o);tourne(12);}});
  V.push({f:()=>{tourne(260);}});V.push({f:()=>{p.vie=12;J.mal=.9;}});
  V.push({f:()=>{const [px,pz]=J.C.p,[bx,bz]=J.C.but,d=Math.atan2(bx-px,-(bz-pz));for(let r=9;r>3;r-=.5){const x=px-Math.sin(d)*r,z=pz+Math.cos(d)*r;if(J.W.libre(x,z)){pose(x,z,d);break;}}J.mal=0;J.portail=.6;tourne(2);J.portail=.6;}});
  await E.planche(nom,V.map(v=>({...v,n:1})),2,L);const noms=Object.getOwnPropertyNames(Object.getPrototypeOf(J.expl)).join(' ');J.quitte();J.scene(.02);J.expoVite=true;J.scene(.02);await E.envoie(M.cv,nom+'-menu');return[noms,o.t,!!o.etat,b.t,!!b.etat,M.gl.getError()];}
window.scenes=scenes;
