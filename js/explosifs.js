// Ce qui explose : voitures, camions, tonneaux en feu, et le souffle commun à toutes les explosions (grenades comprises).
import {v3,borne,hasard} from './maths.js';
// pv : résistance ; R,deg : souffle sur les zombies ; rj,dj : sur le joueur ; ro,do : sur les objets voisins ; k : taille de l'effet
const TYPES={berline:{pv:310,R:8.5,deg:420,rj:7,dj:74,ro:5.5,do:400,k:1.5},utilitaire:{pv:380,R:9,deg:440,rj:7.4,dj:78,ro:5.8,do:420,k:1.6},bus:{pv:650,R:11,deg:500,rj:8.5,dj:86,ro:6.5,do:450,k:1.9},camion:{pv:700,R:11,deg:500,rj:8.5,dj:86,ro:6.5,do:450,k:1.9},citerne:{pv:420,R:15,deg:700,rj:12,dj:95,ro:11,do:700,k:2.6},pompe:{pv:120,R:9.5,deg:460,rj:7.6,dj:74,ro:9.5,do:460,k:1.75},bidon:{pv:58,R:6.4,deg:340,rj:5.4,dj:52,ro:4.2,do:330,k:1.15},oxygene:{pv:42,R:6.2,deg:330,rj:4.3,dj:38,ro:4.2,do:330,k:1.05}};
// ceux-là s'envolent, au lieu de brûler puis de sauter
const VOLE=o=>o.t==='bidon'||o.t==='oxygene';
export const GRENADE={R:7.5,deg:330,rj:5.2,dj:55,ro:5,do:380,k:1};
export class Explosifs{
  constructor(j){this.j=j;this.l=[];this.eclats=[];this.monde();}
  // Survie : les épaves lointaines et hors de vue redeviennent des voitures entières (sauf celles qui brûlaient déjà)
  repare(Y){const j=this.j,L=[];for(const o of this.l){if(!o.mort||VOLE(o)||o.f!==undefined||o.etat&&o.etat.t<12)continue;if(Y.some(J=>Math.hypot(o.p[0]-J.pos[0],o.p[2]-J.pos[2])<24||j.W.voit(J.oeil||j.cam,[o.p[0],o.p[1]+o.h+.4,o.p[2]])))continue;this.neuf(o);L.push(o.i);}return L;}
  neuf(o){o.mort=false;o.prevu=0;o.meche=0;o.feu=null;o.pv=o.T.pv;this.pose(o,null);}
  // un objet par voiture ou tonneau de la carte ; c'est le même tableau que lit le moteur graphique
  monde(){const v=this.j.M.ville;this.l=(v.objets||[]).map((o,i)=>({...o,i,T:TYPES[o.t],c:Math.cos(o.a),s:Math.sin(o.a),etat:null}));for(const o of this.l)v.objets[o.i].etat=null;this.vide();}
  vide(){this.eclats=[];this.file=[];this.att=0;for(const o of this.l){o.pv=o.T.pv*(o.f!==undefined&&!VOLE(o)?.6:1);o.meche=0;o.mort=false;o.feu=null;this.pose(o,null);}this.j.W?.remet();}
  pose(o,e){o.etat=e;const v=this.j.M.ville.objets[o.i];if(v)v.etat=e;}
  // distance d'un point au rectangle au sol de l'objet
  dist(o,x,z){const dx=x-o.p[0],dz=z-o.p[2],u=Math.abs(dx*o.c-dz*o.s)-o.L,w=Math.abs(dx*o.s+dz*o.c)-o.w;return Math.hypot(Math.max(0,u),Math.max(0,w));}
  // point de l'objet donné dans son repère (avant, haut, côté)
  point(o,u,y,w){return[o.p[0]+u*o.c+w*o.s,o.p[1]+y,o.p[2]-u*o.s+w*o.c];}
  // par : qui a tiré ; les morts de l'explosion lui reviendront. À deux, seul l'hôte compte les dégâts
  balle(i,p,deg){const o=this.l[i];if(!o||o.mort)return;if(this.j.invite)this.j.duo.dit({e:'o',i,d:deg});else this.blesse(o,deg,0);}
  blesse(o,deg,par){if(o.mort)return;o.pv-=deg;o.par=par;if(o.pv<=0){if(!o.prevu){o.prevu=1;this.file.push({o,t:0});}return;}
    // moteur touché : la voiture prend feu, puis explose toute seule
    if(!VOLE(o)&&!o.meche&&o.pv<o.T.pv*.5){this.prend(o);if(this.j.hote)this.j.duo.dit({e:'f',i:o.i});}}
  prend(o){o.meche=hasard(2.6,3.6);const E=this.j.effets,a=o.t==='citerne'?0:o.L*.62;o.feu=E.allume(this.point(o,a,o.h*(o.t==='berline'?.62:.5),0),.75);this.j.sons.prise(o.p);}
  souffle(p,T,sauf,par){for(const o of this.l){if(o.mort||o===sauf||o.prevu)continue;const d=this.dist(o,p[0],p[2]);if(d>T.ro||Math.abs(p[1]-o.p[1])>5)continue;const g=T.do*(1-d/T.ro);if(g>=o.pv){o.prevu=1;o.par=par;this.file.push({o,t:hasard(.16,.30)+d*.05});}else this.blesse(o,g,par);}}
  pas(dt){for(const o of this.l)if(o.meche>0&&!o.mort&&!o.prevu){o.meche-=dt;if(o.feu)o.feu.p[3]=Math.min(1.5,o.feu.p[3]+dt*.25);if(o.meche<=0&&!this.j.invite){o.prevu=1;this.file.push({o,t:0});}}
    this.att-=dt;for(const f of this.file)f.t-=dt;if(this.att<=0){const k=this.file.findIndex(f=>f.t<=0);if(k>=0){const [f]=this.file.splice(k,1);this.att=.13;this.explose(f.o);}}
    // la carcasse est soulevée puis retombe ; le tonneau s'envole
    for(const o of this.l){const e=o.etat;if(!e)continue;e.t+=dt;e.braise=Math.max(0,1-e.t/6)**1.5;if(e.fixe)continue;const n=dt>.02?2:1,h=dt/n;for(let k=0;k<n;k++){e.v[1]-=9.8*h;for(let i=0;i<3;i++){e.d[i]+=e.v[i]*h;e.r[i]+=e.w[i]*h;}
        if(VOLE(o)){if(e.d[1]<e.bas){const c=-e.v[1];e.d[1]=e.bas;if(c>1.2){this.j.sons.tole(this.lieu(o),Math.min(1,c/8));e.v[1]=c*.3;e.v[0]*=.55;e.v[2]*=.55;e.w=e.w.map(v=>v*.5);}else{e.v[1]=0;e.v[0]*=1-h*5;e.v[2]*=1-h*5;e.w=[0,0,0];const c=Math.PI/2;e.r[0]+=(Math.round((e.r[0]-c)/Math.PI)*Math.PI+c-e.r[0])*Math.min(1,h*10);if(Math.hypot(e.v[0],e.v[2])<.05&&e.t>3)e.fixe=1;}}this.mur(o,e);}
        else if(e.d[1]<=0){const c=-e.v[1];e.d[1]=0;if(c>.8&&!e.posee){e.posee=1;this.j.sons.tole(o.p,1);const J=this.j,q=Math.hypot(J.cam[0]-o.p[0],J.cam[2]-o.p[2]);J.secousse=Math.min(1.5,J.secousse+1/(1+q*.3));}e.v=[0,c>.8?c*.16:0,0];e.w=[0,0,0];for(const i of[0,2])e.r[i]+=((e.fin[i]||0)-e.r[i])*Math.min(1,h*14);if(e.t>2.5)e.fixe=1;}}}
    for(let i=this.eclats.length-1;i>=0;i--)if((this.eclats[i].t+=dt)>1.8)this.eclats.splice(i,1);}
  lieu(o){const e=o.etat;return e?[o.p[0]+e.d[0],o.p[1]+e.d[1]+o.h/2,o.p[2]+e.d[2]]:[...o.p];}
  // un tonneau en vol ne traverse pas les murs
  mur(o,e){const l=Math.hypot(e.v[0],e.v[2]);if(l<.3)return;const m=this.j.W.rayon(this.lieu(o),[e.v[0]/l,0,e.v[2]/l],.45);if(m){const q=2*(e.v[0]*m.n[0]+e.v[2]*m.n[2]);if(q<0){e.v[0]=(e.v[0]-q*m.n[0])*.4;e.v[2]=(e.v[2]-q*m.n[2])*.4;}}}
  explose(o){if(o.mort)return;o.mort=true;const j=this.j;if(j.hote)j.duo.dit({e:'x',i:o.i});const E=j.effets,b=VOLE(o),pompe=o.t==='pompe',gros=o.t==='citerne'||o.t==='bus'||o.t==='camion',c=[o.p[0],o.p[1]+(b?.35:.45),o.p[2]];
    // le feu d'origine laisse la place à un feu au sol, qui garde la lumière calculée de la carte
    if(o.feu)E.eteint(o.feu);if(o.f!==undefined)E.eteint(E.fixes[o.f]);
    const J=j.joueur,a=hasard(6.283);this.pose(o,b?{t:0,d:[0,0,0],r:[0,0,0],bas:o.w-o.h/2+.02,v:[Math.sin(a)*hasard(1.5,4),hasard(7,10.5),Math.cos(a)*hasard(1.5,4)],w:[hasard(4,9)*(Math.random()<.5?1:-1),hasard(-2,2),hasard(-2,2)],brule:1,braise:1,g:hasard(9)}
      :{t:0,d:[0,0,0],r:[0,0,0],v:[0,pompe?.6:gros?1.7:hasard(3.2,4.2),0],w:[hasard(-.35,.35)*(gros||pompe?.3:1),0,hasard(-.55,.55)*(gros||pompe?.2:1)],fin:pompe?[hasard(-.09,.09),0,hasard(-.12,.12)]:[hasard(-.02,.02),0,hasard(-.025,.025)],brule:1,braise:1,g:hasard(9)});
    // le temps du souffle, l'objet ne protège personne ; un tonneau disparaît pour de bon
    j.W.efface(o.i,true);this.boum(c,o.T,o,o.par);if(!b)j.W.efface(o.i,false);else j.W.ouvre(o.p[0],o.p[2]);
    const y=j.W.sol(o.p[0],o.p[2]);if(b)E.allume([o.p[0],y+.02,o.p[2]],Math.max(.9,E.fixes[o.f]?.p0[3]||.9),true);else{E.allume(this.point(o,o.L*.42,o.h*.5,0),gros?2.1:1.7,o.f!==undefined);E.allume(this.point(o,-o.L*.32,o.h*.55,0),gros?1.9:1.35);}
    E.debris(c,o.T.k,b?3:7);}
  // souffle commun : effets, zombies, joueur, réactions en chaîne ; la grenade du partenaire ne blesse pas
  boum(p,T,sauf,par=0){const j=this.j,J=j.joueur,st=j.st,o=[p[0],p[1]+.35,p[2]];if(T.chair){j.effets.eclate(p);j.sons.eclate(p);}else{this.eclats.push({p:[p[0],p[1]+.7+.3*T.k,p[2]],t:0,k:T.k});j.effets.explosion(p,T.k);j.sons.boum(p,T.k);}
    const r=j.horde.souffle(o,T.R,T.deg,T.z,par);if(par===j.moi){st.tues+=r.tues;st.boum=(st.boum||0)+r.tues;if(r.touches)j.marque(r.tues>0);}j.horde.bruit(p,T.chair?22:40+20*T.k);const d=sauf?Math.hypot(this.dist(sauf,J.pos[0],J.pos[2]),J.pos[1]-p[1]>3?9:0):Math.hypot(J.pos[0]-p[0],J.pos[1]+1-p[1],J.pos[2]-p[2]);
    j.secousse=Math.min(3,j.secousse+3.4*T.k/(1+d*.22));if(navigator.vibrate&&d<16)navigator.vibrate(d<6?140:60);
    if(d<T.rj&&!(T===GRENADE&&par!==j.moi)&&j.W.voit(o,j.cam))j.blesse(T.dj*Math.pow(1-d/T.rj,.8)*j.dif.deg,p);if(T.ro&&!j.invite)this.souffle(p,T,sauf,par);}
  // lumière de l'explosion la plus forte en ce moment
  lumiere(){let b=null;for(const f of this.eclats){const w=(95*Math.exp(-f.t*17/f.k)+11*Math.exp(-f.t*3.6/f.k)*(.8+.4*Math.random()))*f.k;if(!b||w>b[3])b=[...f.p,w];}return b;}
}
