// Extrait les animations Quaternius (UAL, CC0) en rotations monde relatives au repos : partageables entre tous les corps.
// node outils/animations.js
const fs=require('fs'),path=require('path');
const src=path.join(__dirname,'../../Jeu balai magique/assets/characters/UAL1_Standard.glb');
const OS=['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r'];
const CLIPS=['Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop','Push_Loop','Punch_Cross','Punch_Jab','Hit_Chest','Hit_Head','Death01','Fixing_Kneeling','Crouch_Idle_Loop'];
const b=fs.readFileSync(src),n=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+n)),bin=b.slice(28+n);
const TY={5126:Float32Array,5123:Uint16Array,5121:Uint8Array,5122:Int16Array,5120:Int8Array},NC={SCALAR:1,VEC3:3,VEC4:4,MAT4:16};
function acc(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],T=TY[a.componentType],nb=a.count*NC[a.type],o=(v.byteOffset||0)+(a.byteOffset||0);const ab=bin.buffer.slice(bin.byteOffset+o,bin.byteOffset+o+nb*T.BYTES_PER_ELEMENT);const r=new T(ab);const d={5122:32767,5120:127}[a.componentType];return a.normalized&&d?Float32Array.from(r,x=>Math.max(-1,x/d)):r;}
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qi=a=>[-a[0],-a[1],-a[2],a[3]];const nq=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l);};
const qv=(q,v)=>{const p=qm(qm(q,[...v,0]),qi(q));return[p[0],p[1],p[2]];};
const slerp=(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];if(d<0){b=b.map(x=>-x);d=-d;}if(d>.9995)return nq(a.map((x,i)=>x+(b[i]-x)*t));const o=Math.acos(d),s=Math.sin(o);return a.map((x,i)=>(x*Math.sin((1-t)*o)+b[i]*Math.sin(t*o))/s);};
const N=j.nodes,par=[];N.forEach((x,i)=>(x.children||[]).forEach(c=>par[c]=i));
const idx=OS.map(o=>N.findIndex(x=>x.name&&x.name.toLowerCase()===o));if(idx.includes(-1))throw Error('os manquant '+OS[idx.indexOf(-1)]);
const loc=N.map(x=>({t:x.translation||[0,0,0],r:x.rotation||[0,0,0,1],s:x.scale||[1,1,1]}));
function glob(L){const G=[];const f=i=>{if(G[i])return G[i];const l=L[i];if(par[i]===undefined)return G[i]={p:l.t,r:l.r,s:l.s[0]};const P=f(par[i]),v=qv(P.r,l.t.map(x=>x*P.s));return G[i]={p:[P.p[0]+v[0],P.p[1]+v[1],P.p[2]+v[2]],r:nq(qm(P.r,l.r)),s:P.s*l.s[0]};};N.forEach((_,i)=>f(i));return G;}
// repos = matrices de liaison
const sk=j.skins[0],ibm=acc(sk.inverseBindMatrices);
function inv(m){ // rotation+translation (échelle uniforme)
  const s=Math.hypot(m[0],m[1],m[2]),R=[0,1,2].map(c=>[m[c*4]/s,m[c*4+1]/s,m[c*4+2]/s]);const t=[m[12],m[13],m[14]];
  // inverse : Rt, -Rt t / s  ; quaternion de la transposée
  const p=R.map(c=>-(c[0]*t[0]+c[1]*t[1]+c[2]*t[2])/s);const M=[[R[0][0],R[1][0],R[2][0]],[R[0][1],R[1][1],R[2][1]],[R[0][2],R[1][2],R[2][2]]]; // M[l][c] = matrice R
  const T=[[M[0][0],M[1][0],M[2][0]],[M[0][1],M[1][1],M[2][1]],[M[0][2],M[1][2],M[2][2]]];const tr=T[0][0]+T[1][1]+T[2][2];let q;
  if(tr>0){const S=Math.sqrt(tr+1)*2;q=[(T[2][1]-T[1][2])/S,(T[0][2]-T[2][0])/S,(T[1][0]-T[0][1])/S,S/4];}
  else if(T[0][0]>T[1][1]&&T[0][0]>T[2][2]){const S=Math.sqrt(1+T[0][0]-T[1][1]-T[2][2])*2;q=[S/4,(T[0][1]+T[1][0])/S,(T[0][2]+T[2][0])/S,(T[2][1]-T[1][2])/S];}
  else if(T[1][1]>T[2][2]){const S=Math.sqrt(1+T[1][1]-T[0][0]-T[2][2])*2;q=[(T[0][1]+T[1][0])/S,S/4,(T[1][2]+T[2][1])/S,(T[0][2]-T[2][0])/S];}
  else{const S=Math.sqrt(1+T[2][2]-T[0][0]-T[1][1])*2;q=[(T[0][2]+T[2][0])/S,(T[1][2]+T[2][1])/S,S/4,(T[1][0]-T[0][1])/S];}
  return{p,r:nq(q)};}
const rest=idx.map(i=>{const k=sk.joints.indexOf(i);return inv(ibm.subarray(k*16,k*16+16));});
console.log('repos',OS.map((o,i)=>o+' '+rest[i].p.map(x=>x.toFixed(2))).join(' | '));
const FPS=30,out=[],meta=[];let off=0;
for(const c of CLIPS){const a=j.animations.find(x=>x.name===c);if(!a)throw Error(c);
  const tr=a.channels.map(ch=>({n:ch.target.node,p:ch.target.path,t:acc(a.samplers[ch.sampler].input),v:acc(a.samplers[ch.sampler].output),i:a.samplers[ch.sampler].interpolation}));
  const dur=Math.max(...tr.map(t=>t.t[t.t.length-1])),nf=Math.max(2,Math.round(dur*FPS)+1);
  for(let f=0;f<nf;f++){const t=Math.min(dur,f/FPS),L=loc.map(x=>({t:[...x.t],r:[...x.r],s:x.s}));
    for(const k of tr){if(k.p==='scale')continue;let i=0;while(i<k.t.length-2&&k.t[i+1]<=t)i++;const t0=k.t[i],t1=k.t[Math.min(i+1,k.t.length-1)],u=t1>t0?Math.min(1,Math.max(0,(t-t0)/(t1-t0))):0,m=k.p==='rotation'?4:3,A=[...k.v.slice(i*m,i*m+m)],i2=Math.min(i+1,k.t.length-1),B=[...k.v.slice(i2*m,i2*m+m)];
      if(m===4)L[k.n].r=slerp(A,B,k.i==='STEP'?0:u);else L[k.n].t=A.map((x,q)=>x+(B[q]-x)*(k.i==='STEP'?0:u));}
    const G=glob(L);
    idx.forEach((ni,b)=>{const d=nq(qm(G[ni].r,qi(rest[b].r)));for(const x of d)out.push(Math.round(x*32767));});
    const h=rest[0].p[1];for(let q=0;q<3;q++)out.push(Math.round((G[idx[0]].p[q]-rest[0].p[q])/h*8192));out.push(0);}
  meta.push({nom:c,n:nf,debut:off,boucle:/_Loop$/.test(c)});off+=nf;console.log(c,nf);}
const A=path.join(__dirname,'../assets');
fs.writeFileSync(path.join(A,'anim.bin'),Buffer.from(Int16Array.from(out).buffer));
fs.writeFileSync(path.join(A,'anim.json'),JSON.stringify({fps:FPS,os:OS,clips:meta,repos:rest.map(r=>r.p.map(x=>+x.toFixed(4)))}));
console.log('octets',out.length*2);
