// Soldats alliés de l'avant-poste (Mission) : deux équipiers ouvrent la voie jusqu'à la cour, un guetteur couvre la base depuis la tour,
// deux sentinelles gardent la grille et deux hommes attendent près de l'hélicoptère. Ils tirent sur les zombies, sans prendre le travail du joueur ; rien ne les blesse.
import {v3,q,borne,hasard,alea} from './maths.js';import {OS} from './perso.js';import {ARMES} from './armes.js';
const SOLDAT=12,tour=a=>Math.atan2(Math.sin(a),Math.cos(a)),ARME='assaut',TE=OS.TE??5,S3=OS.S3??3;
export class Escouade{
  constructor(j){this.j=j;this.l=[];this.monde();}
  // corps, casque et sac ne sont chargés que pour les cartes qui ont des soldats
  monde(){this.l=[];this.def=this.j.niveau==='basse'?null:this.j.C.soldats;if(!this.def||this.pret)return;const M=this.j.M;this.att??=M.soldat(SOLDAT).then(()=>{const c=this.j.horde.corps;c.T[SOLDAT]??=c.gabarit(M.zombies[SOLDAT]);this.pret=true;if(this.voulu==='menu')this.figure();else if(this.voulu)this.debut();}).catch(e=>{this.att=null;console.warn('soldats',e.message);});}
  vide(){this.l=[];this.voulu=false;}
  // au menu : quelques hommes en joue, immobiles
  figure(){this.voulu='menu';this.l=[];if(this.def&&this.pret)(this.j.C.menu.s||[]).forEach((p,i)=>this.neuf({p:p.slice(0,2),l:p[2]},i));}
  tient(dt){for(const e of this.l){const a=e.a;a.tang=(e.S.t||-.03)+.015*Math.sin(this.j.t*.7+e.regard);a.vise=Math.PI-e.S.l+.05*Math.sin(this.j.t*.31+e.regard);if((a.tl=(a.tl||0)-dt)<=0){a.tl=.3;this.lumiere(a);}this.j.horde.corps.tireur(a,dt,this.j.t+e.regard);}}
  debut(){this.l=[];this.voulu=true;if(!this.def||!this.pret||this.j.surv.actif||this.j.duo)return;this.def.forEach((S,i)=>{if(!S.r||!(this.j.etape>0))this.neuf(S,i);});}
  neuf(S,i){const c=this.j.horde.corps,W=this.j.W,a=c.neuf(SOLDAT,alea(31+i*17),null);a.teinte.fill(1);const [x,z]=S.p,y=S.y??W.sol(x,z);Object.assign(a,{pos:[x,y,z],cap:0,vit:0,pas:S.l,vise:Math.PI-S.l,tang:0,bas:0,recul:0,charge:0,jet:-1,arme:ARME,lum:{sh:new Float32Array(12),vis:0},fond:0,mort:false,loin:20});this.l.push({a,S,k:0,ecl:0,er:0,salve:0,tS:0,rep:hasard(.4,1.6),cible:null,tc:hasard(.3),bal:30,regard:hasard(6)});this.lumiere(a);c.tireur(a,.016,i*3);}
  lumiere(a){const p=a.pos;this.j.M.sonde(p[0],p[1]+1,p[2],a.lum);if(p[1]>4){a.lum.vis=Math.max(a.lum.vis,.9);}}
  pas(dt){if(!this.l.length)return;const j=this.j,W=j.W,H=j.horde,c=H.corps;
    for(const e of this.l){const {a,S}=e;a.loin=Math.hypot(a.pos[0]-j.cam[0],a.pos[2]-j.cam[2]);if(a.loin>95)continue;const o=[a.pos[0],a.pos[1]+1.58,a.pos[2]];
      // cible : le zombie en vue le plus proche ; les dormeurs éloignés sont laissés tranquilles
      if((e.tc-=dt)<0){e.tc=.35;let b=null,m=S.R||24;if(!S.apres||j.portail>.5)for(const z of H.l){if(z.mort||z.dort&&(z.loin>9))continue;const d=Math.hypot(z.pos[0]-o[0],z.pos[2]-o[2]);if(d<m&&W.voit(o,[z.J[9],z.J[10],z.J[11]])){m=d;b=z;}}e.cible=b;}
      if(e.cible?.mort)e.cible=null;const z=e.cible;let vx=0,vz=0;
      if(S.r&&e.k<S.r.length){const [x,w]=S.r[e.k],dx=x-a.pos[0],dz=w-a.pos[2],l=Math.hypot(dx,dz);if(l<.6)e.k++;else{const v=z?Math.hypot(z.pos[0]-o[0],z.pos[2]-o[2])<9?0:1.1:a.loin>16?1.2:3.7;vx=dx/l*v;vz=dz/l*v;}}
      const v=Math.hypot(vx,vz);{const J=j.joueur.pos,ex=a.pos[0]-J[0],ez=a.pos[2]-J[2],q=Math.hypot(ex,ez);if(S.r&&q<.95&&q>.01){vx+=ex/q*(.95-q)*6;vz+=ez/q*(.95-q)*6;}}if(v>.05||vx||vz){W.deplace(a.pos,vx*dt,vz*dt,.30);a.pos[1]+=(W.sol(a.pos[0],a.pos[2])-a.pos[1])*Math.min(1,dt*12);if(v>.05)a.pas=Math.atan2(vx,vz);}a.vit+=(v-a.vit)*Math.min(1,dt*7);
      let but=Math.PI-S.l+.45*Math.sin(j.t*.23+e.regard),ta=0;if(z){const d=[z.J[6]-o[0],z.J[7]+.12-o[1],z.J[8]-o[2]];but=Math.atan2(d[0],d[2]);ta=Math.atan2(d[1],Math.hypot(d[0],d[2]));}else if(v>.5)but=a.pas;else if(a.pos[1]>4)ta=-.18;
      a.vise+=tour(but-a.vise)*Math.min(1,dt*7);a.tang+=(ta-a.tang)*Math.min(1,dt*7);a.recul=Math.max(0,a.recul-dt*13);e.ecl=Math.max(0,e.ecl-dt*19);
      // rafales courtes, puis une pause
      if(z&&Math.abs(tour(but-a.vise))<.12){if(e.salve>0){if((e.tS-=dt)<=0){e.tS=ARMES[ARME].cadence*1.1;e.salve--;this.tire(e,z,o);if(!e.salve)e.rep=hasard(1.1,2.4);}}else if((e.rep-=dt)<=0)e.salve=2+(Math.random()*4|0);}
      if((a.tl=(a.tl||0)-dt)<=0){a.tl=.3;this.lumiere(a);}c.tireur(a,dt,j.t+e.regard);}}
  bouche(a){const W=a.arm,b=this.j.M.armes[ARMES[ARME].f].bouche;return v3.add(W.p,v3.add(v3.mul(W.R,b[0]),v3.add(v3.mul(W.U,b[1]),v3.mul(W.F,-b[2]))));}
  eclair(e){e.ecl=1;e.er=hasard(6.28);e.ei=36+(Math.random()<.5?0:1);e.a.recul=1;}
  tire(e,z,o){const j=this.j,a=e.a,g=.035,d=v3.nor([z.J[6]-o[0]+hasard(-g,g)*z.loin*.4,z.J[7]+.1-o[1]+hasard(-g,g)*8,z.J[8]-o[2]+hasard(-g,g)*z.loin*.4]),m=j.W.rayon(o,d,70),h=j.horde.touche(o,d,m?m.t:70),bo=this.bouche(a),fin=v3.add(o,v3.mul(d,h?h.t:m?m.t:70));this.eclair(e);j.sons.tirDe(a.pos,ARMES[ARME].son,.6);if(h)j.horde.frappe(h,o,d,6);else if(m)j.effets.impact(m,d);if(e.salve&1)j.effets.trait(bo,fin);}
  // la grille : le jeu décide des tirs, la sentinelle la plus proche les joue
  sentinelle(p,vers){let b=null,m=6;for(const e of this.l){const d=Math.hypot(e.a.pos[0]-p[0],e.a.pos[2]-p[2]);if(e.S.garde&&d<m){m=d;b=e;}}if(!b)return null;const a=b.a;a.vise=Math.atan2(vers[0]-a.pos[0],vers[2]-a.pos[2]);a.tang=Math.atan2(vers[1]-a.pos[1]-1.5,Math.hypot(vers[0]-a.pos[0],vers[2]-a.pos[2]));this.eclair(b);return this.bouche(a);}
  // ce que le moteur dessine : corps, puis casque, sac et arme
  get corps(){return this.l.filter(e=>e.a.loin<95).map(e=>e.a);}
  get portes(){const L=[];for(const {a}of this.l){if(!a.arm||a.loin>70)continue;L.push({n:ARMES[ARME].f,p:a.arm.p,r:a.arm.r,lum:a.lum,fixe:1});if(a.loin>45)continue;for(const [n,i,d]of[['casque',TE,[0,0,0]],['paquetage',S3,[0,.10,.0]]]){const k=[a.Q[i*4],a.Q[i*4+1],a.Q[i*4+2],a.Q[i*4+3]],s=Math.sin(a.cap),c=Math.cos(a.cap),m=v=>{const w=q.rot(k,v);return[w[0]*c+w[2]*s,w[1],-w[0]*s+w[2]*c];},R=m([-1,0,0]),U=m([0,1,0]),F=m([0,0,1]),D=m(d);L.push({n,p:[a.J[i*3]+D[0],a.J[i*3+1]+D[1],a.J[i*3+2]+D[2]],r:[0,1,2].flatMap(x=>[R[x],U[x],-F[x]]),lum:a.lum,fixe:1});}}return L;}
  // flammes et ombres de contact ; renvoie la lumière du tir le plus proche
  dessine(M){let f=null,m=14;for(const e of this.l){const a=e.a;if(a.loin<26&&a.pos[1]<4)M.tache([a.J[0],this.j.W.sol(a.J[0],a.J[2])+.02,a.J[2]],[0,1,0],.62,0,[.5,.75,.25,.25],.10,.09,.08,.5);if(e.ecl<=0||!a.arm)continue;const b=this.bouche(a),s=.13*e.ecl;M.particule(b[0],b[1],b[2],s,e.er,1,e.ei,1,7,4.6,2.3,e.ecl);M.particule(b[0],b[1],b[2],s*1.8,0,1,39,1,2.2,1.1,.35,.5*e.ecl);if(a.loin<m){m=a.loin;f=[b[0],b[1],b[2],e.ecl*2.4];}}return f;}
}
