// Boîte à outils géométrique du générateur de ville : quadrilatères avec carte de lumière, pièces éclairées au sommet, collisions.
const TUILE=[5,3,4,2,5,3,2,2.5,3,3,2.2,4,0,3,0,1.5, 4,4,6,0]; // mètres couverts par chaque matériau (0 = atlas)
const M={ASPHALTE:0,TROTTOIR:1,PIERRE:2,BRIQUE:3,BETON:4,ARDOISE:5,BOIS:6,METAL:7,GRAVATS:8,TERRE:9,RIDEAU:10,CREPI:11,FENETRE:12,INTERIEUR:13,ATLAS:14,TISSU:15,HERBE:16,SOUSBOIS:17,ROCHE:18,FEUILLE:19}; // 16 à 19 : matières de la vallée, rangées à la place de couches inutilisées (W.rem)
function alea(s){let a=s>>>0||1;const f=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};f.e=(x,y)=>x+(y-x)*f();f.i=(x,y)=>Math.floor(f.e(x,y+1));f.c=t=>t[Math.floor(f()*t.length)];return f;}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),nor=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
const h2=(x,y,s=0)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,974711)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
function bruit(x,y,s=0){const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return(h2(i,j,s)*(1-a)+h2(i+1,j,s)*a)*(1-b)+(h2(i,j+1,s)*(1-a)+h2(i+1,j+1,s)*a)*b;}
const fbm=(x,y,s=0,o=4)=>{let r=0,a=.5,t=0;for(let k=0;k<o;k++){r+=a*bruit(x*2**k,y*2**k,s+k);t+=a;a*=.5;}return r/t;};
class Monde{
  constructor(){this.P=[];this.N=[];this.T=[];this.UV=[];this.LM=[];this.COL=[];this.L=[];this.I=[];this.IC=[];this.cartes=[];this.boites=[];this.feux=[];this.solT=[];this.EM=new Map();this.objets=[];this.IF=[];this.MX=new Map();this.rem={};this.occ=[];}
  // feuillage : carte découpée, éclairée au sommet, traversée par les balles ; mx = souplesse au vent de chaque coin
  feuille(q,uv,ns,cs,mx){const i=q.map((p,k)=>this.v(p,ns[k],[1,0,0,1],uv[k],null,cs[k],M.FEUILLE,[mx[k],0]));this.IF.push(i[0],i[1],i[2],i[0],i[2],i[3]);}
  // objet qui peut exploser : ses triangles sont ceux ajoutés depuis i0 (voir objets.js)
  marque(t,x,y,z,a,L,w,h,i0,f=-1){this.objets.push({t,x,y,z,a,L,w,h,f,i0,i1:this.I.length});}
  // sommet : position, normale, tangente(4), uv (déjà en tuiles), lm [carte,s,t] ou null, teinte, couche
  // mx : deux réglages libres des sommets sans carte de lumière (mélange de matières du terrain, souplesse du feuillage)
  v(p,n,t,uv,lm,c,l,mx){l=this.rem[l]??l;if(mx)this.MX.set(this.L.length,mx);this.P.push(p[0],p[1],p[2]);this.N.push(n[0],n[1],n[2]);this.T.push(t[0],t[1],t[2],t[3]);this.UV.push(uv[0],uv[1]);if(lm)this.LM.push(lm[0],lm[1],lm[2]);else this.LM.push(-1,0,0);this.COL.push(c[0],c[1],c[2]);this.L.push(l);return this.L.length-1;}
  carte(o,eu,ev,w,h,n,d){d*=w*h>1?this.dens||1:1;const nu=Math.max(2,Math.ceil(w*d)+1),nv=Math.max(2,Math.ceil(h*d)+1);this.cartes.push({o,eu,ev,w,h,n,nu,nv});return this.cartes.length-1;}
  // quadrilatère ABCD (sens direct vu de face). o : l couche, c teinte, uv [[u,v]*4] en tuiles, m [u0,v0] décalage en m, d densité lumière, k carte partagée {id,uv:[[s,t]*4]}, sol, calque
  quad(A,B,C,D,o){
    const e1=sub(B,A),e2=sub(D,A),n=nor(cross(e1,e2)),w=len(e1),h=len(e2),t=nor(e1),ti=TUILE[o.l]||1,m=o.m||[0,0];
    let uv=o.uv||[A,B,C,D].map(p=>{const q=sub(p,A),x=dot(q,t),y=dot(q,nor(cross(n,t)));return[(x+m[0])/ti,(y+m[1])/ti];});
    if(!o.uv){const a=Math.floor(Math.min(...uv.map(q=>q[0]))),b=Math.floor(Math.min(...uv.map(q=>q[1])));uv=uv.map(q=>[q[0]-a,q[1]-b]);}
    // tangente cohérente avec le sens des uv
    const du1=uv[1][0]-uv[0][0],dv1=uv[1][1]-uv[0][1],du2=uv[3][0]-uv[0][0],dv2=uv[3][1]-uv[0][1],de=du1*dv2-du2*dv1;let tg=t,sg=1;
    if(Math.abs(de)>1e-9){tg=nor([0,1,2].map(i=>(e1[i]*dv2-e2[i]*dv1)/de));const bt=[0,1,2].map(i=>(e2[i]*du1-e1[i]*du2)/de);sg=dot(cross(n,tg),bt)<0?-1:1;}
    let lm;
    if(o.vl||o.em)lm=[null,null,null,null];else if(o.k)lm=o.k.uv.map(q=>[o.k.id,q[0],q[1]]);
    else{const ev=nor(cross(n,t)),pts=[A,B,C,D].map(p=>{const q=sub(p,A);return[dot(q,t),dot(q,ev)];});const x0=Math.min(...pts.map(p=>p[0])),x1=Math.max(...pts.map(p=>p[0])),y0=Math.min(...pts.map(p=>p[1])),y1=Math.max(...pts.map(p=>p[1]));
      const id=this.carte(add(add(A,mul(t,x0)),mul(ev,y0)),t,ev,Math.max(.001,x1-x0),Math.max(.001,y1-y0),n,o.d||4);lm=pts.map(p=>[id,(p[0]-x0)/Math.max(.001,x1-x0),(p[1]-y0)/Math.max(.001,y1-y0)]);}
    const c=o.c||[1,1,1],i=[A,B,C,D].map((p,k)=>this.v(p,o.ns?o.ns[k]:n,[...tg,sg],uv[k],lm[k],c,o.l));
    (this.mob||(o.calque?this.IC:this.I)).push(i[0],i[1],i[2],i[0],i[2],i[3]);if(o.em)for(const k of i)this.EM.set(k,o.em);if(o.sol)this.solT.push(A,B,C,A,C,D);return i;}
  // maillage libre éclairé au sommet : pts [[x,y,z]], tri, uvs en tuiles ; normales lissées si o.lisse
  maille(pts,tri,uvs,o){const n=pts.map(()=>[0,0,0]);
    for(let k=0;k<tri.length;k+=3){const f=cross(sub(pts[tri[k+1]],pts[tri[k]]),sub(pts[tri[k+2]],pts[tri[k]]));for(let j=0;j<3;j++){const q=n[tri[k+j]];q[0]+=f[0];q[1]+=f[1];q[2]+=f[2];}}
    const b=pts.map((p,i)=>{const nn=o.ns?o.ns[i]:nor(n[i]);let t=o.tx?nor(sub([1,0,0],mul(nn,nn[0]))):Math.abs(nn[1])<.9?nor(cross([0,1,0],nn)):[1,0,0];return this.v(p,nn,[...t,1],uvs[i],null,o.cs?o.cs[i]:o.c||[1,1,1],o.l,o.mx&&o.mx[i]);});
    for(const i of tri)(this.mob||this.I).push(b[i]);if(o.sol)for(const i of tri)this.solT.push(pts[i]);}
  // boîte orientée : centre, demi-tailles, matrice colonnes [ex,ey,ez], faces à omettre
  boite(c,h,R,o){R=R||[[1,0,0],[0,1,0],[0,0,1]];const P=(x,y,z)=>add(add(add(c,mul(R[0],x*h[0])),mul(R[1],y*h[1])),mul(R[2],z*h[2]));
    const f=[['z+',P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1)],['z-',P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1)],['x+',P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1)],['x-',P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1)],['y+',P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1)],['y-',P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1)]];
    for(const [k,...q]of f)if(!(o.sauf||'').includes(k))this.quad(...q,o);}
  collision(cx,cz,hx,hz,a=0,h=3){this.boites.push([cx,cz,hx,hz,a,h]);}
  cylindre(a,b,r0,r1,ns,o){const d=nor(sub(b,a)),u=nor(Math.abs(d[1])<.9?cross(d,[0,1,0]):cross(d,[1,0,0])),w=cross(d,u),L=len(sub(b,a)),pts=[],uv=[],tr=[],ti=TUILE[o.l]||1;
    for(let i=0;i<=ns;i++){const t=i/ns*Math.PI*2,q=add(mul(u,Math.cos(t)),mul(w,Math.sin(t)));pts.push(add(a,mul(q,r0)),add(b,mul(q,r1)));const uu=i/ns*Math.max(1,Math.round(2*Math.PI*r0/ti*4)/4);uv.push([uu,0],[uu,L/ti]);if(i<ns){const k=i*2;tr.push(k,k+1,k+3,k,k+3,k+2);}}
    // sens : normales vers l'extérieur
    const t0=cross(sub(pts[tr[1]],pts[tr[0]]),sub(pts[tr[2]],pts[tr[0]]));if(dot(t0,sub(pts[0],a))<0)for(let k=0;k<tr.length;k+=3){const x=tr[k+1];tr[k+1]=tr[k+2];tr[k+2]=x;}
    if(o.dedans)for(let k=0;k<tr.length;k+=3)[tr[k+1],tr[k+2]]=[tr[k+2],tr[k+1]]; // vu de l'intérieur (bassin)
    this.maille(pts,tr,uv,o);
    for(const [c,r,s,oui]of[[b,r1,1,o.haut],[a,r0,-1,o.bas]])if(oui){const p=[c],q=[[.5,.5]],t=[];for(let i=0;i<=ns;i++){const g=i/ns*Math.PI*2,e=add(mul(u,Math.cos(g)*r),mul(w,Math.sin(g)*r));p.push(add(c,e));q.push([.5+Math.cos(g)*r/ti,.5+Math.sin(g)*r/ti]);if(i)t.push(0,i,i+1);}const g=cross(sub(p[t[1]],p[t[0]]),sub(p[t[2]],p[t[0]]));if(dot(g,mul(d,s))<0)for(let k=0;k<t.length;k+=3){const x=t[k+1];t[k+1]=t[k+2];t[k+2]=x;}this.maille(p,t,q,{...o,l:o.lh??o.l,c:o.ch||o.c});}}
}
// rotation : lacet, tangage, roulis -> [ex,ey,ez]
function rot(ya,pi=0,ro=0){const cy=Math.cos(ya),sy=Math.sin(ya),cp=Math.cos(pi),sp=Math.sin(pi),cr=Math.cos(ro),sr=Math.sin(ro);
  const f=(x,y,z)=>{[x,y]=[x*cr-y*sr,x*sr+y*cr];[y,z]=[y*cp-z*sp,y*sp+z*cp];return[x*cy+z*sy,y,-x*sy+z*cy];};return[f(1,0,0),f(0,1,0),f(0,0,1)];}
module.exports={TUILE,M,alea,sub,add,mul,dot,cross,len,nor,bruit,fbm,h2,Monde,rot};
