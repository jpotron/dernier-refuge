// Construit la ville : rues, immeubles éventrés, épaves, refuge. Renvoie un Monde (geo.js). x = est, z = sud, y = haut.
const G=require('./geo.js');const {M,alea,add,sub,mul,nor,cross,dot,bruit,fbm,h2,rot}=G;
module.exports=function(dens=1){
const W=new G.Monde();W.dens=dens;const R=alea(2026);
const ETAGE=3.1,RDC=3.9;
const F=(k,x0=0,y0=0,x1=1,y1=1)=>{const c=k%4,l=k>>2,e=.004;const a=(c+x0*(1-2*e)+e)/4,b=(c+x1*(1-2*e)+e)/4,v0=(l+y0*(1-2*e)+e)/2,v1=(l+y1*(1-2*e)+e)/2;return[[a,v0],[b,v0],[b,v1],[a,v1]];}; // cellule de l'atlas des fenêtres
const AT=(x,y,w,h)=>[[x,1-y-h],[x+w,1-y-h],[x+w,1-y],[x,1-y]].map(p=>[p[0],p[1]]); // atlas enseignes : coin haut-gauche en 0..1
// ───────────── façades ─────────────
const TEINTES={h:[[1,.97,.9],[.92,.88,.8],[1.05,.98,.86],[.85,.82,.78]],b:[[1,1,1],[.85,.8,.8],[1.1,1,.95]],c:[[1,1,1],[.8,.82,.85],[1.1,1.05,.95]],p:[[1,1,1],[1.05,.88,.72],[.85,.95,.95],[1.1,1,.8]]};
let enseigne=0;
function immeuble(seg,u0,u1,o){
  const [x0,z0,x1,z1]=seg,L=Math.hypot(x1-x0,z1-z0),t=[(x1-x0)/L,0,(z1-z0)/L],n=[-t[2],0,t[0]],P=(u,v,d=0)=>[x0+t[0]*u+n[0]*d,v,z0+t[2]*u+n[2]*d];
  const st=o.style,r=alea(o.seed),mur={h:M.PIERRE,b:M.BRIQUE,c:M.BETON,p:M.CREPI}[st],c=o.c||r.c(TEINTES[st]),ne=o.etages,w=u1-u0,nb=Math.max(2,Math.round(w/(st==='c'?3.5:2.9))),bw=w/nb,H=RDC+ne*ETAGE;
  const haut=o.ruine||(()=>1e9),trou=o.trou||(()=>1e9),dl=(y)=>y<8?5.5:3.2;
  const Q=(a,b,y0,y1,d,op)=>W.quad(P(a,y0,d),P(b,y0,d),P(b,y1,d),P(a,y1,d),{c,m:[a,y0],d:dl(y0),...op});
  // état des cellules
  const et=(i,j)=>{if(i<0||i>=nb)return'x';const u=(i+.5)*bw,y=j===0?RDC*.6:RDC+(j-.5)*ETAGE;if(j>ne)return'v';if(y>haut(u,w))return'v';if(y>trou(u,w))return't';return'o';};
  const dents=(A,dir,out,Lg,dep)=>{ // bord déchiqueté : plaque irrégulière qui dépasse, avec son épaisseur
    const k=Math.max(2,Math.round(Lg/.42));let pa=0,ha=r.e(.05,.4);const nn=dep;
    for(let i=1;i<=k;i++){const pb=i/k*Lg,hb=i===k?r.e(.03,.2):r()<.2?r.e(.4,.85):r.e(.03,.42);const a=add(A,mul(dir,pa)),b=add(A,mul(dir,pb)),cc=add(b,mul(out,hb)),dd=add(a,mul(out,ha));
      const s=dot(cross(sub(b,a),sub(dd,a)),nn)>0;W.quad(...(s?[a,b,cc,dd]:[b,a,dd,cc]),{l:mur,c,d:3,m:[pa+a[1],a[1]]});
      const ba=add(dd,mul(nn,-.34)),bb=add(cc,mul(nn,-.34));const s2=dot(cross(sub(cc,dd),sub(ba,dd)),out)>0;W.quad(...(s2?[dd,cc,bb,ba]:[cc,dd,ba,bb]),{l:st==='c'?M.BETON:M.BRIQUE,c:[.8,.78,.75],d:3});pa=pb;ha=hb;}};
  for(let i=0;i<nb;i++)for(let j=0;j<=ne;j++){const e=et(i,j),a=u0+i*bw,b=a+bw,y0=j===0?0:RDC+(j-1)*ETAGE,y1=j===0?RDC:y0+ETAGE;
    if(e==='v')continue;
    const eg=et(i-1,j),ed=et(i+1,j),es=et(i,j+1);
    if(e==='t'){ // pièce éventrée
      const D=-4.6,ci=[.8+r()*.4,.8+r()*.3,.75+r()*.3];
      W.quad(P(a,y0+.02,-.0),P(b,y0+.02,-.0),P(b,y0+.02,D),P(a,y0+.02,D),{l:j?M.BOIS:M.TROTTOIR,c:[.8,.75,.7],d:3});
      W.quad(P(a,y1-.24,D),P(b,y1-.24,D),P(b,y1-.24,0),P(a,y1-.24,0),{l:M.BETON,c:[.7,.7,.7],d:2.5});
      Q(a,b,y0,y1-.24,D,{l:M.INTERIEUR,c:ci,d:3});
      if(es!=='v'||j===ne)W.quad(P(a,y1-.24,.02),P(b,y1-.24,.02),P(b,y1,.02),P(a,y1,.02),{l:M.BETON,c:[.75,.72,.7],d:3});
      if(eg!=='t'||r()<.45)W.quad(P(a,y0,0),P(a,y0,D),P(a,y1-.2,D),P(a,y1-.2,0),{l:M.INTERIEUR,c:ci,d:3});
      if(ed!=='t'||r()<.45)W.quad(P(b,y0,D),P(b,y0,0),P(b,y1-.2,0),P(b,y1-.2,D),{l:M.INTERIEUR,c:ci,d:3});
      if(eg==='o')dents(P(a,y0),[0,1,0],t,ETAGE*.98,n);if(ed==='o')dents(P(b,y0),[0,1,0],mul(t,-1),ETAGE*.98,n);
      if(et(i,j-1)==='o')dents(P(a,y0),t,[0,1,0],bw,n);if(es==='o')dents(P(a,y1),t,[0,-1,0],bw,n);
      for(let k=0;k<3;k++){const u=r.e(a+.4,b-.4),v=r.e(-4,-.6);const s=r.e(.15,.5);W.boite(P(u,y0+s*.4,v),[s,s*.5,s*.7],rot(r()*6,r()*.4,r()*.4),{l:r.c([M.BOIS,M.BRIQUE,M.BETON]),c:[.8,.8,.8],vl:1,sauf:'y-'});}
      if(j&&r()<.7){const u=r.e(a+.3,b-.3);W.cylindre(P(u,y0-.1,-.1),P(u+r.e(-.4,.4),y0-.1-r.e(.5,1.4),r.e(.1,.5)),.014,.012,3,{l:M.METAL,c:[.4,.25,.18]});}
      continue;}
    if(eg==='v'||(eg==='t'&&0))W.quad(P(a,y0,0),P(a,y0,-6),P(a,y1,-6),P(a,y1,0),{l:M.INTERIEUR,d:2.5}),dents(P(a,y0),[0,1,0],mul(t,-1),y1-y0,n);
    if(ed==='v')W.quad(P(b,y0,-6),P(b,y0,0),P(b,y1,0),P(b,y1,-6),{l:M.INTERIEUR,d:2.5}),dents(P(b,y0),[0,1,0],t,y1-y0,n);
    if(es==='v'&&j<ne)dents(P(a,y1),t,[0,1,0],bw,n);
    // mur percé d'une baie : (bx0,by0)-(bx1,by1), enfoncement p
    const id=W.carte(P(a,y0),t,[0,1,0],bw,y1-y0,n,dl(y0)),k=(ua,ub,ya,yb)=>({id,uv:[[ua,ya],[ub,ya],[ub,yb],[ua,yb]].map(q=>[(q[0]-a)/bw,(q[1]-y0)/(y1-y0)])});
    const pan=(ua,ub,ya,yb,op={})=>{if(ub-ua>.01&&yb-ya>.01)Q(ua,ub,ya,yb,0,{l:mur,k:k(ua,ub,ya,yb),...op});};
    const baie=(bx0,bx1,by0,by1,p,vit,op={})=>{pan(a,bx0,y0,y1);pan(bx1,b,y0,y1);pan(bx0,bx1,y0,by0);pan(bx0,bx1,by1,y1);
      const E=(A,B,C,D)=>W.quad(A,B,C,D,{l:mur,c,d:4});
      E(P(bx0,by0,0),P(bx0,by0,-p),P(bx0,by1,-p),P(bx0,by1,0));E(P(bx1,by0,-p),P(bx1,by0,0),P(bx1,by1,0),P(bx1,by1,-p));E(P(bx0,by1,-p),P(bx1,by1,-p),P(bx1,by1,0),P(bx0,by1,0));if(by0>y0+.05)E(P(bx0,by0,0),P(bx1,by0,0),P(bx1,by0,-p),P(bx0,by0,-p));
      W.quad(P(bx0,by0,-p),P(bx1,by0,-p),P(bx1,by1,-p),P(bx0,by1,-p),{d:3,...vit});};
    if(j===0){ // rez-de-chaussée : boutiques, portes
      const porte=(i+o.seed)%4===1;
      if(st==='c'&&!o.boutique||porte){const m=(a+b)/2,q=.62;baie(m-q,m+q,.02,2.65,.35,r()<.5?{l:M.BOIS,c:[.55,.6,.55],uv:[[0,0],[.3,0],[.3,1.3],[0,1.3]]}:{l:M.FENETRE,uv:F(r()<.5?4:7)});}
      else{const g=.18,k2=r(),vit=k2<.30?{l:M.RIDEAU,c:r.c([[.8,.8,.8],[.6,.7,.75],[.8,.65,.5]])}:k2<.45?{l:M.FENETRE,uv:F(4)}:{l:M.FENETRE,uv:F(k2<.68?6:7)};
        baie(a+g,b-g,k2<.3?.02:.45,2.75,.28,vit);
        const s=enseigne++%8,cc=[[.5,.25,.2],[.25,.32,.28],[.3,.3,.35],[.45,.38,.25]][s%4];
        W.quad(P(a+.05,2.88,.10),P(b-.05,2.88,.10),P(b-.05,3.48,.10),P(a+.05,3.48,.10),{l:M.ATLAS,uv:AT(s%2*.5,(s>>1)*.09375,.5,.09375),d:4});
        W.quad(P(a+.05,3.48,.10),P(b-.05,3.48,.10),P(b-.05,3.48,0),P(a+.05,3.48,0),{l:M.METAL,c:cc,d:3});W.quad(P(a+.05,2.88,0),P(b-.05,2.88,0),P(b-.05,2.88,.1),P(a+.05,2.88,.1),{l:M.METAL,c:cc,d:3});
        if(r()<.42){ // store en toile, affaissé
          const cs=r.c([[.55,.12,.10],[.13,.25,.18],[.5,.42,.28],[.12,.18,.30]]),N=6,pts=[],uv=[],tr=[],sag=r.e(.05,.5);for(let q=0;q<=N;q++)for(let v=0;v<=3;v++){const u=a+.1+(bw-.2)*q/N,f=v/3,dr=r()<.12?.25:0;pts.push(P(u,2.92-f*(.75+dr)-Math.sin(q/N*Math.PI)*sag*f-r()*.05,.12+f*1.05));uv.push([u/1.5,f*.8]);}
          for(let q=0;q<N;q++)for(let v=0;v<3;v++){if(r()<.13)continue;const A=q*4+v,B=A+4;tr.push(A,A+1,B+1,A,B+1,B);tr.push(A,B+1,A+1,A,B,B+1);}W.maille(pts,tr.filter((_,q)=>Math.floor(q/6)%2===0),uv,{l:M.TISSU,c:cs});W.maille(pts,tr.filter((_,q)=>Math.floor(q/6)%2===1),uv,{l:M.TISSU,c:mul(cs,.6)});}}
      if(st!=='c'){Q(a,b,0,.42,.05,{l:M.BETON,c:[.7,.68,.65]});W.quad(P(a,.42,.05),P(b,.42,.05),P(b,.42,0),P(a,.42,0),{l:M.BETON,d:3});}
    }else{const m=(a+b)/2,k3=r(),abime=o.abime||.3;const cel=k3<abime*.5?3:k3<abime?2:k3<abime+.12?4:k3<abime+.25?5:k3<abime+.45?1:0;
      if(st==='c'){const q=bw*.34;baie(m-q,m+q,y0+.85,y0+2.35,.2,{l:M.FENETRE,uv:F(cel===5?0:cel)});
        if((i+o.seed)%3===0){W.boite(P(m,y0+.02,.55),[bw*.42,.08,.55],[t,[0,1,0],n],{l:M.BETON,c,d:3,sauf:'z-'});W.boite(P(m,y0+.55,1.07),[bw*.42,.48,.04],[t,[0,1,0],n],{l:M.BETON,c:mul(c,.9),d:3,sauf:'y-'});}
      }else{const q=.58,noble=st==='h'&&(j===1||j===ne),by0=y0+(noble?.12:.75),by1=y0+(st==='h'?2.55:2.45);baie(m-q,m+q,by0,by1,.24,{l:M.FENETRE,uv:F(cel)});
        // encadrement et appui
        const en=st==='b'?M.BETON:mur,ce=st==='b'?[1,.95,.85]:mul(c,1.12);
        W.boite(P(m,by1+.11,.03),[q+.16,.11,.05],[t,[0,1,0],n],{l:en,c:ce,d:3,sauf:'z-'});if(!noble)W.boite(P(m,by0-.05,.07),[q+.14,.05,.09],[t,[0,1,0],n],{l:en,c:ce,d:3,sauf:'z-'});
        if(st!=='b')for(const s of[-1,1])W.boite(P(m+s*(q+.08),(by0+by1)/2,.02),[.08,(by1-by0)/2,.04],[t,[0,1,0],n],{l:en,c:ce,d:3,sauf:'z-y+y-'});
        // volets
        if(st!=='h'&&cel!==5)for(const s of[-1,1])if(r()<.72){const ang=r()<.2?r.e(-.5,.5):0,cw=.3,ch=(by1-by0)/2,tt=[t[0]*Math.cos(ang),Math.sin(ang)*s,t[2]*Math.cos(ang)],up=cross(n,tt);W.boite(P(m+s*(q+cw+.02),(by0+by1)/2-Math.abs(ang)*.5,.07),[cw,ch,.025],[tt,up,n],{l:M.FENETRE,uv:F(5,s<0?0:.5,0,s<0?.5:1,1),d:2.5,sauf:'z-'});}
        // garde-corps en fer forgé
        if(noble){W.boite(P(m,y0+.05,.36),[bw*.5,.07,.36],[t,[0,1,0],n],{l:en,c:ce,d:3,sauf:'z-x+x-'});if(r()<.86)W.quad(P(a,y0+.12,.68),P(b,y0+.12,.68),P(b,y0+1.05,.68),P(a,y0+1.05,.68),{l:M.ATLAS,calque:1,uv:[[0,.0],[1,.0],[1,.125],[0,.125]].map(q=>[q[0]*.5,q[1]]),d:2});}
        else if(st==='h')W.quad(P(m-q,by0,-.02),P(m+q,by0,-.02),P(m+q,by0+.85,-.02),P(m-q,by0+.85,-.02),{l:M.ATLAS,calque:1,uv:[[0,0],[.25,0],[.25,.125],[0,.125]],d:2});
      }}
    // bandeaux et corniche
    if((st!=='c'&&j===0)||(st==='h'&&j===1)||j===ne){const g=j===ne,hh=g?.26:.12,pr=g?.34:.13;W.boite(P((a+b)/2,y1-hh,pr/2),[bw/2,hh,pr/2],[t,[0,1,0],n],{l:st==='b'?M.BETON:mur,c:mul(c,1.08),d:3,sauf:'z-'+(et(i-1,j)==='o'?'x-':'')+(et(i+1,j)==='o'?'x+':'')});
      if(g&&st==='h'&&i%1===0)for(let q=0;q<4;q++)W.boite(P(a+bw*(q+.5)/4,y1-.62,.1),[.07,.12,.1],[t,[0,1,0],n],{l:mur,c,vl:1,sauf:'z-y+'});}
    // toiture
    if(j===ne){if(st==='c'){Q(a,b,y1,y1+.8,.02,{l:mur});W.quad(P(a,y1+.8,.02),P(b,y1+.8,.02),P(b,y1+.8,-.3),P(a,y1+.8,-.3),{l:mur,c,d:2});}
      else{const mh=st==='h'?2.7:2.2,rc=st==='h'?1.5:3.4,A=P(a,y1,-.05),B=P(b,y1,-.05),C=P(b,y1+mh,-rc),D=P(a,y1+mh,-rc),couche=st==='h'?M.ARDOISE:M.ARDOISE,cr=st==='h'?[1,1,1]:[2.6,1.35,.95];
        if(r()<.88)W.quad(A,B,C,D,{l:couche,c:cr,d:2.5,m:[a,0]});else{const E=P((a+b)/2,y1+mh*.6,-rc*.6);W.maille([A,B,C,D,E],[0,1,4,1,2,4],[[0,0],[1,0],[1,1],[0,1],[.5,.6]],{l:couche,c:cr});for(let q=0;q<4;q++)W.cylindre(P(a+bw*q/4,y1,-.1),P(a+bw*q/4,y1+mh,-rc),.05,.05,4,{l:M.BOIS,c:[.5,.45,.4]});}
        if(st==='h'&&i%2===0){const m=(a+b)/2;W.boite(P(m,y1+1.15,-.55),[.62,1.0,.5],[t,[0,1,0],n],{l:M.ARDOISE,d:2.5,sauf:'z+y-z-'});W.quad(P(m-.62,y1+.15,-.05),P(m+.62,y1+.15,-.05),P(m+.62,y1+2.15,-.05),P(m-.62,y1+2.15,-.05),{l:M.FENETRE,uv:F(r()<.5?0:3),d:3});}
        if(i%3===1){const hh=st==='h'?mh:mh*.8;W.boite(P(a,y1+hh+.7,-rc*.9),[.32,1.2,.8],[t,[0,1,0],n],{l:M.BRIQUE,c:[.9,.85,.8],d:2,sauf:'y-'});for(let q=0;q<3;q++)W.cylindre(P(a,y1+hh+1.9,-rc*.9-.5+q*.5),P(a,y1+hh+2.35,-rc*.9-.5+q*.5),.12,.10,6,{l:M.BRIQUE,c:[1.3,.9,.7]});}}}
  }
  // pignons visibles au-dessus des voisins
  for(const [u,hv,s]of[[u0,o.hg||0,-1],[u1,o.hd||0,1]])if(H>hv+.3){const cel=et(s<0?0:nb-1,ne);if(cel!=='o')continue;const y0=Math.max(0,hv),D=-9;const q=s<0?[P(u,y0,D),P(u,y0,0),P(u,H,0),P(u,H,D)]:[P(u,y0,0),P(u,y0,D),P(u,H,D),P(u,H,0)];W.quad(...q,{l:st==='c'?M.BETON:M.CREPI,c:mul(c,.9),d:2,m:[0,y0]});
    if(st!=='c'){const mh=st==='h'?2.7:2.2,rc=st==='h'?1.5:3.4;const a1=P(u,H,0),b1=P(u,H+mh,-rc),c1=P(u,H+mh,-7),d1=P(u,H,-9);W.quad(...(s<0?[d1,a1,b1,c1]:[a1,d1,c1,b1]),{l:M.CREPI,c:mul(c,.9),d:2});}}
  if(o.epave)o.epave(P,r);
  return H+(st==='h'?2.7:st==='c'?.8:2.2);
}
// remplit un côté de rue d'immeubles
let graine=11;
function rang(seg,lots){const L=Math.hypot(seg[2]-seg[0],seg[3]-seg[1]);let tot=lots.reduce((s,l)=>s+l.w,0),k=L/tot,u=0;const H=l=>l.style?RDC+l.etages*ETAGE:0;
  lots.forEach((l,i)=>{const w=l.w*k;if(l.style)immeuble(seg,u,u+w,{seed:graine++,hg:i?H(lots[i-1]):l.hg||0,hd:i<lots.length-1?H(lots[i+1]):l.hd||0,...l});else if(l.f)l.f(seg,u,u+w);u+=w;});}
const h=(w,e,x={})=>({w,style:'h',etages:e,...x}),b=(w,e,x={})=>({w,style:'b',etages:e,...x}),c=(w,e,x={})=>({w,style:'c',etages:e,...x}),p=(w,e,x={})=>({w,style:'p',etages:e,...x});
// ───────────── gravats ─────────────
function eclat(x,y,z,s,r,l){const m=rot(r()*6.3,r()*6.3,r()*6.3),q=[];for(let i=0;i<8;i++){const v=[(i&1?1:-1)*s*r.e(.5,1),(i&2?1:-1)*s*r.e(.35,.8),(i&4?1:-1)*s*r.e(.5,1)];q.push(add([x,y,z],add(add(mul(m[0],v[0]),mul(m[1],v[1])),mul(m[2],v[2]))));}
  const f=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]],cc=mul([1,1,1],r.e(.65,1.15)),ce=q.reduce(add,[0,0,0]).map(v=>v/8);for(let g of f){let P=g.map(i=>q[i]);const n=cross(sub(P[1],P[0]),sub(P[3],P[0]));if(dot(n,sub(P[0],ce))<0)P=[P[0],P[3],P[2],P[1]];W.quad(...P,{l,c:cc,vl:1});}}
function tas(cx,cz,rx,rz,hm,s,o={}){const r=alea(s),p=.55,nx=Math.ceil(rx/p),nz=Math.ceil(rz/p),pts=[],uv=[],tr=[],idx={};const H=(x,z)=>{const d=Math.hypot((x-cx)/rx,(z-cz)/rz)+(fbm(x*.35,z*.35,s)-.5)*.5;const f=Math.max(0,1-d);return hm*(f*f*(3-2*f))*(.75+.6*fbm(x*.6,z*.6,s+7))+(f>0?.16*bruit(x*2.1,z*2.1,s+3)*Math.min(1,f*5):0)-.03;};
  const ok=o.masque||(()=>true);
  for(let i=-nx;i<=nx;i++)for(let j=-nz;j<=nz;j++){const x=cx+i*p,z=cz+j*p,y=H(x,z);idx[i+','+j]=y>-.028&&ok(x,z)?pts.push([x,y,z])-1:-1;if(idx[i+','+j]>=0)uv.push([x/3+50,z/3+80].map(v=>v-40));}
  for(let i=-nx;i<nx;i++)for(let j=-nz;j<nz;j++){const a=idx[i+','+j],b_=idx[(i+1)+','+j],c_=idx[(i+1)+','+(j+1)],d=idx[i+','+(j+1)];if(a>=0&&c_>=0){if(d>=0)tr.push(a,d,c_);if(b_>=0)tr.push(a,c_,b_);}}
  if(tr.length)W.maille(pts,tr,uv.map(q=>[q[0]%8,q[1]%8+0]),{l:M.GRAVATS,sol:1,c:[1.1,1.05,1]});
  const n=Math.round(rx*rz*(o.dens||1.5));for(let i=0;i<n;i++){const a=r()*6.3,d=Math.sqrt(r())*1.15,x=cx+Math.cos(a)*rx*d,z=cz+Math.sin(a)*rz*d;if(!ok(x,z))continue;const sz=r()<.12?r.e(.3,.65):r.e(.07,.26);eclat(x,Math.max(0,H(x,z))+sz*.25,z,sz,r,r.c([M.BETON,M.BRIQUE,M.PIERRE,M.BETON,M.CREPI]));}
  for(let i=0;i<n*.16;i++){const a=r()*6.3,d=r()*.8,x=cx+Math.cos(a)*rx*d,z=cz+Math.sin(a)*rz*d;if(!ok(x,z))continue;const y=Math.max(0,H(x,z));if(r()<.5)W.boite([x,y+.2,z],[r.e(.6,1.7),.07,.1],rot(r()*6.3,0,r.e(-.6,.6)),{l:M.BOIS,c:[.7,.65,.6],vl:1});else{const q=[x+r.e(-1,1),y+r.e(.5,1.4),z+r.e(-1,1)];W.cylindre([x,y-.1,z],q,.016,.013,3,{l:M.METAL,c:[.35,.2,.15]});}}
  return H;}
// ───────────── les rues ─────────────
const coin=(k,cote,H)=>(u,w)=>{const x=cote>0?w-u:u;return x<k?H*.35+x/k*H*.7+ (bruit(u*1.3,3,9)-.5)*3:1e9;};
// Rue des Lilas (nord-sud), côté ouest : un immeuble effondré laisse passer le soleil
rang([-6.5,8,-6.5,-85],[h(13,4),p(12,4,{abime:.5}),{w:13,f:(s,u0,u1)=>{const z0=8-u0,z1=8-u1,zc=(z0+z1)/2;tas(-12.5,zc,8.5,8.5,3.4,31,{masque:(x,z)=>x<-3.2&&x>-22&&z<z0+.2&&z>z1-.2,dens:2.2});
    W.quad([-24,0,z0+4],[-24,0,z1-4],[-24,7,z1-4],[-24,7,z0+4],{l:M.CREPI,d:2});for(const [z,g]of[[z0,1],[z1,-1]])for(let e=0;e<4;e++)if(e<3||g>0)W.boite([-10.5,RDC+e*ETAGE,z+g*.0-g*1.0],[1.4+h2(e,7)*1.6,.13,1.0],rot(0,g*.10*h2(e,3),.08),{l:M.BETON,c:[.8,.78,.75],d:2});W.collision(-15,zc,8,(u1-u0)/2,0,4);}},
  b(12,4,{trou:coin(6.5,-1,16),ruine:coin(3.5,-1,17)}),h(15,5),p(11,3,{abime:.55}),h(14,5,{ruine:coin(6,1,18),trou:coin(9,1,17)})]);
rang([6.5,-85,6.5,8],[h(15,5),b(12,4,{abime:.5}),h(14,5,{trou:(u,w)=>Math.abs(u-w*.5)<4?7.2+bruit(u,1,3)*5:1e9,ruine:(u,w)=>Math.abs(u-w*.5)<2.4?14.5:1e9}),p(12,4),c(15,5,{abime:.6}),h(13,4),b(12,3)]);
rang([6.5,8,-6.5,8],[p(13,3,{abime:.6})]);
// Boulevard
rang([95,-85,6.5,-85],[h(14,5),p(12,4),b(13,4,{abime:.6}),h(16,5),c(18,6,{abime:.5,ruine:coin(8,1,20),trou:coin(12,1,17)}),h(15,5)]);
rang([-6.5,-85,-14,-85],[h(7.5,5)]);rang([-14,-85,-14,-105],[b(20,4,{abime:.6,trou:(u,w)=>6.5+Math.abs(u-w/2)*.9+bruit(u,5,2)*3,ruine:(u,w)=>10+Math.abs(u-w/2)*.8})]);
rang([-14,-105,95,-105],[h(16,5),h(14,5,{abime:.45}),p(12,4),h(17,5,{trou:(u,w)=>u>w*.55?9+bruit(u,2,5)*4:1e9}),b(14,4),c(19,6),h(16,5)]);
// Place
rang([95,-105,95,-120],[h(15,5)]);rang([95,-70,95,-85],[h(15,5)]);
rang([145,-70,95,-70],[h(16,4),p(13,4,{abime:.5}),h(21,5)]);
rang([145,-120,145,-70],[c(17,6,{abime:.6}),h(16,5,{trou:(u,w)=>7+Math.abs(u-w/2)*1.1+bruit(u,8,1)*3,ruine:(u,w)=>12+Math.abs(u-w/2)*.9}),h(17,5)]);
rang([95,-120,122.75,-120],[h(14,5),b(13.75,4)]);rang([127.25,-120,145,-120],[p(17.75,4)]);
// Ruelle
rang([122.75,-120,122.75,-165],[b(16,4),b(14,3,{abime:.5}),p(15,4)]);rang([127.25,-165,127.25,-120],[p(15,3),b(16,4,{abime:.5}),b(14,4)]);
// Cour effondrée
rang([122.75,-165,105,-165],[b(17.75,4,{trou:(u,w)=>4.2+u*.55+bruit(u,4,4)*2,ruine:(u,w)=>7+u*.6})]);rang([150,-165,127.25,-165],[c(22.75,5,{abime:.6,trou:coin(9,-1,17)})]);rang([150,-197,150,-165],[c(16,6,{abime:.6}),b(16,4)]);
rang([105,-165,105,-179],[b(14,3,{trou:(u,w)=>4+Math.abs(u-w/2)*.6})]);
// Avenue finale
rang([10,-197,150,-197],[h(17,5),h(15,5),b(14,4),h(18,5,{trou:coin(7,-1,18)}),p(13,4),h(17,5),c(20,6,{abime:.5}),h(26,5,{trou:(u,w)=>u>w*.6?8+bruit(u,3,3)*5:1e9})]);
rang([105,-179,10,-179],[h(16,5,{ruine:coin(5,-1,18),trou:coin(8,-1,17)}),b(13,4),h(17,5),p(14,4,{abime:.5}),h(18,5),h(17,5)]);
rang([10,-179,10,-197],[h(18,3)]);
// ───────────── sols ─────────────
const T=.14,dal=(x0,x1,z0,z1,y,l,op={})=>{const nx=Math.max(1,Math.round((x1-x0)/8)),nz=Math.max(1,Math.round((z1-z0)/8));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=x0+(x1-x0)*i/nx,bb=x0+(x1-x0)*(i+1)/nx,e=z0+(z1-z0)*j/nz,f=z0+(z1-z0)*(j+1)/nz;W.quad([a,y,f],[bb,y,f],[bb,y,e],[a,y,e],{l,m:[a,-f],d:8.5,sol:1,...op});}};
const bord=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),k=Math.max(1,Math.round(L/8)),t=[(x1-x0)/L,0,(z1-z0)/L],n=[-t[2],0,t[0]];for(let i=0;i<k;i++){const a=[x0+t[0]*L*i/k,0,z0+t[2]*L*i/k],bb=[x0+t[0]*L*(i+1)/k,0,z0+t[2]*L*(i+1)/k],u=[0,T,0];W.quad(a,bb,add(bb,u),add(a,u),{l:M.BETON,c:[1.15,1.1,1.05],d:4,m:[i*8,0]});const g=mul(n,-.28);W.quad(add(a,add(u,[0,.004,0])),add(bb,add(u,[0,.004,0])),add(add(bb,u),add(g,[0,.004,0])),add(add(a,u),add(g,[0,.004,0])),{l:M.BETON,c:[1.2,1.15,1.1],d:4,m:[i*8,1]});}};
// rue des Lilas : chaussée 7,4 m, trottoirs
dal(-3.7,3.7,-88,8,0,M.ASPHALTE);dal(-6.5,-3.7,-88,8,T,M.TROTTOIR);dal(3.7,6.5,-88,8,T,M.TROTTOIR);bord(-3.7,8,-3.7,-88);bord(3.7,-88,3.7,8);
dal(-26,-6.5,-46,-10,-.02,M.TERRE,{c:[.8,.75,.7],d:3});
// boulevard
dal(-14,-3.7,-88,-85,T,M.TROTTOIR);dal(3.7,95,-88,-85,T,M.TROTTOIR);dal(-14,95,-102,-88,0,M.ASPHALTE);dal(-14,95,-105,-102,T,M.TROTTOIR);bord(-3.7,-88,-14,-88);bord(95,-88,3.7,-88);bord(-14,-102,95,-102);
// place : pavés de pierre
dal(95,145,-120,-70,.0,M.TROTTOIR,{c:[.82,.8,.78]});
// ruelle, cour, avenue
dal(122.75,127.25,-165,-120,.0,M.ASPHALTE,{c:[1.1,1.05,1]});dal(105,150,-179,-165,.0,M.TERRE,{c:[.85,.8,.75]});dal(10,150,-194,-182,0,M.ASPHALTE);dal(10,105,-182,-179,T,M.TROTTOIR);dal(105,150,-182,-179,0,M.ASPHALTE);dal(10,150,-197,-194,T,M.TROTTOIR);bord(105,-182,10,-182);bord(10,-194,150,-194);
// ───────────── épaves ─────────────
function auto(x,z,a,o={}){const r=alea(o.s||graine++),k=o.k||'berline',V={berline:{L:2.1,w:.86,ess:[1.28,-1.28],R:.31,bas:.22,ceint:[[-2.1,.62],[-2.02,.86],[-1.75,.95],[-.9,.94],[.8,.92],[1.5,.84],[1.98,.72],[2.1,.55]],toit:[[-1.78,.95],[-1.15,1.36],[-.6,1.43],[.1,1.41],[.88,.92]]},
    utilitaire:{L:2.6,w:.97,ess:[1.65,-1.55],R:.34,bas:.28,ceint:[[-2.6,1.0],[-2.5,1.12],[1.3,1.12],[1.9,1.02],[2.45,.85],[2.6,.6]],toit:[[-2.56,1.12],[-2.45,2.05],[-1,2.12],[.9,2.08],[1.25,1.95],[1.85,1.04]]},
    bus:{L:5.6,w:1.25,ess:[3.6,-3.2],R:.48,bas:.35,ceint:[[-5.6,1.25],[-5.5,1.3],[5.5,1.3],[5.6,1.2]],toit:[[-5.58,1.3],[-5.4,2.9],[0,2.98],[5.35,2.95],[5.56,1.3]]}}[k];
  const li=(t,q)=>{if(q<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(q<=t[i][0])return t[i-1][1]+(t[i][1]-t[i-1][1])*(q-t[i-1][0])/(t[i][0]-t[i-1][0]);return t[t.length-1][1];};
  const X=new Set();for(let q=-V.L;q<=V.L+.01;q+=k==='bus'?.65:.3)X.add(+q.toFixed(2));for(const e of V.ess)for(const d of[-1,-.8,-.5,0,.5,.8,1])X.add(+(e+d*(V.R+.07)).toFixed(3));for(const q of[...V.ceint,...V.toit])X.add(q[0]);
  let xs=[...X].filter(q=>Math.abs(q)<=V.L).sort((p,q)=>p-q);xs=xs.filter((q,i)=>!i||q-xs[i-1]>.035);
  const t0=V.toit[0][0],t1=V.toit[V.toit.length-1][0],cab=(k==='bus'?0:o.crash||0),brule=o.brule??r()<.45,peint=o.c||r.c([[.42,.44,.46],[.55,.54,.5],[.32,.07,.06],[.09,.13,.22],[.10,.16,.13],[.62,.6,.55]]),col=brule?[.16,.13,.12]:peint;
  const Rm=rot(a,o.pi||0,o.ro||0),T_=(q)=>add([x,o.y||0,z],add(add(mul(Rm[0],q[0]),mul(Rm[1],q[1])),mul(Rm[2],q[2])));
  const NJ=8,gr=xs.map(q=>{const ce=li(V.ceint,q),to=q>t0&&q<t1?Math.max(ce,li(V.toit,q)):ce,f=Math.max(0,(to-ce)/((k==='berline'?.5:.95))),bo=1-Math.max(0,(Math.abs(q)-V.L+.45)/.45)**2*.16;let ar=0;for(const e of V.ess){const d=Math.abs(q-e),R1=V.R+.075;if(d<R1)ar=V.R+Math.sqrt(R1*R1-d*d);}
    const w=V.w*bo,j=()=>cab&&q>V.L-1?r.e(-.09,.09)*cab:0,y0=Math.max(V.bas,ar);const wt=w*(k==='berline'?.70:.90),ww=w+(wt-w)*Math.min(1,f);
    return[[q,y0,w*.93],[q,Math.max(V.bas+.16,ar+.015),w*.995],[q,Math.max((V.bas+ce)/2+.06,ar+.03),w],[q,Math.max(ce,ar+.05),w*.955],[q,ce+(to-ce)*.86,ww*.985+(w*.90-ww*.985)*(1-Math.min(1,f*1.0))],[q,to,ww*.90],[q,to+.02+.02*Math.min(1,f),ww*.45],[q,to+.03+.03*Math.min(1,f),0]].map(p=>[p[0]+j(),p[1]+j(),p[2]+j()]);});
  const pts=[],uv=[],tc=[],tv=[];for(const s of[1,-1])gr.forEach(l=>l.forEach(p=>{pts.push(T_([p[0],p[1],p[2]*s]));uv.push([p[0]/2.5+6+(o.s||0)*.37%1,(p[1]+Math.abs(V.w-p[2]))/2.5+x*.13%1]);}));
  const vitres=[];const nn=xs.length;for(let s=0;s<2;s++)for(let i=0;i<nn-1;i++)for(let j=0;j<NJ-1;j++){const A=s*nn*NJ+i*NJ+j,B=A+NJ,C=B+1,D=A+1,xm=(xs[i]+xs[i+1])/2;if(j===0&&V.ess.some(e=>Math.abs(xm-e)<V.R+.02))continue;
      const f=li(V.toit,xm)-li(V.ceint,xm);let glace=false;if(xm>t0&&xm<t1&&f>.12){if(j===3)glace=k==='berline'?f>.2&&Math.abs(xm+.42)>.07:k==='bus'?Math.abs((xm+6.5)%1.3)>.14:xm>.35;if(j>=5||j===4)glace=glace||(k==='berline'?(xm>.16||xm<-1.15):k==='utilitaire'?xm>1.2:Math.abs(xm)>5.3);if(j===4&&k==='berline'&&!(xm>.16||xm<-1.15))glace=false;}
      const q=s?[A,B,C,A,C,D]:[A,C,B,A,D,C];(glace?tv:tc).push(...q);}
  W.maille(pts,tc,uv,{l:M.METAL,c:col});
  // vitres : poussiéreuses ou absentes
  {const m=new Map(),pp=[],uu=[],tt=[];const casse=brule||r()<.4;for(let i=0;i<tv.length;i+=6){if(casse?r()<.75:r()<.1)continue;for(let q=0;q<6;q++){const g=tv[i+q];if(!m.has(g)){m.set(g,pp.length);pp.push(pts[g]);const w=uv[g];uu.push([.52+((w[0]*.35)%1)*.2,.56+((w[1]*.4)%1)*.35]);}tt.push(m.get(g));}}if(tt.length)W.maille(pp,tt,uu,{l:M.FENETRE,c:[1.1,1.1,1.1]});}
  // extrémités, planchers, sièges, passages de roue
  for(const e of[0,nn-1]){const l=gr[e],q=[...l.map(p=>T_(p)),...l.slice(0,-1).reverse().map(p=>T_([p[0],p[1],-p[2]]))],tr=[];for(let i=1;i<q.length-1;i++)tr.push(0,...(e?[i,i+1]:[i+1,i]));W.maille(q,tr.flatMap((v,i)=>i%3===1?[tr[i+1]]:i%3===2?[tr[i-1]]:[v]),q.map((_,i)=>[i*.07,.3]),{l:M.METAL,c:mul(col,.8)});}
  const nr=(c0,h0)=>W.boite(T_(c0),h0,Rm,{l:M.METAL,c:[.05,.045,.04],vl:1});nr([0,V.bas+.1,0],[V.L-.35,.08,V.w-.12]);if(k!=='bus'){nr([.0,.72,0],[.12,.3,V.w-.22]);nr([-.95,.72,0],[.12,.3,V.w-.22]);nr([.62,.8,0],[.16,.12,V.w-.16]);}else for(let q=-4;q<4;q+=1.1)for(const s of[-1,1])nr([q,1.1,s*.75],[.08,.45,.4]);
  for(const e of V.ess)for(const s of[-1,1]){nr([e,V.R+.12,s*(V.w-.32)],[V.R+.05,.03,.24]);if(o.sansroue&&r()<.5)continue;const pl=r()<.5?.06:0,cx=[e,V.R-pl,s*(V.w-.24)],cy=[e,V.R-pl,s*(V.w-.02)];W.cylindre(T_(cx),T_(cy),V.R,V.R,14,{l:M.BETON,c:[.11,.105,.10],haut:1,ch:[.10,.095,.09],lh:M.BETON});W.cylindre(T_([e,V.R-pl,s*(V.w-.03)]),T_([e,V.R-pl,s*(V.w-.005)]),V.R*.62,V.R*.55,12,{l:M.METAL,c:[.4,.38,.36],haut:1});}
  if(k!=='bus')for(const s of[-1,1])for(const [e,u]of[[1,0],[-1,1]]){const xx=e*(V.L+.012),y=k==='berline'?.62:.78,z0=s*V.w*.62,hw=.17,hh=.075;const q=[[xx,y-hh,z0+e*hw],[xx,y-hh,z0-e*hw],[xx,y+hh,z0-e*hw],[xx,y+hh,z0+e*hw]].map(T_);W.quad(...q,{l:M.ATLAS,uv:AT(u*.125,.875,.125,.0625),vl:1});}
  if(k!=='bus')for(const e of[1,-1]){const xx=e*(V.L+.02),q=[[xx,.40,e*.26],[xx,.40,-e*.26],[xx,.52,-e*.26],[xx,.52,e*.26]].map(T_);W.quad(...q,{l:M.ATLAS,uv:AT(.25,.875,.125,.03125),vl:1});}
  if(!o.libre)W.collision(x,z,V.L,V.w,a,k==='berline'?1.4:2.4);
  if(o.feu)W.feux.push([x+(o.fx||0),o.fy||1.0,z+(o.fz||0),o.feu]);}
// ───────────── mobilier ─────────────
function lampadaire(x,z,a,pen=0){const R0=rot(a,pen,0),P=(p)=>add([x,0,z],add(add(mul(R0[0],p[0]),mul(R0[1],p[1])),mul(R0[2],p[2]))),o={l:M.METAL,c:[.10,.13,.12]};W.cylindre(P([0,0,0]),P([0,.9,0]),.13,.10,8,o);W.cylindre(P([0,.9,0]),P([0,4.6,0]),.065,.045,6,o);W.cylindre(P([0,4.5,0]),P([0,4.9,1.0]),.035,.03,5,o);W.cylindre(P([0,4.9,1.0]),P([0,4.35,1.05]),.05,.17,6,o);W.cylindre(P([0,4.35,1.05]),P([0,4.2,1.05]),.15,.06,6,{l:M.FENETRE,c:[2,2,1.8],bas:0});if(!pen)W.collision(x,z,.14,.14,0,5);}
function bidon(x,z,feu){W.cylindre([x,0,z],[x,.88,z],.29,.29,12,{l:M.METAL,c:h2(x*10|0,z*10|0)<.5?[.3,.12,.08]:[.12,.2,.24],haut:1,ch:[.05,.04,.04]});W.collision(x,z,.3,.3,0,.9);if(feu)W.feux.push([x,1.0,z,feu]);}
function sac(x,y,z,a,r){const pts=[],uv=[],tr=[],n=8,m=5,R0=rot(a);for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const v=i/m*Math.PI,u=j/n*Math.PI*2,sx=Math.cos(v),q=Math.sin(v)**.55;pts.push(add([x,y,z],add(add(mul(R0[0],sx*.33),mul(R0[1],Math.sin(u)*q*.10)),mul(R0[2],Math.cos(u)*q*.18))));uv.push([i/m*.5+r,j/n*.6]);}
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){const A=i*(n+1)+j,B=A+n+1;tr.push(A,B,B+1,A,B+1,A+1);}const f=cross(sub(pts[tr[31]],pts[tr[30]]),sub(pts[tr[32]],pts[tr[30]])),g=sub(pts[tr[30]],[x,y,z]);if(dot(f,g)<0)for(let k=0;k<tr.length;k+=3)[tr[k+1],tr[k+2]]=[tr[k+2],tr[k+1]];W.maille(pts,tr,uv,{l:M.TISSU,c:[.85,.72,.50].map(v=>v*(.8+.35*r))});}
function sacs(x0,z0,x1,z1,nh){const L=Math.hypot(x1-x0,z1-z0),a=Math.atan2(-(z1-z0),x1-x0),k=Math.floor(L/.6),r=alea(x0*7+z0*3|0);for(let h_=0;h_<nh;h_++)for(let i=0;i<k-(h_%2);i++){const t=(i+.5+(h_%2)*.5)/k;sac(x0+(x1-x0)*t,.10+h_*.175,z0+(z1-z0)*t,a+r.e(-.12,.12),r());}W.collision((x0+x1)/2,(z0+z1)/2,L/2,.22,a,nh*.175);}
function glissiere(x,z,a){const R0=rot(a),pr=[[.30,0],[.30,.08],[.13,.30],[.09,.82],[-.09,.82],[-.13,.30],[-.30,.08],[-.30,0]],P=(s,q)=>add([x,0,z],add(add(mul(R0[0],s),mul(R0[1],q[1])),mul(R0[2],q[0])));for(let i=0;i<7;i++)W.quad(P(-1.4,pr[i]),P(1.4,pr[i]),P(1.4,pr[i+1]),P(-1.4,pr[i+1]),{l:M.BETON,c:[1.2,1.15,1.05],vl:1,m:[x,i*.2]});for(const s of[-1,1]){const q=pr.map(v=>P(s*1.4,v));W.maille(q,[0,1,2,0,2,5,0,5,7,5,6,7,2,3,4,2,4,5].flatMap((v,i,t)=>s>0?[v]:i%3===0?[v]:i%3===1?[t[i+1]]:[t[i-1]]),q.map((_,i)=>[i*.1,0]),{l:M.BETON,c:[1.2,1.15,1.05]});}W.collision(x,z,1.4,.3,a,.82);}
function arbre(x,z,s,ht=5.5){const r=alea(s),o={l:M.BOIS,c:[.42,.38,.35]};const br=(p,d,l,ra,n)=>{const q=add(p,mul(d,l));W.cylindre(p,q,ra,ra*.68,n>3?7:n>1?5:3,o);if(n<=0)return;const k=n>3?3:r()<.6?3:2;for(let i=0;i<k;i++){const u=nor(cross(d,[r.e(-1,1),r.e(-.2,.2),r.e(-1,1)])),g=r.e(.35,.8);br(add(p,mul(d,l*r.e(.78,1))),nor(add(add(mul(d,Math.cos(g)),mul(u,Math.sin(g))),[0,.12,0])),l*r.e(.58,.78),ra*.6,n-1);}};br([x,-.1,z],nor([r.e(-.08,.08),1,r.e(-.08,.08)]),ht*.38,.17,4);W.collision(x,z,.2,.2,0,4);}
function caisse(x,y,z,s,a,l=M.BOIS,cc=[.9,.85,.75]){W.boite([x,y+s,z],[s,s,s],rot(a),{l,c:cc,vl:1,sauf:'y-'});if(y<.3)W.collision(x,z,s,s,a,2*s);}
function cable(a,b_,fl){const n=9;let p=a;for(let i=1;i<=n;i++){const t=i/n,q=add(add(a,mul(sub(b_,a),t)),[0,-fl*4*t*(1-t),0]);W.cylindre(p,q,.022,.022,3,{l:M.METAL,c:[.05,.05,.05]});p=q;}}
function poubelle(x,z,a,cc=[.10,.22,.13],couche=0){const R0=rot(a,couche?Math.PI/2*.97:0,0),b0=[x,couche?.45:.62,z];W.boite(b0,[.62,.5,.4],R0,{l:M.METAL,c:cc,vl:1});W.boite(add(b0,mul(R0[1],.54)),[.65,.05,.44],R0,{l:M.METAL,c:mul(cc,.8),vl:1});W.collision(x,z,.65,.5,a,1.2);}
function panneau(x,z,a,u,v,w_,h_,hw,hh,y){const R0=rot(a),P=(p,q)=>add([x,0,z],add(mul(R0[0],p),add([0,q,0],mul(R0[2],.03))));W.quad(P(-hw,y-hh),P(hw,y-hh),P(hw,y+hh),P(-hw,y+hh),{l:M.ATLAS,uv:AT(u,v,w_,h_),vl:1});W.boite([x,y,z],[hw,hh,.02],R0,{l:M.METAL,c:[.3,.3,.3],vl:1,sauf:'z+'});for(const s of hw>.7?[-.7,.7]:[0])W.cylindre(add([x,0,z],mul(R0[0],s*hw)),add([x,y+hh,z],mul(R0[0],s*hw)),.035,.035,5,{l:M.METAL,c:[.4,.4,.4]});}
const calque=(x,z,y,sx,sz,a,u,v,w_,h_)=>{const R0=rot(a),P=(i,j)=>add([x,y+.012,z],add(mul(R0[0],i*sx),mul(R0[2],j*sz)));W.quad(P(-1,1),P(1,1),P(1,-1),P(-1,-1),{l:M.ATLAS,calque:1,uv:AT(u,v,w_,h_),d:4});};
const S=(u,v)=>[u,v,.25,.25];
// ── rue des Lilas
auto(1.9,-2,1.75,{k:'utilitaire',c:[.62,.6,.55],brule:false,s:3});auto(-2.3,-12,1.48,{s:4,brule:true,feu:0});auto(2.5,-20,1.62,{s:5,c:[.32,.07,.06],brule:false});auto(-1.2,-27.5,.75,{s:6,brule:true,feu:1.2,fx:1.2,fz:-.8,crash:1});auto(3.0,-39,1.5,{s:7,brule:false,c:[.09,.13,.22]});auto(-2.6,-55,1.7,{s:8,brule:false,c:[.42,.44,.46]});auto(2.0,-63,2.3,{s:9,brule:true,crash:1});auto(4.6,-72,1.65,{s:10,y:.05,ro:.07,brule:false,c:[.55,.54,.5]});
tas(4.6,-46,4.5,5,1.5,41,{masque:x=>x<6.6&&x>.4});tas(-5.6,-58,3,4,1.0,43,{masque:x=>x>-6.6});W.collision(5.9,-46,1.1,2.8,0,1.5);
for(const [x,z,a,q]of[[-4.2,3,Math.PI/2,0],[4.2,-9,-Math.PI/2,0],[-4.2,-22,Math.PI/2,0],[4.2,-31,-Math.PI/2,.35],[4.2,-54,-Math.PI/2,0],[-4.2,-68,Math.PI/2,0],[4.2,-80,-Math.PI/2,0]])lampadaire(x,z,a,q);
cable([-6.4,11,-6],[6.4,12,-10],1.4);cable([-6.4,9.5,-52],[6.4,11.5,-50],1.9);cable([-6.4,13,-70],[6.4,12,-75],1.2);bidon(-3.9,-38,1.1);bidon(-4.6,-37.2);bidon(5.0,-26);poubelle(5.6,-14,1.5);poubelle(-5.4,-5,1.6,[.12,.14,.16]);poubelle(1.2,-34,.4,[.10,.22,.13],1);caisse(-5.3,T,-48,.38,.3);caisse(-5.2,T+.76,-48.1,.3,.8);caisse(-4.7,T,-47.2,.32,1.1);
panneau(5.2,-3.5,Math.PI,.5,.375,.5,.25,1.0,.5,2.0);
// ── boulevard
auto(27,-97.5,.32,{k:'bus',s:21,c:[.16,.32,.27],brule:false});auto(12,-91,.1,{s:22,brule:true,feu:1.5,fx:-.6});auto(17,-99.5,3.0,{s:23,c:[.62,.6,.55],brule:false});auto(39.5,-91.5,.5,{s:24,brule:false,c:[.32,.07,.06]});auto(45,-99,2.75,{s:25,brule:true,crash:1});auto(56,-93,3.3,{k:'utilitaire',s:26,c:[.62,.6,.55],brule:false});auto(66,-98.8,.05,{s:27,brule:false,c:[.10,.16,.13]});auto(74,-90.6,3.05,{s:28,brule:true});auto(86,-96,1.2,{s:29,brule:false,c:[.42,.44,.46]});auto(-9,-94,.5,{s:30,brule:true,feu:0});
tas(-13,-95,8,10,3.6,47,{masque:x=>x>-14.5});W.collision(-13,-95,5,10,0,4);tas(52,-103.4,7,3.6,1.7,48,{masque:(x,z)=>z>-105.2});W.collision(52,-104.2,4,1,0,2);
for(let i=0;i<7;i++){const x=5+i*13.2;if(i!==2)arbre(x,-86.6,60+i,5+h2(i,3)*2);if(i!==3)arbre(x+5,-103.4,80+i,5.4);}for(let i=0;i<5;i++)lampadaire(9+i*19,-87.6,Math.PI,i===3?-.3:0);
bidon(33,-89.5,1);bidon(61.5,-101,1.1);glissiere(70,-93.5,1.3);glissiere(71.3,-96.4,1.75);glissiere(69.8,-99.5,1.45);sacs(62,-88.8,65.6,-88.8,4);poubelle(48,-87,0);poubelle(20,-103.5,.1,[.12,.14,.16]);cable([30,12,-85.2],[34,13,-104.8],2.2);cable([80,11,-85.2],[78,12,-104.8],2);panneau(8.6,-87.4,-Math.PI/2,.5,.375,.5,.25,1.1,.55,2.2);
// colonne à affiches
W.cylindre([88,T,-103.4],[88,T+3.1,-103.4],.62,.62,16,{l:M.METAL,c:[.12,.17,.14]});for(let i=0;i<4;i++){const a=i*Math.PI/2+.3,q=(u,y)=>{const g=a+u*1.1;return[88+Math.cos(g)*.64,y,-103.4+Math.sin(g)*.64];};for(let k=0;k<3;k++){const u0=-.5+k/3,u1=u0+1/3;W.quad(q(u1,.8),q(u0,.8),q(u0,2.6),q(u1,2.6),{l:M.ATLAS,uv:(()=>{const e=AT(i*.125,.625,.125,.25),x0=e[0][0],w0=.125;return[[x0+w0*(1-(u1+.5)),e[0][1]],[x0+w0*(1-(u0+.5)),e[0][1]],[x0+w0*(1-(u0+.5)),e[2][1]],[x0+w0*(1-(u1+.5)),e[2][1]]];})(),vl:1});}}W.cylindre([88,T+3.1,-103.4],[88,T+3.7,-103.4],.78,.1,16,{l:M.METAL,c:[.12,.17,.14]});W.collision(88,-103.4,.6,.6,0,3);
// ── place : fontaine, statue brisée, barricades
W.cylindre([120,0,-95],[120,.55,-95],4.2,4.2,28,{l:M.PIERRE});W.cylindre([120,.55,-95],[120,.55001,-95],4.2,3.75,28,{l:M.PIERRE});W.cylindre([120,.2,-95],[120,.2001,-95],3.8,.1,28,{l:M.TERRE,c:[.35,.35,.3]});W.cylindre([120,.55,-95],[120,.2,-95],3.76,3.76,28,{l:M.PIERRE,c:[.7,.7,.7]});W.cylindre([120,.1,-95],[120,1.7,-95],1.1,.8,10,{l:M.PIERRE});W.cylindre([120,1.7,-95],[120,1.95,-95],1.7,1.8,18,{l:M.PIERRE,haut:1});W.cylindre([120,1.9,-95],[120,3.6,-95],.42,.36,10,{l:M.PIERRE,haut:1});W.cylindre([120.3,3.55,-95],[120.7,4.2,-94.9],.26,.16,7,{l:M.PIERRE,haut:1});
W.collision(120,-95,3.9,3.9,0,.6);W.collision(120,-95,2.9,2.9,Math.PI/4,.6);W.collision(120,-95,1.4,1.4,0,3);for(let i=0;i<30;i++){const a=R()*6.3,d=R.e(1,7);eclat(120+Math.cos(a)*d,.2,-95+Math.sin(a)*d,R.e(.08,.3),R,M.PIERRE);}
auto(108,-104,2.2,{s:41,brule:true,feu:1.6,fz:.6});auto(132,-84,.6,{k:'utilitaire',s:42,c:[.2,.22,.17],brule:false});auto(112,-79,2.9,{s:43,brule:false,c:[.55,.54,.5]});auto(135,-108,1.9,{s:44,brule:true});auto(141,-93,1.5,{s:45,c:[.09,.13,.22],brule:false});
sacs(113,-111,117,-112.6,5);sacs(128.6,-111.5,132.5,-110.6,5);sacs(104,-88,104,-92,4);glissiere(134,-97,.3);glissiere(110,-87.5,2.6);bidon(118.6,-114,1.2);bidon(131.2,-115.5,1);bidon(99,-76);caisse(138,0,-77,.5,.3);caisse(139.2,0,-77.5,.5,.9);caisse(138.6,1,-77.2,.42,.5);
for(const [x,z]of[[100,-83],[100,-109],[140,-83],[139,-114]])arbre(x,z,x+z&255,6);for(const [x,z,a]of[[104,-74,0],[136,-74,0],[104,-116,Math.PI],[118,-116.5,Math.PI]])lampadaire(x,z,a);tas(143,-95,5,7,2.2,51,{masque:x=>x<145.2});W.collision(144,-95,2.4,4.5,0,2);panneau(120.6,-117.6,.15,.5,.375,.5,.25,1.1,.55,2.2);
// ── ruelle
poubelle(123.6,-127,1.57);poubelle(123.6,-128.7,1.5,[.12,.14,.16]);poubelle(126.3,-139,1.6);poubelle(124.4,-146,.6,[.10,.22,.13],1);caisse(126.5,0,-131,.42,.2);caisse(126.5,.84,-131.1,.36,.6);caisse(123.5,0,-151,.45,.1);bidon(126.6,-154,.9);for(let i=0;i<4;i++)cable([122.9,6+i*1.4,-126-i*9],[127.1,6.4+i,-128-i*9],.5);
for(let i=0;i<3;i++){const z=-124-i*12.5,y=5.2+i*.5,r=alea(i+5);for(let k=0;k<4;k++){const x=123.4+k*.95,w_=.34,hh=r.e(.7,1.2),q=(a,b_)=>[x+a*w_,y-b_*hh,z+Math.sin(a*3+k)*.05+b_*.05];const pts=[],uv=[];for(let u=-1;u<=1;u++)for(let v=0;v<=2;v++){pts.push(q(u,v/2));uv.push([u*.3+1,v*.4]);}const tr=[];for(let u=0;u<2;u++)for(let v=0;v<2;v++){const A=u*3+v;tr.push(A,A+1,A+4,A,A+4,A+3);}const cc=r.c([[.8,.78,.7],[.45,.2,.18],[.25,.33,.42]]);W.maille(pts,tr,uv,{l:M.TISSU,c:cc});W.maille(pts,tr.map((v,i,t)=>i%3===0?v:i%3===1?t[i+1]:t[i-1]),uv,{l:M.TISSU,c:cc});}W.cylindre([122.8,y,z],[127.2,y,z],.012,.012,3,{l:M.METAL,c:[.1,.1,.1]});}
for(let i=0;i<22;i++)eclat(R()<.5?R.e(122.9,123.7):R.e(126.3,127.1),.05,-R.e(121,164),R.e(.05,.16),R,R.c([M.BRIQUE,M.BETON]));
// ── cour effondrée : on franchit le tas de gravats
tas(127,-175,13,6.5,1.9,61,{dens:1.6,masque:(x,z)=>x>105&&x<150&&z<-165.2&&z>-196});tas(144,-172,7,8,3.4,63,{masque:(x,z)=>x<150&&z<-165&&z>-196});W.collision(146,-171,5,6,0,3);tas(109,-170,6,6,2.6,65,{masque:(x,z)=>x>105.1&&z<-165.1});W.collision(108,-168.5,3,3.5,0,3);
auto(136,-185,.9,{s:51,brule:true,feu:1.3,fx:-1});auto(143,-190,1.4,{s:52,brule:false,c:[.55,.54,.5]});bidon(118,-183,1.1);arbre(133,-191.5,99,6);
// ── avenue finale
auto(100,-190,.15,{s:61,brule:true});auto(93,-184,2.8,{k:'utilitaire',s:62,c:[.62,.6,.55],brule:false});auto(84,-191.5,.4,{s:63,brule:false,c:[.32,.07,.06]});auto(76,-185.5,1.0,{s:64,brule:true,feu:1.4,fx:.7});auto(66,-190,2.9,{s:65,c:[.42,.44,.46],brule:false});auto(58.5,-184.4,.1,{s:66,brule:false,c:[.09,.13,.22]});
glissiere(88,-187.5,1.5);glissiere(70,-187,1.7);glissiere(54,-191.5,1.55);glissiere(54.3,-184,1.6);glissiere(48.5,-188.6,1.5);sacs(50.5,-192.6,50.5,-189.6,4);bidon(80.5,-193,1.2);bidon(62,-181.8,1);bidon(47.5,-193,1.1);tas(97,-196,6,3.4,1.8,71,{masque:(x,z)=>z>-197.1});W.collision(97,-196.4,3.4,.8,0,2);
for(let i=0;i<6;i++){lampadaire(42+i*11.5,-181.2,Math.PI,i===2?.28:0);if(i%2)arbre(47+i*11.5,-195.6,120+i,5.5);}cable([64,12,-179.2],[60,12.5,-196.8],2);panneau(99,-181.3,Math.PI/2,.5,.375,.5,.25,1.2,.6,2.3);panneau(57,-181,Math.PI/2,.5,.375,.5,.25,1.2,.6,2.3);
// ── REFUGE : mur, portail, miradors, projecteurs, tentes
const RX=38,cont=(x,y,z,a,cc)=>{const R0=rot(a);W.boite([x,y+1.3,z],[3.05,1.3,1.22],R0,{l:M.RIDEAU,c:cc,d:4,sauf:'y-'});if(y<1)W.collision(x,z,3.05,1.22,a,2.6);};
cont(RX,0,-181.6-.3,Math.PI/2,[.30,.42,.30]);cont(RX,2.6,-181.9,Math.PI/2,[.42,.28,.2]);cont(RX,0,-194.3,Math.PI/2,[.28,.34,.42]);cont(RX,2.6,-194.3,Math.PI/2,[.30,.42,.30]);
for(const z of[-185.25,-190.95]){W.boite([RX,2.9,z],[.28,2.9,.28],null,{l:M.METAL,c:[.25,.27,.24],d:4,sauf:'y-'});W.collision(RX,z,.35,.35,0,6);}W.boite([RX,5.6,-188.1],[.22,.22,2.9],null,{l:M.METAL,c:[.25,.27,.24],d:4});W.quad([RX+.3,4.25,-186.1],[RX+.3,4.25,-190.1],[RX+.3,5.35,-190.1],[RX+.3,5.35,-186.1],{l:M.ATLAS,uv:AT(.5,.625,.5,.140625),d:6});
W.quad([RX+1.3,5.2,-180.6],[RX+1.3,5.2,-184.8],[RX+1.3,6.0,-184.8],[RX+1.3,6.0,-180.6],{l:M.ATLAS,calque:1,uv:[[0,.25],[.5,.25],[.5,.375],[0,.375]],vl:1});W.quad([RX+1.3,5.2,-191.4],[RX+1.3,5.2,-196.6],[RX+1.3,6.0,-196.6],[RX+1.3,6.0,-191.4],{l:M.ATLAS,calque:1,uv:[[0,.25],[.5,.25],[.5,.375],[0,.375]],vl:1});
sacs(RX+3.2,-184.6,RX+3.2,-181,5);sacs(RX+3.2,-195.4,RX+3.2,-191.8,5);
const mira=(x,z)=>{for(const [a,b_]of[[-1,-1],[1,-1],[1,1],[-1,1]])W.cylindre([x+a*1.1,0,z+b_*1.1],[x+a*.9,6.2,z+b_*.9],.09,.08,6,{l:M.BOIS,c:[.8,.75,.65]});for(let k=0;k<3;k++)for(const s of[-1,1])W.cylindre([x-1.05,k*2+.2,z+s*1.05],[x+1.05,k*2+2,z+s*1.0],.05,.05,4,{l:M.BOIS,c:[.8,.75,.65]});W.boite([x,6.25,z],[1.4,.08,1.4],null,{l:M.BOIS,vl:1});for(const [a,b_,q,w_]of[[0,1.36,1.4,.04],[0,-1.36,1.4,.04],[1.36,0,.04,1.4],[-1.36,0,.04,1.4]])W.boite([x+a,6.85,z+b_],[q,.5,w_],null,{l:M.BOIS,c:[.9,.85,.75],vl:1});for(const [a,b_]of[[-1,-1],[1,-1],[1,1],[-1,1]])W.cylindre([x+a*1.25,6.3,z+b_*1.25],[x+a*1.25,8.5,z+b_*1.25],.05,.05,4,{l:M.BOIS});W.boite([x,8.6,z],[1.7,.05,1.7],rot(0,.08,0),{l:M.RIDEAU,c:[.7,.7,.7],vl:1});};mira(RX-3,-182);mira(RX-3,-194.2);
W.projos=[];const projo=(x,z,h_,vx,vz)=>{W.cylindre([x,0,z],[x,h_,z],.08,.06,6,{l:M.METAL,c:[.4,.4,.4]});W.boite([x,h_,z],[.45,.25,.12],rot(Math.atan2(vx,vz)),{l:M.ATLAS,uv:AT(.375,.875,.125,.0625),vl:1});W.projos.push([x,h_,z,vx,vz]);};projo(RX+.4,-184.7,7.2,1,-.2);projo(RX+.4,-191.6,7.2,1,.2);projo(20,-181,6.5,.6,-1);projo(20,-195,6.5,.6,1);
const tente=(x,z,a)=>{const R0=rot(a),P=(u,v,w_)=>add([x,0,z],add(add(mul(R0[0],u),[0,v,0]),mul(R0[2],w_))),cc=[.42,.45,.30],Lx=3,d=1.9;for(const s of[-1,1]){const q=(a_,b_)=>P(a_*Lx,b_[1],b_[0]*s);for(const [p0,p1]of[[[d,0],[d,1.4]],[[d+.1,1.36],[0,2.5]]]){const Q=[q(-s,p0),q(s,p0),q(s,p1),q(-s,p1)];W.quad(...Q,{l:M.TISSU,c:cc,d:4});}}for(const s of[-1,1]){const q=[P(s*Lx,0,-d*s*-1),P(s*Lx,0,-d*s),P(s*Lx,1.4,-d*s),P(s*Lx,2.5,0),P(s*Lx,1.4,d*s)];W.maille(q,[0,1,2,0,2,3,0,3,4],[[0,0],[2,0],[2,1],[1,2],[0,1]],{l:M.TISSU,c:mul(cc,.85)});}W.collision(x,z,Lx,d,a,2.4);};tente(27,-182.2,.0);tente(19,-184.2,.1);tente(26,-194,.0);auto(17,-191,.1,{k:'utilitaire',s:71,c:[.2,.22,.15],brule:false});caisse(31,0,-191.6,.5,.2);caisse(31.2,0,-192.8,.5,.5);caisse(31,1,-192,.45,.1);
// portail coulissant : deux vantaux mobiles, hors du calcul des ombres
W.portail=[[],[]];for(const [k,z0,z1]of[[0,-190.75,-188.1],[1,-188.1,-185.45]]){W.mob=W.portail[k];const zc=(z0+z1)/2,hz=(z1-z0)/2;W.boite([RX,1.95,zc],[.05,1.95,hz],null,{l:M.RIDEAU,c:[.55,.62,.55],vl:1});for(const y of[.15,1.95,3.75])W.boite([RX,y,zc],[.09,.07,hz],null,{l:M.METAL,c:[.35,.38,.33],vl:1});for(const s of[-1,1])W.boite([RX,1.95,zc+s*(hz-.07)],[.09,1.95,.07],null,{l:M.METAL,c:[.35,.38,.33],vl:1});W.quad([RX+.10,1.5,k?z1-.35:zc+.95],[RX+.10,1.5,k?z0+.25:zc-.95],[RX+.10,2.4,k?z0+.25:zc-.95],[RX+.10,2.4,k?z1-.35:zc+.95],{l:M.ATLAS,uv:AT(.25+.125*k,.625,.125,.25),vl:1});}W.mob=null;
// calques au sol : sang, papiers, passages piétons, plaques, fissures
const r2=alea(77);for(const [x,z,a,n]of[[0,-83.6,0,1],[0,-106,0,0],[91.6,-95,Math.PI/2,1],[45,-188,Math.PI/2,1]])if(n)for(let i=-3;i<=3;i++){const o_=i*1.02,xx=x+Math.cos(a)*o_,zz=z-Math.sin(a)*o_;calque(xx,zz,0,.27,1.6,a,.5,.0,.125,.25);}
for(let i=0;i<9;i++)calque(0,-6-i*9,0,.075,1.5,0,.5,0,.125,.25);for(let i=0;i<11;i++)calque(-8+i*9,-95,0,1.5,.075,0,.5,0,.125,.25);for(let i=0;i<11;i++)calque(45+i*9,-188,0,1.5,.075,0,.5,0,.125,.25);
const pos=()=>r2.c([()=>[r2.e(-3.4,3.4),r2.e(-84,2),0],()=>[r2.e(-5,94),r2.e(-101,-89),0],()=>[r2.e(97,143),r2.e(-118,-72),0],()=>[r2.e(123.2,126.8),r2.e(-164,-121),0],()=>[r2.e(42,104),r2.e(-193,-183),0]])();
for(let i=0;i<46;i++){const q=pos(),s=r2.e(.5,1.5);calque(q[0],q[1],q[2],s,s,r2()*6.3,...[[0,.0],[.25,.0],[0,.25],[.25,.25]][r2.i(0,3)],.25,.25);}for(let i=0;i<110;i++){const q=pos(),s=r2.e(.12,.2);calque(q[0],q[1],q[2],s,s*1.35,r2()*6.3,.625+r2.i(0,2)*.125,0,.125,.125);}for(let i=0;i<9;i++){const q=pos();calque(q[0],q[1],q[2],.42,.42,r2()*6,.625,.125,.125,.125);}for(let i=0;i<16;i++){const q=pos(),s=r2.e(1.2,2.6);calque(q[0],q[1],q[2],s,s,r2()*6,.75,.25,.25,.25);}
// graffitis
const graf=(A,t,hw,hh,v)=>{const u=[0,1,0];W.quad(add(A,add(mul(t,-hw),mul(u,-hh))),add(A,add(mul(t,hw),mul(u,-hh))),add(A,add(mul(t,hw),mul(u,hh))),add(A,add(mul(t,-hw),mul(u,hh))),{l:M.ATLAS,calque:1,uv:AT(.5,.5+v*.0625,.5,.0625),d:4});};
graf([122.77,1.9,-136],[0,0,-1],2.2,.42,0);graf([127.23,2.0,-150],[0,0,1],2.2,.42,1);graf([104.97,1.9,-172],[0,0,-1],2.2,.42,2);graf([0,2.2,7.97],[-1,0,0],2.4,.45,3);
// limites du jeu : murs derrière les façades
for(const [cx,cz,hx,hz]of[[-11.5,-13.5,5,21.7],[-11.5,-62.5,5,22.5],[11.5,-38.5,5,46.5],[0,13,7,5],[50.7,-80,44.2,5],[-10,-80,3.5,5],[-19,-95,5,12],[40.5,-110,54.5,5],[90,-112,5,8],[90,-77.5,5,8],[120,-65,25,5],[150,-95,5,25],[108.9,-125,13.85,5],[136.2,-125,8.85,5],[117.75,-142,5,23],[132.25,-142,5,23],[113.9,-160,8.85,5],[138.6,-160,11.35,5],[155,-181,5,17],[100,-172,5,7],[80,-202,70,5],[57.5,-174,47.5,5],[5,-188,5,10]])W.collision(cx,cz,hx,hz,0,30);
return W;};
if(require.main===module){const t=Date.now(),W=module.exports();let tx=0;for(const c of W.cartes)tx+=c.nu*c.nv;console.log('sommets',W.L.length,'triangles',W.I.length/3,'calques',W.IC.length/3,'cartes',W.cartes.length,'texels',tx,'au sommet',W.LM.filter((v,i)=>i%3===0&&v<0).length,'boites',W.boites.length,'feux',W.feux.length,Date.now()-t,'ms');}
