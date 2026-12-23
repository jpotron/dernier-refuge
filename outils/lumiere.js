// Calcule la lumière (soleil, ciel, rebonds, feux), la visibilité et la navigation, puis écrit les fichiers du jeu.
// node outils/lumiere.js <rayons par point> <dossier temporaire>
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');const fs=require('fs'),path=require('path'),zlib=require('zlib');const {BVH}=require('../js/bvh.js');
const SOL=(v=>{const l=Math.hypot(...v);return v.map(x=>x/l);})([-.86,.36,-.20]),SOLEIL=[3.5,2.15,1.15],MAXL=4;
const ALB=[[.073,.07,.066],[.166,.153,.136],[.36,.314,.247],[.159,.088,.067],[.203,.195,.178],[.087,.091,.097],[.095,.059,.035],[.297,.273,.263],[.151,.12,.101],[.118,.085,.032],[.212,.194,.183],[.222,.161,.116],[.084,.078,.067],[.219,.196,.151],[.2,.17,.13],[.204,.194,.178]];
function moteur(D){ // intégrateur partagé par les fils
  const B=BVH.de(D.bvh),{nt,ab,ciel,CW,CH,feux,projos}=D;let g=D.graine;const al=()=>{g=(g+0x6D2B79F5)|0;let t=Math.imul(g^g>>>15,1|g);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const R=[0,0,0],d=[0,0,0];
  const base=(nx,ny,nz,u,v)=>{const s=nz<0?-1:1,a=-1/(s+nz),b=nx*ny*a,r=Math.sqrt(u),p=6.283185*v,x=r*Math.cos(p),y=r*Math.sin(p),z=Math.sqrt(1-u);d[0]=(1+s*nx*nx*a)*x+b*y+nx*z;d[1]=s*b*x+(s+ny*ny*a)*y+ny*z;d[2]=-s*nx*x-ny*y+nz*z;};
  const cielL=(x,y,z,k)=>{if(y<0)y=0;const u=((Math.atan2(z,x)/6.283185+1)%1)*CW|0,v=Math.min(CH-1,Math.asin(Math.min(1,y))/1.570796*CH|0),i=(v*CW+u)*3;R[0]+=ciel[i]*k[0];R[1]+=ciel[i+1]*k[1];R[2]+=ciel[i+2]*k[2];};
  const local=(x,y,z,nx,ny,nz,k,tous)=>{ // feux et projecteurs
    const un=(lx,ly,lz,I,c,cone)=>{const jx=lx+(al()-.5)*.5-x,jy=ly+al()*.5-y,jz=lz+(al()-.5)*.5-z,q=jx*jx+jy*jy+jz*jz;if(q>(cone?900:324))return;const l=Math.sqrt(q),co=(jx*nx+jy*ny+jz*nz)/l;if(co<=0)return;let e=I*co/(q+.35);if(cone){const cd=-(jx*cone[0]+jy*cone[1]+jz*cone[2])/l;if(cd<.35)return;e*=Math.min(1,(cd-.35)/.35);}if(e<.006)return;if(B.lance(x,y,z,jx/l,jy/l,jz/l,l-.42,true)>=0)return;R[0]+=k[0]*c[0]*e;R[1]+=k[1]*c[1]*e;R[2]+=k[2]*c[2]*e;};
    const nf=feux.length,np=projos.length;const F=(i,m)=>{if(i<nf){const f=feux[i];un(f[0],f[1]+.1,f[2],2.6*f[3]*m,[1,.40,.09]);}else{const p=projos[i-nf],l=Math.hypot(p[3],.75,p[4]);un(p[0],p[1],p[2],34*m,[.75,.95,1.1],[p[3]/l,-.75/l,p[4]/l]);}};
    if(tous)for(let i=0;i<nf+np;i++)F(i,1);else{ // un feu proche, au hasard
      let n=0,c=-1;for(let i=0;i<nf+np;i++){const f=i<nf?feux[i]:projos[i-nf];const q=(f[0]-x)**2+(f[2]-z)**2;if(q<(i<nf?144:625)&&al()*++n<1)c=i;}if(c>=0)F(c,n);}};
  const soleil=(x,y,z,nx,ny,nz)=>{const c=nx*SOL[0]+ny*SOL[1]+nz*SOL[2];if(c<=0)return 0;return B.lance(x,y,z,SOL[0]+(al()-.5)*.035,SOL[1]+(al()-.5)*.035,SOL[2]+(al()-.5)*.035,400,true)<0?c:0;};
  let dos=0;const chemin=(x,y,z,dx,dy,dz,prem)=>{const k=[1,1,1];for(let b=0;b<4;b++){const t=B.lance(x,y,z,dx,dy,dz,400);if(t<0){cielL(dx,dy,dz,k);return;}const dist=B.t;let nx=nt[t*3],ny=nt[t*3+1],nz=nt[t*3+2];if(nx*dx+ny*dy+nz*dz>0){if(b===0&&prem&&dist<1.5)dos++;nx=-nx;ny=-ny;nz=-nz;}
      x+=dx*dist+nx*.004;y+=dy*dist+ny*.004;z+=dz*dist+nz*.004;k[0]*=ab[t*3];k[1]*=ab[t*3+1];k[2]*=ab[t*3+2];const s=soleil(x,y,z,nx,ny,nz);if(s){R[0]+=k[0]*SOLEIL[0]*s;R[1]+=k[1]*SOLEIL[1]*s;R[2]+=k[2]*SOLEIL[2]*s;}local(x,y,z,nx,ny,nz,k,false);if(b===3)return;const pr=Math.min(1,Math.max(k[0],k[1],k[2])*2.2);if(pr<1){if(al()>pr)return;k[0]/=pr;k[1]/=pr;k[2]/=pr;}base(nx,ny,nz,al(),al());dx=d[0];dy=d[1];dz=d[2];}};
  const UN=[1,1,1];
  return{B,al,point(x,y,z,nx,ny,nz,N,out,o){R[0]=R[1]=R[2]=0;dos=0;const a=al(),b=al();for(let i=0;i<N;i++){base(nx,ny,nz,((i+.5)/N+a)%1,(i*.61803399+b)%1);chemin(x,y,z,d[0],d[1],d[2],true);}
      const r0=R[0]/N,r1=R[1]/N,r2=R[2]/N;R[0]=R[1]=R[2]=0;const nl=N>32?4:2;for(let i=0;i<nl;i++)local(x,y,z,nx,ny,nz,UN,true);out[o]=r0+R[0]/nl;out[o+1]=r1+R[1]/nl;out[o+2]=r2+R[2]/nl;
      if(dos>N*.45){out[o+3]=-1;return;}const c=nx*SOL[0]+ny*SOL[1]+nz*SOL[2];if(c<=-.15){out[o+3]=0;return;}let s=0;const ns=N>32?20:10;for(let i=0;i<ns;i++){const q=Math.sqrt(al())*.019,p=al()*6.283;if(B.lance(x,y,z,SOL[0]+Math.cos(p)*q,SOL[1]+Math.sin(p)*q*.9,SOL[2]-Math.cos(p)*q*4+Math.sin(p)*q*.3,400,true)<0)s++;if(i===3&&(s===0||s===4)){s=s?ns:0;break;}}out[o+3]=s/ns;},
    sonde(x,y,z,N,out,o){const S=new Float64Array(12);for(let i=0;i<N;i++){const cy=1-2*(i+.5)/N,r=Math.sqrt(1-cy*cy),p=i*2.39996323+1;const dx=r*Math.cos(p),dz=r*Math.sin(p);R[0]=R[1]=R[2]=0;chemin(x,y,z,dx,cy,dz,false);for(let c=0;c<3;c++){const v=Math.min(R[c],20);S[c]+=v;S[3+c]+=v*dx;S[6+c]+=v*cy;S[9+c]+=v*dz;}}
      for(let i=0;i<12;i++)out[o+i]=S[i]/N*(i<3?1:2);
      for(let k=0;k<3;k++){const e=[[1,0,0],[0,1,0],[0,0,1]][k];for(const s of[1,-1]){R[0]=R[1]=R[2]=0;local(x,y,z,e[0]*s,e[1]*s,e[2]*s,UN,true);for(let c=0;c<3;c++){out[o+c]+=R[c]/6;out[o+3+k*3+c]+=s*R[c]/2;}}}
      let s=0;for(let i=0;i<18;i++){if(B.lance(x,y-.6+(i%3)*.6,z,SOL[0]+(al()-.5)*.03,SOL[1]+(al()-.5)*.03,SOL[2]+(al()-.5)*.03,400,true)<0)s++;}out[o+12]=s/18;}};}
if(!isMainThread){const D=workerData,E=moteur(D),{jobs,P,Nn,out}=D;
  if(D.mode==='points'){for(let b=Atomics.add(jobs,0,1);b*512<P.length/3;b=Atomics.add(jobs,0,1)){for(let i=b*512;i<Math.min(P.length/3,b*512+512);i++)E.point(P[i*3],P[i*3+1],P[i*3+2],Nn[i*3],Nn[i*3+1],Nn[i*3+2],D.N,out,i*4);}}
  if(D.sondes){const S=D.sondes;for(let i=Atomics.add(jobs,1,1);i<S.length/3;i=Atomics.add(jobs,1,1))E.sonde(S[i*3],S[i*3+1],S[i*3+2],Math.max(96,D.N*3),D.outS,i*13);}
  if(D.vues){const V=D.vues,nc=D.nc;for(let i=Atomics.add(jobs,2,1);i<V.length/3;i=Atomics.add(jobs,2,1)){const rs=D.RV;for(let r=0;r<rs;r++){const x=V[i*3]+(E.al()-.5)*D.PV,z=V[i*3+2]+(E.al()-.5)*D.PV,y=V[i*3+1]+.5+E.al()*1.5,p=E.al()*6.2832,q=E.al(),el=r%4?(q-.35)*.8:q*1.4,c=Math.cos(el);const t=E.B.lance(x,y,z,Math.cos(p)*c,Math.sin(el),Math.sin(p)*c,300);if(t>=0)D.pvs[i*nc+D.ct[t]]=1;}}}
  parentPort.postMessage('ok');return;}
// ───────────── fil principal ─────────────
{const o=require("os");o.setPriority(o.constants.priority.PRIORITY_LOW);} // laisse le PC utilisable
const DENS=+(process.argv[4]||1),N=+(process.argv[2]||16),TMP=process.argv[3]||'.',t0=Date.now(),top=m=>console.log(((Date.now()-t0)/1000).toFixed(1)+' s',m);
const sh=(T,a)=>{const n=typeof a==='number'?a:a.length,b=new T(new SharedArrayBuffer(n*T.BYTES_PER_ELEMENT));if(typeof a!=='number')b.set(a);return b;};
const W=require('./ville.js')(DENS);const nv=W.L.length;top('ville '+W.I.length/3+' triangles');
// triangles rangés par secteur de 16 m
const TC=16;const secteurs=(I)=>{const m=new Map();for(let i=0;i<I.length;i+=3){let x=0,z=0;for(let k=0;k<3;k++){x+=W.P[I[i+k]*3]/3;z+=W.P[I[i+k]*3+2]/3;}const c=Math.floor(x/TC)+','+Math.floor(z/TC);if(!m.has(c))m.set(c,[]);m.get(c).push(I[i],I[i+1],I[i+2]);}return m;};
const so=secteurs(W.I),sc=secteurs(W.IC),cles=[...new Set([...so.keys(),...sc.keys()])],nc=cles.length;
const tri=[],nt=[],ab=[],ct=[];const pushT=(I,c)=>{for(let i=0;i<I.length;i+=3){const p=[0,1,2].map(k=>[W.P[I[i+k]*3],W.P[I[i+k]*3+1],W.P[I[i+k]*3+2]]);const a=p[1].map((v,k)=>v-p[0][k]),b=p[2].map((v,k)=>v-p[0][k]);let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const l=Math.hypot(...n);if(l<1e-9)continue;tri.push(...p[0],...p[1],...p[2]);nt.push(n[0]/l,n[1]/l,n[2]/l);const L=W.L[I[i]],q=ALB[L];for(let k=0;k<3;k++)ab.push(Math.min(.75,q[k]*W.COL[I[i]*3+k]));ct.push(c);}};
cles.forEach((k,c)=>pushT(so.get(k)||[],c));
let bvh=new BVH(Float32Array.from(tri));bvh={F:sh(Float32Array,bvh.F),T:sh(Float32Array,bvh.T),id:sh(Uint32Array,bvh.id),n:bvh.n};top('arbre de rayons');
// ciel : photo HDR étalonnée (même formule que ciel.py)
const npy=fs.readFileSync(path.join(TMP,'ciel0.npy')),hl=npy.readUInt16LE(8),px=new Float32Array(npy.buffer.slice(npy.byteOffset+10+hl)),CW=128,CH=32,ciel=sh(Float32Array,CW*CH*3),phS=Math.atan2(SOL[2],SOL[0])/(2*Math.PI);
for(let v=0;v<CH;v++)for(let u=0;u<CW;u++){const s=[0,0,0];let n=0;for(let a=0;a<8;a++)for(let b=0;b<8;b++){const f=(((u+(a+.5)/8)/CW-phS+217.6/360)%1+1)%1,x=f*1024|0,y=256+Math.min(255,(v+(b+.5)/8)/CH*256|0),i=(y*1024+x)*3;for(let k=0;k<3;k++)s[k]+=Math.min(14,px[i+k]);n++;}const c=s.map(q=>q/n),l=(c[0]+c[1]+c[2])/3,i=(v*CW+u)*3;const T=[1.10,.90,.66];for(let k=0;k<3;k++)ciel[i+k]=(l*.45+c[k]*.55)*T[k]*.62;}
// points à éclairer : texels des cartes puis sommets libres
const cartes=W.cartes;let nx=0;cartes.forEach(c=>{c.d=nx;nx+=c.nu*c.nv;});const vl=[];for(let i=0;i<nv;i++)if(W.LM[i*3]<0)vl.push(i);const np=nx+vl.length,P=sh(Float32Array,np*3),Nn=sh(Float32Array,np*3),out=sh(Float32Array,np*4);
for(const c of cartes){let k=c.d*3;const ms=Math.min(.03/c.w,.25),mt=Math.min(.03/c.h,.25);for(let j=0;j<c.nv;j++)for(let i=0;i<c.nu;i++){const s=Math.min(1-ms,Math.max(ms,i/(c.nu-1)))*c.w,t=Math.min(1-mt,Math.max(mt,j/(c.nv-1)))*c.h;for(let q=0;q<3;q++){P[k]=c.o[q]+c.eu[q]*s+c.ev[q]*t+c.n[q]*.012;Nn[k++]=c.n[q];}}}
vl.forEach((v,i)=>{const k=(nx+i)*3;for(let q=0;q<3;q++){P[k+q]=W.P[v*3+q]+W.N[v*3+q]*.02;Nn[k+q]=W.N[v*3+q];}});
// sol praticable : hauteurs au pas de 0,5 m, puis remplissage depuis le départ
const PAS=.5,X0=-20,Z0=-200,GX=350,GZ=424,solB=new BVH(Float32Array.from(W.solT.flat()));const haut=new Float32Array(GX*GZ).fill(-9),libre=new Uint8Array(GX*GZ);
for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++){const x=X0+(i+.5)*PAS+.013,z=Z0+(j+.5)*PAS+.017;if(solB.lance(x,8,z,0,-1,0,12)>=0)haut[j*GX+i]=8-solB.t;}
const dansBoite=(x,z,m)=>W.boites.some(([cx,cz,hx,hz,a])=>{const dx=x-cx,dz=z-cz,c=Math.cos(a),s=Math.sin(a),u=dx*c-dz*s,v=dx*s+dz*c;return Math.abs(u)<hx+m&&Math.abs(v)<hz+m;});
for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++)libre[j*GX+i]=haut[j*GX+i]>-1&&!dansBoite(X0+(i+.5)*PAS,Z0+(j+.5)*PAS,.32)?1:0;
const at=new Uint8Array(GX*GZ),dist=new Float32Array(GX*GZ).fill(1e9);{const s=[Math.floor((0-X0)/PAS)+Math.floor((3-Z0)/PAS)*GX];at[s[0]]=1;dist[s[0]]=0;for(let q=0;q<s.length;q++){const c=s[q],i=c%GX,j=c/GX|0;for(const [a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+b;if(u<0||v<0||u>=GX||v>=GZ)continue;const e=v*GX+u;if(!at[e]&&libre[e]&&Math.abs(haut[e]-haut[c])<.62){at[e]=1;dist[e]=dist[c]+PAS;s.push(e);}}}}
const cel=(x,z)=>Math.floor((x-X0)/PAS)+Math.floor((z-Z0)/PAS)*GX;for(const [n,x,z]of[['boulevard',0,-95],['place',110,-95],['ruelle',125,-140],['cour',125,-178],['avenue',80,-188],['portail',39,-188],['refuge',28,-188]])console.log('  parcours',n,at[cel(x,z)]?'accessible, '+dist[cel(x,z)].toFixed(0)+' m':'BLOQUÉ');
// sondes (éclairage des zombies) au pas de 2 m
const PS=2,SX=GX*PAS/PS|0,SZ=GZ*PAS/PS|0,sIdx=new Int16Array(SX*SZ).fill(-1),sP=[];for(let j=0;j<SZ;j++)for(let i=0;i<SX;i++){let bon=-1;for(let b=0;b<4;b++)for(let a=0;a<4;a++){const c=(j*4+b)*GX+i*4+a;if(at[c]&&(bon<0||(a>0&&a<3&&b>0&&b<3)))bon=c;}if(bon>=0){sIdx[j*SX+i]=sP.length/3;sP.push(X0+(bon%GX+.5)*PAS,haut[bon]+1.1,Z0+((bon/GX|0)+.5)*PAS);}}
// visibilité depuis des cases de 4 m
const PV=4,VX=Math.ceil(GX*PAS/PV),VZ=Math.ceil(GZ*PAS/PV),vIdx=new Int16Array(VX*VZ).fill(-1),vP=[];for(let j=0;j<VZ;j++)for(let i=0;i<VX;i++){let h=-9,n=0;for(let b=0;b<8;b++)for(let a=0;a<8;a++){const c=(j*8+b)*GX+i*8+a;if(j*8+b<GZ&&i*8+a<GX&&at[c]){h=Math.max(h,haut[c]);n++;}}if(n){vIdx[j*VX+i]=vP.length/3;vP.push(X0+(i+.5)*PV,h,Z0+(j+.5)*PV);}}
const pvs=sh(Uint8Array,vP.length/3*nc),outS=sh(Float32Array,sP.length/3*13),jobs=sh(Int32Array,4);
top(np+' points, '+sP.length/3+' sondes, '+vP.length/3+' cases de vue, '+nc+' secteurs');
const com={bvh,nt:sh(Float32Array,nt),ab:sh(Float32Array,ab),ct:sh(Uint16Array,ct),ciel,CW,CH,feux:W.feux,projos:W.projos,jobs,P,Nn,out,N,mode:'points',sondes:sh(Float32Array,sP),outS,vues:sh(Float32Array,vP),PV,nc,pvs,RV:N>32?16000:6000};
const nf=Math.max(2,require('os').cpus().length-1);
Promise.all(Array.from({length:nf},(_,i)=>new Promise((ok,ko)=>{const w=new Worker(__filename,{workerData:{...com,graine:i*7919+13}});w.on('message',ok);w.on('error',ko);}))).then(()=>{top('lumière calculée');
  // points invalides (enterrés) et débruitage carte par carte
  for(const c of cartes){const {nu,nv:nw,d}=c,A=out.subarray(d*4,(d+nu*nw)*4);for(let it=0;it<6;it++){let reste=0;const B=Float32Array.from(A);for(let j=0;j<nw;j++)for(let i=0;i<nu;i++){const o=(j*nu+i)*4;if(B[o+3]>=0)continue;const s=[0,0,0,0];let n=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const u=i+a,v=j+b;if(u<0||v<0||u>=nu||v>=nw)continue;const q=(v*nu+u)*4;if(B[q+3]>=0){for(let k=0;k<4;k++)s[k]+=B[q+k];n++;}}if(n)for(let k=0;k<4;k++)A[o+k]=s[k]/n;else reste++;}if(!reste)break;}
    for(let i=3;i<A.length;i+=4)if(A[i]<0)A[i]=0;
    if(nu>3&&nw>3)for(const pas of[1,2]){const B=Float32Array.from(A),K=[.0625,.25,.375,.25,.0625];for(let j=0;j<nw;j++)for(let i=0;i<nu;i++){const o=(j*nu+i)*4,l0=B[o]+B[o+1]+B[o+2];let s0=0,s1=0,s2=0,w=0;for(let b=-2;b<3;b++)for(let a=-2;a<3;a++){const u=i+a*pas,v=j+b*pas;if(u<0||v<0||u>=nu||v>=nw)continue;const q=(v*nu+u)*4,l=B[q]+B[q+1]+B[q+2],e=(l-l0)/(.10*(l+l0)+.02),g=K[a+2]*K[b+2]*Math.exp(-e*e*(N>32?1:.35));s0+=B[q]*g;s1+=B[q+1]*g;s2+=B[q+2]*g;w+=g;}A[o]=s0/w;A[o+1]=s1/w;A[o+2]=s2/w;}}}
  // rangement des cartes dans une image de 2048
  let TA=2048;const ord=cartes.map((c,i)=>i).sort((a,b)=>cartes[b].nv-cartes[a].nv||cartes[b].nu-cartes[a].nu);let x=0,y=0,hh=0;for(const i of ord){const c=cartes[i];if(x+c.nu>TA){x=0;y+=hh;hh=0;}if(!hh)hh=c.nv;c.x=x;c.y=y;x+=c.nu;}const HA=y+hh;top('image de lumière '+TA+'x'+HA+(HA>TA?' TROP GRANDE':''));
  const img=new Uint8Array(TA*TA*3),som=new Uint8Array(TA*TA);const enc=v=>Math.max(0,Math.min(255,Math.round(Math.sqrt(Math.max(0,v)/MAXL)*255)));let moy=0;
  for(const c of cartes)for(let j=0;j<c.nv;j++)for(let i=0;i<c.nu;i++){const o=(c.d+j*c.nu+i)*4,q=(c.y+j)*TA+c.x+i;for(let k=0;k<3;k++)img[q*3+k]=enc(out[o+k]);som[q]=Math.round(out[o+3]*255);moy+=out[o+1];}console.log('  lumière indirecte moyenne',(moy/nx).toFixed(3));
  const crcT=new Uint32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^c>>>1:c>>>1;return c>>>0;}),crc=b=>{let c=~0;for(const v of b)c=crcT[(c^v)&255]^c>>>8;return~c>>>0;};
  const png=(f,w,h,n,d)=>{const L=Buffer.alloc((w*n+1)*h);for(let j=0;j<h;j++)Buffer.from(d.buffer,d.byteOffset+j*w*n,w*n).copy(L,j*(w*n+1)+1);const ch=(t,b)=>{const q=Buffer.concat([Buffer.from(t),b]),r=Buffer.alloc(8+b.length+4);r.writeUInt32BE(b.length);q.copy(r,4);r.writeUInt32BE(crc(q),8+b.length);return r;};const H=Buffer.alloc(13);H.writeUInt32BE(w);H.writeUInt32BE(h,4);H[8]=8;H[9]=n===3?2:0;fs.writeFileSync(f,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',H),ch('IDAT',zlib.deflateSync(L,{level:3})),ch('IEND',Buffer.alloc(0))]));};
  png(path.join(TMP,'lumiere.png'),TA,TA,3,img);png(path.join(TMP,'soleil.png'),TA,TA,1,som);
  // sommets libres : les invalides reprennent la moyenne de leurs voisins de triangle, sinon une valeur sombre
  const lv=new Float32Array(nv*4).fill(-1);vl.forEach((v,i)=>{for(let k=0;k<4;k++)lv[v*4+k]=out[(nx+i)*4+k];});
  for(let it=0;it<3;it++)for(let i=0;i<W.I.length;i+=3){const t=[W.I[i],W.I[i+1],W.I[i+2]];if(W.LM[t[0]*3]>=0)continue;for(let k=0;k<3;k++){const a=t[k];if(lv[a*4+3]>=0)continue;for(const b of[t[(k+1)%3],t[(k+2)%3]])if(lv[b*4+3]>=0){for(let q=0;q<4;q++)lv[a*4+q]=lv[b*4+q]*(q<3?.8:1);break;}}}
  // écriture : sommets de 32 octets rangés par secteur
  const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<nv*3;i++){mn[i%3]=Math.min(mn[i%3],W.P[i]);mx[i%3]=Math.max(mx[i%3],W.P[i]);}
  const nou=new Int32Array(nv).fill(-1);let q=0;const idx=[],meta=[];for(const [i,k]of cles.entries()){const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9],e=[];for(const S of[so.get(k)||[],sc.get(k)||[]]){e.push(idx.length,S.length);for(const v of S){if(nou[v]<0)nou[v]=q++;idx.push(nou[v]);for(let a=0;a<3;a++){b[a]=Math.min(b[a],W.P[v*3+a]);b[a+3]=Math.max(b[a+3],W.P[v*3+a]);}}}meta.push([...e,...b.map(v=>+v.toFixed(2))]);}
  const portail=[idx.length,W.portail.map(l=>l.length)];for(const l of W.portail)for(const v of l){if(nou[v]<0)nou[v]=q++;idx.push(nou[v]);}
  const buf=Buffer.alloc(q*32),i8=v=>Math.max(-127,Math.min(127,Math.round(v*127)));
  for(let v=0;v<nv;v++){const i=nou[v];if(i<0)continue;let o=i*32;for(let a=0;a<3;a++)buf.writeUInt16LE(Math.round((W.P[v*3+a]-mn[a])/(mx[a]-mn[a])*65535),o+a*2);buf.writeUInt16LE(W.L[v],o+6);for(let a=0;a<3;a++){buf.writeInt8(i8(W.N[v*3+a]),o+8+a);buf.writeInt8(i8(W.T[v*4+a]),o+12+a);}buf.writeInt8(W.T[v*4+3]>0?127:-127,o+15);
    for(let a=0;a<2;a++)buf.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(W.UV[v*2+a]*2048))),o+16+a*2);const li=W.LM[v*3]>=0;
    if(li){const c=cartes[W.LM[v*3]];buf.writeUInt16LE(Math.round((c.x+.5+W.LM[v*3+1]*(c.nu-1))/TA*65535),o+20);buf.writeUInt16LE(Math.round((c.y+.5+W.LM[v*3+2]*(c.nv-1))/TA*65535),o+22);}else{for(let a=0;a<3;a++)buf[o+24+a]=enc(Math.max(.012,lv[v*4+a]));buf[o+27]=Math.round(Math.max(0,lv[v*4+3])*255);}
    for(let a=0;a<3;a++)buf[o+28+a]=Math.min(255,Math.round(W.COL[v*3+a]*85));buf[o+31]=li?0:255;}
  const A=path.join(__dirname,'../assets');fs.writeFileSync(path.join(A,'ville.bin'),Buffer.concat([buf,Buffer.from(Uint32Array.from(idx).buffer)]));
  // navigation (4 bits libre + hauteur), sondes, visibilité
  const nav=Buffer.alloc(GX*GZ);for(let i=0;i<GX*GZ;i++)nav[i]=at[i]?1+Math.max(0,Math.min(253,Math.round(haut[i]*50))):0;const dn=Buffer.alloc(GX*GZ*2);for(let i=0;i<GX*GZ;i++)dn.writeUInt16LE(at[i]?Math.min(65534,Math.round(dist[i]*20)):65535,i*2);
  const nS=sP.length/3,bs=Buffer.alloc(nS*26);for(let i=0;i<nS*13;i++)bs.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(outS[i]*4096))),i*2);
  // un secteur proche est toujours visible
  const no=Math.ceil(nc/8),nV=vP.length/3,bp=Buffer.alloc(no*nV);let vis=0;for(let i=0;i<nV;i++)for(let c=0;c<nc;c++){const [kx,kz]=cles[c].split(',').map(Number),dx=Math.max(0,Math.abs(vP[i*3]-(kx+.5)*TC)-TC/2),dz=Math.max(0,Math.abs(vP[i*3+2]-(kz+.5)*TC)-TC/2);if(pvs[i*nc+c]||Math.hypot(dx,dz)<5){bp[i*no+(c>>3)]|=1<<(c&7);vis++;}}
  console.log('  secteurs visibles en moyenne',(vis/nV).toFixed(1),'sur',nc);
  const parts={nav,dist:dn,sIdx:Buffer.from(sIdx.buffer),sondes:bs,vIdx:Buffer.from(vIdx.buffer),pvs:bp},tab={};let off=0;for(const k in parts){while(off%4)off++;tab[k]=[off,parts[k].length];off+=parts[k].length;}const mon=Buffer.alloc(off);for(const k in parts)parts[k].copy(mon,tab[k][0]);fs.writeFileSync(path.join(A,'monde.bin'),mon);
  fs.writeFileSync(path.join(A,'ville.json'),JSON.stringify({ns:q,ni:idx.length,min:mn,max:mx,secteurs:meta,portail,grille:{pas:PAS,x0:X0,z0:Z0,nx:GX,nz:GZ},sondes:{pas:PS,nx:SX,nz:SZ,n:nS},vues:{pas:PV,nx:VX,nz:VZ,n:nV,octets:no},tab,soleil:SOL,couleurSoleil:SOLEIL,maxl:MAXL,feux:W.feux,projos:W.projos,boites:W.boites.map(b=>b.map(v=>+v.toFixed(3)))}));
  top('fichiers écrits : ville.bin '+(buf.length+idx.length*4>>10)+' Ko, monde.bin '+(mon.length>>10)+' Ko');}).catch(e=>{console.error(e);process.exit(1);});
