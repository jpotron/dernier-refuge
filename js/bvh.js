// Arbre de volumes englobants : lancer de rayons rapide (précalcul de la lumière sur PC, impacts de balles dans le jeu).
export class BVH{
  constructor(tri,feuille=4){ // tri : Float32Array, 9 valeurs par triangle
    const n=tri.length/9;this.n=n;const id=new Uint32Array(n),c=new Float32Array(n*3),bb=new Float32Array(n*6);
    for(let i=0;i<n;i++){id[i]=i;for(let k=0;k<3;k++){const a=tri[i*9+k],b=tri[i*9+3+k],d=tri[i*9+6+k];const lo=Math.min(a,b,d),hi=Math.max(a,b,d);bb[i*6+k]=lo;bb[i*6+3+k]=hi;c[i*3+k]=(lo+hi)/2;}}
    this.F=new Float32Array(Math.max(1,2*n)*8);this.U=new Uint32Array(this.F.buffer);let nn=1;const F=this.F,U=this.U,NB=12;
    const cnt=new Int32Array(NB),lo=new Float32Array(NB*3),hi=new Float32Array(NB*3),ar=new Float32Array(NB),cl=new Int32Array(NB);
    const pile=[[0,0,n]];
    while(pile.length){const [no,a,b]=pile.pop(),o=no*8;let x0=1e30,y0=1e30,z0=1e30,x1=-1e30,y1=-1e30,z1=-1e30,cx0=1e30,cy0=1e30,cz0=1e30,cx1=-1e30,cy1=-1e30,cz1=-1e30;
      for(let i=a;i<b;i++){const t=id[i],q=t*6,s=t*3;x0=Math.min(x0,bb[q]);y0=Math.min(y0,bb[q+1]);z0=Math.min(z0,bb[q+2]);x1=Math.max(x1,bb[q+3]);y1=Math.max(y1,bb[q+4]);z1=Math.max(z1,bb[q+5]);cx0=Math.min(cx0,c[s]);cy0=Math.min(cy0,c[s+1]);cz0=Math.min(cz0,c[s+2]);cx1=Math.max(cx1,c[s]);cy1=Math.max(cy1,c[s+1]);cz1=Math.max(cz1,c[s+2]);}
      F[o]=x0-1e-4;F[o+1]=y0-1e-4;F[o+2]=z0-1e-4;F[o+4]=x1+1e-4;F[o+5]=y1+1e-4;F[o+6]=z1+1e-4;const m=b-a;
      const dx=cx1-cx0,dy=cy1-cy0,dz=cz1-cz0,ax=dx>dy?(dx>dz?0:2):(dy>dz?1:2),d=ax===0?dx:ax===1?dy:dz,b0=ax===0?cx0:ax===1?cy0:cz0;let mid=-1;
      if(m>feuille&&d>1e-6){cnt.fill(0);lo.fill(1e30);hi.fill(-1e30);const k=NB*.9999/d;
        for(let i=a;i<b;i++){const t=id[i],s=(c[t*3+ax]-b0)*k|0;cnt[s]++;for(let q=0;q<3;q++){if(bb[t*6+q]<lo[s*3+q])lo[s*3+q]=bb[t*6+q];if(bb[t*6+3+q]>hi[s*3+q])hi[s*3+q]=bb[t*6+3+q];}}
        let X0=1e30,Y0=1e30,Z0=1e30,X1=-1e30,Y1=-1e30,Z1=-1e30,s=0;for(let i=0;i<NB-1;i++){s+=cnt[i];X0=Math.min(X0,lo[i*3]);Y0=Math.min(Y0,lo[i*3+1]);Z0=Math.min(Z0,lo[i*3+2]);X1=Math.max(X1,hi[i*3]);Y1=Math.max(Y1,hi[i*3+1]);Z1=Math.max(Z1,hi[i*3+2]);const u=X1-X0,v=Y1-Y0,w=Z1-Z0;ar[i]=s?u*v+v*w+w*u:0;cl[i]=s;}
        X0=Y0=Z0=1e30;X1=Y1=Z1=-1e30;s=0;let best=1e30,bi=-1;for(let i=NB-1;i>0;i--){s+=cnt[i];X0=Math.min(X0,lo[i*3]);Y0=Math.min(Y0,lo[i*3+1]);Z0=Math.min(Z0,lo[i*3+2]);X1=Math.max(X1,hi[i*3]);Y1=Math.max(Y1,hi[i*3+1]);Z1=Math.max(Z1,hi[i*3+2]);if(!s||!cl[i-1])continue;const u=X1-X0,v=Y1-Y0,w=Z1-Z0,co=(u*v+v*w+w*u)*s+ar[i-1]*cl[i-1];if(co<best){best=co;bi=i;}}
        if(bi>0){let i=a,j=b-1;while(i<=j){if(((c[id[i]*3+ax]-b0)*k|0)<bi)i++;else{const t=id[i];id[i]=id[j];id[j]=t;j--;}}mid=i;}
        if(mid<=a||mid>=b)mid=(a+b)>>1;}
      if(mid<0){U[o+3]=a;U[o+7]=m;}else{U[o+3]=nn;U[o+7]=0;pile.push([nn,a,mid],[nn+1,mid,b]);nn+=2;}}
    this.F=F.slice(0,nn*8);this.U=new Uint32Array(this.F.buffer);this.id=id;
    const T=this.T=new Float32Array(n*9);for(let i=0;i<n;i++){const t=id[i]*9;for(let k=0;k<3;k++){T[i*9+k]=tri[t+k];T[i*9+3+k]=tri[t+3+k]-tri[t+k];T[i*9+6+k]=tri[t+6+k]-tri[t+k];}}
    this.init();}
  init(){this.pile=new Uint32Array(96);this.t=0;this.k=-1;return this;}
  static de(o){const b=Object.create(BVH.prototype);b.F=o.F;b.U=new Uint32Array(o.F.buffer);b.T=o.T;b.id=o.id;b.n=o.n;return b.init();}
  // plus proche impact : renvoie l'indice du triangle d'origine ou -1 ; distance dans this.t. tout=true : s'arrête au premier obstacle
  lance(ox,oy,oz,dx,dy,dz,tm,tout=false){const F=this.F,U=this.U,T=this.T,P=this.pile,ix=1/dx,iy=1/dy,iz=1/dz;let sp=0,no=0,k=-1;
    for(;;){const o=no*8,m=U[o+7];
      if(m){const a=U[o+3]*9,b=a+m*9;for(let i=a;i<b;i+=9){const e1x=T[i+3],e1y=T[i+4],e1z=T[i+5],e2x=T[i+6],e2y=T[i+7],e2z=T[i+8],px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,de=e1x*px+e1y*py+e1z*pz;if(de>-1e-12&&de<1e-12)continue;const f=1/de,sx=ox-T[i],sy=oy-T[i+1],sz=oz-T[i+2],u=f*(sx*px+sy*py+sz*pz);if(u<0||u>1)continue;const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(dx*qx+dy*qy+dz*qz);if(v<0||u+v>1)continue;const t=f*(e2x*qx+e2y*qy+e2z*qz);if(t>1e-4&&t<tm){tm=t;k=i/9;if(tout){this.t=t;this.k=k;return this.id[k];}}}
        if(!sp)break;no=P[--sp];continue;}
      let a=U[o+3],b=a+1;const ta=this.bo(a*8,ox,oy,oz,ix,iy,iz,tm),tb=this.bo(b*8,ox,oy,oz,ix,iy,iz,tm);
      if(ta<1e29){if(tb<1e29){if(ta<=tb){P[sp++]=b;no=a;}else{P[sp++]=a;no=b;}}else no=a;}else if(tb<1e29)no=b;else{if(!sp)break;no=P[--sp];}}
    this.t=tm;this.k=k;return k<0?-1:this.id[k];}
  bo(o,ox,oy,oz,ix,iy,iz,tm){const F=this.F;let a=(F[o]-ox)*ix,b=(F[o+4]-ox)*ix,t0=a<b?a:b,t1=a<b?b:a;a=(F[o+1]-oy)*iy;b=(F[o+5]-oy)*iy;let l=a<b?a:b,h=a<b?b:a;if(l>t0)t0=l;if(h<t1)t1=h;a=(F[o+2]-oz)*iz;b=(F[o+6]-oz)*iz;l=a<b?a:b;h=a<b?b:a;if(l>t0)t0=l;if(h<t1)t1=h;return t1>=t0&&t1>0&&t0<tm?t0:1e30;}
}
