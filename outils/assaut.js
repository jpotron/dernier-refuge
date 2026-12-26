// Fusil d'assaut 5,56 à viseur holographique, gants et manches camouflées : tout est calculé ici, sans Blender.
// node outils/assaut.js [dossier de sortie]   → fusil-assaut2.bin et fusil-assaut2.json
// Les mains sont celles de la mitrailleuse (même prise), replacées ; manches et arme sont construites dans ce fichier.
// Repère : x droite, y avant, z haut, origine = axe du canon à l'arrière du boîtier ; G = place de cette origine vue de l'œil.
const fs=require('fs'),path=require('path'),{BVH}=require('../js/bvh.js'),{add,sub,mul,dot,cross,len,nor,mel,ss,bruit,PI,etat,piece,tourner,profil,rect,boite,tour,cyl,cadre,ecrire}=require('./forge.js');const A=process.argv[2]||path.join(__dirname,'../assets');
const G=[.104,.300,-.126];
// ───────── boîtier supérieur, rail ─────────
profil([[-.004,-.021],[.196,-.021],[.196,.012],[.190,.0235],[.006,.0235],[-.004,.016]],-.0163,.0163,'anod',{b:.0042});
const rail=(y0,y1,z,o={})=>{profil([[y0,z],[y1,z],[y1,z+.0046],[y0,z+.0046]],-.0078,.0078,'anod',{b:.0008});const n=Math.floor((y1-y0)/.0100);for(let i=0;i<n;i++)profil([[-.0106,z+.0052],[-.0082,z+.0030],[.0082,z+.0030],[.0106,z+.0052],[.0106,z+.0068],[.0084,z+.0092],[-.0084,z+.0092],[-.0106,z+.0068]],y0+.0022+i*.0100,y0+.0076+i*.0100,'anod',{ax:1,b:.0005});};
rail(.002,.196,.0232);
// levier d'armement en T, à l'arrière
etat.grp='capot';profil([[-.017,.0128],[.012,.0128],[.012,.0205],[-.017,.0205]],-.0062,.0062,'anod',{b:.0010});profil([[-.0275,-.0165],[-.0090,-.0150],[.0090,-.0150],[.0230,-.0165],[.0230,-.0085],[.0080,-.0040],[-.0080,-.0040],[-.0275,-.0095]],.0128,.0208,'anod',{ax:2,b:.0012});for(let i=0;i<4;i++)boite([-.0262,-.0158+i*.0019,.0168],[.0030,.0009,.0068],'arete',{b:.0002});etat.grp='arme';
// fenêtre d'éjection et volet (droite), poussoir, flanc gauche : arrêtoir de culasse, axes, sélecteur
boite([.0168,.112,-.0015],[.0022,.066,.0150],'trou',{b:.0004});boite([.0172,.110,-.0025],[.0016,.040,.0105],'arete',{b:.0004});profil([[.077,-.0165],[.149,-.0165],[.149,-.0098],[.077,-.0098]],.0162,.0196,'anod',{b:.0008});cyl([.014,.050,.004],[.0255,.044,.004],.0062,'anod',{n:14});
profil([[.048,-.024],[.160,-.024],[.160,-.0200],[.048,-.0200]],-.0168,.0168,'arete',{b:.0004});
// ───────── boîtier inférieur, puits de chargeur, pontet ─────────
profil([[-.026,-.0215],[-.034,-.0120],[-.034,.0085],[-.020,.0085],[-.008,-.0215]],-.0150,.0150,'anod',{b:.0035});
profil([[-.030,-.0215],[.166,-.0215],[.166,-.0300],[.163,-.0790],[.092,-.0790],[.090,-.0560],[.082,-.0480],[.014,-.0480],[-.010,-.0530],[-.024,-.0400]],-.0140,.0140,'anod',{b:.0026});
profil([[.088,-.0310],[.1665,-.0310],[.1655,-.0835],[.090,-.0835]],-.0166,.0166,'anod',{b:.0030});
for(const s of[-1,1])for(let i=0;i<3;i++)profil([[.1005+i*.0200,-.0420],[.1085+i*.0200,-.0420],[.1080+i*.0200,-.0760],[.1000+i*.0200,-.0760]],s>0?.0160:-.0174,s>0?.0174:-.0160,'anod',{b:.0006});
for(const y of[-.010,.158])for(const s of[-1,1])cyl([s*.0130,y,-.0262],[s*.0162,y,-.0262],.0040,'acier',{n:14});
for(const [y,z]of[[.038,-.0350],[.060,-.0350]])for(const s of[-1,1])cyl([s*.0130,y,z],[s*.0150,y,z],.0026,'arete',{n:12});
cyl([-.0135,.014,-.0320],[-.0175,.014,-.0320],.0050,'acier',{n:16});tourner(boite([-.0178,.022,-.0320],[.0030,.0190,.0052],'acier',{b:.0009}),[1,0,0],-.45,[0,.014,-.032]);
profil([[.083,-.0250],[.097,-.0250],[.099,-.0400],[.089,-.0520],[.080,-.0500],[.086,-.0380]],-.0186,-.0146,'acier',{b:.0010});for(let i=0;i<4;i++)boite([-.0188,.0885,-.0385-i*.0028],[.0008,.0080,.0011],'arete',{b:.0002});
cyl([.0140,.082,-.0420],[.0182,.082,-.0420],.0050,'acier',{n:14});
{const P=[[.082,-.0500],[.080,-.0640],[.068,-.0745],[.026,-.0745],[.014,-.0640],[.010,-.0520]];for(let i=0;i<P.length-1;i++)cyl([0,...P[i]],[0,...P[i+1]],.0040,'anod',{n:10,b:.0001});for(const q of P.slice(1,-1))boite([0,...q],[.0082,.0072,.0072],'anod',{b:.0018});}
profil([[.040,-.0460],[.049,-.0460],[.0465,-.0560],[.0490,-.0660],[.0455,-.0680],[.0410,-.0580]],-.0034,.0034,'acier',{b:.0010});
// poignée
{const P=[[-.026,-.0420],[.012,-.0470],[.0150,-.0600],[.0060,-.0730],[.0040,-.0860],[-.0060,-.1000],[-.0085,-.1130],[-.0195,-.1480],[-.0600,-.1430],[-.0480,-.1050],[-.0400,-.0780],[-.0400,-.0600]];profil(P,-.0148,.0148,'poly',{b:.0068});for(let i=0;i<9;i++)for(const s of[-1,1])tourner(boite([s*.0148,-.021-i*.0026,-.0770-i*.0068],[.0014,.0250,.0024],'caout',{b:.0004}),[1,0,0],-.30,[0,-.021-i*.0026,-.0770-i*.0068]);}
// ───────── crosse réglable ─────────
tour([0,-.034,-.0045],[0,-1,0],[[0,.0172],[.0015,.0182],[.009,.0182],[.0105,.0165],[.012,.0146],[.150,.0146],[.152,.0135]],'anod',{n:24});
for(let i=0;i<8;i++){const a=i/8*6.283;boite([Math.cos(a)*.0180,-.0395,-.0045+Math.sin(a)*.0180],[.0032,.0070,.0032],'trou',{b:.0004});}
profil([[-.082,.0150],[-.196,.0170],[-.208,.0130],[-.212,-.0900],[-.204,-.0990],[-.188,-.0960],[-.160,-.0560],[-.112,-.0330],[-.084,-.0270]],-.0186,.0186,'poly',{b:.0060});profil([[-.206,.0140],[-.216,.0120],[-.2200,-.0920],[-.2090,-.0990]],-.0192,.0192,'caout',{b:.0030});
for(const s of[-1,1])profil([[-.100,.0040],[-.186,.0050],[-.192,-.0010],[-.192,-.0500],[-.180,-.0540],[-.150,-.0300],[-.102,-.0140]],s>0?.0176:-.0196,s>0?.0196:-.0176,'poly',{b:.0009});
profil([[-.100,-.0300],[-.148,-.0420],[-.150,-.0480],[-.104,-.0370]],-.0070,.0070,'poly',{b:.0014});
// ───────── garde-main à quatre rails ─────────
{const y0=.198,y1=.392,R=.0215,P=[];for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2;P.push([Math.cos(a)*R*1.05,Math.sin(a)*R*1.05]);}profil(P,y0,y1,'anod',{ax:1,b:.0022});
  rail(y0-.002,y1,.0232);for(const [dx,dz,an]of[[-1,0,-Math.PI/2],[1,0,Math.PI/2],[0,-1,Math.PI]]){const i0=PI.length;rail(y0+.004,y1-.004,.0196);for(let k=i0;k<PI.length;k++)tourner(PI[k],[0,1,0],an);}
  // couvre-rails en caoutchouc, nervurés
  for(const an of[-Math.PI/2,Math.PI/2,Math.PI]){const i0=PI.length;profil(rect(-.0128,.0128,.0225,.0312,.0025),.214,.326,'poly',{ax:1,b:.0012});for(let i=0;i<13;i++)profil(rect(-.0118,.0118,.0305,.0328,.0008,2),.2185+i*.0083,.2230+i*.0083,'poly',{ax:1,b:.0004});for(let k=i0;k<PI.length;k++)tourner(PI[k],[0,1,0],an);}
  tour([0,.186,0],[0,1,0],[[0,.0195],[.002,.0232],[.012,.0240],[.014,.0215]],'anod',{n:26});
  // trous d'aération entre les rails
  for(const a of[.785,2.356,-.785,-2.356])for(let i=0;i<7;i++){const d=[Math.cos(a),0,Math.sin(a)];cyl(add([0,.225+i*.024,0],mul(d,.0165)),add([0,.225+i*.024,0],mul(d,.0208)),.0044,'trou',{n:12,b:.0002});}}
// ───────── canon, guidon triangulaire, cache-flamme ─────────
tour([0,.385,0],[0,1,0],[[0,.0092],[.150,.0088],[.1505,.0098],[.157,.0098],[.158,.0112],[.162,.0118],[.196,.0118],[.199,.0108],[.1995,.0070,'trou'],[.190,.0062,'trou']],'acier',{n:22});
for(let i=0;i<5;i++){const a=.2+i/5*Math.PI*1.25;boite([Math.cos(a)*.0112,.567,Math.sin(a)*.0112],[.0032,.0215,.0032],'trou',{b:.0005});}
tour([0,.396,.0205],[0,1,0],[[0,.0042],[.026,.0042]],'acier',{n:12});
profil([[.398,-.0140],[.440,-.0140],[.440,.0120],[.4310,.0230],[.4260,.0510],[.4160,.0510],[.4080,.0250],[.398,.0120]],-.0082,.0082,'acier',{b:.0016});for(const s of[-1,1])profil([[.4130,.0480],[.4290,.0480],[.4270,.0665],[.4215,.0680],[.4150,.0600]],s>0?.0052:-.0078,s>0?.0078:-.0052,'acier',{b:.0006});cyl([0,.4210,.0480],[0,.4210,.0610],.0013,'acier',{n:10,b:.0003});cyl([-.0090,.4340,-.0100],[.0090,.4340,-.0100],.0026,'arete',{n:12});
// lampe tactique, à droite
tour([.0330,.330,.0060],[0,1,0],[[0,.0090],[.002,.0104],[.052,.0104],[.056,.0126],[.080,.0134],[.082,.0126],[.0825,.0108,'verre'],[.0830,.0001,'verre']],'anod',{n:20});boite([.0250,.352,.0030],[.0120,.022,.0150],'anod',{b:.0014});
// ───────── hausse repliée, à l'arrière du rail ─────────
boite([0,.0200,.0350],[.0290,.0260,.0066],'anod',{b:.0012});boite([0,.0280,.0400],[.0225,.0300,.0052],'anod',{b:.0012});cyl([.0130,.0130,.0372],[.0195,.0130,.0372],.0046,'anod',{n:16});cyl([-.0130,.0130,.0372],[-.0160,.0130,.0372],.0030,'arete',{n:12});
// ───────── viseur holographique : embase, corps, capot ouvert, commandes ─────────
const Yv=.066,Zv=.0820; // l'axe de visée passe à Zv au-dessus du canon
boite([0,Yv+.044,.0362],[.0300,.0880,.0078],'viseur',{b:.0012});for(const s of[-1,1])boite([s*.0168,Yv+.044,.0350],[.0064,.0700,.0100],'viseur',{b:.0014});
profil([[Yv-.0060,.0395],[Yv+.0920,.0395],[Yv+.0920,.0560],[Yv+.0850,.0610],[Yv+.0300,.0610],[Yv+.0230,.0580],[Yv-.0060,.0555]],-.0235,.0235,'viseur',{b:.0034});
{const Pe=rect(-.0282,.0282,.0555,.1086,.0088,5),Pi_=rect(-.0212,.0212,.0632,.1012,.0046,5);cadre(Pe,Pi_,Yv+.0260,Yv+.0900,.0020,'viseur',{vif:.5});cadre(rect(-.0300,.0300,.0540,.1104,.0100,5),rect(-.0225,.0225,.0618,.1026,.0052,5),Yv+.0225,Yv+.0325,.0018,'viseur',{vif:.5});cadre(rect(-.0296,.0296,.0544,.1100,.0098,5),rect(-.0225,.0225,.0618,.1026,.0052,5),Yv+.0830,Yv+.0925,.0018,'viseur',{vif:.5});}
for(const s of[-1,1])profil([[Yv+.0225,.0400],[Yv+.0920,.0400],[Yv+.0920,.0640],[Yv+.0800,.0780],[Yv+.0360,.0780],[Yv+.0225,.0640]],s>0?.0250:-.0302,s>0?.0302:-.0250,'viseur',{b:.0016});
for(const s of[-1,1])for(const [y,z]of[[.0330,.0480],[.0810,.0480]])cyl([s*.0295,Yv+y,z],[s*.0312,Yv+y,z],.0034,'acier',{n:6,b:.0004});
for(const [x,m]of[[-.0125,'caout'],[0,'caout'],[.0125,'caout']])tour([x,Yv-.0050,.0480],[0,-1,0],[[0,.0052],[.0012,.0052],[.0024,.0044],[.0026,.0010]],m,{n:18});
tour([.0302,Yv+.0560,.0560],[1,0,0],[[0,.0074],[.004,.0074],[.0052,.0062]],'viseur',{n:18});for(let i=0;i<14;i++){const a=i/14*6.283;boite([.0325,Yv+.0560+Math.cos(a)*.0074,.0560+Math.sin(a)*.0074],[.0040,.0012,.0012],'caout',{b:.0002});}
// levier de fixation rapide, à gauche
profil([[Yv+.0080,.0300],[Yv+.0620,.0300],[Yv+.0660,.0330],[Yv+.0660,.0372],[Yv+.0080,.0385]],-.0232,-.0192,'anod',{b:.0010});cyl([-.0190,Yv+.0120,.0342],[-.0250,Yv+.0120,.0342],.0058,'anod',{n:18});
// vitre (dessinée à part, transparente) : léger recul dans le capot
{const P=rect(-.0214,.0214,.0630,.1014,.0048,5),n=P.length;for(const [y,k]of[[Yv+.0800,0]])piece([...P.map(q=>[q[0],y+(q[1]-.082)*-.18,q[1]]),[0,y,.0822]],P.map((_,i)=>[n,i,(i+1)%n]),'verre',{g:'verre',vif:3});}
// ───────── chargeur courbe 30 coups ─────────
{etat.grp='chargeur';const N=12,cx=t=>.1285+.030*t*t,cz=t=>-.0600-.158*t,sec=(t,e)=>{const y=cx(t),z=cz(t),d=nor([0,2*.030*t,-.158]),n=[0,-d[2],d[1]];return{c:[0,y,z],n:n[1]>0?n:mul(n,-1),h:.0310-e,w:.0118-e};};
  const ring=(t,e,s=0)=>{const q=sec(t,e),r=.0045,R=[];for(const [a,b]of rect(-q.w,q.w,-q.h,q.h,r,3))R.push(add(add(q.c,[a,0,0]),add(mul(q.n,b),[0,0,s])));return R;};const p=[],f=[],m=[];const K=[];for(let i=0;i<=N;i++){const t=i/N;K.push([t,0]);if(i<N&&i>2)K.push([t+.25/N,-.0009],[t+.6/N,-.0009],[t+.75/N,0]);}const RR=K.map(([t,e])=>ring(t,e)),n=RR[0].length;for(const r of RR)p.push(...r);
  for(let k=0;k<RR.length-1;k++)for(let i=0;i<n;i++){const j=(i+1)%n;f.push([k*n+j,k*n+i,(k+1)*n+i,(k+1)*n+j]);m.push('poly');}piece(p,f,m,{vif:.5});
  const q=sec(1,0);profil(rect(q.c[1]-.0345,q.c[1]+.0345,-.2262,-.2165,.0025),-.0140,.0140,'poly',{b:.0022});tourner(PI[PI.length-1],[1,0,0],.36,q.c);boite([-.0126,.137,-.150],[.0012,.0070,.0400],'trou',{b:.0003});
  for(const [y,z]of[[.118,-.0560],[.130,-.0545]]){tour([.002,y-.018,z],[0,1,0],[[0,.0046],[.001,.0050],[.030,.0050],[.034,.0032]],'laiton',{n:12});tour([.002,y+.0155,z],[0,1,0],[[0,.0031],[.008,.0026],[.016,.0006]],'cuivre',{n:10});}etat.grp='arme';}
// ───────── mains reprises de la mitrailleuse ─────────
const mj=JSON.parse(fs.readFileSync(path.join(A,'mitrailleuse.json'))),mb=fs.readFileSync(path.join(A,'mitrailleuse.bin')),GM=mj.centre,sommet=i=>{const o=i*24;return{p:[mb.readFloatLE(o)-GM[0],-(mb.readFloatLE(o+8)-GM[2]),mb.readFloatLE(o+4)-GM[1]],gant:mb[o+16]===57};};
function main(nom,dec,ech,tr){const [o,n]=mj.groupes[nom],p=[],m=new Map(),f=[];for(let k=0;k<n;k+=3){const t=[0,1,2].map(q=>mb.readUInt16LE(mj.nv*24+(o+k+q)*2)).map(sommet);if(!t.every(v=>v.gant))continue;f.push(t.map(v=>{const c=v.p.map(x=>x.toFixed(5)).join();if(!m.has(c)){m.set(c,p.length);p.push(v.p);}return m.get(c);}));}
  let c=[0,0,0];p.forEach(v=>c=add(c,mul(v,1/p.length)));const q=piece(p.map(v=>add(add(c,mul(sub(v,c),ech)),dec)),f,'gant',{g:nom,vif:3});if(tr)tr(q);return q;}
// main droite sur la poignée, main gauche sous le garde-main
const MD=main('brasD',[0,.0135,.004],1),MGq=main('brasG',[.001,-.046,.0465],1,q=>tourner(q,[0,0,1],-.44,[0,.285,-.03]));
// bord ouvert du gant : centre et direction du poignet
function poignet(q){const E=new Map();for(const t of q.f)for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3],k=a<b?a+','+b:b+','+a;E.set(k,(E.get(k)||0)+1);}const S=new Set();for(const [k,n]of E)if(n===1)k.split(',').forEach(v=>S.add(+v));const L=[...S].map(i=>q.p[i]);let c=[0,0,0];L.forEach(v=>c=add(c,mul(v,1/L.length)));return{c,r:L.reduce((s,v)=>s+len(sub(v,c)),0)/L.length,n:L.length};}
const wD=poignet(MD),wG=poignet(MGq),eD=[.215,-.260,-.250],eG=add(wG.c,mul([-.800,-.580,-.075],.400));
// le gant de la mitrailleuse est très fin au poignet, d'habitude caché par la manche : on l'épaissit jusqu'à R autour de sa ligne centrale, sans toucher à la paume
function epaissir(Q,W0,E,R){const d=nor(sub(E,W0)),K=Q.p.map(p=>{const v=sub(p,W0),q=dot(v,d);return{q,r:sub(v,mul(d,q))};}),au=(q,f)=>{let s=0,t=f(K[0]).map(()=>0);for(const k of K){const g=Math.exp(-(((k.q-q)/.011)**2));if(g<1e-4)continue;s+=g;t=t.map((x,i)=>x+f(k)[i]*g);}return t.map(x=>x/s);};
  const N=60,q0=-.12,q1=.02,C=[],Y=[];for(let i=0;i<=N;i++){const q=q0+(q1-q0)*i/N;C.push(au(q,k=>k.r));}const lu=(T,q)=>{const x=Math.min(N-1e-6,Math.max(0,(q-q0)/(q1-q0)*N)),i=Math.floor(x);return T[i].map((v,k)=>mel(v,T[i+1][k],x-i));};for(let i=0;i<=N;i++)Y.push(au(q0+(q1-q0)*i/N,k=>[len(sub(k.r,lu(C,k.q)))]));
  Q.p=Q.p.map((p,i)=>{const k=K[i],w=ss(-.092,-.050,k.q);if(!w)return p;const c=lu(C,k.q),r=lu(Y,k.q)[0];return add(p,mul(sub(k.r,c),w*(Math.max(1,R/r)-1)));});}
epaissir(MD,wD.c,eD,.0325);epaissir(MGq,wG.c,eG,.0325);
// ───────── manches : tissu épais plissé, revers serré, motif camouflage calculé à l'affichage ─────────
function manche(nom,W0,E,s,o={}){const d=nor(sub(E,W0)),L=len(sub(E,W0)),u=nor(cross(d,[0,0,1])),w=cross(u,d),NA=48,NL=62,p=[],f=[],mt=[],ex=[];const ext=o.ext||.03;
  for(let j=0;j<=NL;j++){const t=j/NL,q=-ext+(L+ext)*t,cen=add(W0,add(mul(d,q),mul([0,0,-1],Math.sin(Math.max(0,q)/L*Math.PI)*.010*(o.fl??1))));let r=q<.004?mel(.0345,.0400,ss(-ext,-.004,q)):mel(.0405,.0585,ss(-.02,.27,q));const rev=ss(.024,.030,q);
    for(let i=0;i<=NA;i++){const a=i/NA*Math.PI*2-Math.PI/2,ca=Math.cos(a),sa=Math.sin(a);let e=0;if(q>.002){const pl=bruit([ca*1.1+s,sa*1.1,q*34+2.2*bruit([ca*.8,sa*.8,q*9+s])]),pf=bruit([ca*2.6+9,sa*2.6+s,q*70]);e=((pl-.5)*.0125+(pf-.5)*.0045)*mel(.25,1,rev)*(.75+.5*ss(.05,L*.8,q));e+=.0045*ss(.012,.0,Math.abs(q-.036))*rev;}
      // revers : bande plus épaisse, serrée par une patte
      if(q>=.002&&q<.027)e+=.0032;const ra=r+e;p.push(add(cen,add(mul(u,ca*ra*1.04),mul(w,sa*ra*.97))));ex.push([i/NA,(q+ext)/.5]);}}
  for(let j=0;j<NL;j++)for(let i=0;i<NA;i++){const N1=NA+1;f.push([j*N1+i,j*N1+i+1,(j+1)*N1+i+1,(j+1)*N1+i]);mt.push('manche');}
  // ourlet intérieur sombre : on ne voit jamais le vide entre gant et manche
  {const c=p.length;p.push(add(W0,mul(d,.012)));ex.push([0,0]);for(let i=0;i<NA;i++){f.push([c,i+1,i]);mt.push('trou');}}
  const q=piece(p,f,mt,{g:nom,vif:1.1,ex});q.info={d,u,w,L,W0,NA,NL,ext};return q;}
const sD=manche('brasD',wD.c,eD,3.1,{}),sG=manche('brasG',wG.c,eG,7.7,{fl:1.2});
// patte de serrage, posée sur la manche gauche : on suit la surface avec des rayons
{const {d,W0}=sG.info,T=[];for(const q of sG.f.filter((_,i)=>sG.m[i]==='manche'))for(const t of[[0,1,2],[0,2,3]])for(const k of t)T.push(...sG.p[q[k]]);const B=new BVH(Float32Array.from(T));
  const pose=(q0,a0,lo,la,nu,nv,ep,m)=>{const vue=nor([-.18,-.52,.83]),n0=nor(sub(vue,mul(d,dot(vue,d)))),t0=cross(d,n0),c=add(W0,mul(d,q0)),p=[],f=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=(j/nv-.5)*la/.062+a0,dir=add(mul(n0,Math.cos(a)),mul(t0,Math.sin(a))),b=add(c,mul(d,(i/nu-.5)*lo)),o=add(b,mul(dir,.16)),h=B.lance(...o,...mul(dir,-1),.2),bo=i===0||j===0||i===nu||j===nv;const P=h<0?add(b,mul(dir,.06)):add(o,mul(dir,-B.t+(bo?-.0006:ep)));p.push(P);if(i<nu&&j<nv){const k=j*(nu+1)+i;f.push([k,k+1,k+nu+2,k+nu+1]);}}
    const n=nor(cross(sub(p[f[0][1]],p[f[0][0]]),sub(p[f[0][3]],p[f[0][0]])));if(dot(n,n0)<0)f.forEach(q=>q.reverse());piece(p,f,m,{g:'brasG',vif:2});};
  pose(.0145,-.10,.0185,.060,5,14,.0026,'patte');}
ecrire('fusil-assaut2',['arme','brasD','brasG','capot','chargeur','verre'],G,pt=>({axe:[0,-.985,-.17],oeilleton:pt(0,Yv+.055,.0822),bouche:pt(0,.590,0),ejection:pt(.022,.112,0),lampe:pt(.033,.413,.006)}),A);
