// Les zombies : apparition, poursuite, attaque, blessures, chute.
import {Corps,OS,CAPS} from './perso.js';import {v3,borne,hasard,liss} from './maths.js';
export class Horde{
  constructor(M,W,jeu){this.M=M;this.W=W;this.j=jeu;this.corps=new Corps(M);this.l=[];this.t=0;this.tBfs=0;this.graine=7;this.n=0;}
  vide(){this.l.length=0;}
  get actifs(){let n=0;for(const z of this.l)if(!z.mort)n++;return n;}
  ajoute(x,z,o={}){const nc=this.M.zombies.length,ty=o.type??(this.n++*3)%nc,k=this.corps.neuf(ty,Math.random);const r=Math.random(),co=o.course??.2;Object.assign(k,{pos:[x,this.W.sol(x,z),z],cap:o.cap??Math.random()*6.28,vit:0,vie:100*(this.j.dif.vie),mort:false,att:-1,choc:0,eveil:o.dort?0:1,genou:o.genou?1:0,dort:!!o.dort,regard:[0,0],vmax:(r<co?hasard(3.5,4.7):r<co+.3?hasard(1.7,2.5):hasard(.75,1.25))*this.j.dif.vit,lum:{sh:new Float32Array(12),vis:0},fond:0,cri:hasard(1,6),nP:0,recul:[0,0],coince:0,tl:0});k.pres=0;k.jam=0;k.gueule=0;if(k.vmax>3)k.st.boite*=.3;
    // quelques-uns arrivent déjà en rampant, ou un bras en moins
    if(o.rampe??(!o.dort&&k.vmax<1.6&&Math.random()<.09)){k.rampe=1;if(Math.random()<.6)k.perdu|=Math.random()<.5?4:8;}else if((o.perdu??-1)>=0)k.perdu=o.perdu;else if(Math.random()<.10)k.perdu|=Math.random()<.5?1:2;this.moignon(k,k.perdu);this.M.sonde(k.pos[0],k.pos[1]+1,k.pos[2],k.lum);this.corps.pose(k,.016,this.t);this.l.push(k);return k;}
  // plaie au bout d'un membre manquant
  moignon(z,b){for(const [m,i]of[[1,OS.AL],[2,OS.AR],[4,OS.JL],[8,OS.JR]])if(b&m){const t=z.T.t0[i];z.plaies.set([t[0],t[1],t[2],.12],(z.nP++%6)*4);}}
  crie(z,k){z.gueule=1;this.j.sons.grogne(z.pos,k);}
  aTerre(z){if(z.rampe)return;z.rampe=.02;z.att=-1;z.cri=.2;this.j.sons.chute(z.pos);}
  // cherche une case à une distance de parcours donnée, hors de vue du joueur
  place(d0,d1,cache=true){const W=this.W,J=this.j.joueur,o=[J.pos[0],J.pos[1]+1.6,J.pos[2]];for(let e=0;e<26;e++){const d=hasard(d0,d1),L=W.parDist[Math.floor(d/2)];if(!L)continue;const c=L[Math.floor(Math.random()*L.length)],[x,z]=W.pos(c);const q=Math.hypot(x-o[0],z-o[2]);if(q<9||(W.ferme&&z<W.zs&&x<W.px+3))continue;if(this.l.some(k=>!k.mort&&Math.hypot(k.pos[0]-x,k.pos[2]-z)<1))continue;if(cache&&q<62){const y=W.sol(x,z);const de=((x-o[0])*J.dir[0]+(z-o[2])*J.dir[2])/q;if(de>-.1&&(W.voit(o,[x,y+1.6,z])||W.voit(o,[x,y+.6,z])))continue;if(q<14)continue;}return[x,z];}return null;}
  // changement de carte : même troupe, nouveau monde
  monde(W){this.W=W;this.l.length=0;}
  bruit(p,r){for(const z of this.l)if(z.dort&&!z.mort&&Math.hypot(z.pos[0]-p[0],z.pos[2]-p[2])<r)z.reveil=z.reveil??hasard(.1,.9);}
  pas(dt){this.t+=dt;const J=this.j.joueur,W=this.W,c=this.corps;this.tBfs-=dt;if(this.tBfs<=0){this.tBfs=.3;W.poursuite(J.pos[0],J.pos[2]);}
    const V=this.l;let morts=0;for(let i=V.length-1;i>=0;i--){const z=V[i];if(z.mort){morts++;if(z.pantin&&!z.fige){if(!c.simule(z,Math.min(dt,.02),(x,w)=>W.sol(x,w),(x,w,y)=>W.pousse(x,w,.12,y)))z.fige=true;else if(z.pantin.t>.5&&!z.mare&&z.pantin.X[0][1]<.45){z.mare=1;const p=[z.J[OS.S3*3],W.sol(z.J[OS.S3*3],z.J[OS.S3*3+2])+.02,z.J[OS.S3*3+2]];this.j.effets.flaque(p);}}z.tm+=dt;if(morts>this.j.maxCorps)z.tm+=dt*6;if(z.tm>14){z.fond+=dt*.8;if(z.fond>=1)V.splice(i,1);}continue;}
      const dx=J.pos[0]-z.pos[0],dz=J.pos[2]-z.pos[2],d=Math.hypot(dx,dz);
      if(z.reveil!==undefined){z.reveil-=dt;if(z.reveil<=0){z.dort=false;z.reveil=undefined;this.crie(z,1);}}
      if(z.dort){if(d<9||(d<20&&Math.random()<dt*.35&&W.voit([z.pos[0],z.pos[1]+1.5,z.pos[2]],[J.pos[0],J.pos[1]+1.6,J.pos[2]])))z.reveil=z.reveil??.15;z.vit=0;}else{z.eveil=Math.min(1,z.eveil+dt*1.6);z.genou=Math.max(0,z.genou-dt*1.1);}
      if(d>75&&!z.dort){V.splice(i,1);continue;}
      if(z.choc>0)z.choc-=dt;const ra=z.rampe>0;if(ra&&z.rampe<1)z.rampe=Math.min(1,z.rampe+dt/.62);z.pres+=((d<4.2&&!z.dort?1:0)-z.pres)*Math.min(1,dt*2.6);let vx=0,vz=0,cible=null;
      if(!z.dort&&z.genou<.2){const f=d<6&&W.voit([z.pos[0],z.pos[1]+.9,z.pos[2]],[J.pos[0],J.pos[1]+.9,J.pos[2]])?[dx/d,dz/d]:W.versJoueur(z.pos[0],z.pos[2]);if(f)cible=Math.atan2(f[0],f[1]);
        z.att0=(z.att0||0)-dt;if(z.att>=0){const a=z.att;z.att+=dt/.95;cible=Math.atan2(dx,dz);if(a<.42&&z.att>=.42&&d<1.75)this.j.blesse(this.j.dif.deg*(ra?hasard(4,7):hasard(8,13)),z.pos);if(z.att>=1){z.att=-1;z.att0=hasard(.15,.6);}}else if(d<1.45&&z.att0<=0&&!this.j.fini){z.att=0;z.attG=Math.random()<.5;this.crie(z,2);}}
      if(cible!==null){let e=cible-z.cap;e=Math.atan2(Math.sin(e),Math.cos(e));z.cap+=borne(e,-dt*(z.vmax>3?6:3.4),dt*(z.vmax>3?6:3.4));const al=Math.cos(e);const cy=(z.cy||0)*12.566;let v=(ra?Math.min(z.vmax,.8)*(.55+.45*Math.sin(cy)):z.vmax*(z.vmax<2?1+.42*z.st.sac*Math.sin(cy):1))*borne(al*1.4,.12,1)*(z.choc>0?.12:1);if(ra&&z.rampe<1)v=0;if(d<1.05)v=0;else if(z.att>=0)v*=.45;z.vit+=(v-z.vit)*Math.min(1,dt*4.5);}else z.vit*=1-Math.min(1,dt*5);
      vx=Math.sin(z.cap)*z.vit+z.recul[0];vz=Math.cos(z.cap)*z.vit+z.recul[1];z.recul[0]*=1-Math.min(1,dt*7);z.recul[1]*=1-Math.min(1,dt*7);
      for(let k=0;k<V.length;k++){const o=V[k];if(o===z||o.mort)continue;const ex=z.pos[0]-o.pos[0],ez=z.pos[2]-o.pos[2],q=ex*ex+ez*ez;if(q<.52&&q>1e-6){const l=Math.sqrt(q),f=(.72-l)*3.2;vx+=ex/l*f;vz+=ez/l*f;}}
      if(d<.72&&d>1e-4){vx-=dx/d*(.72-d)*8;vz-=dz/d*(.72-d)*8;}
      const x0=z.pos[0],z0=z.pos[2];if(!z.dort)W.deplace(z.pos,vx*dt,vz*dt,.27);z.pos[1]+=(W.sol(z.pos[0],z.pos[2])-z.pos[1])*Math.min(1,dt*12);
      if(z.vit>.5&&Math.hypot(z.pos[0]-x0,z.pos[2]-z0)<z.vit*dt*.15){z.coince+=dt;if(z.coince>1.2){z.cap+=hasard(-1.5,1.5);z.coince=.4;}if(d>25&&z.coince>.9){V.splice(i,1);continue;}}else z.coince=0;
      let ry=Math.atan2(dx,dz)-z.cap;ry=borne(Math.atan2(Math.sin(ry),Math.cos(ry)),-1.1,1.1);const k=z.dort?0:1;z.regard[0]+=(ry*k-z.regard[0])*Math.min(1,dt*4);z.regard[1]+=((d<4?-.12:0)*k-z.regard[1])*Math.min(1,dt*4);
      z.cri-=dt;if(z.cri<=0){z.cri=hasard(3,9);if(d<32&&!z.dort)this.crie(z,z.vmax>3?1:0);}
      z.tl-=dt;if(z.tl<=0){z.tl=.2;this.M.sonde(z.pos[0],z.pos[1]+1,z.pos[2],z.lum);}
      z.loin=d;if(d<30||(this.n+++i)%2===0)c.pose(z,d<30?dt:dt*2,this.t);else c.pose(z,dt,this.t);}}
  // rayon o,d contre les corps debout : renvoie {z,t,os,k}
  touche(o,d,max,marge=0){let b=null;for(const z of this.l){if(z.mort&&(!z.pantin||z.pantin.t>.6))continue;const cx=z.J[OS.S2*3]-o[0],cy=z.J[OS.S2*3+1]-o[1],cz=z.J[OS.S2*3+2]-o[2],pr=cx*d[0]+cy*d[1]+cz*d[2];if(pr<-1||pr-1.3>max)continue;if(cx*cx+cy*cy+cz*cz-pr*pr>1.7)continue;
      const te=this.corps.tete(z),r=.135+marge,ex=te[0]-o[0],ey=te[1]-o[1],ez=te[2]-o[2],p=ex*d[0]+ey*d[1]+ez*d[2],q=ex*ex+ey*ey+ez*ez-p*p;if(q<r*r&&p>0){const t=p-Math.sqrt(r*r-q);if(t<max&&(!b||t<b.t))b={z,t,os:OS.TE,k:4.2,tete:true};}
      for(const [a,e,ra,k,os,bit]of CAPS){if(z.perdu&bit)continue;const J=z.J,ax=J[a*3],ay=J[a*3+1],az=J[a*3+2],t=capsule(o,d,ax,ay,az,J[e*3],J[e*3+1],J[e*3+2],ra+marge);if(t>0&&t<max&&(!b||t<b.t))b={z,t,os,k};}}return b;}
  frappe(h,o,d,deg){const z=h.z,p=[o[0]+d[0]*h.t,o[1]+d[1]*h.t,o[2]+d[2]*h.t];const r=this.corps.auRepos(z,h.os,v3.add(p,v3.mul(d,.03))),i=(z.nP++%6)*4;z.plaies.set([r[0],r[1],r[2],h.tete?.055:.05+Math.random()*.03],i);
    this.j.effets.sang(p,d,h.tete);this.corps.choque(z,p,d,deg/29,h.tete);if(z.mort){z.pantin&&z.pantin.V.forEach((v,k)=>{if(k<3)v[0]-=0;});return{mort:false};}
    z.vie-=deg*h.k;if(z.dort){z.dort=false;}z.choc=.42;z.chocT=h.tete;const f=1.5/(1+z.vit*.3);z.recul[0]+=d[0]*f;z.recul[1]+=d[2]*f;
    if(h.os===OS.CuL||h.os===OS.CuR||h.os===OS.JL||h.os===OS.JR){z.jam+=deg*h.k;if(z.jam>40&&z.vie>0)this.aTerre(z);}
    if(z.vie<=0){z.mort=true;z.tm=0;const v=[Math.sin(z.cap)*z.vit,0,Math.cos(z.cap)*z.vit];this.corps.tombe(z,[d[0]*(h.tete?5.2:4.2),d[1]*3+(h.tete?1.2:.5),d[2]*(h.tete?5.2:4.2)],h.os,v);this.j.sons.chute(z.pos);if(Math.random()<.6)this.j.sons.grogne(z.pos,3);return{mort:true,tete:h.tete};}return{mort:false,tete:h.tete};}
  // explosion en p : dégâts selon la distance si rien ne protège, corps projetés, membres arrachés tout près
  souffle(p,R,deg){const o=[p[0],p[1]+.25,p[2]],W=this.W;let tues=0,touches=0;for(const z of this.l){const J=z.J,c=[J[6],J[7],J[8]],e=v3.sub(c,o),d=v3.len(e);if(d>R||z.fond>0)continue;const k=1-d/R;
      if(d>.7&&!W.voit(o,c)&&!W.voit(o,this.corps.tete(z)))continue;const u=v3.nor([e[0],Math.max(e[1],0)+.30+.25*k,e[2]]),vi=2+10*k,arr=q=>{if(d<R*.42)for(const b of[1,2,4,8])if(!(z.perdu&b)&&Math.random()<q){z.perdu|=b;this.moignon(z,b);}};
      if(z.mort){if(z.pantin){z.fige=false;z.tm=Math.min(z.tm,7);this.corps.souleve(z,v3.mul(u,vi*.8));arr(.25);}continue;}
      touches++;z.dort=false;z.vie-=deg*Math.pow(k,1.15);for(let i=0;i<3;i++){const b=[OS.S2,OS.S3,OS.CuL,OS.CuR,OS.BL,OS.BR][Math.random()*6|0],q=[J[b*3]-u[0]*.10+hasard(-.06,.06),J[b*3+1]-hasard(.05,.2),J[b*3+2]-u[2]*.10+hasard(-.06,.06)],r=this.corps.auRepos(z,b,q);z.plaies.set([r[0],r[1],r[2],hasard(.06,.13)],(z.nP++%6)*4);}
      this.j.effets.sang(c,u,k>.45);
      if(z.vie<=0){z.mort=true;z.tm=0;tues++;this.corps.tombe(z,v3.mul(u,2+5*k),OS.S2,v3.mul(u,vi));arr(.38);this.j.sons.chute(z.pos);}
      else{z.choc=.42;z.chocT=false;this.corps.choque(z,c,u,1+2.5*k);z.recul[0]+=u[0]*6*k;z.recul[1]+=u[2]*6*k;this.crie(z,1);if(k>.18)this.aTerre(z);}}return{tues,touches};}
}
function capsule(o,d,ax,ay,az,bx,by,bz,r){const bax=bx-ax,bay=by-ay,baz=bz-az,ox=o[0]-ax,oy=o[1]-ay,oz=o[2]-az,bb=bax*bax+bay*bay+baz*baz,bd=bax*d[0]+bay*d[1]+baz*d[2],bo=bax*ox+bay*oy+baz*oz,rd=d[0]*ox+d[1]*oy+d[2]*oz,oo=ox*ox+oy*oy+oz*oz,a=bb-bd*bd,b=bb*rd-bo*bd,c=bb*oo-bo*bo-r*r*bb;let h=b*b-a*c;if(h>=0&&a>1e-9){const t=(-b-Math.sqrt(h))/a,y=bo+t*bd;if(y>0&&y<bb)return t;const q=y<=0?[ox,oy,oz]:[o[0]-bx,o[1]-by,o[2]-bz],e=d[0]*q[0]+d[1]*q[1]+d[2]*q[2],f=q[0]*q[0]+q[1]*q[1]+q[2]*q[2]-r*r;h=e*e-f;if(h>0)return-e-Math.sqrt(h);}return-1;}
