// Corps des zombies : mélange d'animations, posture de mort-vivant, pieds posés au sol, réactions aux coups, reptation,
// mâchoire, puis pantin physique (ragdoll) quand ils tombent.
import {q,v3,borne,mel,liss} from './maths.js';
const NB=22,NO=23,PAR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20];PAR[5]=4;
const PE=0,S1=1,S2=2,S3=3,CO=4,TE=5,CL=6,BL=7,AL=8,ML=9,CR=10,BR=11,AR=12,MR=13,CuL=14,JL=15,PL=16,OL=17,CuR=18,JR=19,PR=20,OR=21,PAS=NB*4+4;
const qm=(o,i,a,j,b,k)=>{const ax=a[j],ay=a[j+1],az=a[j+2],aw=a[j+3],bx=b[k],by=b[k+1],bz=b[k+2],bw=b[k+3];o[i]=aw*bx+ax*bw+ay*bz-az*by;o[i+1]=aw*by-ax*bz+ay*bw+az*bx;o[i+2]=aw*bz+ax*by-ay*bx+az*bw;o[i+3]=aw*bw-ax*bx-ay*by-az*bz;};
// membres qu'on peut perdre : 1 et 2 = avant-bras gauche et droit, 4 et 8 = bas de jambe gauche et droit
const PERTE=new Uint8Array(NB);PERTE[AL]=PERTE[ML]=1;PERTE[AR]=PERTE[MR]=2;PERTE[JL]=PERTE[PL]=PERTE[OL]=4;PERTE[JR]=PERTE[PR]=PERTE[OR]=8;
// matrice 3×4 : rotation (quaternion) et échelle autour du point de repos h, amené en (px,py,pz)
function matrice(os,m,x,y,w,k,E,px,py,pz,h){const a=E*(1-2*(y*y+w*w)),b=E*2*(x*y-w*k),d=E*2*(x*w+y*k),f=E*2*(x*y+w*k),g=E*(1-2*(x*x+w*w)),l=E*2*(y*w-x*k),n=E*2*(x*w-y*k),u=E*2*(y*w+x*k),v=E*(1-2*(x*x+y*y));os[m]=a;os[m+1]=b;os[m+2]=d;os[m+3]=px-a*h[0]-b*h[1]-d*h[2];os[m+4]=f;os[m+5]=g;os[m+6]=l;os[m+7]=py-f*h[0]-g*h[1]-l*h[2];os[m+8]=n;os[m+9]=u;os[m+10]=v;os[m+11]=pz-n*h[0]-u*h[1]-v*h[2];}
// tenue de l'arme vue de l'extérieur : ref, point de l'arme posé sur le corps ; d et g, poignets droit et gauche ; dd et dg, sens des mains (droite, haut, avant)
const TENUE={assaut:{ref:[.104,-.150,-.085],d:[.104,-.245,-.262],g:[.086,-.200,-.590],dd:[-.15,.25,1],dg:[.35,.35,1]},mitrailleuse:{ref:[.115,-.15,.01],d:[.115,-.265,-.215],g:[.090,-.255,-.600],dd:[-.15,.25,1],dg:[.35,.35,1]},pistolet:{ref:[.060,-.150,-.345],d:[.075,-.185,-.275],g:[.030,-.215,-.300],dd:[-.10,.15,1],dg:[.45,.25,1]},fusil:{ref:[.105,-.150,-.002],d:[.105,-.245,-.200],g:[.082,-.222,-.603],dd:[-.15,.25,1],dg:[.35,.35,1]}};
export class Corps{
  constructor(M){this.A=M.anim;this.clips={};for(const c of this.A.clips)this.clips[c.nom]=c;const R=this.A.repos;
    this.gabarit=z=>{const t=z.tetes,d=(i,j)=>v3.nor(v3.sub(t[j],t[i])),s=(i,j)=>v3.nor(v3.sub(R[j],R[i])),C=new Float32Array(NB*4);for(let i=0;i<NB;i++)C[i*4+3]=1;const m=(i,j)=>C.set(q.vers(d(i,j),s(i,j)),i*4);m(BL,AL);m(AL,ML);C.copyWithin(ML*4,AL*4,AL*4+4);m(BR,AR);m(AR,MR);C.copyWithin(MR*4,AR*4,AR*4+4);m(CuL,JL);m(JL,PL);m(CuR,JR);m(JR,PR);
      const rel=new Float32Array(NB*3);t.forEach((p,i)=>{const o=i?t[PAR[i]]:[0,0,0];rel.set(v3.sub(p,o),i*3);});return{t,C,rel,j:z.machoire||t[TE],h:t[0][1],dir:{[BL]:d(BL,AL),[AL]:d(AL,ML),[BR]:d(BR,AR),[AR]:d(AR,MR),[CuL]:d(CuL,JL),[JL]:d(JL,PL),[CuR]:d(CuR,JR),[JR]:d(JR,PR),[TE]:[0,.98,.2]}};};this.T=M.zombies.map(this.gabarit);
    this.t1=new Float32Array(PAS);this.t2=new Float32Array(PAS);this.t3=new Float32Array(NB*4);this.acc=new Float32Array(NB*4);
    // vitesse au sol naturelle de chaque marche : évite les pieds qui glissent
    this.vit={};for(const n of['Walk_Loop','Jog_Fwd_Loop','Sprint_Loop'])this.vit[n]=this.vitesse(this.clips[n],this.T[0]);}
  vitesse(c,T){const Q=this.t1,pied=[[],[]];for(let f=0;f<c.n;f++){this.ech(c,f,Q,1);for(const [k,a,b,p]of[[0,CuL,JL,PL],[1,CuR,JR,PR]]){const r=(i)=>q.rot(q.mul([...Q.subarray(i*4,i*4+4)],[...T.C.subarray(i*4,i*4+4)]),[...T.rel.subarray((i+1)*3,(i+1)*3+3)]);const u=r(a),v=r(b);pied[k].push([u[1]+v[1],u[2]+v[2]]);}}
    const s=[];for(let f=1;f<c.n;f++){const k=pied[0][f][0]<pied[1][f][0]?0:1;s.push((pied[k][f-1][1]-pied[k][f][1])*this.A.fps);}s.sort((a,b)=>a-b);return Math.max(.6,s[s.length>>1]);}
  ech(c,f,o,p,mix){ // image f (réelle) du clip c ; p = poids si mélange sur o
    const d=this.A.d,n=c.n;f=c.boucle?((f%(n-1))+(n-1))%(n-1):borne(f,0,n-1);const i=Math.floor(f),t=f-i,a=(c.debut+i)*PAS,b=(c.debut+Math.min(i+1,n-1))*PAS;
    for(let k=0;k<NB*4;k+=4){let x0=d[a+k],y0=d[a+k+1],z0=d[a+k+2],w0=d[a+k+3],x1=d[b+k],y1=d[b+k+1],z1=d[b+k+2],w1=d[b+k+3];let s=x0*x1+y0*y1+z0*z1+w0*w1<0?-t:t;const u=1-t;let x=x0*u+x1*s,y=y0*u+y1*s,z=z0*u+z1*s,w=w0*u+w1*s,l=1/Math.sqrt(x*x+y*y+z*z+w*w);x*=l;y*=l;z*=l;w*=l;
      if(mix){const g=o[k]*x+o[k+1]*y+o[k+2]*z+o[k+3]*w<0?-p:p,h=1-p;x=o[k]*h+x*g;y=o[k+1]*h+y*g;z=o[k+2]*h+z*g;w=o[k+3]*h+w*g;l=1/Math.sqrt(x*x+y*y+z*z+w*w);x*=l;y*=l;z*=l;w*=l;}o[k]=x;o[k+1]=y;o[k+2]=z;o[k+3]=w;}
    for(let k=88;k<91;k++){const v=(d[a+k]*(1-t)+d[b+k]*t)/8192;o[k]=mix?o[k]*(1-p)+v*p:v;}}
  // un individu : taille, teintes, posture et infirmités qui lui sont propres
  neuf(type,g,S){const T0=this.T[type],e=S?mel(S.ech[0],S.ech[1],g()):.95+g()*.09,T={...T0,t0:T0.t,t:T0.t.map(p=>v3.mul(p,e)),rel:T0.rel.map(x=>x*e),h:T0.h*e,ech:e},ch=l=>l[g()*l.length|0],bo=g();
    const pe=S?[1,1,1]:ch([[1,1,1],[.90,.94,.82],[1.06,1,.88],[.84,.81,.85],[.95,.92,.88]]),ve=S?[1,1,1]:ch([[1,1,1],[1.08,1,.88],[.72,.80,.98],[.60,.60,.62],[.95,.74,.68],[.76,.88,.76],[.88,.87,.82]]),cx=type===3||S?[1,1,1]:type===6?ch([[.5,.48,.46],[.36,.38,.42],[.72,.56,.42]]):ch([[1,1,1],[1.5,1.2,.95],[2.1,1.95,1.75],[.8,.8,.8]]);
    return{type,T,Q:new Float32Array(NB*4),P:new Float32Array(NB*3),J:new Float32Array(NB*3),os:new Float32Array(NO*12),plaies:new Float32Array(24),teinte:new Float32Array([...pe,...ve,...cx]),ph:g()*40,s:g()*100,r:new Float32Array(12),tSp:g()*5,go:0,gueule:0,rampe:0,perdu:0,
      st:{bras:g()<.38?.12:.5+g()*.45,bas:.1+g()*.35,ecart:.05+g()*.2,penche:.10+g()*.32,tete:(g()-.5)*.8,cou:(g()-.5)*.4,boite:bo<.62?(g()<.5?1:-1)*(.35+g()*.65):0,tors:(g()-.5)*.4,un:g()<.4?(g()<.5?1:2):0,dec:.02+g()*.12,pas:g()*.045,mou:g()*.7,sac:.4+g()*.6,...(S?this.allure(S,g):{})}};}
  // démarche des spéciaux : le colosse voûté, bras écartés ; la hurleuse droite et raide ; le gonflé penché en arrière sous son ventre
  allure(S,g){return S.roc?{bras:.12,bas:.35,ecart:.85,penche:.40,tete:0,cou:0,boite:.22,tors:0,un:0,pas:.055,sac:.35}:S.hurle?{bras:.10,bas:.3,ecart:.34,penche:.05,boite:0,un:0,pas:.0,sac:.8}:{bras:.18,bas:.25,ecart:1.0,penche:-.06,tete:(g()-.5)*.4,cou:0,boite:(g()<.5?1:-1)*.45,tors:0,un:0,pas:.05,sac:.5};}
  // une balle ou un souffle : le buste se tord, plie, puis revient (ressorts) ; p et d dans le monde
  choque(z,p,d,f,tete){const s=Math.sin(-z.cap),c=Math.cos(-z.cap),x=p[0]-z.pos[0],w=p[2]-z.pos[2],px=x*c+w*s,pz=-x*s+w*c,dx=d[0]*c+d[2]*s,dz=-d[0]*s+d[2]*c,r=z.r;r[1]+=dz*f*4.2;r[3]+=borne((pz*dx-px*dz)*f*26,-9,9);r[5]-=dx*f*4;const h=tete?2.6:.8;r[7]+=dz*f*5*h;r[9]+=borne(-px*dz*f*18*h,-9,9);r[11]-=dx*f*5*h;}
  // deux os : position de l'articulation du milieu
  coude(H,A,a,b,po){let d=v3.sub(A,H),l=v3.len(d)||1e-4;const m=(a+b)*.996;if(l>m){d=v3.mul(d,m/l);A[0]=H[0]+d[0];A[1]=H[1]+d[1];A[2]=H[2]+d[2];l=m;}const n=v3.mul(d,1/l),x=(a*a-b*b+l*l)/(2*l),h=Math.sqrt(Math.max(0,a*a-x*x)),q0=v3.sub(po,v3.mul(n,v3.dot(po,n))),k=v3.len(q0);return v3.add(H,v3.add(v3.mul(n,x),k>1e-4?v3.mul(q0,h/k):[0,0,h]));}
  // z.vit : vitesse réelle ; z.att (0..1 progression d'attaque ou -1) ; z.choc (secondes restantes) ; z.regard [lacet,tangage] ; z.genou, z.rampe 0..1 ; z.pres 0..1 proie toute proche
  pose(z,dt,t){const T=z.T,Q=this.t1,S=z.st,v=z.vit*(z.S?this.T[0].h/T.h:1),c=this.clips,hu=z.hurle>=0?liss(0,.6,z.hurle)*liss(3,2.5,z.hurle):0,en=z.enfle>0?z.enfle:0;if(z.S?.creve&&!z.creve)z.gv=1+.018*Math.sin(t*2.4+z.s)+.24*en*en;if(hu||en){const k=(hu+en)*dt*60;z.r[1]+=(Math.random()-.5)*1.1*k;z.r[7]+=(Math.random()-.5)*1.6*k;z.r[11]+=(Math.random()-.5)*1.2*k;}const co=borne((v-1.7)/1.2,0,1),sp=borne((v-3.4)/1.2,0,1),im=borne(v/.45,0,1),dr=1-z.genou;
    const vw=this.vit.Walk_Loop,vj=this.vit.Jog_Fwd_Loop,vs=this.vit.Sprint_Loop;const cyc=z.rampe>.5?v*1.15:mel(mel(v/vw*30/(c.Walk_Loop.n-1),v/vj*30/(c.Jog_Fwd_Loop.n-1),co),v/vs*30/(c.Sprint_Loop.n-1),sp);z.cy=((z.cy||S.tete+.5)+cyc*dt)%1;let ph=z.cy;if(S.boite&&co<.5)ph=ph+Math.abs(S.boite)*.10*Math.sin(ph*6.283);
    this.ech(c.Idle_Loop,t*22+z.s*7,Q,1);if(im>0)this.ech(c.Walk_Loop,ph*(c.Walk_Loop.n-1),Q,im,1);if(co>0)this.ech(c.Jog_Fwd_Loop,ph*(c.Jog_Fwd_Loop.n-1),Q,co,1);if(sp>0)this.ech(c.Sprint_Loop,ph*(c.Sprint_Loop.n-1),Q,sp,1);
    if(z.genou>0)this.ech(c.Fixing_Kneeling,t*24+z.s*9,Q,liss(0,1,z.genou),1);
    if(z.choc>0){const k=1-z.choc/.42,cl=z.chocT?c.Hit_Head:c.Hit_Chest;this.ech(cl,k*(cl.n-1),Q,Math.sin(Math.min(1,k*1.25)*Math.PI)*.6,1);}
    if(z.att>=0){const cl=z.attG?c.Punch_Jab:c.Punch_Cross;this.ech(cl,z.att*(cl.n-1),Q,.55*Math.sin(Math.min(1,z.att)*Math.PI),1);}
    const O=z.Q,g4=i=>[O[i*4],O[i*4+1],O[i*4+2],O[i*4+3]],re=(i)=>[T.rel[i*3],T.rel[i*3+1],T.rel[i*3+2]];for(let i=0;i<NB;i++)qm(O,i*4,Q,i*4,T.C,i*4);
    // ressorts : coups reçus et spasmes
    const r=z.r,pd=Math.min(dt,.05);if((z.tSp-=dt)<0){z.tSp=1.2+Math.random()*5;const f=z.eveil??1;for(const k of[7,9,11])r[k]+=(Math.random()-.5)*(5+5*f);if(Math.random()<.35)r[3]+=(Math.random()-.5)*5;}
    for(let k=0;k<12;k+=2){const te=k>5;r[k+1]+=(-(te?150:92)*r[k]-(te?12:8.5)*r[k+1])*pd;r[k]=borne(r[k]+r[k+1]*pd,-.95,.95);}
    // jambes : pieds resserrés, jambe blessée qui traîne, bassin qui bascule sur l'appui
    const P0=[T.t[0][0]+Q[88]*T.h*.6,T.t[0][1]+Q[89]*T.h,T.t[0][2]+Q[90]*T.h*.6],ik=liss(.6,0,z.genou)*(1-co);let bx=0,by=0;
    if(ik>.01){const L=[];for(const [cu,j,p,s]of[[CuL,JL,PL,1],[CuR,JR,PR,-1]]){const H=v3.add(P0,q.rot(g4(PE),re(cu))),K=v3.add(H,q.rot(g4(cu),re(j))),A=v3.add(K,q.rot(g4(j),re(p)));L.push({cu,j,p,s,H,K,A});}
      const ap=borne((L[1].A[1]-L[0].A[1])/.05,-1,1)*im,b=Math.abs(S.boite),cb=S.boite>0?1:-1;bx=ap*(.020+.016*b)*ik;const haut=T.t[0][1]-.012-.055*S.penche-S.pas*.15;by=(-.040*b*Math.max(0,ap*cb))*ik;P0[1]=mel(P0[1],mel(haut,Math.max(P0[1],haut-.03),im),ik);P0[2]*=1-ik*(1-im);
      for(const l of L){const A0=l.A,s=l.s,ry=T.t[l.p][1],mal=b>0&&s===cb?b:0,A=[mel(A0[0],s*(.082+S.pas*.4),.62),A0[1],A0[2]];if(mal){A[1]=mel(A[1],ry+.014,.80*mal);A[2]=A[2]*(1-.30*mal)-.055*mal;}
        const I=[s*(.095+S.pas),ry,s*S.dec*(cb)+(mal?-.03:0)];for(let k=0;k<3;k++)A[k]=mel(A0[k],mel(I[k],A[k],im),ik);A[1]=Math.max(A[1],ry*.97);
        const H=v3.add([P0[0]+bx,P0[1]+by,P0[2]],q.rot(g4(PE),re(l.cu))),a=v3.len(re(l.j)),b_=v3.len(re(l.p)),K=this.coude(H,A,a,b_,(k=>[mel(k[0],s*mel(.012,.045,im),mel(1,.75,im)*ik),k[1],k[2]+mel(.45,.16,im)*ik])(v3.sub(l.K,l.H))),u0=v3.nor(v3.sub(l.K,l.H)),w0=v3.nor(v3.sub(l.A,l.K));
        O.set(q.mul(q.vers(u0,v3.nor(v3.sub(K,H))),g4(l.cu)),l.cu*4);O.set(q.mul(q.vers(w0,v3.nor(v3.sub(A,K))),g4(l.j)),l.j*4);
        const pl=q.axe(0,1,0,s*(.16+S.pas*2+.55*mal)),kp=ik*mel(.92,.70*mal,im);if(kp>0){O.set(q.slerp(g4(l.p),pl,kp),l.p*4);O.set(q.slerp(g4(l.p+1),pl,kp),(l.p+1)*4);}}
      P0[0]+=bx;P0[1]+=by;}
    // bras : ballants le long du corps, ou tendus vers la proie quand elle approche
    const pr=(z.pres||0)*(z.eveil??1),wob=k=>Math.sin(t*(1.7+k*.6)+z.s*k)*.10+Math.sin(t*3.9+z.s*2.3*k)*.04,roc=z.S?.roc&&z.att>=0,leve=roc?liss(0,.28,z.att)*liss(.46,.34,z.att):0,abat=roc?liss(.34,.45,z.att)*liss(1,.62,z.att):0,at=z.att>=0&&!roc?Math.sin(z.att*Math.PI):0,pd_=(1-co)*dr*(.92-.30*im),fi=z.cy*6.283;
    for(const [b,a,m,s,no]of[[BL,AL,ML,1,1],[BR,AR,MR,-1,2]]){const p=(i,k,w)=>O.set(q.slerp(g4(i),k,w),i*4);
      if(pd_>.02){const ba=im*.22*Math.sin(fi+(s>0?3.6:.5))+wob(no)*.7-r[0]*.9,u=q.vers(T.dir[b],v3.nor([s*(.13+S.ecart*.5+hu*.42+en*.8)+r[4]*.5,-1,.03+S.penche*.35+ba-hu*.55])),l=q.vers(T.dir[a],v3.nor([s*(.02+S.ecart*.3),-1,.20+S.penche*.5+ba*1.5+wob(no+2)*.5]));p(b,u,pd_);p(a,l,pd_);p(m,q.mul(q.axe(1,0,0,.15+S.mou*.4),l),pd_);}
      // colosse : les deux poings au-dessus de la tête, puis abattus
      if(roc){const w=Math.max(leve,abat),k=abat/(leve+abat+1e-5);if(w>.02){const u=q.vers(T.dir[b],v3.nor([s*mel(.62,.16,k),mel(1.05,-.42,k),mel(.10,1,k)])),l=q.vers(T.dir[a],v3.nor([-s*mel(.30,.12,k),mel(.95,-.95,k),mel(-.55,.75,k)]));p(b,u,w);p(a,l,w);p(m,l,w);}continue;}
      const w0=Math.max(S.bras,pr*.86)*dr*(z.eveil??1)*(1-.55*sp);let w=S.un===no?Math.max(w0*.2,pr*.55):w0;w=Math.max(w,at*.85);if(w<.02)continue;const ba=-S.bas+wob(no)+at*.25+pr*.16-r[0]*.6;p(b,q.vers(T.dir[b],v3.nor([s*(S.ecart+wob(no+2)*.6),ba,1])),w);const l=q.vers(T.dir[a],v3.nor([-s*(.10+at*.1),ba+.12+wob(no+4)*1.5,1]));p(a,l,w);p(m,q.mul(q.axe(1,0,0,.30+S.mou+wob(no+5)*2-pr*.5),l),w);}
    // buste, cou et tête : rotations ajoutées, transmises aux os suivants
    const dor=1-(z.eveil??1),A=this.acc,pe=(S.penche+.12*co+.16*dor)*dr,ro=(S.boite*.13*Math.sin(fi)+(S.boite?0:.05*Math.sin(fi)))*(1-co)*im+Math.sin(t*.7+z.s)*.03,rg=z.regard||[0,0],X=(a)=>q.axe(1,0,0,a),Yy=a=>q.axe(0,1,0,a),Zz=a=>q.axe(0,0,1,a);
    const add={[S1]:q.mul(X(abat*.30-leve*.20+pe*.45+r[0]*.35),q.mul(Yy(r[2]*.25),Zz(ro+r[4]*.35))),[S2]:q.mul(X(pe*.35+r[0]*.35),q.mul(Yy(S.tors*.5+r[2]*.35),Zz(-ro*.6+r[4]*.35))),[S3]:q.mul(X(abat*.32-leve*.22+pe*.2+at*.18+r[0]*.3),q.mul(Yy(S.tors*.5+r[2]*.4),Zz(-ro*.5+r[4]*.3))),[CO]:q.mul(X(-hu*.42-en*.25-pe*.55+rg[1]*.4+dor*.25+r[6]*.45),q.mul(Yy(rg[0]*.4-S.tors*.6+r[8]*.5),Zz(S.cou+r[10]*.5))),[TE]:q.mul(X(-hu*.40-en*.30-pe*.3+rg[1]*.5+Math.sin(t*2.3+z.s)*.05+dor*.30+r[6]*.55),q.mul(Yy(rg[0]*.5+Math.sin(t*1.1+z.s*3)*.08+r[8]*.5),Zz(S.tete+Math.sin(t*.9+z.s)*.08+Math.sin(fi)*.07*im+r[10]*.5)))};
    for(let i=0;i<NB;i++){const o=i*4;if(i===0){A[0]=A[1]=A[2]=0;A[3]=1;continue;}const p=PAR[i]*4;if(add[i])qm(A,o,A,p,add[i],0);else{A[o]=A[p];A[o+1]=A[p+1];A[o+2]=A[p+2];A[o+3]=A[p+3];}if(p>=0&&i<CuL&&i>0)qm(O,o,A,o,O.slice(o,o+4),0);}
    // mâchoire : pend, claque, s'ouvre pour grogner et mordre
    z.gueule=Math.max(0,z.gueule-dt*.9);const vo=.05+.07*Math.sin(t*1.3+z.s*2)+.05*Math.sin(t*5.1+z.s)*pr+.42*Math.min(1,z.gueule*1.6)+.38*(z.att>=0?Math.sin(Math.min(1,z.att*2.2)*Math.PI):0);z.go+=(mel(vo,1.02+.07*Math.sin(t*43),Math.max(hu,en*.7))-z.go)*Math.min(1,dt*11);
    z.P[0]=P0[0];z.P[1]=P0[1];z.P[2]=P0[2];if(z.rampe>0)this.ramper(z,T,t);this.chaine(z,T);}
  // le partenaire de la partie à deux : bien vivant, il court droit, regarde où il vise et tient son arme à deux mains
  // z.vit, z.pas (cap de sa marche), z.vise (cap de son regard), z.tang, z.bas 0..1 (à terre), z.recul 0..1, z.charge 0..1 (main au chargeur), z.jet (0..1 pendant un lancer, sinon -1)
  tireur(z,dt,t){const T=z.T,O=z.Q,Q=this.t1,c=this.clips,A=this.acc,v=z.vit,im=borne(v/.7,0,1),co=borne((v-2.1)/1.5,0,1),sp=borne((v-4.8)/.9,0,1),tour=a=>Math.atan2(Math.sin(a),Math.cos(a)),X=a=>q.axe(1,0,0,a),Y=a=>q.axe(0,1,0,a);
    // hanches tournées vers la marche ; à reculons, les mêmes pas joués à l'envers
    let m=tour(z.pas-z.vise),se=1;if(Math.abs(m)>(z.arr?1.5:2)){m=tour(m+Math.PI);se=-1;}z.arr=se<0;z.off=(z.off||0)+(borne(m,-1.1,1.1)*im-(z.off||0))*Math.min(1,dt*9);z.cap=z.vise+z.off;
    const vw=this.vit.Walk_Loop,vj=this.vit.Jog_Fwd_Loop,vs=this.vit.Sprint_Loop,cyc=mel(mel(v/vw*30/(c.Walk_Loop.n-1),v/vj*30/(c.Jog_Fwd_Loop.n-1),co),v/vs*30/(c.Sprint_Loop.n-1),sp);z.cy=((z.cy||0)+se*Math.min(cyc,2.6)*dt+4)%1;
    this.ech(c.Idle_Loop,t*22,Q,1);if(im>0)this.ech(c.Walk_Loop,z.cy*(c.Walk_Loop.n-1),Q,im,1);if(co>0)this.ech(c.Jog_Fwd_Loop,z.cy*(c.Jog_Fwd_Loop.n-1),Q,co,1);if(sp>0)this.ech(c.Sprint_Loop,z.cy*(c.Sprint_Loop.n-1),Q,sp,1);if(z.bas>0)this.ech(c.Fixing_Kneeling,66+34*Math.sin(t*.35),Q,liss(0,1,z.bas),1);
    for(let i=0;i<NB;i++)qm(O,i*4,Q,i*4,T.C,i*4);const pi=z.arme==='pistolet',to=pi?-.18:-.62,b=z.bas,dro=mel(co*.16+sp*.10,.38,b),pl=z.tang*.55+dro;
    // le buste se redresse, se tourne vers la cible et suit la visée ; la tête garde le regard droit
    const add={[S1]:q.mul(Y((to-z.off)*.30),X(-pl*.30)),[S2]:q.mul(Y((to-z.off)*.35),X(-pl*.35)),[S3]:q.mul(Y((to-z.off)*.35),X(-pl*.35)),[CO]:q.mul(Y(-to*.45),X(-z.tang*.2-dro*.10)),[TE]:q.mul(Y(-to*.55),X(-z.tang*.25+.08))};
    for(let i=0;i<NB;i++){const o=i*4;if(!i){A[0]=A[1]=A[2]=0;A[3]=1;continue;}const p=PAR[i]*4;if(add[i])qm(A,o,A,p,add[i],0);else{A[o]=A[p];A[o+1]=A[p+1];A[o+2]=A[p+2];A[o+3]=A[p+3];}if(i<CuL)qm(O,o,A,o,O.slice(o,o+4),0);}
    z.P[0]=T.t[0][0]+Q[88]*T.h*.6;z.P[1]=T.t[0][1]+Q[89]*T.h;z.P[2]=T.t[0][2]+Q[90]*T.h*.6;z.go=.09;this.chaine(z,T);
    // l'arme : crosse à l'épaule, ou pistolet à bout de bras ; repère de l'arme : x à droite, y en haut, -z vers l'avant
    const a=-z.off,ch=z.charge||0,ta=z.tang-ch*.12,F=[Math.sin(a)*Math.cos(ta),Math.sin(ta),Math.cos(a)*Math.cos(ta)],R=[-Math.cos(a),0,Math.sin(a)],U=v3.cross(R,F),pt=i=>[z.P[i*3],z.P[i*3+1],z.P[i*3+2]],HL=pt(BL),HR=pt(BR),re=TENUE[z.arme]||TENUE.mitrailleuse,r=z.recul||0;
    const B=pi?v3.add(v3.mul(v3.add(HL,HR),.5),v3.add(v3.mul(F,.47-.05*r-.12*ch),v3.mul(U,.10+.02*r))):v3.add(HR,v3.add(v3.mul(F,.05-.035*r),v3.add(v3.mul(R,-.055),v3.mul(U,.035-.05*ch))));
    const lieu=w=>[0,1,2].map(i=>B[i]+R[i]*(w[0]-re.ref[0])+U[i]*(w[1]-re.ref[1])-F[i]*(w[2]-re.ref[2]));z.arm={o:lieu([0,0,0]),R,U,F};
    let G=lieu(re.g);if(ch>0){const h=v3.add(pt(PE),[.16,.10,.16]);G=v3.add(v3.mul(G,1-ch),v3.mul(h,ch));}
    const j=z.jet??-1,le=j>=0?liss(0,.18,j)*liss(1,.7,j):0;if(le>0){const k=liss(.36,.52,j),h=v3.add(HL,[mel(.16,.02,k),mel(.36,.10,k),mel(-.22,.50,k)]);G=v3.add(v3.mul(G,1-le),v3.mul(h,le));}
    for(const [bo,av,ma,H,M,di,po]of[[BL,AL,ML,HL,G,le>.3||ch>.3?null:re.dg,[.55,-1,-.1]],[BR,AR,MR,HR,lieu(re.d),re.dd,[-.75,-1,-.25]]]){const K=this.coude(H,M,v3.len([T.rel[av*3],T.rel[av*3+1],T.rel[av*3+2]]),v3.len([T.rel[ma*3],T.rel[ma*3+1],T.rel[ma*3+2]]),po),fo=v3.nor(v3.sub(M,K));O.set(q.vers(T.dir[bo],v3.nor(v3.sub(K,H))),bo*4);O.set(q.vers(T.dir[av],fo),av*4);O.set(q.vers(T.dir[av],di?v3.nor([0,1,2].map(i=>R[i]*di[0]+U[i]*di[1]+F[i]*di[2])):fo),ma*4);}
    this.chaine(z,T);
    // de quoi poser l'arme dans le monde
    const s=Math.sin(z.cap),k=Math.cos(z.cap),mo=p=>[p[0]*k+p[2]*s,p[1],-p[0]*s+p[2]*k],W=z.arm;W.p=v3.add(mo(W.o),z.pos);W.R=mo(R);W.U=mo(U);W.F=mo(F);W.r=[0,1,2].flatMap(i=>[W.R[i],W.U[i],-W.F[i]]);}
  // jambes brisées : il se traîne sur les coudes
  ramper(z,T,t){const R=this.t3,O=z.Q,e=T.ech,fi=z.cy*6.283,s1=Math.sin(fi),im=borne(z.vit/.3,0,1),r=z.r,at=z.att>=0?Math.sin(z.att*Math.PI):0,k=Math.pow(z.rampe,1.6),rg=z.regard||[0,0];
    const or=(a,ro,la)=>q.mul(q.axe(0,1,0,la),q.mul(q.axe(1,0,0,a),q.axe(0,1,0,ro))),met=(i,x)=>R.set(x,i*4),g=i=>[R[i*4],R[i*4+1],R[i*4+2],R[i*4+3]],re=i=>[T.rel[i*3],T.rel[i*3+1],T.rel[i*3+2]],a=s1*im;
    met(PE,or(1.52,a*.10,a*.05));met(S1,or(1.44,a*.12,-a*.06));met(S2,or(1.30-at*.15,a*.16,-a*.12));const k3=or(1.12-at*.30+r[0]*.3,a*.20+r[2]*.4,-a*.16);met(S3,k3);met(CL,k3);met(CR,k3);met(CO,or(.70-at*.2,z.st.cou,rg[0]*.4));met(TE,or(.10+Math.sin(t*1.9+z.s)*.07+r[6]*.6,z.st.tete*.8+r[10]*.5,rg[0]*.8+r[8]*.5));
    const P=[0,.145*e,-.34*e],S3p=[S1,S2,S3].reduce((p,i)=>v3.add(p,q.rot(g(PAR[i]),re(i))),P);
    for(const [cl,b,av,m,s]of[[CL,BL,AL,ML,1],[CR,BR,AR,MR,-1]]){const H=v3.add(v3.add(S3p,q.rot(g(S3),re(cl))),q.rot(g(cl),re(b)));let u=(z.cy+(s>0?0:.5))%1;const tire=u<.6,q1=tire?u/.6:(u-.6)/.4,zz=tire?mel(.50,.10,q1):mel(.10,.50,q1*q1*(3-2*q1)),y=.045+(tire?0:.17*Math.sin(q1*Math.PI))*im+at*.25,M=[H[0]+s*(.07-.05*zz),y,H[2]+mel(.34,zz,im)*e+at*.12],K=this.coude(H,M,v3.len(re(av)),v3.len(re(m)),[s*1,.45,-.35]);
      met(b,q.vers(T.dir[b],v3.nor(v3.sub(K,H))));const fo=q.vers(T.dir[av],v3.nor(v3.sub(M,K)));met(av,fo);met(m,q.vers(T.dir[av],v3.nor([-s*.1,-.10-at*.2,1])));}
    for(const [cu,j,p,s]of[[CuL,JL,PL,1],[CuR,JR,PR,-1]]){const w=Math.max(0,Math.sin(fi+(s>0?1.2:4.3)))*im*((z.perdu>>(s>0?2:3))&1?.2:1);met(cu,q.vers(T.dir[cu],v3.nor([s*(.10+.28*w+z.st.pas),-.035,-1])));met(j,q.vers(T.dir[j],v3.nor([s*(.04-.12*w),-.02+.05*w,-1])));met(p,q.axe(1,0,0,2.45));met(p+1,q.axe(1,0,0,2.45));}
    for(let i=0;i<NB;i++)O.set(k>=1?g(i):q.slerp([O[i*4],O[i*4+1],O[i*4+2],O[i*4+3]],g(i),k),i*4);for(let i=0;i<3;i++)z.P[i]=mel(z.P[i],P[i],k);}
  chaine(z,T){const O=z.Q,P=z.P,os=z.os,J=z.J,E=T.ech,s=Math.sin(z.cap),c=Math.cos(z.cap),pe=z.perdu;for(let i=0;i<NB;i++){const o=i*4,x=O[o],y=O[o+1],w=O[o+2],k=O[o+3];
      if(i){const p=PAR[i],a=p*4,r=T.rel,e=i*3,qx=O[a],qy=O[a+1],qz=O[a+2],qw=O[a+3],vx=r[e],vy=r[e+1],vz=r[e+2],tx=2*(qy*vz-qz*vy),ty=2*(qz*vx-qx*vz),tz=2*(qx*vy-qy*vx);P[e]=P[p*3]+vx+qw*tx+qy*tz-qz*ty;P[e+1]=P[p*3+1]+vy+qw*ty+qz*tx-qx*tz;P[e+2]=P[p*3+2]+vz+qw*tz+qx*ty-qy*tx;}
      const e=i*3;J[e]=P[e]*c+P[e+2]*s+z.pos[0];J[e+1]=P[e+1]+z.pos[1];J[e+2]=-P[e]*s+P[e+2]*c+z.pos[2];
      // membre arraché : tout ce qui le suit se replie sur l'articulation
      if(pe&&PERTE[i]&pe){const ra=pe&PERTE[i]&3?(i>=BR?AR:AL)*3:(i>=CuR?JR:JL)*3,m=i*12;os.fill(0,m,m+12);os[m+3]=P[ra];os[m+7]=P[ra+1];os[m+11]=P[ra+2];}else matrice(os,i*12,x,y,w,k,z.gv&&(i===S1||i===S2)?E*z.gv:E,P[e],P[e+1],P[e+2],T.t0[i]);}
    const o=TE*4,h=[O[o],O[o+1],O[o+2],O[o+3]],v=q.rot(h,v3.mul(v3.sub(T.j,T.t0[TE]),E)),m=q.mul(h,q.axe(1,0,0,(z.go||0)-.09));matrice(os,NB*12,m[0],m[1],m[2],m[3],E,P[TE*3]+v[0],P[TE*3+1]+v[1],P[TE*3+2]+v[2],T.j);}
  // point du monde -> corps au repos (pour y laisser une plaie)
  auRepos(z,b,p){const s=Math.sin(-z.cap),c=Math.cos(-z.cap),x=p[0]-z.pos[0],y=p[1]-z.pos[1],w=p[2]-z.pos[2],m=[x*c+w*s,y,-x*s+w*c],o=b*4,Q=[z.Q[o],z.Q[o+1],z.Q[o+2],z.Q[o+3]];return v3.add(z.T.t0[b],v3.mul(q.rot(q.conj(Q),v3.sub(m,[z.P[b*3],z.P[b*3+1],z.P[b*3+2]])),1/z.T.ech));}
  tete(z){const o=TE*4;const d=q.rot([z.Q[o],z.Q[o+1],z.Q[o+2],z.Q[o+3]],[0,.10,.035]),s=Math.sin(z.cap),c=Math.cos(z.cap);return[z.J[TE*3]+d[0]*c+d[2]*s,z.J[TE*3+1]+d[1],z.J[TE*3+2]-d[0]*s+d[2]*c];}
  // ───── pantin ─────
  tombe(z,imp,os,v){const T=z.T,P=z.P,g=i=>[P[i*3],P[i*3+1],P[i*3+2]],o=TE*4,te=v3.add(g(TE),q.rot([z.Q[o],z.Q[o+1],z.Q[o+2],z.Q[o+3]],[0,.12,.03]));const X=[g(PE),g(CO),te,g(BL),g(AL),g(ML),g(BR),g(AR),g(MR),g(CuL),g(JL),g(PL),g(CuR),g(JR),g(PR)],s=Math.sin(-z.cap),c=Math.cos(-z.cap),lo=(a)=>[a[0]*c+a[2]*s,a[1],-a[0]*s+a[2]*c];
    const vl=lo(v),il=lo(imp),cible={[TE]:[2,1],[CO]:[2,1],[S3]:[1,3,6],[S2]:[1,0],[S1]:[0,1],[PE]:[0,9,12],[BL]:[3,4],[AL]:[4,5],[BR]:[6,7],[AR]:[7,8],[CuL]:[9,10],[JL]:[10,11],[CuR]:[12,13],[JR]:[13,14]}[os]||[1,0];
    const r=z.pantin={ep:z.S?.ep||1,X,V:X.map((p,i)=>{const k=cible.includes(i)?1:.22,h=p[1]/1.5;return[p[0]-(vl[0]*h+il[0]*k)/60,p[1]-(il[1]*k)/60,p[2]-(vl[2]*h+il[2]*k)/60];}),t:0,L:[],m:[]};
    const t=T.t,R=[t[PE],t[CO],v3.add(t[TE],[0,.12,.03]),t[BL],t[AL],t[ML],t[BR],t[AR],t[MR],t[CuL],t[JL],t[PL],t[CuR],t[JR],t[PR]];const D=(a,b)=>v3.len(v3.sub(R[a],R[b]));
    for(const [a,b]of[[0,1],[1,3],[1,6],[3,6],[0,3],[0,6],[9,12],[0,9],[0,12],[3,9],[6,12],[3,12],[6,9],[1,9],[1,12],[1,2],[3,4],[4,5],[6,7],[7,8],[9,10],[10,11],[12,13],[13,14]])r.L.push([a,b,D(a,b)]);
    for(const [a,b,k]of[[2,3,.8],[2,6,.8],[2,0,.82],[9,11,.55],[12,14,.55],[3,5,.4],[6,8,.4]])r.m.push([a,b,D(a,b)*k]);r.m.push([10,13,.13],[11,14,.12],[5,0,.18],[8,0,.18],[4,1,.2],[7,1,.2],[10,1,.45],[13,1,.45]);
    const ba=(a,b,x,y)=>{const Y=v3.nor(v3.sub(b,a));let X_=v3.sub(x,y);X_=v3.nor(v3.sub(X_,v3.mul(Y,v3.dot(X_,Y))));return q.base(X_,Y,v3.cross(X_,Y));};r.ba=ba;r.r0=q.conj(ba(R[0],R[1],R[9],R[12]));r.r1=q.conj(ba(R[0],R[1],R[3],R[6]));r.h0=[...P.subarray(0,3)];}
  // relance un pantin (souffle d'une grenade) : v en m/s, dans le monde
  souleve(z,v){const r=z.pantin;if(!r)return;const s=Math.sin(-z.cap),c=Math.cos(-z.cap),a=[v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c];r.t=Math.min(r.t,.6);r.V.forEach((o,i)=>{const k=.75+Math.random()*.5;for(let j=0;j<3;j++)o[j]=r.X[i][j]-a[j]*k/60;});}
  simule(z,dt,sol,mur){const r=z.pantin,X=r.X,V=r.V;r.t+=dt;if(r.t>3.6)return false;const am=.988,G=9.8*dt*dt,s=Math.sin(z.cap),c=Math.cos(z.cap);
    for(let i=0;i<15;i++){const p=X[i],o=V[i],x=p[0],y=p[1],w=p[2];p[0]+=borne((x-o[0])*am,-.22,.22);p[1]+=borne((y-o[1])*am,-.22,.22)-G;p[2]+=borne((w-o[2])*am,-.22,.22);o[0]=x;o[1]=y;o[2]=w;}
    for(let it=0;it<7;it++){for(const [a,b,l]of r.L){const p=X[a],u=X[b],dx=u[0]-p[0],dy=u[1]-p[1],dz=u[2]-p[2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-5,k=(d-l)/d*.5;p[0]+=dx*k;p[1]+=dy*k;p[2]+=dz*k;u[0]-=dx*k;u[1]-=dy*k;u[2]-=dz*k;}
      for(const [a,b,l]of r.m){const p=X[a],u=X[b],dx=u[0]-p[0],dy=u[1]-p[1],dz=u[2]-p[2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-5;if(d>=l)continue;const k=(d-l)/d*.35;p[0]+=dx*k;p[1]+=dy*k;p[2]+=dz*k;u[0]-=dx*k;u[1]-=dy*k;u[2]-=dz*k;}
      for(let i=0;i<15;i++){const p=X[i],ra=(i===2?.11:i<2?.13:i===3||i===6?.10:i===9||i===12?.12:.065)*r.ep,wx=p[0]*c+p[2]*s+z.pos[0],wz=-p[0]*s+p[2]*c+z.pos[2];if(it===0||it===6){const m=mur(wx,wz,p[1]+z.pos[1]);if(m){p[0]+=m[0]*c-m[1]*s;p[2]+=m[0]*s+m[1]*c;}r['g'+i]=sol(wx,wz)-z.pos[1];}const g=r['g'+i]+ra;if(p[1]<g){p[1]=g;const o=V[i];o[0]+=(p[0]-o[0])*.30;o[2]+=(p[2]-o[2])*.30;o[1]=mel(o[1],p[1],.6);}}}
    const T=z.T,O=z.Q,g=(i)=>[O[i*4],O[i*4+1],O[i*4+2],O[i*4+3]],me=(i,k)=>O.set(k,i*4),k0=q.mul(r.ba(X[0],X[1],X[9],X[12]),r.r0),k1=q.mul(r.ba(X[0],X[1],X[3],X[6]),r.r1);const f=Math.min(1,r.t*7),mix=(i,k)=>me(i,f<1?q.slerp(g(i),k,f):k);
    mix(PE,k0);mix(S1,q.slerp(k0,k1,.35));mix(S2,q.slerp(k0,k1,.7));mix(S3,k1);mix(CL,k1);mix(CR,k1);const suit=(i,a,b)=>{const k=g(i),d=v3.nor(v3.sub(X[b],X[a]));me(i,q.nor(q.mul(q.vers(q.rot(k,T.dir[i]),d),k)));};suit(TE,1,2);me(CO,q.slerp(k1,g(TE),.5));suit(BL,3,4);suit(AL,4,5);suit(BR,6,7);suit(AR,7,8);suit(CuL,9,10);suit(JL,10,11);suit(CuR,12,13);suit(JR,13,14);mix(ML,g(AL));mix(MR,g(AR));for(const [p,j]of[[PL,JL],[PR,JR]]){mix(p,g(j));me(p+1,g(p));}
    z.P.set(X[0],0);this.chaine(z,T);return true;}
}
export const OS={PE,S1,S2,S3,CO,TE,BL,AL,ML,BR,AR,MR,CuL,JL,PL,CuR,JR,PR};
// capsules de tir : [os départ, os arrivée, rayon, dégâts, os touché]
export const CAPS=[[PE,S2,.165,1,S1],[S2,CO,.185,1,S3],[BL,AL,.068,.55,BL],[AL,ML,.055,.45,AL,1],[BR,AR,.068,.55,BR],[AR,MR,.055,.45,AR,2],[CuL,JL,.095,.6,CuL],[JL,PL,.07,.5,JL,4],[CuR,JR,.095,.6,CuR],[JR,PR,.07,.5,JR,8]];
