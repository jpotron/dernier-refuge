// Casque et sac des soldats alliés, au même format que les armes : posés sur la tête et le dos par js/escouade.js.
// node outils/equipement.js [dossier de sortie]   → casque.bin/json et paquetage.bin/json   (origine : articulation de la tête ; haut du dos)
const path=require('path'),{add,sub,mul,nor,mel,ss,bruit,PI,etat,piece,tourner,profil,rect,boite,tour,cyl,ecrire}=require('./forge.js');const A=process.argv[2]||path.join(__dirname,'../assets');
{ // coque : bombée, rabattue sur les oreilles et la nuque ; housse camouflée
  const c=[0,.012,.070],ax=[.118,.142,.124],NA=40,NT=14,bord=a=>{const f=Math.cos(a),s=Math.abs(Math.sin(a));return .012+.052*ss(.2,.95,f)-.030*ss(.35,.95,s)*(1-ss(.4,.9,f))-.036*ss(.3,1,-f);},p=[],f=[],m=[],ex=[];
  const pt=(a,k,e)=>{const zb=(bord(a)+c[2]-.070+.0)-c[2]+.070,tm=Math.acos(Math.max(-.6,Math.min(.95,(bord(a)-0)/ (ax[2]*1.0)))),t=tm*k,r=Math.sin(t),q=1+e;void zb;return[c[0]+Math.sin(a)*r*ax[0]*q*(1+.05*Math.max(0,Math.sin(t)*Math.abs(Math.sin(a))-.8)),c[1]+Math.cos(a)*r*ax[1]*q,c[2]+Math.cos(t)*ax[2]*q];};
  for(let j=0;j<=NT;j++)for(let i=0;i<=NA;i++){const a=i/NA*Math.PI*2,k=j/NT,pl=(bruit([Math.sin(a)*3+5,Math.cos(a)*3,k*5])-.5)*.018;p.push(pt(a,k,pl*(k>.1?1:0)));ex.push([i/NA*2%1,k*.8]);if(i<NA&&j<NT){const A_=j*(NA+1)+i,B=A_+NA+1;f.push([A_,A_+1,B+1,B]);m.push('manche');}}
  // rebord et intérieur sombre
  const n0=p.length;for(let i=0;i<=NA;i++){const a=i/NA*Math.PI*2,o=pt(a,1,.012),q=pt(a,1,-.055);p.push([o[0],o[1],o[2]-.006],[q[0],q[1],q[2]-.002],[q[0]*.7,mel(c[1],q[1],.7),c[2]+.03]);ex.push([0,0],[0,0],[0,0]);if(i<NA){const A_=NT*(NA+1)+i,b=n0+i*3;f.push([A_,A_+1,b+3,b],[b,b+3,b+4,b+1],[b+1,b+4,b+5,b+2]);m.push('patte','patte','trou');}}
  piece(p,f,m,{vif:1.0,ex});
  // support frontal, bandeau, lunettes relevées, jugulaire
  boite([0,.147,.098],[.034,.014,.034],'poly',{b:.002});boite([0,.155,.108],[.020,.012,.014],'anod',{b:.001});
  for(const s of[-1,1]){boite([s*.119,.018,.074],[.010,.070,.014],'poly',{b:.002});boite([s*.120,-.010,.052],[.012,.030,.022],'poly',{b:.002});const K=[[.105,.045,.015],[.092,.060,-.030],[.050,.082,-.068]];for(let i=0;i<2;i++)cyl([s*K[i][0],K[i][1],K[i][2]],[s*K[i+1][0],K[i+1][1],K[i+1][2]],.0055,'patte',{n:8});}
  // lunettes de neige relevées sur le casque
  {const P=[],Q=[],M=[];for(let i=0;i<=12;i++){const a=(i/12-.5)*1.75;for(const [z,e]of[[.090,.03],[.094,.13],[.132,.12],[.136,.02]]){const k=Math.sqrt(Math.max(.05,1-((z-.070)/ax[2])**2));P.push([Math.sin(a)*ax[0]*k*(1+e),c[1]+Math.cos(a)*ax[1]*k*(1+e),z]);}if(i<12)for(let j=0;j<3;j++){const b=i*4+j;Q.push([b,b+1,b+5,b+4]);M.push(j===1?'lunette':'caout');}}piece(P,Q,M,{vif:.6});}
  ecrire('casque',['arme'],[0,0,0],()=>({}),A);}
PI.length=0;
{ // sac : corps, rabat, poches, sangles, tapis roulé, radio
  const y0=-.115,h=[-.24,.21];profil(rect(-.165,.165,h[0],h[1],.045,4),y0-.185,y0,'toile',{ax:1,b:.030});profil(rect(-.172,.172,.12,.235,.040,4),y0-.195,y0-.004,'toile',{ax:1,b:.026});
  profil(rect(-.120,.120,-.205,.045,.030,4),y0-.262,y0-.170,'toile',{ax:1,b:.024});for(const s of[-1,1])profil(rect(-.215,-.045,-.165,-.075,.02,3).map(([a,b])=>[a+0,b]).map(([a,b])=>[a,b]),s>0?.150:-.215,s>0?.215:-.150,'toile',{ax:0,b:.022,dec:[0,0,-.02]});
  for(const s of[-1,1]){boite([s*.085,y0-.200,.02],[.022,.010,.34],'patte',{b:.002});boite([s*.085,y0-.205,-.06],[.030,.014,.026],'poly',{b:.003});}
  tour([-.19,y0-.09,.262],[1,0,0],[[0,.004],[.001,.058],[.012,.064],[.368,.064],[.379,.058],[.380,.004]],'patte',{n:18});for(const s of[-.10,.10])tour([s-.012,y0-.09,.262],[1,0,0],[[0,.064],[.001,.067],[.023,.067],[.024,.064]],'poly',{n:18});
  cyl([.13,y0-.06,.18],[.145,y0-.04,.62],.0040,'poly',{n:8});boite([.128,y0-.05,.17],[.05,.045,.09],'poly',{b:.004});
  ecrire('paquetage',['arme'],[0,0,0],()=>({}),A);}
