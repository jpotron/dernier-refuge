// Pièces communes aux cartes : façades, gravats, sols, épaves, mobilier. briques(W) renvoie les fonctions qui bâtissent dans le Monde W.
const G=require('./geo.js');const {M,alea,add,sub,mul,nor,cross,dot,bruit,fbm,h2,rot}=G;
module.exports=function(W){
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
      W.quad(P(a,y0+.02,-.0),P(b,y0+.02,-.0),P(b,y0+.02,D),P(a,y0+.02,D),{l:j?M.BOIS:M.TROTTOIR,c:[.8,.75,.7],d:3});if(j)W.quad(P(a,y0,0),P(b,y0,0),P(b,y0+.02,0),P(a,y0+.02,0),{l:M.BOIS,c:[.8,.75,.7],vl:1});
      W.quad(P(a,y1-.24,D),P(b,y1-.24,D),P(b,y1-.24,0),P(a,y1-.24,0),{l:M.BETON,c:[.7,.7,.7],d:2.5});
      Q(a,b,y0,y1-.24,D,{l:M.INTERIEUR,c:ci,d:3});
      if(es!=='v'||j===ne)W.quad(P(a,y1-.24,.02),P(b,y1-.24,.02),P(b,y1,.02),P(a,y1,.02),{l:M.BETON,c:[.75,.72,.7],d:3});
      const cloison=q=>h2((o.seed||0)*37+q,j,17)<.7;r();if(eg!=='t'||cloison(i))W.quad(P(a,y0,0),P(a,y0,D),P(a,y1,D),P(a,y1,0),{l:M.INTERIEUR,c:ci,d:3});if(eg==='v'||eg==='x')W.quad(P(a,y0,D),P(a,y0,0),P(a,y1,0),P(a,y1,D),{l:eg==='v'?M.INTERIEUR:M.CREPI,c:eg==='v'?ci:mul(c,.9),d:2});
      r();if(ed!=='t'||cloison(i+1))W.quad(P(b,y0,D),P(b,y0,0),P(b,y1,0),P(b,y1,D),{l:M.INTERIEUR,c:ci,d:3});if(ed==='v'||ed==='x')W.quad(P(b,y0,0),P(b,y0,D),P(b,y1,D),P(b,y1,0),{l:ed==='v'?M.INTERIEUR:M.CREPI,c:ed==='v'?ci:mul(c,.9),d:2});
      if(eg==='o')dents(P(a,y0),[0,1,0],t,ETAGE*.98,n);if(ed==='o')dents(P(b,y0),[0,1,0],mul(t,-1),ETAGE*.98,n);
      if(et(i,j-1)==='o')dents(P(a,y0),t,[0,1,0],bw,n);if(es==='o')dents(P(a,y1),t,[0,-1,0],bw,n);
      for(let k=0;k<3;k++){const u=r.e(a+.4,b-.4),v=r.e(-4,-.6);const s=r.e(.15,.5);W.boite(P(u,y0+s*.4,v),[s,s*.5,s*.7],rot(r()*6,r()*.4,r()*.4),{l:r.c([M.BOIS,M.BRIQUE,M.BETON]),c:[.8,.8,.8],vl:1,sauf:'y-'});}
      if(j&&r()<.7){const u=r.e(a+.3,b-.3);W.cylindre(P(u,y0-.1,-.1),P(u+r.e(-.4,.4),y0-.1-r.e(.5,1.4),r.e(.1,.5)),.014,.012,3,{l:M.METAL,c:[.4,.25,.18]});}
      continue;}
    if(eg==='v'||(eg==='t'&&0))W.quad(P(a,y0,-6),P(a,y0,0),P(a,y1,0),P(a,y1,-6),{l:M.INTERIEUR,d:2.5}),dents(P(a,y0),[0,1,0],mul(t,-1),y1-y0,n);
    if(ed==='v')W.quad(P(b,y0,0),P(b,y0,-6),P(b,y1,-6),P(b,y1,0),{l:M.INTERIEUR,d:2.5}),dents(P(b,y0),[0,1,0],t,y1-y0,n);
    if(es==='v'&&j<ne)dents(P(a,y1),t,[0,1,0],bw,n);
    // mur percé d'une baie : (bx0,by0)-(bx1,by1), enfoncement p
    const id=W.carte(P(a,y0),t,[0,1,0],bw,y1-y0,n,dl(y0)),k=(ua,ub,ya,yb)=>({id,uv:[[ua,ya],[ub,ya],[ub,yb],[ua,yb]].map(q=>[(q[0]-a)/bw,(q[1]-y0)/(y1-y0)])});
    const pan=(ua,ub,ya,yb,op={})=>{if(ub-ua>.01&&yb-ya>.01)Q(ua,ub,ya,yb,0,{l:mur,k:k(ua,ub,ya,yb),...op});};
    const baie=(bx0,bx1,by0,by1,p,vit,op={})=>{pan(a,bx0,y0,y1);pan(bx1,b,y0,y1);pan(bx0,bx1,y0,by0);pan(bx0,bx1,by1,y1);
      const E=(A,B,C,D)=>W.quad(A,B,C,D,{l:mur,c,d:4});
      E(P(bx0,by0,0),P(bx0,by0,-p),P(bx0,by1,-p),P(bx0,by1,0));E(P(bx1,by0,-p),P(bx1,by0,0),P(bx1,by1,0),P(bx1,by1,-p));E(P(bx0,by1,-p),P(bx1,by1,-p),P(bx1,by1,0),P(bx0,by1,0));E(P(bx0,by0,0),P(bx1,by0,0),P(bx1,by0,-p),P(bx0,by0,-p));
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
          for(let q=0;q<N;q++)for(let v=0,nu=0;v<3;v++){if(r()<.13||nu){nu=1;continue;}const A=q*4+v,B=A+4;tr.push(A,A+1,B+1,A,B+1,B);tr.push(A,B+1,A+1,A,B,B+1);}W.maille(pts,tr.filter((_,q)=>Math.floor(q/6)%2===0),uv,{l:M.TISSU,c:cs});W.maille(pts,tr.filter((_,q)=>Math.floor(q/6)%2===1),uv,{l:M.TISSU,c:mul(cs,.6)});}}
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
        if(noble){W.boite(P(m,y0+.05,.36),[bw*.5,.07,.36],[t,[0,1,0],n],{l:en,c:ce,d:3,sauf:'z-'+(eg==='o'?'x-':'')+(ed==='o'?'x+':'')});if(r()<.86)W.quad(P(a,y0+.12,.68),P(b,y0+.12,.68),P(b,y0+1.05,.68),P(a,y0+1.05,.68),{l:M.ATLAS,calque:1,uv:[[0,.0],[1,.0],[1,.125],[0,.125]].map(q=>[q[0]*.5,q[1]]),d:2});}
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
  for(const [u,hv,s]of[[u0,o.hg||0,-1],[u1,o.hd||0,1]])if(H>hv+.3){const cel=et(s<0?0:nb-1,ne);if(cel!=='o'){for(let j=0;j<=ne;j++){const yb=j?RDC+(j-1)*ETAGE:0,yh=RDC+j*ETAGE;if(yh<=hv+.3||et(s<0?0:nb-1,j)!=='o')continue;const y0=Math.max(yb,hv),q=[P(u,y0,s<0?-9:0),P(u,y0,s<0?0:-9),P(u,yh,s<0?0:-9),P(u,yh,s<0?-9:0)];W.quad(...q,{l:st==='c'?M.BETON:M.CREPI,c:mul(c,.9),d:2,m:[0,y0]});}continue;}const y0=Math.max(0,hv),D=-9;const q=s<0?[P(u,y0,D),P(u,y0,0),P(u,H,0),P(u,H,D)]:[P(u,y0,0),P(u,y0,D),P(u,H,D),P(u,H,0)];W.quad(...q,{l:st==='c'?M.BETON:M.CREPI,c:mul(c,.9),d:2,m:[0,y0]});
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
const coin=(k,cote,H)=>(u,w)=>{const x=cote>0?w-u:u;return x<k?H*.35+x/k*H*.7+ (bruit(u*1.3,3,9)-.5)*3:1e9;};
const T=.14,dal=(x0,x1,z0,z1,y,l,op={})=>{const nx=Math.max(1,Math.round((x1-x0)/8)),nz=Math.max(1,Math.round((z1-z0)/8));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=x0+(x1-x0)*i/nx,bb=x0+(x1-x0)*(i+1)/nx,e=z0+(z1-z0)*j/nz,f=z0+(z1-z0)*(j+1)/nz;W.quad([a,y,f],[bb,y,f],[bb,y,e],[a,y,e],{l,m:[a,-f],d:8.5,sol:1,...op});}};
const bord=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),k=Math.max(1,Math.round(L/8)),t=[(x1-x0)/L,0,(z1-z0)/L],n=[-t[2],0,t[0]];for(let i=0;i<k;i++){const a=[x0+t[0]*L*i/k,0,z0+t[2]*L*i/k],bb=[x0+t[0]*L*(i+1)/k,0,z0+t[2]*L*(i+1)/k],u=[0,T,0];W.quad(a,bb,add(bb,u),add(a,u),{l:M.BETON,c:[1.15,1.1,1.05],d:4,m:[i*8,0]});const g=mul(n,-.28);W.quad(add(a,add(u,[0,.004,0])),add(bb,add(u,[0,.004,0])),add(add(bb,u),add(g,[0,.004,0])),add(add(a,u),add(g,[0,.004,0])),{l:M.BETON,c:[1.2,1.15,1.1],d:4,m:[i*8,1]});}};
// ───────────── épaves ─────────────
// carrosserie vue de dehors ; quand les vitres sont cassées, une seconde peau sombre se voit de l'intérieur
function auto(x,z,a,o={}){const i0=W.I.length,r=alea(o.s||graine++),k=o.k||'berline',V={berline:{L:2.1,w:.86,ess:[1.28,-1.28],R:.31,bas:.22,ceint:[[-2.1,.62],[-2.02,.86],[-1.75,.95],[-.9,.94],[.8,.92],[1.5,.84],[1.98,.72],[2.1,.55]],toit:[[-1.78,.95],[-1.15,1.36],[-.6,1.43],[.1,1.41],[.88,.92]]},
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
  const pts=[],uv=[],uvB=[],tc=[],tb=[],tv=[],tk=[],ptsI=[];for(const s of[1,-1])gr.forEach(l=>l.forEach((p,j)=>{pts.push(T_([p[0],p[1],p[2]*s]));ptsI.push(T_([p[0]*(1-.02/V.L),p[1]+(j<2?.012:j>4?-.02:0),(p[2]-(j<7?.018:0))*s]));uvB.push([p[2]*s/2.5+6.3,p[1]/2.5]);uv.push([p[0]/2.5+6+(o.s||0)*.37%1,(p[1]+Math.abs(V.w-p[2]))/2.5+x*.13%1]);}));
  const vitres=[];const nn=xs.length;for(let s=0;s<2;s++)for(let i=0;i<nn-1;i++)for(let j=0;j<NJ-1;j++){const A=s*nn*NJ+i*NJ+j,B=A+NJ,C=B+1,D=A+1,xm=(xs[i]+xs[i+1])/2;if(j===0&&V.ess.some(e=>Math.abs(xm-e)<V.R+.02))continue;
      const f=li(V.toit,xm)-li(V.ceint,xm);let glace=false;if(xm>t0&&xm<t1&&f>.12){if(j===3)glace=k==='berline'?f>.2&&Math.abs(xm+.42)>.07:k==='bus'?Math.abs((xm+6.5)%1.3)>.14:xm>.35;if(j>=5||j===4)glace=glace||(k==='berline'?(xm>.16||xm<-1.15):k==='utilitaire'?xm>1.2:Math.abs(xm)>5.3);if(j===4&&k==='berline'&&!(xm>.16||xm<-1.15))glace=false;}
      const q=s?[A,C,B,A,D,C]:[A,B,C,A,C,D];(glace?tv:j>=4&&Math.abs(gr[i+1][j+1][1]-gr[i][j+1][1])>1.2*(xs[i+1]-xs[i])?tb:tc).push(...q);if(glace)tk.push(s*4e3+i*10+j);}
  W.maille(pts,tc,uv,{l:o.l??M.METAL,c:col});if(tb.length){const m=[...new Set(tb)],n=new Map(m.map((g,i)=>[g,i]));W.maille(m.map(g=>pts[g]),tb.map(g=>n.get(g)),m.map(g=>uvB[g]),{l:o.l??M.METAL,c:col});}
  // vitres : poussiéreuses ou absentes
  {const m=new Map(),pp=[],uu=[],tt=[],G_=new Set(tk);const casse=brule||r()<.4;for(let i=0;i<tv.length;i+=6){if((r()<.75)&&casse)continue;if(casse&&[10,-10,1,-1].every(d=>G_.has(tk[i/6]+d)))continue;for(let q=0;q<6;q++){const g=tv[i+q];if(!m.has(g)){m.set(g,pp.length);pp.push(pts[g]);const w=uv[g];uu.push([.52+((w[0]*.35)%1)*.2,.56+((w[1]*.4)%1)*.35]);}tt.push(m.get(g));}}if(tt.length)W.maille(pp,tt,uu,{l:M.FENETRE,c:[1.1,1.1,1.1]});
    if(casse){const pp=[],uu=[],tt=[],m=new Map(),P=g=>{if(!m.has(g)){m.set(g,pp.length);pp.push(ptsI[g]);uu.push(uv[g]);}return m.get(g);}; // peau intérieure, simplifiée
      for(let s=0;s<2;s++)for(const [j0,j1]of[[1,3],[3,4],[4,5],[5,7]]){const vit=i=>{for(let j=j0;j<j1;j++)if(G_.has(s*4e3+i*10+j))return 1;return 0;};for(let i=0;i<nn-1;){const v=vit(i);let e=i+1;while(e<nn-1&&e-i<4&&vit(e)===v&&!(cab&&xs[e]>V.L-1.3))e++;if(!v){const k=(a,j)=>P(s*nn*NJ+a*NJ+j),A=k(i,j0),B=k(e,j0),C=k(e,j1),D=k(i,j1);tt.push(...(s?[A,B,C,A,C,D]:[A,C,B,A,D,C]));}i=e;}}
      W.maille(pp,tt,uu,{l:o.l??M.METAL,c:mul(col,.45)});}}
  // extrémités, planchers, sièges, passages de roue
  for(const e of[0,nn-1]){const l=gr[e],q=[...l.map(p=>T_(p)),...l.slice(0,-1).reverse().map(p=>T_([p[0],p[1],-p[2]]))],tr=[];for(let i=1;i<q.length-1;i++)tr.push(0,...(e?[i,i+1]:[i+1,i]));W.maille(q,tr.flatMap((v,i)=>i%3===1?[tr[i+1]]:i%3===2?[tr[i-1]]:[v]),[...l.map(p=>[p[2]/2.5+6.3,p[1]/2.5]),...l.slice(0,-1).reverse().map(p=>[-p[2]/2.5+6.3,p[1]/2.5])],{l:o.l??M.METAL,c:mul(col,.8)});}
  const nr=(c0,h0)=>W.boite(T_(c0),h0,Rm,{l:M.METAL,c:[.05,.045,.04],vl:1});nr([0,V.bas+.1,0],[V.L-.35,.08,V.w-.12]);if(k!=='bus'){nr([.0,.72,0],[.12,.3,V.w-.22]);nr([-.95,.72,0],[.12,.3,V.w-.22]);nr([.62,.8,0],[.16,.12,V.w-.16]);}else for(let q=-4;q<4;q+=1.1)for(const s of[-1,1])nr([q,1.1,s*.75],[.08,.45,.4]);
  for(const e of V.ess)for(const s of[-1,1]){nr([e,V.R+.12,s*(V.w-.32)],[V.R+.05,.03,.24]);if(o.sansroue&&r()<.5)continue;const pl=r()<.5?.06:0,cx=[e,V.R-pl,s*(V.w-.24)],cy=[e,V.R-pl,s*(V.w-.02)];W.cylindre(T_(cx),T_(cy),V.R,V.R,14,{l:M.BETON,c:[.11,.105,.10],haut:1,bas:1,ch:[.10,.095,.09],lh:M.BETON});W.cylindre(T_([e,V.R-pl,s*(V.w-.03)]),T_([e,V.R-pl,s*(V.w-.005)]),V.R*.62,V.R*.55,12,{l:M.METAL,c:[.4,.38,.36],haut:1});}
  for(const s of[-1,1])for(const [e,u]of[[1,0],[-1,1]]){const xx=e*(V.L+.012),y=k==='berline'?.62:.78,z0=s*V.w*.62,hw=.17,hh=.075;const q=[[xx,y-hh,z0+e*hw],[xx,y-hh,z0-e*hw],[xx,y+hh,z0-e*hw],[xx,y+hh,z0+e*hw]].map(T_);W.quad(...q,{l:M.ATLAS,uv:AT(u*.125,.875,.125,.0625),vl:1});}
  for(const e of[1,-1]){const xx=e*(V.L+.02),yp=k==='bus'?.50:.40,q=[[xx,yp,e*.26],[xx,yp,-e*.26],[xx,yp+.12,-e*.26],[xx,yp+.12,e*.26]].map(T_);W.quad(...q,{l:M.ATLAS,uv:AT(.25,.875,.125,.03125),vl:1});}
  if(!o.libre)W.collision(x,z,V.L,V.w,a,k==='berline'?1.4:2.4);
  if(o.feu)W.feux.push([x+(o.fx||0),o.fy||1.0,z+(o.fz||0),o.feu]);W.marque(k,x,o.y||0,z,a,V.L,V.w,k==='berline'?1.42:k==='bus'?2.95:2.1,i0,o.feu?W.feux.length-1:-1);}
// ───────────── mobilier ─────────────
function lampadaire(x,z,a,pen=0){const R0=rot(a,pen,0),P=(p)=>add([x,0,z],add(add(mul(R0[0],p[0]),mul(R0[1],p[1])),mul(R0[2],p[2]))),o={l:M.METAL,c:[.10,.13,.12]};W.cylindre(P([0,0,0]),P([0,.9,0]),.13,.10,8,o);W.cylindre(P([0,.9,0]),P([0,4.6,0]),.065,.045,6,o);W.cylindre(P([0,4.5,0]),P([0,4.9,1.0]),.035,.03,5,o);W.cylindre(P([0,4.9,1.0]),P([0,4.35,1.05]),.05,.17,6,o);W.cylindre(P([0,4.35,1.05]),P([0,4.2,1.05]),.15,.06,6,{l:M.FENETRE,c:[2,2,1.8],bas:0});if(!pen)W.collision(x,z,.14,.14,0,5);}
function bidon(x,z,feu){const i0=W.I.length;W.cylindre([x,0,z],[x,.88,z],.29,.29,12,{l:M.METAL,c:h2(x*10|0,z*10|0)<.5?[.3,.12,.08]:[.12,.2,.24],haut:1,ch:[.05,.04,.04]});W.collision(x,z,.3,.3,0,.9);if(feu){W.feux.push([x,1.0,z,feu]);W.marque('bidon',x,0,z,0,.29,.29,.88,i0,W.feux.length-1);}}
function sac(x,y,z,a,r){const pts=[],uv=[],tr=[],n=8,m=5,R0=rot(a);for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const v=i/m*Math.PI,u=j/n*Math.PI*2,sx=Math.cos(v),q=Math.sin(v)**.55;pts.push(add([x,y,z],add(add(mul(R0[0],sx*.33),mul(R0[1],Math.sin(u)*q*.10)),mul(R0[2],Math.cos(u)*q*.18))));uv.push([i/m*.5+r,j/n*.6]);}
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){const A=i*(n+1)+j,B=A+n+1;tr.push(A,B,B+1,A,B+1,A+1);}const f=cross(sub(pts[tr[31]],pts[tr[30]]),sub(pts[tr[32]],pts[tr[30]])),g=sub(pts[tr[30]],[x,y,z]);if(dot(f,g)<0)for(let k=0;k<tr.length;k+=3)[tr[k+1],tr[k+2]]=[tr[k+2],tr[k+1]];W.maille(pts,tr,uv,{l:M.TISSU,c:[.85,.72,.50].map(v=>v*(.8+.35*r))});}
function sacs(x0,z0,x1,z1,nh){const L=Math.hypot(x1-x0,z1-z0),a=Math.atan2(-(z1-z0),x1-x0),k=Math.floor(L/.6),r=alea(x0*7+z0*3|0);for(let h_=0;h_<nh;h_++)for(let i=0;i<k-(h_%2);i++){const t=(i+.5+(h_%2)*.5)/k;sac(x0+(x1-x0)*t,.10+h_*.175,z0+(z1-z0)*t,a+r.e(-.12,.12),r());}W.collision((x0+x1)/2,(z0+z1)/2,L/2,.22,a,nh*.175);}
function glissiere(x,z,a){const R0=rot(a),pr=[[.30,0],[.30,.08],[.13,.30],[.09,.82],[-.09,.82],[-.13,.30],[-.30,.08],[-.30,0]],P=(s,q)=>add([x,0,z],add(add(mul(R0[0],s),mul(R0[1],q[1])),mul(R0[2],q[0])));for(let i=0;i<7;i++)W.quad(P(-1.4,pr[i]),P(1.4,pr[i]),P(1.4,pr[i+1]),P(-1.4,pr[i+1]),{l:M.BETON,c:[1.2,1.15,1.05],vl:1,m:[x,i*.2]});for(const s of[-1,1]){const q=pr.map(v=>P(s*1.4,v));W.maille(q,[0,1,2,0,2,5,0,5,7,5,6,7,2,3,4,2,4,5].flatMap((v,i,t)=>s<0?[v]:i%3===0?[v]:i%3===1?[t[i+1]]:[t[i-1]]),q.map((_,i)=>[i*.1,0]),{l:M.BETON,c:[1.2,1.15,1.05]});}W.collision(x,z,1.4,.3,a,.82);}
function arbre(x,z,s,ht=5.5){const r=alea(s),o={l:M.BOIS,c:[.42,.38,.35]};const br=(p,d,l,ra,n)=>{const q=add(p,mul(d,l));W.cylindre(p,q,ra,ra*.68,n>3?7:n>1?5:3,o);if(n<=0)return;const k=n>3?3:r()<.6?3:2;for(let i=0;i<k;i++){const u=nor(cross(d,[r.e(-1,1),r.e(-.2,.2),r.e(-1,1)])),g=r.e(.35,.8);br(add(p,mul(d,l*r.e(.78,1))),nor(add(add(mul(d,Math.cos(g)),mul(u,Math.sin(g))),[0,.12,0])),l*r.e(.58,.78),ra*.6,n-1);}};br([x,-.1,z],nor([r.e(-.08,.08),1,r.e(-.08,.08)]),ht*.38,.17,4);W.collision(x,z,.2,.2,0,4);}
function caisse(x,y,z,s,a,l=M.BOIS,cc=[.9,.85,.75]){W.boite([x,y+s,z],[s,s,s],rot(a),{l,c:cc,vl:1,sauf:'y-'});if(y<.3)W.collision(x,z,s,s,a,2*s);}
function cable(a,b_,fl){const n=9;let p=a;for(let i=1;i<=n;i++){const t=i/n,q=add(add(a,mul(sub(b_,a),t)),[0,-fl*4*t*(1-t),0]);W.cylindre(p,q,.022,.022,3,{l:M.METAL,c:[.05,.05,.05]});p=q;}}
function poubelle(x,z,a,cc=[.10,.22,.13],couche=0){const R0=rot(a,couche?Math.PI/2*.97:0,0),b0=[x,couche?.45:.62,z];W.boite(b0,[.62,.5,.4],R0,{l:M.METAL,c:cc,vl:1});W.boite(add(b0,mul(R0[1],.54)),[.65,.05,.44],R0,{l:M.METAL,c:mul(cc,.8),vl:1});W.collision(x,z,.65,.5,a,1.2);}
function panneau(x,z,a,u,v,w_,h_,hw,hh,y){const R0=rot(a),P=(p,q)=>add([x,0,z],add(mul(R0[0],p),add([0,q,0],mul(R0[2],.03))));W.quad(P(-hw,y-hh),P(hw,y-hh),P(hw,y+hh),P(-hw,y+hh),{l:M.ATLAS,uv:AT(u,v,w_,h_),vl:1});W.boite([x,y,z],[hw,hh,.02],R0,{l:M.METAL,c:[.3,.3,.3],vl:1,sauf:'z+'});for(const s of hw>.7?[-.7,.7]:[0])W.cylindre(add([x,0,z],add(mul(R0[0],s*hw),mul(R0[2],-.055))),add([x,y+hh,z],add(mul(R0[0],s*hw),mul(R0[2],-.055))),.035,.035,5,{l:M.METAL,c:[.4,.4,.4]});}
const calque=(x,z,y,sx,sz,a,u,v,w_,h_)=>{const R0=rot(a),P=(i,j)=>add([x,y+.012,z],add(mul(R0[0],i*sx),mul(R0[2],j*sz)));W.quad(P(-1,1),P(1,1),P(1,-1),P(-1,-1),{l:M.ATLAS,calque:1,uv:AT(u,v,w_,h_),d:4});};
const mira=(x,z)=>{for(const [a,b_]of[[-1,-1],[1,-1],[1,1],[-1,1]])W.cylindre([x+a*1.1,0,z+b_*1.1],[x+a*.9,6.2,z+b_*.9],.09,.08,6,{l:M.BOIS,c:[.8,.75,.65]});for(let k=0;k<3;k++)for(const s of[-1,1])W.cylindre([x-1.05,k*2+.2,z+s*1.05],[x+1.05,k*2+2,z+s*1.0],.05,.05,4,{l:M.BOIS,c:[.8,.75,.65]});W.boite([x,6.25,z],[1.4,.08,1.4],null,{l:M.BOIS,vl:1});for(const [a,b_,q,w_]of[[0,1.36,1.4,.04],[0,-1.36,1.4,.04],[1.36,0,.04,1.4],[-1.36,0,.04,1.4]])W.boite([x+a,6.85,z+b_],[q,.5,w_],null,{l:M.BOIS,c:[.9,.85,.75],vl:1});for(const [a,b_]of[[-1,-1],[1,-1],[1,1],[-1,1]])W.cylindre([x+a*1.25,6.3,z+b_*1.25],[x+a*1.25,8.5,z+b_*1.25],.05,.05,4,{l:M.BOIS});W.boite([x,8.6,z],[1.7,.05,1.7],rot(0,.08,0),{l:M.RIDEAU,c:[.7,.7,.7],vl:1});};
const tente=(x,z,a)=>{const R0=rot(a),P=(u,v,w_)=>add([x,0,z],add(add(mul(R0[0],u),[0,v,0]),mul(R0[2],w_))),cc=[.42,.45,.30],Lx=3,d=1.9;for(const s of[-1,1]){const q=(a_,b_)=>P(a_*Lx,b_[1],b_[0]*s);for(const [p0,p1]of[[[d,0],[d,1.4]],[[d+.1,1.36],[0,2.5]]]){const Q=[q(-s,p0),q(s,p0),q(s,p1),q(-s,p1)];W.quad(...Q,{l:M.TISSU,c:cc,d:4});}}for(const s of[-1,1]){const q=[P(s*Lx,0,-d*s*-1),P(s*Lx,0,-d*s),P(s*Lx,1.4,-d*s),P(s*Lx,2.5,0),P(s*Lx,1.4,d*s)];W.maille(q,[0,1,2,0,2,3,0,3,4],[[0,0],[2,0],[2,1],[1,2],[0,1]],{l:M.TISSU,c:mul(cc,.85)});}W.collision(x,z,Lx,d,a,2.4);};
const graf=(A,t,hw,hh,v)=>{const u=[0,1,0];W.quad(add(A,add(mul(t,-hw),mul(u,-hh))),add(A,add(mul(t,hw),mul(u,-hh))),add(A,add(mul(t,hw),mul(u,hh))),add(A,add(mul(t,-hw),mul(u,hh))),{l:M.ATLAS,calque:1,uv:AT(.5,.5+v*.0625,.5,.0625),d:4});};
return{ETAGE,RDC,F,AT,immeuble,rang,h,b,c,p,eclat,tas,coin,T,dal,bord,auto,lampadaire,bidon,sac,sacs,glissiere,arbre,caisse,cable,poubelle,panneau,calque,mira,tente,graf};};
