// Construit la ville : rues, immeubles éventrés, épaves, refuge. Renvoie un Monde (geo.js). x = est, z = sud, y = haut.
const G=require('./geo.js');const {M,alea,add,sub,mul,nor,cross,dot,bruit,fbm,h2,rot}=G;
module.exports=function(dens=1){
const W=new G.Monde();W.dens=dens;const R=alea(2026);
const {ETAGE,RDC,F,AT,immeuble,rang,h,b,c,p,eclat,tas,coin,T,dal,bord,auto,lampadaire,bidon,sac,sacs,glissiere,arbre,caisse,cable,poubelle,panneau,calque,mira,tente,graf}=require('./briques.js')(W);
// ───────────── les rues ─────────────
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
// rue des Lilas : chaussée 7,4 m, trottoirs
dal(-3.7,3.7,-88,8,0,M.ASPHALTE);dal(-6.5,-3.7,-88,8,T,M.TROTTOIR);dal(3.7,6.5,-88,8,T,M.TROTTOIR);bord(-3.7,8,-3.7,-88);bord(3.7,-88,3.7,8);
dal(-26,-6.5,-46,-10,-.02,M.TERRE,{c:[.8,.75,.7],d:3});
// boulevard
dal(-14,-3.7,-88,-85,T,M.TROTTOIR);dal(3.7,95,-88,-85,T,M.TROTTOIR);dal(-14,95,-102,-88,0,M.ASPHALTE);dal(-14,95,-105,-102,T,M.TROTTOIR);bord(-3.7,-88,-14,-88);bord(95,-88,3.7,-88);bord(-14,-102,95,-102);
// place : pavés de pierre
dal(95,145,-120,-70,.0,M.TROTTOIR,{c:[.82,.8,.78]});
// ruelle, cour, avenue
dal(122.75,127.25,-165,-120,.0,M.ASPHALTE,{c:[1.1,1.05,1]});dal(105,150,-179,-165,.0,M.TERRE,{c:[.85,.8,.75]});dal(10,150,-194,-182,0,M.ASPHALTE);dal(10,105,-182,-179,T,M.TROTTOIR);dal(105,150,-182,-179,0,M.ASPHALTE);dal(10,150,-197,-194,T,M.TROTTOIR);bord(105,-182,10,-182);bord(10,-194,150,-194);bord(105,-179,105,-182);bord(95,-85,95,-88);bord(95,-102,95,-105); // bouts des trottoirs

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
W.cylindre([120,0,-95],[120,.55,-95],4.2,4.2,28,{l:M.PIERRE});W.cylindre([120,.55,-95],[120,.55001,-95],4.2,3.75,28,{l:M.PIERRE});{const N=28,RR=[1.12,1.7,2.4,3.1,3.74],p=[],t=[];RR.forEach((q,k)=>{for(let i=0;i<=N;i++){const g=-i/N*6.28319;p.push([120+Math.cos(g)*q,.2,-95+Math.sin(g)*q]);if(k&&i<N){const a=(k-1)*(N+1)+i,b=a+N+1;t.push(a,b,b+1,a,b+1,a+1);}}});W.maille(p,t,p.map(v=>[v[0]/2.5-46,-v[2]/2.5-36]),{l:M.TERRE,c:[.80,.80,.76]});} // fond du bassin : aucun point sous la pierre, il serait noir
W.cylindre([120,.55,-95],[120,.2,-95],3.76,3.76,28,{l:M.PIERRE,c:[.7,.7,.7],dedans:1});W.cylindre([120,.1,-95],[120,1.7,-95],1.1,.8,10,{l:M.PIERRE});W.cylindre([120,1.7,-95],[120,1.95,-95],1.7,1.8,18,{l:M.PIERRE,haut:1});W.cylindre([120,1.9,-95],[120,3.6,-95],.42,.36,10,{l:M.PIERRE,haut:1});W.cylindre([120.3,3.55,-95],[120.7,4.2,-94.9],.26,.16,7,{l:M.PIERRE,haut:1});
W.collision(120,-95,3.9,3.9,0,.6);W.collision(120,-95,2.9,2.9,Math.PI/4,.6);W.collision(120,-95,1.4,1.4,0,3);for(let i=0;i<30;i++){const a=R()*6.3,d=R.e(1,7),s=R.e(.08,.3);if(d<4.5&&d>3.5)continue;eclat(120+Math.cos(a)*d,(d<4?.2:0)+s*.3,-95+Math.sin(a)*d,s,R,M.PIERRE);}
auto(108,-104,2.2,{s:41,brule:true,feu:1.6,fz:.6});auto(132,-84,.6,{k:'utilitaire',s:42,c:[.2,.22,.17],brule:false});auto(112,-79,2.9,{s:43,brule:false,c:[.55,.54,.5]});auto(135,-108,1.9,{s:44,brule:true});auto(141,-93,1.5,{s:45,c:[.09,.13,.22],brule:false});
sacs(113,-111,117,-112.6,5);sacs(128.6,-111.5,132.5,-110.6,5);sacs(104,-88,104,-92,4);glissiere(134,-97,.3);glissiere(110,-87.5,2.6);bidon(118.6,-114,1.2);bidon(131.2,-115.5,1);bidon(99,-76);caisse(138,0,-77,.5,.3);caisse(139.2,0,-77.5,.5,.9);caisse(138.6,1,-77.2,.42,.5);
for(const [x,z]of[[100,-83],[100,-109],[140,-83],[139,-114]])arbre(x,z,x+z&255,6);for(const [x,z,a]of[[104,-74,0],[136,-74,0],[104,-116,Math.PI],[118,-116.5,Math.PI]])lampadaire(x,z,a);tas(143,-95,5,7,2.2,51,{masque:x=>x<145.2});W.collision(144,-95,2.4,4.5,0,2);panneau(120.6,-117.6,.15,.5,.375,.5,.25,1.1,.55,2.2);
// ── ruelle
poubelle(123.6,-127,1.57);poubelle(123.6,-128.7,1.5,[.12,.14,.16]);poubelle(126.3,-139,1.6);poubelle(124.4,-146,.6,[.10,.22,.13],1);caisse(126.5,0,-131,.42,.2);caisse(126.5,.84,-131.1,.36,.6);caisse(123.5,0,-151,.45,.1);bidon(126.6,-154,.9);for(let i=0;i<4;i++)cable([122.74,6+i*1.4,-126-i*9],[127.26,6.4+i,-128-i*9],.5);
for(let i=0;i<3;i++){const z=-124-i*12.5,y=5.2+i*.5,r=alea(i+5);for(let k=0;k<4;k++){const x=123.4+k*.95,w_=.34,hh=r.e(.7,1.2),q=(a,b_)=>[x+a*w_,y-b_*hh,z+Math.sin(a*3+k)*.05+b_*.05];const pts=[],uv=[];for(let u=-1;u<=1;u++)for(let v=0;v<=2;v++){pts.push(q(u,v/2));uv.push([u*.3+1,v*.4]);}const tr=[];for(let u=0;u<2;u++)for(let v=0;v<2;v++){const A=u*3+v;tr.push(A,A+1,A+4,A,A+4,A+3);}const cc=r.c([[.8,.78,.7],[.45,.2,.18],[.25,.33,.42]]);W.maille(pts,tr,uv,{l:M.TISSU,c:cc});W.maille(pts,tr.map((v,i,t)=>i%3===0?v:i%3===1?t[i+1]:t[i-1]),uv,{l:M.TISSU,c:cc});}W.cylindre([122.74,y,z],[127.26,y,z],.012,.012,3,{l:M.METAL,c:[.1,.1,.1]});}
for(let i=0;i<22;i++)eclat(R()<.5?R.e(122.9,123.7):R.e(126.3,127.1),.05,-R.e(121,164),R.e(.05,.16),R,R.c([M.BRIQUE,M.BETON]));
// ── cour effondrée : on franchit le tas de gravats
tas(127,-175,13,6.5,1.9,61,{dens:1.6,masque:(x,z)=>x>105&&x<150&&z<-165.2&&z>-196});tas(144,-172,7,8,3.4,63,{masque:(x,z)=>x<150&&z<-165&&z>-196});W.collision(146,-171,5,6,0,3);tas(109,-170,6,6,2.6,65,{masque:(x,z)=>x>105.1&&z<-165.1});W.collision(108,-168.5,3,3.5,0,3);
auto(136,-185,.9,{s:51,brule:true,feu:1.3,fx:-1});auto(143,-190,1.4,{s:52,brule:false,c:[.55,.54,.5]});bidon(118,-183,1.1);arbre(133,-191.5,99,6);
// ── avenue finale
auto(100,-190,.15,{s:61,brule:true});auto(93,-184,2.8,{k:'utilitaire',s:62,c:[.62,.6,.55],brule:false});auto(84,-191.5,.4,{s:63,brule:false,c:[.32,.07,.06]});auto(76,-185.5,1.0,{s:64,brule:true,feu:1.4,fx:.7});auto(66,-190,2.9,{s:65,c:[.42,.44,.46],brule:false});auto(58.5,-184.4,.1,{s:66,brule:false,c:[.09,.13,.22]});
glissiere(88,-187.5,1.5);glissiere(70,-187,1.7);glissiere(54,-191.5,1.55);glissiere(54.3,-184,1.6);glissiere(48.5,-188.6,1.5);sacs(50.5,-192.6,50.5,-189.6,4);bidon(80.5,-193,1.2);bidon(62,-181.8,1);bidon(47.5,-193,1.1);tas(97,-196,6,3.4,1.8,71,{masque:(x,z)=>z>-197.1});W.collision(97,-196.4,3.4,.8,0,2);
for(let i=0;i<6;i++){lampadaire(42+i*11.5,-181.2,Math.PI,i===2?.28:0);if(i%2)arbre(47+i*11.5,-195.6,120+i,5.5);}cable([64,12,-179.2],[60,12.5,-196.8],2);panneau(96.2,-181.3,Math.PI/2,.5,.375,.5,.25,1.2,.6,2.3);panneau(57,-181,Math.PI/2,.5,.375,.5,.25,1.2,.6,2.3);
// ── REFUGE : mur, portail, miradors, projecteurs, tentes
const RX=38,cont=(x,y,z,a,cc)=>{const R0=rot(a);W.boite([x,y+1.3,z],[3.05,1.3,1.22],R0,{l:M.RIDEAU,c:cc,d:4,sauf:'y-'});if(y<1)W.collision(x,z,3.05,1.22,a,2.6);};
cont(RX,0,-181.6-.3,Math.PI/2,[.30,.42,.30]);cont(RX,2.6,-181.9,Math.PI/2,[.42,.28,.2]);cont(RX,0,-194.3,Math.PI/2,[.28,.34,.42]);cont(RX,2.6,-194.3,Math.PI/2,[.30,.42,.30]);
for(const z of[-185.25,-190.95]){W.boite([RX,2.9,z],[.28,2.9,.28],null,{l:M.METAL,c:[.25,.27,.24],d:4,sauf:'y-'});W.collision(RX,z,.35,.35,0,6);}W.boite([RX,5.6,-188.1],[.22,.22,2.9],null,{l:M.METAL,c:[.25,.27,.24],d:4});W.boite([RX+.255,4.8,-188.1],[.035,.58,2.04],null,{l:M.METAL,c:[.25,.27,.24],vl:1});W.quad([RX+.3,4.25,-186.1],[RX+.3,4.25,-190.1],[RX+.3,5.35,-190.1],[RX+.3,5.35,-186.1],{l:M.ATLAS,uv:AT(.5,.625,.5,.140625),d:6});
W.quad([RX+1.3,5.2,-180.6],[RX+1.3,5.2,-184.8],[RX+1.3,6.0,-184.8],[RX+1.3,6.0,-180.6],{l:M.ATLAS,calque:1,uv:[[0,.25],[.5,.25],[.5,.375],[0,.375]],vl:1});W.quad([RX+1.3,5.2,-191.4],[RX+1.3,5.2,-196.6],[RX+1.3,6.0,-196.6],[RX+1.3,6.0,-191.4],{l:M.ATLAS,calque:1,uv:[[0,.25],[.5,.25],[.5,.375],[0,.375]],vl:1});
sacs(RX+3.2,-184.6,RX+3.2,-181,5);sacs(RX+3.2,-195.4,RX+3.2,-191.8,5);
mira(RX-3,-182);mira(RX-3,-194.2);
W.projos=[];const projo=(x,z,h_,vx,vz)=>{W.cylindre([x,0,z],[x,h_,z],.08,.06,6,{l:M.METAL,c:[.4,.4,.4]});W.boite([x,h_,z],[.45,.25,.12],rot(Math.atan2(vx,vz)),{l:M.ATLAS,uv:AT(.375,.875,.125,.0625),vl:1});W.projos.push([x,h_,z,vx,vz]);};projo(RX+.4,-184.7,7.2,1,-.2);projo(RX+.4,-191.6,7.2,1,.2);projo(20,-181,6.5,.6,-1);projo(20,-195,6.5,.6,1);
tente(27,-182.2,.0);tente(19,-184.2,.1);tente(26,-194,.0);auto(17,-191,.1,{k:'utilitaire',s:71,c:[.2,.22,.15],brule:false});caisse(31,0,-191.6,.5,.2);caisse(31.2,0,-192.8,.5,.5);caisse(31,1,-192,.45,.1);
// portail coulissant : deux vantaux mobiles, hors du calcul des ombres
W.portail=[[],[]];for(const [k,z0,z1]of[[0,-190.75,-188.1],[1,-188.1,-185.45]]){W.mob=W.portail[k];const zc=(z0+z1)/2,hz=(z1-z0)/2;W.boite([RX,1.95,zc],[.05,1.95,hz],null,{l:M.RIDEAU,c:[.55,.62,.55],vl:1});for(const y of[.15,1.95,3.75])W.boite([RX,y,zc],[.09,.07,hz],null,{l:M.METAL,c:[.35,.38,.33],vl:1});for(const s of[-1,1])W.boite([RX,1.95,zc+s*(hz-.07)],[.09,1.95,.07],null,{l:M.METAL,c:[.35,.38,.33],vl:1});W.quad([RX+.10,1.5,k?z1-.35:zc+.95],[RX+.10,1.5,k?z0+.25:zc-.95],[RX+.10,2.4,k?z0+.25:zc-.95],[RX+.10,2.4,k?z1-.35:zc+.95],{l:M.ATLAS,uv:AT(.25+.125*k,.625,.125,.25),vl:1});}W.mob=null;
// calques au sol : sang, papiers, passages piétons, plaques, fissures
const r2=alea(77);for(const [x,z,a,n]of[[0,-83.6,0,1],[0,-106,0,0],[91.6,-95,Math.PI/2,1],[45,-188,Math.PI/2,1]])if(n)for(let i=-3;i<=3;i++){const o_=i*1.02,xx=x+Math.cos(a)*o_,zz=z-Math.sin(a)*o_;calque(xx,zz,0,.27,1.6,a,.5,.0,.125,.25);}
for(let i=0;i<9;i++)calque(0,-6-i*9,0,.075,1.5,0,.5,0,.125,.25);for(let i=0;i<11;i++)calque(-8+i*9,-95,0,1.5,.075,0,.5,0,.125,.25);for(let i=0;i<11;i++)calque(45+i*9,-188,0,1.5,.075,0,.5,0,.125,.25);
const pos=()=>r2.c([()=>[r2.e(-3.4,3.4),r2.e(-84,2),0],()=>[r2.e(-5,94),r2.e(-101,-89),0],()=>[r2.e(97,143),r2.e(-118,-72),0],()=>[r2.e(123.2,126.8),r2.e(-164,-121),0],()=>[r2.e(42,104),r2.e(-193,-183),0]])();
for(let i=0;i<46;i++){const q=pos(),s=r2.e(.5,1.5);calque(q[0],q[1],q[2],s,s,r2()*6.3,...[[0,.0],[.25,.0],[0,.25],[.25,.25]][r2.i(0,3)],.25,.25);}for(let i=0;i<110;i++){const q=pos(),s=r2.e(.12,.2);calque(q[0],q[1],q[2],s,s*1.35,r2()*6.3,.625+r2.i(0,2)*.125,0,.125,.125);}for(let i=0;i<9;i++){const q=pos();calque(q[0],q[1],q[2],.42,.42,r2()*6,.625,.125,.125,.125);}for(let i=0;i<16;i++){const q=pos(),s=r2.e(1.2,2.6);calque(q[0],q[1],q[2],s,s,r2()*6,.75,.25,.25,.25);}
// graffitis
graf([122.77,1.9,-136],[0,0,-1],2.2,.42,0);graf([127.23,2.0,-150],[0,0,1],2.2,.42,1);graf([104.97,1.9,-172],[0,0,-1],2.2,.42,2);graf([0,2.2,7.97],[-1,0,0],2.4,.45,3);
// limites du jeu : murs derrière les façades
for(const [cx,cz,hx,hz]of[[-11.5,-38.5,5,46.5],[11.5,-38.5,5,46.5],[0,13,7,5],[50.7,-80,44.2,5],[-10,-80,3.5,5],[-19,-95,5,12],[40.5,-110,54.5,5],[90,-112,5,8],[90,-77.5,5,8],[120,-65,25,5],[150,-95,5,25],[108.9,-125,13.85,5],[136.2,-125,8.85,5],[117.75,-142,5,23],[132.25,-142,5,23],[113.9,-160,8.85,5],[138.6,-160,11.35,5],[155,-181,5,17],[100,-172,5,7],[80,-202,70,5],[57.5,-174,47.5,5],[5,-188,5,10]])W.collision(cx,cz,hx,hz,0,30);
return W;};
if(require.main===module){const t=Date.now(),W=module.exports();let tx=0;for(const c of W.cartes)tx+=c.nu*c.nv;console.log('sommets',W.L.length,'triangles',W.I.length/3,'calques',W.IC.length/3,'cartes',W.cartes.length,'texels',tx,'au sommet',W.LM.filter((v,i)=>i%3===0&&v<0).length,'boites',W.boites.length,'feux',W.feux.length,Date.now()-t,'ms');}
