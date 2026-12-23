// Grenades : on vise en gardant le bouton appuyé (la courbe s'affiche), on lance en relâchant. Rebonds, mèche, explosion.
import {v3,borne,hasard,liss,mel} from './maths.js';
const G=9.8,VITESSE=13.5,MONTE=3.1,MECHE=2.4,APRES=.55,RAYON=7.5,DEGATS=330,MAX=3,RECHARGE=8,R=.036,LACHE=.42,GESTE=.82;
export class Grenades{
  constructor(j){this.j=j;this.mG=new Float32Array(12);this.vide();}
  vide(){this.l=[];this.feux=[];this.n=MAX;this.rech=0;this.vise=false;this.geste=null;this.vu=-1;}
  // appui : la courbe apparaît ; relâchement : la grenade part
  appuie(){const j=this.j;if(j.etat!=='jeu'||j.fini||j.chg||this.geste||this.vise)return;if(this.n<=0){j.sons.vide();j.refus();return;}this.vise=true;}
  relache(){if(!this.vise)return;this.vise=false;const j=this.j;if(j.etat!=='jeu'||j.fini||this.n<=0)return;this.n--;this.geste={t:0};j.sons.goupille();}
  annule(){this.vise=false;}
  // d'où et comment part la grenade
  depart(){const j=this.j,J=j.joueur,o=j.cam,m=v3.add(v3.add(v3.mul(J.dir,.55),v3.mul(j.droite,-.13)),v3.mul(j.haut,.03)),l=v3.len(m),d=v3.mul(m,1/l),h=j.W.rayon(o,d,l+.1),p=v3.add(o,v3.mul(d,h?Math.max(0,h.t-.1):l));return{p,v:[J.dir[0]*VITESSE+J.v[0],J.dir[1]*VITESSE+MONTE,J.dir[2]*VITESSE+J.v[1]],t:MECHE,r:[1,0,0,0,1,0,0,0,1],w:[hasard(5,9),hasard(-3,3),hasard(-3,3)],nb:0};}
  // un pas de vol ; renvoie la force du choc s'il y a rebond
  vole(g,dt){const W=this.j.W,v=g.v;let choc=0,r=dt;v[1]-=G*dt;for(let k=0;k<3&&r>1e-4;k++){const l=v3.len(v);if(l<.04)break;const d=v3.mul(v,1/l),m=W.rayon(g.p,d,l*r+R);if(!m){g.p=v3.add(g.p,v3.mul(v,r));break;}const a=Math.max(0,m.t-R);g.p=v3.add(g.p,v3.mul(d,a));r-=Math.max(a/l,1e-3);const n=m.n,vn=v3.dot(v,n),so=n[1]>.6;choc=Math.max(choc,-vn);if(so&&vn<-.9)g.sol=1;for(let i=0;i<3;i++)v[i]=(v[i]-n[i]*vn)*(so?.45:.72)-n[i]*vn*(-vn<.9&&so?0:.36);}
    const y=W.sol(g.p[0],g.p[2])+R;if(g.p[1]<y){g.p[1]=y;if(v[1]<0){if(v[1]<-.9)g.sol=1;choc=Math.max(choc,-v[1]);v[1]=v[1]<-.9?-v[1]*.36:0;v[0]*=.45;v[2]*=.45;}}if(g.p[1]<y+.02&&Math.abs(v[1])<.5){const f=1-Math.min(1,dt*2.4);v[0]*=f;v[2]*=f;}return choc;}
  pas(dt){const j=this.j;if(this.n<MAX){this.rech+=dt;if(this.rech>=RECHARGE){this.rech=0;this.n++;}}if(j.fini||j.chg)this.vise=false;
    const a=this.geste;if(a){const t0=a.t;a.t+=dt;if(t0<LACHE&&a.t>=LACHE&&!j.fini){this.l.push(this.depart());j.sons.lance();}if(a.t>=GESTE)this.geste=null;}
    for(let i=this.l.length-1;i>=0;i--){const g=this.l[i];g.t-=dt;const n=dt>.012?2:1;for(let k=0;k<n;k++){const c=this.vole(g,dt/n);if(c>.9){j.sons.rebond(g.p,Math.min(1,c/7));g.w=[hasard(-9,9),hasard(-6,6),hasard(-9,9)];}}
      if(g.sol)g.t=Math.min(g.t,g.dit?g.t:APRES),g.dit=1;   // une fois au sol, elle explose vite : là où la courbe l'annonçait
      for(const z of j.horde.l){if(z.mort||g.z===z)continue;const dx=g.p[0]-z.pos[0],dz=g.p[2]-z.pos[2],h=g.p[1]-z.pos[1];if(dx*dx+dz*dz<.085&&h<(z.rampe>.5?.4:1.75)){g.z=z;g.v[0]*=-.12;g.v[2]*=-.12;j.sons.rebond(g.p,.3);}}
      const vi=Math.min(1,v3.len(g.v)/4),w=v3.mul(g.w,dt*vi),l=v3.len(w);if(l>1e-4){const [x,y,z]=v3.mul(w,1/l),s=Math.sin(l),c=Math.cos(l),q=1-c,A=[c+x*x*q,x*y*q-z*s,x*z*q+y*s,y*x*q+z*s,c+y*y*q,y*z*q-x*s,z*x*q-y*s,z*y*q+x*s,c+z*z*q],B=g.r;g.r=[0,1,2].flatMap(a=>[0,1,2].map(b=>A[a*3]*B[b]+A[a*3+1]*B[3+b]+A[a*3+2]*B[6+b]));}
      if(g.t<=0){this.l.splice(i,1);this.explose(g.p);}}
    for(let i=this.feux.length-1;i>=0;i--)if((this.feux[i].t+=dt)>1.6)this.feux.splice(i,1);}
  explose(p){const j=this.j,J=j.joueur,o=[p[0],p[1]+.2,p[2]],d=Math.hypot(J.pos[0]-p[0],J.pos[1]+1-p[1],J.pos[2]-p[2]);this.feux.push({p:[p[0],p[1]+.7,p[2]],t:0});j.effets.explosion(p);j.sons.boum(p);const r=j.horde.souffle(p,RAYON,DEGATS);j.st.tues+=r.tues;j.st.grenade=(j.st.grenade||0)+r.tues;if(r.touches)j.marque(r.tues>0);j.horde.bruit(p,60);j.secousse=Math.min(2.6,j.secousse+3.4/(1+d*.22));if(navigator.vibrate&&d<14)navigator.vibrate(d<6?120:50);
    if(d<5.2&&j.W.voit(o,j.cam))j.blesse(55*Math.pow(1-d/5.2,.8)*j.dif.deg,p);}
  // lumière de l'explosion la plus forte en ce moment
  lumiere(){let b=null;for(const f of this.feux){const w=95*Math.exp(-f.t*17)+11*Math.exp(-f.t*3.6)*(.8+.4*Math.random());if(!b||w>b[3])b=[...f.p,w];}return b;}
  // arme baissée pendant le geste (0..1), puis main qui arme et lance
  baisse(){const a=this.geste;return a?liss(0,.13,a.t)*liss(GESTE,.56,a.t):0;}
  main(){const a=this.geste;if(!a||a.t<.09||a.t>.66)return null;const K=[[.09,-.04,-.36,.02,-.35],[.24,-.045,.015,-.03,.30],[.34,-.05,.05,.03,.46],[LACHE,.03,.10,-.10,-.10],[.66,.12,-.46,-.06,-1.15]];let i=0;while(i<K.length-2&&a.t>K[i+1][0])i++;const A=K[i],B=K[i+1],u=liss(A[0],B[0],a.t),x=mel(A[1],B[1],u),y=mel(A[2],B[2],u),z=mel(A[3],B[3],u),r=mel(A[4],B[4],u),c=Math.cos(r),s=Math.sin(r),P=[-.16,-.34,-.12],m=this.mG;
    m.set([1,0,0,x,0,c,-s,P[1]+y-(c*P[1]-s*P[2]),0,s,c,P[2]+z-(s*P[1]+c*P[2])]);return{m,sans:a.t>=LACHE?'arme':''};}
  dessine(M){if(!this.vise)return;const g=this.depart(),o=this.j.cam;g.t=9;for(let i=0;i<54;i++){const c=this.vole(g,1/36),d=Math.hypot(g.p[0]-o[0],g.p[1]-o[1],g.p[2]-o[2]);if(i>2&&i%2===0)M.particule(g.p[0],g.p[1],g.p[2],.026+.0085*d,0,1,39,.25,4.5,3.2,1.4,Math.min(1,i/7));if(c>0||i===53){const y=g.p[1]+.03+.006*d,r=.55;for(let k=0;k<18;k++){const a=k/18*6.283+this.j.t*.8;M.particule(g.p[0]+Math.sin(a)*r,y,g.p[2]+Math.cos(a)*r,.030+.0095*d,0,1,39,.25,6,1.1,.2,1);}break;}}}
  get etat(){return[this.n,this.n<MAX?this.rech/RECHARGE:0];}
}
