// L'hélicoptère de l'avant-poste : l'un tourne au-dessus de la base, l'autre attend à l'héliport, rotor lancé.
// Ses pièces (corps, rotor, rotor de queue) sont rangées à la fin du décor : voir W.mobiles dans outils/avantposte.js.
import {hasard,liss} from './maths.js';
const mul=(a,b)=>{const o=[];for(let i=0;i<3;i++)for(let k=0;k<3;k++)o.push(a[i*3]*b[k]+a[i*3+1]*b[3+k]+a[i*3+2]*b[6+k]);return o;},app=(m,v)=>[0,1,2].map(i=>m[i*3]*v[0]+m[i*3+1]*v[1]+m[i*3+2]*v[2]);
const X=a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,c,-s,0,s,c];},Y=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,s,0,1,0,-s,0,c];},Z=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,-s,0,s,c,0,0,0,1];};
// ronde : centre, demi-axes, altitude, secondes par tour
const RONDE={x:66,z:-46,a:58,b:50,h:25,T:38,p0:.62};
export class Helico{
  constructor(j){this.j=j;this.t=0;this.monde();}
  monde(){const v=this.j.M.ville;this.on=!!v.mobiles;this.g=v.mobiles;this.i=v.helice;this.pose=v.pose;}
  debut(){this.t=0;}
  lieu(t){const R=RONDE,a=R.p0-t/R.T*6.2832,x=R.x+Math.cos(a)*R.a,z=R.z+Math.sin(a)*R.b,y=R.h+2.4*Math.sin(t*.31)+.5*Math.sin(t*.83);return[x,y,z];}
  pas(dt){if(!this.on)return;this.t+=dt;const p=this.p=this.lieu(this.t),q=this.lieu(this.t+.2),dx=q[0]-p[0],dz=q[2]-p[2];this.M=mul(Y(Math.atan2(-dz,dx)),mul(Z(-.09+.015*Math.sin(this.t*.7)),X(-.21+.03*Math.sin(this.t*.43))));
    // neige soulevée par le rotor de celui qui attend
    const [x,y,z]=this.pose,c=this.j.cam,d=Math.hypot(c[0]-x,c[2]-z);if(d<46&&(this.tp=(this.tp||0)-dt)<0){this.tp=.07;const a=hasard(6.283),r=hasard(6,9.5),E=this.j.effets,L=E.lum([x+Math.cos(a)*r,y+.6,z+Math.sin(a)*r]);E.add({g:7,p:[x+Math.cos(a)*r,y+.15,z+Math.sin(a)*r],v:[Math.cos(a)*hasard(3,6),hasard(.3,1.1),Math.sin(a)*hasard(3,6)],t:0,d:hasard(1,1.9),a:.35,b:hasard(1.2,2.1),f:0,r:hasard(6.28),w:hasard(-1,1),c:L.map(v=>v*.40),al:.20,mo:1.1});}}
  // pièces à dessiner : triangles, rotation, pivot, déplacement
  get pieces(){if(!this.on||!this.M)return[];const {p,h,q}=this.i,g=this.g,L=[],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),s=this.t*21,un=(M,o,corps)=>{if(corps)L.push({g:g[0],R:M,pi:p,d:sub(o,p),ombre:1});for(const [k,e,r]of[[1,h,Y(s)],[2,q,Z(s*2.7)]]){const pi=add(p,e);L.push({g:g[k],R:mul(M,r),pi,d:sub(add(o,app(M,e)),pi),ombre:corps});}};
    un(this.M,this.p,true);const [x,y,z,a]=this.pose;un(Y(a),[x,y,z],false);return L;}
  // volume du bruit : le plus proche des deux
  get bruit(){if(!this.on||!this.p)return 0;const c=this.j.cam,d1=Math.hypot(c[0]-this.p[0],c[1]-this.p[1],c[2]-this.p[2]),d2=Math.hypot(c[0]-this.pose[0],c[2]-this.pose[2]);return Math.min(.75,.55*liss(150,22,d1)**1.5+.75*liss(75,8,d2)**1.6);}
}
