// Repère dans une carte déjà calculée les triangles de chaque voiture et tonneau en feu, pour que le jeu puisse les faire exploser.
// La lumière n'est pas recalculée. node outils/objets.js ville|port|vallee  →  assets/<carte>-objets.json
const fs=require('fs'),path=require('path');const NOM=process.argv[2]||'ville',A=process.argv[3]||path.join(__dirname,'../assets');
const W=require('./'+NOM+'.js')(1),J=JSON.parse(fs.readFileSync(path.join(A,NOM+'.json'))),B=fs.readFileSync(path.join(A,NOM+'.bin'));
// même rangement que lumiere.js : secteurs de 16 m, sommets numérotés à la première rencontre
const TC=16,sect=(I,F)=>{for(let i=0;i<I.length;i+=3){let x=0,z=0;for(let k=0;k<3;k++){x+=W.P[I[i+k]*3]/3;z+=W.P[I[i+k]*3+2]/3;}F(Math.floor(x/TC)+','+Math.floor(z/TC),i);}};
const so=new Map(),sc=new Map(),met=(m,k,i)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(i);};sect(W.I,(k,i)=>met(so,k,i));sect(W.IC,(k,i)=>met(sc,k,i));const sf=new Map();sect(W.IF,(k,i)=>met(sf,k,i));
const cles=[...new Set([...so.keys(),...sc.keys(),...sf.keys()])];const ko=m=>{console.error('ÉCHEC : '+m);process.exit(1);};
// contrôle : mêmes secteurs, et mêmes positions que dans le fichier du jeu
const idx=new Uint32Array(B.buffer.slice(B.byteOffset+J.ns*32,B.byteOffset+J.ns*32+J.ni*4));let n=0,pire=0;
cles.forEach((k,c)=>{const m=J.secteurs[c],l=so.get(k)||[];if(!m||m[1]!==l.length*3||m[3]!==(sc.get(k)||[]).length*3)ko('secteur '+k+' différent');l.forEach((i,q)=>{for(let v=0;v<3;v++){const o=idx[m[0]+q*3+v]*32;for(let a=0;a<3;a++){const p=J.min[a]+B.readUInt16LE(o+a*2)/65535*(J.max[a]-J.min[a]);pire=Math.max(pire,Math.abs(p-W.P[W.I[i+v]*3+a]));n++;}}});});
if(cles.length!==J.secteurs.length)ko('nombre de secteurs');if(pire>.01)ko('écart de position '+pire);
const O=W.objets.map(o=>({...o,r:[],s:[]})),r3=v=>+v.toFixed(3);
cles.forEach((k,c)=>{const l=so.get(k)||[],m=J.secteurs[c];for(const o of O){let a=-1;for(let q=0;q<=l.length;q++){const d=q<l.length&&l[q]>=o.i0&&l[q]<o.i1;if(d&&a<0)a=q;if(!d&&a>=0){o.r.push([m[0]+a*3,(q-a)*3]);if(!o.s.includes(c))o.s.push(c);a=-1;}}}});
for(const o of O)if(o.r.reduce((s,r)=>s+r[1],0)!==o.i1-o.i0)ko('objet incomplet '+o.t+' '+o.x);
fs.writeFileSync(path.join(A,NOM+'-objets.json'),JSON.stringify(O.map(o=>({t:o.t,p:[o.x,o.y,o.z].map(r3),a:r3(o.a),L:o.L,w:o.w,h:o.h,...(o.f>=0?{f:o.f}:{}),r:o.r,s:o.s}))));
const par={};for(const o of O)par[o.t]=(par[o.t]||0)+1;console.log(NOM,'objets :',O.length,par,'triangles',O.reduce((s,o)=>s+(o.i1-o.i0)/3,0),'écart max',pire.toFixed(4),'m,',n/3,'sommets comparés');
