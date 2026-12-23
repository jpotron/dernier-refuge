// Particules, sang, impacts, feux, fumées, poussière en suspension.
import {hasard,borne,v3} from './maths.js';
const IMP=[[.75,.125,.125,.125],[.875,.125,.125,.125]],SANG=[[.25,0,.25,.25],[.5,.25,.25,.25]],MUR=[.75,.75,.25,.25],MARE=[[0,0,.25,.25],[0,.25,.25,.25]],OMB=[.5,.75,.25,.25];
export class Effets{
  constructor(M,W,j){this.M=M;this.W=W;this.j=j;this.p=[];this.t=0;this.imp=[];this.ta=[];this.mares=[];this.poussiere=Array.from({length:46},()=>[hasard(-9,9),hasard(-1,3.5),hasard(-9,9),hasard(6.28),hasard(.5,1.2)]);this.monde(W);}
  monde(W){const M=this.M,v=M.ville,C=W.C;this.W=W;this.C=C;this.feux=v.feux.map((f,i)=>({p:f,s:i*7.3}));this.panaches=C.panaches.map(([x,z,k])=>({x,z,k,s:hasard(9)}));this.lampes=v.lampes||[];this.sale=0;this.dernier=[0,0,0];this.dFeu=99;this.feuProche=[0,0,0,0];this.vide();}
  // à l'abri de la pluie ? (hangar moins son toit effondré, ferry)
  abrite(x,z){const v=this.M.ville,d=b=>x>b[0]&&z>b[1]&&x<b[2]&&z<b[3];return(v.abris||[]).some(d)&&!(v.trous||[]).some(d);}
  vide(){this.p.length=this.imp.length=this.ta.length=this.mares.length=0;}
  // genre : 0 sang, 1 poussière, 2 étincelle, 3 douille, 4 fumée, 5 goutte
  add(o){if(this.p.length<300)this.p.push(o);}
  lum(p){const s=this.M.sonde(p[0],p[1],p[2]),S=this.M.ville.couleurSoleil;return[0,1,2].map(i=>Math.max(.04,s.sh[i]+s.sh[6+i]*.35+S[i]*s.vis*.30));}
  sang(p,d,tete){const L=this.lum(p),r=[1.5*L[0]+.10,1.5*L[1]+.02,1.5*L[2]+.02];const n=tete?7:4;for(let i=0;i<n;i++)this.add({g:0,p:[...p],v:[d[0]*hasard(.3,2.2)+hasard(-.9,.9),hasard(-.2,1.5),d[2]*hasard(.3,2.2)+hasard(-.9,.9)],t:0,d:hasard(.28,.55),s:hasard(.05,.10)*(tete?1.5:1),k:hasard(.5,1.3),r:hasard(6.28),c:r});
    for(let i=0;i<(tete?10:5);i++)this.add({g:5,p:[...p],v:[d[0]*hasard(.5,3.5)+hasard(-1.3,1.3),hasard(.2,2.8),d[2]*hasard(.5,3.5)+hasard(-1.3,1.3)],t:0,d:1.4,c:r});
    const h=this.W.rayon(p,d,3.4);if(h&&(tete||Math.random()<.45))this.ajTache(h.p,h.n,hasard(.3,.62),MUR,.30,.035,.03,.9,Math.abs(h.n[1])>.7?hasard(6.28):Math.PI);}
  ajTache(p,n,t,c,r,g,b,a,ro){this.ta.push([v3.add(p,v3.mul(n,.012)),n,t,ro??hasard(6.28),c,r,g,b,a]);if(this.ta.length>60)this.ta.shift();}
  flaque(p){this.mares.push({p,t:0,s:hasard(.45,.8),r:hasard(6.28),c:MARE[Math.random()<.5?0:1]});if(this.mares.length>16)this.mares.shift();}
  impact(h,d){const L=this.lum(v3.add(h.p,v3.mul(h.n,.3))),c=[L[0]*.75,L[1]*.70,L[2]*.62];this.imp.push([v3.add(h.p,v3.mul(h.n,.01)),h.n,hasard(.045,.075),hasard(6.28),IMP[Math.random()<.5?0:1],.14,.125,.11,.95]);if(this.imp.length>60)this.imp.shift();
    for(let i=0;i<3;i++)this.add({g:1,p:v3.add(h.p,v3.mul(h.n,.04)),v:v3.add(v3.mul(h.n,hasard(.5,2.2)),[hasard(-.4,.4),hasard(0,.7),hasard(-.4,.4)]),t:0,d:hasard(.45,1.1),s:hasard(.05,.12),k:hasard(.5,1.1),r:hasard(6.28),c});if(Math.random()<.6)for(let i=0;i<3;i++){const r=v3.sub(d,v3.mul(h.n,2*v3.dot(d,h.n)));this.add({g:2,p:[...h.p],v:[r[0]*hasard(2,7)+hasard(-1.5,1.5),r[1]*hasard(2,7)+hasard(0,2),r[2]*hasard(2,7)+hasard(-1.5,1.5)],t:0,d:hasard(.12,.3)});}}
  douille(p,v){this.add({g:3,p:[...p],v,t:0,d:2.2,a:hasard(6),w:hasard(-22,22),c:this.lum(p)});}
  // grenade : éclair, boule de feu qui noircit, colonne de fumée, couronne de poussière, étincelles, débris, sol brûlé
  explosion(p){const L=this.lum([p[0],p[1]+.6,p[2]]),n=this.j.niveau==='basse'?.6:1,cl=k=>L.map((x,i)=>x*k*[1,.92,.84][i]),q=()=>hasard(-1,1);this.add({g:9,p:[p[0],p[1]+.5,p[2]],v:[0,0,0],t:0,d:.13,s:3.6});
    for(let i=0;i<9*n;i++){const a=hasard(6.283),h=hasard(.1,1),r=Math.sqrt(1-h*h*.8),d=[Math.sin(a)*r,h,Math.cos(a)*r];this.add({g:7,p:v3.add(p,v3.mul(d,.25)),v:v3.mul(d,hasard(3.5,8)),t:0,d:hasard(1.1,2.1),a:.5,b:hasard(1.5,2.4),f:1,r:hasard(6.28),w:q()*.7,c:cl(.30),al:.92,mo:2.2});}
    for(let i=0;i<6*n;i++)this.add({g:7,p:[p[0]+q()*.4,p[1]+.5+hasard(.6),p[2]+q()*.4],v:[q()*.8+.25,hasard(1.2,3.2),q()*.8],t:-.05*i,d:hasard(3.2,5),a:.6,b:hasard(2.2,3.4),f:.35,r:hasard(6.28),w:q()*.4,c:cl(.48),al:.72,mo:.7});
    for(let i=0;i<12*n;i++){const a=i/(12*n)*6.283+hasard(.4),v=hasard(5,9);this.add({g:7,p:[p[0]+Math.sin(a)*.3,p[1]+.12,p[2]+Math.cos(a)*.3],v:[Math.sin(a)*v,hasard(.2,1.1),Math.cos(a)*v],t:0,d:hasard(.9,1.7),a:.3,b:hasard(1,1.6),f:0,r:hasard(6.28),w:q(),c:cl(1.35),al:.42,mo:3.2});}
    for(let i=0;i<30*n;i++){const a=hasard(6.283),v=hasard(5,17),h=hasard(.1,1.1);this.add({g:2,p:[p[0],p[1]+.1,p[2]],v:[Math.sin(a)*v,h*v,Math.cos(a)*v],t:0,d:hasard(.2,.65)});}
    for(let i=0;i<14*n;i++){const a=hasard(6.283),v=hasard(2,8);this.add({g:8,p:[p[0],p[1]+.1,p[2]],v:[Math.sin(a)*v,hasard(3,9),Math.cos(a)*v],t:0,d:hasard(1.4,2.6),s:hasard(.012,.032),c:cl(.30)});}
    const h=this.W.rayon([p[0],p[1]+.3,p[2]],[0,-1,0],3),s=h&&h.n[1]>.6?h.p:[p[0],this.W.sol(p[0],p[2]),p[2]];this.ajTache(s,[0,1,0],1.7,OMB,.05,.045,.04,.6);this.ajTache([s[0],s[1]+.004,s[2]],[0,1,0],.95,MUR,.07,.06,.055,.85);}
  fumee(p,v,s=.05){this.add({g:1,p:[...p],v,t:0,d:hasard(.5,.9),s,k:.55,r:hasard(6.28),c:this.lum(p).map(x=>x*.8),al:.28});}
  trait(a,b){this.add({g:6,p:[...a],b,t:0,d:.055});}
  pas(dt){this.t+=dt;const M=this.M,cam=this.j.cam,W=this.W;
    for(let i=this.p.length-1;i>=0;i--){const e=this.p[i];e.t+=dt;if(e.t<0)continue;if(e.t>e.d){this.p[i]=this.p[this.p.length-1];this.p.pop();continue;}const p=e.p,v=e.v,k=e.t/e.d;
      if(e.g===9){M.particule(p[0],p[1],p[2],e.s*(.7+k*.5),0,1,39,1,9,6.4,3.4,1-k);M.particule(p[0],p[1],p[2],e.s*.45,0,1,39,1,14,11,8,1-k);continue;}
      if(e.g===7){const m=1-Math.min(1,dt*e.mo);v[0]*=m;v[1]=v[1]*m+(e.f?.5*dt:-.6*dt);v[2]*=m;p[0]+=v[0]*dt;p[1]+=v[1]*dt;p[2]+=v[2]*dt;const ch=e.f*Math.max(0,1-e.t/(.34+.2*e.f))**1.6,s=e.a+(e.b-e.a)*(1-(1-k)**3),y=Math.max(p[1],W.sol(p[0],p[2])+s*.66),c=e.c;M.particule(p[0],y,p[2],s,e.r+e.w*k,1,32+(i&3),.88*ch,c[0]*4*(1-ch)+10*ch,c[1]*4*(1-ch)+2.5*ch**1.7,c[2]*4*(1-ch)+.75*ch*ch*ch,e.al*Math.min(1,.35+e.t*14)*(1-k)**1.25);continue;}
      if(e.g===6){const q=.15+k*.7,a=v3.add(p,v3.mul(v3.sub(e.b,p),q)),d=v3.sub(e.b,p),l=v3.len(d);M.particule(a[0],a[1],a[2],.011,0,1,39,1,5,3.1,1.3,.8*(1-k),d[0],d[1],d[2],Math.min(3.2,l*.14));continue;}
      if(e.g!==1&&e.g!==0)v[1]-=9.8*dt;else{v[0]*=1-dt*3;v[1]*=1-dt*3;v[2]*=1-dt*3;if(e.g===0)v[1]-=2.6*dt;}p[0]+=v[0]*dt;p[1]+=v[1]*dt;p[2]+=v[2]*dt;
      if(e.g===0)M.particule(p[0],p[1],p[2],e.s+e.k*.28*Math.sqrt(k),e.r,1,38,0,e.c[0],e.c[1],e.c[2],.8*(1-k)*(1-k));
      else if(e.g===1)M.particule(p[0],p[1],p[2],e.s+e.k*.55*Math.sqrt(k),e.r+k*.6,1,32+(i&3),0,e.c[0]*4,e.c[1]*4,e.c[2]*4,(e.al||.42)*(1-k)*Math.min(1,k*9));
      else if(e.g===8){const s=W.sol(p[0],p[2])+e.s;if(p[1]<s){p[1]=s;v[1]=v[1]<-1?-v[1]*.3:0;v[0]*=.5;v[2]*=.5;}const f=Math.min(1,(1-k)*5);M.particule(p[0],p[1],p[2],e.s*f,0,1,39,0,e.c[0],e.c[1],e.c[2],1,Math.sin(e.t*9+i),Math.cos(e.t*11),.4,e.s*1.3*f);}
      else if(e.g===2)M.particule(p[0],p[1],p[2],.006,0,1,39,1,6,3,1,1-k,v[0],v[1],v[2],.035);
      else if(e.g===5){const s=W.sol(p[0],p[2]);if(p[1]<s+.02){if(Math.random()<.4)this.ajTache([p[0],s+.012,p[2]],[0,1,0],hasard(.07,.2),SANG[Math.random()<.5?0:1],.30,.035,.03,.85);e.t=9;continue;}M.particule(p[0],p[1],p[2],.012,0,1,39,0,e.c[0]*.35,e.c[1]*.12,e.c[2]*.1,.9,v[0],v[1],v[2],.03);}
      else if(e.g===3){const s=W.sol(p[0],p[2])+.012;if(p[1]<s){p[1]=s;if(v[1]<-1.2&&!e.b){e.b=1;this.j.sons.douille(p);}v[1]=Math.abs(v[1])*.32;v[0]*=.55;v[2]*=.55;e.w*=.4;if(v[1]<.3){v[1]=0;e.w=0;}}e.a+=e.w*dt;const c=e.c;M.particule(p[0],p[1],p[2],.0055,0,1,39,0,c[0]*2.6,c[1]*1.7,c[2]*.6,1,Math.cos(e.a),Math.sin(e.a)*(v[1]===0?0:1),Math.sin(e.a*.7),.021);}}
    // feux et leurs fumées
    const ff=.35+.65*this.C.lum.fum;let pf=null,df=1e9;for(const f of this.feux){const [x,y,z,k]=f.p,d=Math.hypot(x-cam[0],z-cam[2]);if(d<df){df=d;pf=f;}if(d>85)continue;const T=this.t*20+f.s*10,n=d<35?3:2;for(let i=0;i<n;i++){const im=Math.floor(T*(1+i*.13)+i*11)%32,s=k*(.62-.12*i),w=[[0,0],[.26,-.12],[-.24,.16]][i];M.particule(x+w[0]*k,y+s*.78,z+w[1]*k,s,Math.sin(this.t*1.7+i*2+f.s)*.05,1.12,im,.92,3.6,2.5,1.5,.92);}
      M.particule(x,y+.5*k,z,1.5*k,0,1,39,1,.55,.20,.05,.30+.06*Math.sin(this.t*13+f.s)+.05*Math.sin(this.t*29));const m=d<45?6:3;for(let i=0;i<m;i++){const q=((this.t*.16+i/m+f.s)%1),a=Math.sin(q*3.14)**.8*.42*Math.min(1,k);M.particule(x+.9*q*q*3+Math.sin(f.s+i*3)*.3,y+1.1*k+q*6.5,z-q*1.2+Math.cos(f.s+i*2)*.3,(.35+q*1.9)*k,f.s+i+q*1.3,1,32+(i&3),0,(.13+.35*(1-q)**6)*ff,(.105+.12*(1-q)**6)*ff,.09*ff,a);}
      if(d<25&&Math.random()<dt*9*k)this.add({g:2,p:[x+hasard(-.2,.2),y+.4,z+hasard(-.2,.2)],v:[hasard(-.5,.8),hasard(3,5.5),hasard(-.5,.5)],t:0,d:hasard(.4,.9)});}
    this.feuProche=pf&&df<16?[pf.p[0],pf.p[1]+.6,pf.p[2],pf.p[3]*(.9+.45*Math.sin(this.t*11+pf.s)+.3*Math.sin(this.t*23.7))]:[0,0,0,0];this.dFeu=df;
    const fu=this.C.lum.fum;for(const f of this.panaches)for(let i=0;i<4;i++){const q=((this.t*.010+i/4+f.s)%1);M.particule(f.x+q*55*f.k,8+q*75*f.k,f.z-q*14,(7+q*26)*f.k,f.s+i*2+q,1,32+(i&3),0,(.10+q*.12)*fu,(.085+q*.095)*fu,(.075+q*.07)*fu,.62*Math.sin(q*3.14)**.6);}
    for(const l of this.lampes){const d=Math.hypot(l[0]-cam[0],l[2]-cam[2]);if(d>95||d<.6)continue;const vx=cam[0]-l[0],vy=cam[1]-l[1],vz=cam[2]-l[2],n=Math.hypot(vx,vy,vz),face=(vx*l[3]+vy*l[4]+vz*l[5])/n,k=(.25+.75*borne(face+.35,0,1))*Math.min(1,.35+Math.sqrt(l[6])*.07);const x=l[0]+vx/n*.3,y=l[1]+vy/n*.3,z=l[2]+vz/n*.3;M.particule(x,y,z,.35+.9*k,0,1,39,1,l[7]*1.5,l[8]*1.5,l[9]*1.5,.55*k);if(d>5)M.particule(x,y,z,1.2+3.2*k,0,1,39,1,l[7]*.32,l[8]*.32,l[9]*.32,.45*k);}
    if(this.C.pluie){const m=this.j.niveau==='basse'?5:9;for(let i=0;i<m;i++){const a=hasard(6.283),r=hasard(1.2,13),x=cam[0]+Math.sin(a)*r,z=cam[2]-Math.cos(a)*r;if(this.abrite(x,z)||!W.libre(x,z))continue;const c=this.lp||(this.lp=[.3,.3,.3]);M.particule(x,W.sol(x,z)+.03,z,hasard(.02,.055),0,.7,39,0,c[0],c[1],c[2],.5);}}
    else for(const o of this.poussiere){o[0]+=dt*(.25+.15*Math.sin(this.t*.7+o[3]));o[1]+=dt*.06*Math.sin(this.t+o[3]*3);o[2]+=dt*.12*Math.cos(this.t*.5+o[3]);const w=(v,c)=>((v-c+9)%18+18)%18-9+c,x=w(o[0],cam[0]),z=w(o[2],cam[2]);M.particule(x,cam[1]-.6+o[1]*.9,z,.009*o[4],0,1,39,.4,this.cl?this.cl[0]:1,this.cl?this.cl[1]:.7,this.cl?this.cl[2]:.5,.45);}
    if((this.tcl=(this.tcl||0)-dt)<=0){this.tcl=.3;this.cl=this.lum(cam).map(x=>x*2.2);this.lp=this.cl.map(x=>.02+x*.8);}
    // calques dynamiques
    for(const m of this.mares){m.t+=dt;const s=m.s*Math.sqrt(borne(m.t/7,0,1));M.tache(m.p,[0,1,0],s+.05,m.r,m.c,.27,.03,.025,.93);}for(const a of this.ta)M.tache(...a);for(const a of this.imp)M.tache(...a);
    for(const z of this.j.horde.l){if(z.loin>26)continue;const x=z.J[0],w=z.J[2],h=z.J[1]-z.pos[1];M.tache([x,W.sol(x,w)+.02,w],[0,1,0],z.mort||z.rampe>.5?.85:.62,0,OMB,.10,.09,.08,(z.mort?.55:.62)*(1-(z.fond||0))*borne(1.4-h*.4,.2,1));}}
}
