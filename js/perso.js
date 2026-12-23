// Corps des zombies : mélange d'animations, posture de mort-vivant, puis pantin physique (ragdoll) quand ils tombent.
import {q,v3,borne,mel,liss} from './maths.js';
const NB=22,PAR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20];PAR[5]=4;
const PE=0,S1=1,S2=2,S3=3,CO=4,TE=5,CL=6,BL=7,AL=8,ML=9,CR=10,BR=11,AR=12,MR=13,CuL=14,JL=15,PL=16,OL=17,CuR=18,JR=19,PR=20,OR=21,PAS=NB*4+4;
const qm=(o,i,a,j,b,k)=>{const ax=a[j],ay=a[j+1],az=a[j+2],aw=a[j+3],bx=b[k],by=b[k+1],bz=b[k+2],bw=b[k+3];o[i]=aw*bx+ax*bw+ay*bz-az*by;o[i+1]=aw*by-ax*bz+ay*bw+az*bx;o[i+2]=aw*bz+ax*by-ay*bx+az*bw;o[i+3]=aw*bw-ax*bx-ay*by-az*bz;};
export class Corps{
  constructor(M){this.A=M.anim;this.clips={};for(const c of this.A.clips)this.clips[c.nom]=c;const R=this.A.repos;
    this.T=M.zombies.map(z=>{const t=z.tetes,d=(i,j)=>v3.nor(v3.sub(t[j],t[i])),s=(i,j)=>v3.nor(v3.sub(R[j],R[i])),C=new Float32Array(NB*4);for(let i=0;i<NB;i++)C[i*4+3]=1;const m=(i,j)=>C.set(q.vers(d(i,j),s(i,j)),i*4);m(BL,AL);m(AL,ML);C.copyWithin(ML*4,AL*4,AL*4+4);m(BR,AR);m(AR,MR);C.copyWithin(MR*4,AR*4,AR*4+4);m(CuL,JL);m(JL,PL);m(CuR,JR);m(JR,PR);
      const rel=new Float32Array(NB*3);t.forEach((p,i)=>{const o=i?t[PAR[i]]:[0,0,0];rel.set(v3.sub(p,o),i*3);});return{t,C,rel,h:t[0][1],dir:{[BL]:d(BL,AL),[AL]:d(AL,ML),[BR]:d(BR,AR),[AR]:d(AR,MR),[CuL]:d(CuL,JL),[JL]:d(JL,PL),[CuR]:d(CuR,JR),[JR]:d(JR,PR),[TE]:[0,.98,.2]}};});
    this.t1=new Float32Array(PAS);this.t2=new Float32Array(PAS);this.acc=new Float32Array(NB*4);
    // vitesse au sol naturelle de chaque marche : évite les pieds qui glissent
    this.vit={};for(const n of['Walk_Loop','Jog_Fwd_Loop','Sprint_Loop'])this.vit[n]=this.vitesse(this.clips[n],this.T[0]);}
  vitesse(c,T){const Q=this.t1,pied=[[],[]];for(let f=0;f<c.n;f++){this.ech(c,f,Q,1);for(const [k,a,b,p]of[[0,CuL,JL,PL],[1,CuR,JR,PR]]){const r=(i)=>q.rot(q.mul([...Q.subarray(i*4,i*4+4)],[...T.C.subarray(i*4,i*4+4)]),[...T.rel.subarray((i+1)*3,(i+1)*3+3)]);const u=r(a),v=r(b);pied[k].push([u[1]+v[1],u[2]+v[2]]);}}
    const s=[];for(let f=1;f<c.n;f++){const k=pied[0][f][0]<pied[1][f][0]?0:1;s.push((pied[k][f-1][1]-pied[k][f][1])*this.A.fps);}s.sort((a,b)=>a-b);return Math.max(.6,s[s.length>>1]);}
  ech(c,f,o,p,mix){ // image f (réelle) du clip c ; p = poids si mélange sur o
    const d=this.A.d,n=c.n;f=c.boucle?((f%(n-1))+(n-1))%(n-1):borne(f,0,n-1);const i=Math.floor(f),t=f-i,a=(c.debut+i)*PAS,b=(c.debut+Math.min(i+1,n-1))*PAS;
    for(let k=0;k<NB*4;k+=4){let x0=d[a+k],y0=d[a+k+1],z0=d[a+k+2],w0=d[a+k+3],x1=d[b+k],y1=d[b+k+1],z1=d[b+k+2],w1=d[b+k+3];let s=x0*x1+y0*y1+z0*z1+w0*w1<0?-t:t;const u=1-t;let x=x0*u+x1*s,y=y0*u+y1*s,z=z0*u+z1*s,w=w0*u+w1*s,l=1/Math.sqrt(x*x+y*y+z*z+w*w);x*=l;y*=l;z*=l;w*=l;
      if(mix){const g=o[k]*x+o[k+1]*y+o[k+2]*z+o[k+3]*w<0?-p:p,h=1-p;x=o[k]*h+x*g;y=o[k+1]*h+y*g;z=o[k+2]*h+z*g;w=o[k+3]*h+w*g;l=1/Math.sqrt(x*x+y*y+z*z+w*w);x*=l;y*=l;z*=l;w*=l;}o[k]=x;o[k+1]=y;o[k+2]=z;o[k+3]=w;}
    for(let k=88;k<91;k++){const v=(d[a+k]*(1-t)+d[b+k]*t)/8192;o[k]=mix?o[k]*(1-p)+v*p:v;}}
  neuf(type,g){const z={type,Q:new Float32Array(NB*4),P:new Float32Array(NB*3),J:new Float32Array(NB*3),os:new Float32Array(NB*12),plaies:new Float32Array(24),ph:g()*40,s:g()*100,st:{bras:g()<.25?.25:.55+g()*.4,bas:.1+g()*.35,ecart:.05+g()*.2,penche:.10+g()*.28,tete:(g()-.5)*.7,cou:(g()-.5)*.35,boite:g()<.5?(g()<.5?1:-1)*(.35+g()*.6):0,tors:(g()-.5)*.35,un:g()<.3?(g()<.5?1:2):0}};return z;}
  // z.vit : vitesse réelle ; z.att (0..1 progression d'attaque ou -1) ; z.choc (secondes restantes) ; z.regard [lacet,tangage] ; z.course 0..1 ; z.genou 0..1
  pose(z,dt,t){const T=this.T[z.type],Q=this.t1,S=z.st,v=z.vit,c=this.clips;const co=borne((v-1.7)/1.2,0,1),sp=borne((v-3.4)/1.2,0,1),im=borne(v/.45,0,1);
    const vw=this.vit.Walk_Loop,vj=this.vit.Jog_Fwd_Loop,vs=this.vit.Sprint_Loop;const cyc=mel(mel(v/vw*30/(c.Walk_Loop.n-1),v/vj*30/(c.Jog_Fwd_Loop.n-1),co),v/vs*30/(c.Sprint_Loop.n-1),sp);z.cy=((z.cy||S.tete+.5)+cyc*dt)%1;let ph=z.cy;if(S.boite&&co<.5)ph=ph+Math.abs(S.boite)*.10*Math.sin(ph*6.283);
    this.ech(c.Idle_Loop,t*22+z.s*7,Q,1);if(im>0)this.ech(c.Walk_Loop,ph*(c.Walk_Loop.n-1),Q,im,1);if(co>0)this.ech(c.Jog_Fwd_Loop,ph*(c.Jog_Fwd_Loop.n-1),Q,co,1);if(sp>0)this.ech(c.Sprint_Loop,ph*(c.Sprint_Loop.n-1),Q,sp,1);
    if(z.genou>0)this.ech(c.Fixing_Kneeling,t*24+z.s*9,Q,liss(0,1,z.genou),1);
    if(z.choc>0){const k=1-z.choc/.42,cl=z.chocT?c.Hit_Head:c.Hit_Chest;this.ech(cl,k*(cl.n-1),Q,Math.sin(Math.min(1,k*1.25)*Math.PI)*.85,1);}
    if(z.att>=0){const cl=z.attG?c.Punch_Jab:c.Punch_Cross;this.ech(cl,z.att*(cl.n-1),Q,.55*Math.sin(Math.min(1,z.att)*Math.PI),1);}
    const O=z.Q;for(let i=0;i<NB;i++)qm(O,i*4,Q,i*4,T.C,i*4);
    // bras tendus vers la proie
    const w0=S.bras*(1-z.genou)*(z.eveil??1)*(1-.55*sp),wob=k=>Math.sin(t*(1.7+k*.6)+z.s*k)*.10+Math.sin(t*3.9+z.s*2.3*k)*.04,at=z.att>=0?Math.sin(z.att*Math.PI):0;
    for(const [b,a,m,s,no]of[[BL,AL,ML,1,1],[BR,AR,MR,-1,2]]){let w=S.un===no?w0*.25:w0;w=Math.max(w,at*.8);if(w<.02)continue;const ba=-S.bas+wob(no)+at*.25;const u=q.vers(T.dir[b],v3.nor([s*(S.ecart+wob(no+2)*.6),ba,1])),l=q.vers(T.dir[a],v3.nor([-s*(.10+at*.1),ba+.12+wob(no+4)*1.5,1]));const p=(i,r)=>O.set(q.slerp([...O.subarray(i*4,i*4+4)],r,w),i*4);p(b,u);p(a,l);p(m,q.mul(q.axe(1,0,0,.35+wob(no+5)*2),l));}
    if(S.boite){const [cu,j]=S.boite>0?[CuL,JL]:[CuR,JR],k=Math.abs(S.boite)*.6*(1-co)*(1-z.genou);if(k>0)O.set(q.slerp([...O.subarray(j*4,j*4+4)],[...O.subarray(cu*4,cu*4+4)],k),j*4);}
    // rotations ajoutées, transmises aux os suivants
    const A=this.acc,pe=(S.penche+.12*co)*(1-z.genou),ro=S.boite*.10*Math.sin(z.cy*6.283)*(1-co),rg=z.regard||[0,0],add={[S1]:q.mul(q.axe(1,0,0,pe*.45),q.axe(0,0,1,ro)),[S2]:q.mul(q.axe(1,0,0,pe*.35),q.axe(0,1,0,S.tors*.5)),[S3]:q.mul(q.axe(1,0,0,pe*.2+at*.18),q.axe(0,1,0,S.tors*.5)),[CO]:q.mul(q.axe(1,0,0,-pe*.55+rg[1]*.4),q.mul(q.axe(0,1,0,rg[0]*.4-S.tors*.6),q.axe(0,0,1,S.cou))),[TE]:q.mul(q.axe(1,0,0,-pe*.3+rg[1]*.5+Math.sin(t*2.3+z.s)*.05),q.mul(q.axe(0,1,0,rg[0]*.5+Math.sin(t*1.1+z.s*3)*.08),q.axe(0,0,1,S.tete+Math.sin(t*.9+z.s)*.08)))};
    for(let i=0;i<NB;i++){const o=i*4;if(i===0){A[0]=A[1]=A[2]=0;A[3]=1;continue;}const p=PAR[i]*4;if(add[i])qm(A,o,A,p,add[i],0);else{A[o]=A[p];A[o+1]=A[p+1];A[o+2]=A[p+2];A[o+3]=A[p+3];}if(p>=0&&i<CuL&&i>0)qm(O,o,A,o,O.slice(o,o+4),0);}
    z.P[0]=T.t[0][0]+Q[88]*T.h*.6;z.P[1]=T.t[0][1]+Q[89]*T.h;z.P[2]=T.t[0][2]+Q[90]*T.h*.6;this.chaine(z,T);}
  chaine(z,T){const O=z.Q,P=z.P,os=z.os,J=z.J,s=Math.sin(z.cap),c=Math.cos(z.cap);for(let i=0;i<NB;i++){const o=i*4,x=O[o],y=O[o+1],w=O[o+2],k=O[o+3];
      if(i){const p=PAR[i],a=p*4,r=T.rel,e=i*3,qx=O[a],qy=O[a+1],qz=O[a+2],qw=O[a+3],vx=r[e],vy=r[e+1],vz=r[e+2],tx=2*(qy*vz-qz*vy),ty=2*(qz*vx-qx*vz),tz=2*(qx*vy-qy*vx);P[e]=P[p*3]+vx+qw*tx+qy*tz-qz*ty;P[e+1]=P[p*3+1]+vy+qw*ty+qz*tx-qx*tz;P[e+2]=P[p*3+2]+vz+qw*tz+qx*ty-qy*tx;}
      const m=i*12,h=T.t[i],e=i*3,a=1-2*(y*y+w*w),b=2*(x*y-w*k),d=2*(x*w+y*k),f=2*(x*y+w*k),g=1-2*(x*x+w*w),l=2*(y*w-x*k),n=2*(x*w-y*k),u=2*(y*w+x*k),v=1-2*(x*x+y*y);os[m]=a;os[m+1]=b;os[m+2]=d;os[m+3]=P[e]-a*h[0]-b*h[1]-d*h[2];os[m+4]=f;os[m+5]=g;os[m+6]=l;os[m+7]=P[e+1]-f*h[0]-g*h[1]-l*h[2];os[m+8]=n;os[m+9]=u;os[m+10]=v;os[m+11]=P[e+2]-n*h[0]-u*h[1]-v*h[2];
      J[e]=P[e]*c+P[e+2]*s+z.pos[0];J[e+1]=P[e+1]+z.pos[1];J[e+2]=-P[e]*s+P[e+2]*c+z.pos[2];}}
  // point du monde -> corps au repos (pour y laisser une plaie)
  auRepos(z,b,p){const s=Math.sin(-z.cap),c=Math.cos(-z.cap),x=p[0]-z.pos[0],y=p[1]-z.pos[1],w=p[2]-z.pos[2],m=[x*c+w*s,y,-x*s+w*c],o=b*4,Q=[z.Q[o],z.Q[o+1],z.Q[o+2],z.Q[o+3]];return v3.add(this.T[z.type].t[b],q.rot(q.conj(Q),v3.sub(m,[z.P[b*3],z.P[b*3+1],z.P[b*3+2]])));}
  tete(z){const o=TE*4;const d=q.rot([z.Q[o],z.Q[o+1],z.Q[o+2],z.Q[o+3]],[0,.10,.035]),s=Math.sin(z.cap),c=Math.cos(z.cap);return[z.J[TE*3]+d[0]*c+d[2]*s,z.J[TE*3+1]+d[1],z.J[TE*3+2]-d[0]*s+d[2]*c];}
  // ───── pantin ─────
  tombe(z,imp,os,v){const T=this.T[z.type],P=z.P,g=i=>[P[i*3],P[i*3+1],P[i*3+2]],o=TE*4,te=v3.add(g(TE),q.rot([z.Q[o],z.Q[o+1],z.Q[o+2],z.Q[o+3]],[0,.12,.03]));const X=[g(PE),g(CO),te,g(BL),g(AL),g(ML),g(BR),g(AR),g(MR),g(CuL),g(JL),g(PL),g(CuR),g(JR),g(PR)],s=Math.sin(-z.cap),c=Math.cos(-z.cap),lo=(a)=>[a[0]*c+a[2]*s,a[1],-a[0]*s+a[2]*c];
    const vl=lo(v),il=lo(imp),cible={[TE]:[2,1],[CO]:[2,1],[S3]:[1,3,6],[S2]:[1,0],[S1]:[0,1],[PE]:[0,9,12],[BL]:[3,4],[AL]:[4,5],[BR]:[6,7],[AR]:[7,8],[CuL]:[9,10],[JL]:[10,11],[CuR]:[12,13],[JR]:[13,14]}[os]||[1,0];
    const r=z.pantin={X,V:X.map((p,i)=>{const k=cible.includes(i)?1:.22,h=p[1]/1.5;return[p[0]-(vl[0]*h+il[0]*k)/60,p[1]-(il[1]*k)/60,p[2]-(vl[2]*h+il[2]*k)/60];}),t:0,L:[],m:[]};
    const t=T.t,R=[t[PE],t[CO],v3.add(t[TE],[0,.12,.03]),t[BL],t[AL],t[ML],t[BR],t[AR],t[MR],t[CuL],t[JL],t[PL],t[CuR],t[JR],t[PR]];const D=(a,b)=>v3.len(v3.sub(R[a],R[b]));
    for(const [a,b]of[[0,1],[1,3],[1,6],[3,6],[0,3],[0,6],[9,12],[0,9],[0,12],[3,9],[6,12],[3,12],[6,9],[1,9],[1,12],[1,2],[3,4],[4,5],[6,7],[7,8],[9,10],[10,11],[12,13],[13,14]])r.L.push([a,b,D(a,b)]);
    for(const [a,b,k]of[[2,3,.8],[2,6,.8],[2,0,.82],[9,11,.55],[12,14,.55],[3,5,.4],[6,8,.4]])r.m.push([a,b,D(a,b)*k]);r.m.push([10,13,.13],[11,14,.12],[5,0,.18],[8,0,.18],[4,1,.2],[7,1,.2],[10,1,.45],[13,1,.45]);
    const ba=(a,b,x,y)=>{const Y=v3.nor(v3.sub(b,a));let X_=v3.sub(x,y);X_=v3.nor(v3.sub(X_,v3.mul(Y,v3.dot(X_,Y))));return q.base(X_,Y,v3.cross(X_,Y));};r.ba=ba;r.r0=q.conj(ba(R[0],R[1],R[9],R[12]));r.r1=q.conj(ba(R[0],R[1],R[3],R[6]));r.h0=[...P.subarray(0,3)];}
  simule(z,dt,sol,mur){const r=z.pantin,X=r.X,V=r.V;r.t+=dt;if(r.t>3.6)return false;const am=.988,G=9.8*dt*dt,s=Math.sin(z.cap),c=Math.cos(z.cap);
    for(let i=0;i<15;i++){const p=X[i],o=V[i],x=p[0],y=p[1],w=p[2];p[0]+=borne((x-o[0])*am,-.22,.22);p[1]+=borne((y-o[1])*am,-.22,.22)-G;p[2]+=borne((w-o[2])*am,-.22,.22);o[0]=x;o[1]=y;o[2]=w;}
    for(let it=0;it<7;it++){for(const [a,b,l]of r.L){const p=X[a],u=X[b],dx=u[0]-p[0],dy=u[1]-p[1],dz=u[2]-p[2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-5,k=(d-l)/d*.5;p[0]+=dx*k;p[1]+=dy*k;p[2]+=dz*k;u[0]-=dx*k;u[1]-=dy*k;u[2]-=dz*k;}
      for(const [a,b,l]of r.m){const p=X[a],u=X[b],dx=u[0]-p[0],dy=u[1]-p[1],dz=u[2]-p[2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-5;if(d>=l)continue;const k=(d-l)/d*.35;p[0]+=dx*k;p[1]+=dy*k;p[2]+=dz*k;u[0]-=dx*k;u[1]-=dy*k;u[2]-=dz*k;}
      for(let i=0;i<15;i++){const p=X[i],ra=i===2?.11:i<2?.13:i===3||i===6?.10:i===9||i===12?.12:.065,wx=p[0]*c+p[2]*s+z.pos[0],wz=-p[0]*s+p[2]*c+z.pos[2];if(it===0||it===6){const m=mur(wx,wz,p[1]+z.pos[1]);if(m){p[0]+=m[0]*c-m[1]*s;p[2]+=m[0]*s+m[1]*c;}r['g'+i]=sol(wx,wz)-z.pos[1];}const g=r['g'+i]+ra;if(p[1]<g){p[1]=g;const o=V[i];o[0]+=(p[0]-o[0])*.30;o[2]+=(p[2]-o[2])*.30;o[1]=mel(o[1],p[1],.6);}}}
    const T=this.T[z.type],O=z.Q,g=(i)=>[O[i*4],O[i*4+1],O[i*4+2],O[i*4+3]],me=(i,k)=>O.set(k,i*4),k0=q.mul(r.ba(X[0],X[1],X[9],X[12]),r.r0),k1=q.mul(r.ba(X[0],X[1],X[3],X[6]),r.r1);const f=Math.min(1,r.t*7),mix=(i,k)=>me(i,f<1?q.slerp(g(i),k,f):k);
    mix(PE,k0);mix(S1,q.slerp(k0,k1,.35));mix(S2,q.slerp(k0,k1,.7));mix(S3,k1);mix(CL,k1);mix(CR,k1);const suit=(i,a,b)=>{const k=g(i),d=v3.nor(v3.sub(X[b],X[a]));me(i,q.nor(q.mul(q.vers(q.rot(k,T.dir[i]),d),k)));};suit(TE,1,2);me(CO,q.slerp(k1,g(TE),.5));suit(BL,3,4);suit(AL,4,5);suit(BR,6,7);suit(AR,7,8);suit(CuL,9,10);suit(JL,10,11);suit(CuR,12,13);suit(JR,13,14);mix(ML,g(AL));mix(MR,g(AR));for(const [p,j]of[[PL,JL],[PR,JR]]){mix(p,g(j));me(p+1,g(p));}
    z.P.set(X[0],0);this.chaine(z,T);return true;}
}
export const OS={PE,S1,S2,S3,CO,TE,BL,AL,ML,BR,AR,MR,CuL,JL,PL,CuR,JR,PR};
// capsules de tir : [os départ, os arrivée, rayon, dégâts, os touché]
export const CAPS=[[PE,S2,.165,1,S1],[S2,CO,.185,1,S3],[BL,AL,.068,.55,BL],[AL,ML,.055,.45,AL],[BR,AR,.068,.55,BR],[AR,MR,.055,.45,AR],[CuL,JL,.095,.6,CuL],[JL,PL,.07,.5,JL],[CuR,JR,.095,.6,CuR],[JR,PR,.07,.5,JR]];
