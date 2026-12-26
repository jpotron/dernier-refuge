// Partie à deux : ce que les deux téléphones s'échangent pendant le jeu.
// L'hôte décide des zombies, des explosions, des vagues et des points ; chacun reste maître de son propre personnage.
// Vingt fois par seconde, chaque téléphone dit où en est son joueur (l'hôte ajoute tous les zombies) ; le reste part en événements sûrs.
import {v3,borne,mel,hasard,alea} from './maths.js';import {VERSION} from './liaison.js';import {ARMES} from './armes.js';import {OS} from './perso.js';
const ENVOI=.05,A_TERRE=30,RELEVE=4,PRES=1.9,AMI=11,TETE=30,OCTETS=16;
const GENRES=[null,'colosse','hurleur','gonfle'],tour=a=>Math.atan2(Math.sin(a),Math.cos(a)),loin=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]),r2=v=>Math.round(v*100)/100,trois=l=>[0,1,2].map(i=>borne(+l?.[i]||0,-999,999)),direction=(l,t)=>[Math.sin(l)*Math.cos(t),Math.sin(t),-Math.cos(l)*Math.cos(t)],$=i=>document.getElementById(i);
export class Duo{
  constructor(j,lien,hote){this.j=j;this.lien=lien;this.hote=hote;this.actif=true;this.enjeu=false;this.maxZ=10;this.partie=0;this.num=0;this.tampon=new ArrayBuffer(TETE+OCTETS*80);this.D=new DataView(this.tampon);this.h=()=>performance.now()/1000;this.charge=Promise.resolve();this.vide();
    lien.surMessage=m=>this.message(m);lien.surEtat=b=>this.recoit(b);lien.surPerdu=()=>this.perdu(false);lien.surFaible=o=>{this.faible=o;};this.dit({e:'bonjour',v:VERSION,z:j.maxZ});
    // le corps du partenaire n'est chargé que si l'on joue à deux
    this.modele=j.M.survivant().then(()=>{const c=j.horde.corps;c.T[AMI]??=c.gabarit(j.M.zombies[AMI]);});this.modele.catch(()=>{});}
  vide(){this.file=[];this.der=null;this.q=null;this.dec=null;this.gigue=0;this.ret=.1;this.te=0;this.morts=new Set();this.vu=null;this.salve=0;this.tS=0;this.ecl=0;this.rel=0;this.coups=0;this.tues=0;this.avatar=null;this.faible=false;this.P={pos:[0,0,0],v:[0,0],lacet:0,tang:0,vie:100,bas:0,rel:0,mort:false,arme:'mitrailleuse',dir:[0,0,-1],oeil:[0,1.6,0]};this.but={pos:[0,0,0],v:[0,0],dir:[0,0,-1],oeil:[0,1.6,0],P:1};}
  dit(m){this.lien.dit(m);}
  numero(){return this.num=this.num%65000+1;}
  trouve(id){return this.j.horde.l.find(z=>z.id===id);}
  // ───── lancement ─────
  // l'hôte lance ; l'invité charge la même carte, répond « prêt », puis tout part en même temps
  lance(){if(!this.hote||this.attend)return;const j=this.j;this.attend=true;this.partie=this.partie%250+1;j.salon.etat('Votre partenaire se prépare…');this.dit({e:'go',c:j.opt.carte,d:j.opt.dif,n:this.partie});}
  async pret(){const j=this.j;try{await this.modele;}catch{return this.rate();}if(!this.attend||!this.actif)return;this.attend=false;j.salon.etat('');this.dit({e:'part'});j.nouvelle();}
  rate(){this.attend=false;this.j.salon.etat('');this.j.alerte('Votre partenaire n’a pas pu charger la carte. Vérifiez sa connexion, puis réessayez.');}
  async suitCarte(c,puis){const j=this.j;this.charge=this.charge.then(()=>this.actif&&j.etat==='menu'?j.changeCarte(String(c)):0);await this.charge;if(puis&&this.actif)try{await this.modele;if(j.opt.carte!==c)throw 0;this.dit({e:'pret'});}catch{this.dit({e:'rate'});}}
  // début de partie : côte à côte
  debut(){const j=this.j,J=j.joueur,W=j.W,c=[...J.pos],l=J.lacet,co=s=>{const p=[...c];W.deplace(p,Math.cos(l)*s,Math.sin(l)*s,.34);p[1]=W.sol(p[0],p[2]);return p;},s=this.hote?-.9:.9;this.rendArme();this.vide();this.enjeu=true;J.pos=co(s);const P=this.P;P.pos=co(-s);P.lacet=l;P.dir=direction(l,0);this.but.pos=[...P.pos];this.but.oeil=v3.add(P.pos,[0,1.6,0]);this.neuf();this.cibles();}
  neuf(){const c=this.j.horde.corps,a=this.avatar=c.neuf(AMI,alea(12),null);a.teinte.fill(1);Object.assign(a,{pos:[...this.P.pos],cap:0,vit:0,pas:0,vise:Math.PI-this.P.lacet,tang:0,bas:this.P.bas?1:0,recul:0,charge:0,jet:-1,arme:this.P.arme,lum:{sh:new Float32Array(12),vis:0},fond:0,tl:0,tm:0,mort:false,loin:2});this.j.M.sonde(a.pos[0],a.pos[1]+1,a.pos[2],a.lum);c.tireur(a,.016,0);}
  // qui les zombies voient, qui ils attaquent
  cibles(){const j=this.j,J=j.joueur,L=[],D=[];if(!J.mort){L.push(J);if(!J.bas)D.push(J);}if(!this.P.mort){L.push(this.but);if(!this.P.bas)D.push(this.but);}j.yeux=L.length?L:[J];j.proies=D.length?D:j.yeux;}
  // ───── à chaque image ─────
  pas(dt){const j=this.j,J=j.joueur,P=this.P;if(!this.enjeu)return;this.suit(dt);J.sauf=Math.max(0,(J.sauf||0)-dt);
    // à terre : le partenaire, debout et tout près, relève en quatre secondes
    if(J.bas>0&&!j.fini){J.vie=1;const aide=!P.bas&&!P.mort&&loin(P.pos,J.pos)<PRES;this.rel=borne(this.rel+(aide?dt/RELEVE:-dt/2),0,1);if(!aide)J.bas-=dt;if(this.rel>=1)this.releve(50);else if(J.bas<=0)this.meurt();}
    this.cibles();if(this.hote&&!j.fini&&(J.bas||J.mort)&&(P.bas||P.mort)){this.dit({e:'fin',p:j.surv.points,n:j.surv.n,k:[j.st.tues,this.tues]});j.termine(false);}}
  // en fin d'image : dire où on en est
  parle(dt){this.te-=dt;if(this.te<=0){this.te=Math.max(this.te+ENVOI,0);this.envoie();}}
  aTerre(){const j=this.j,J=j.joueur;J.bas=A_TERRE;J.vie=1;this.rel=0;this.armeAv=j.opt.arme;j.gren.annule();j.gren.geste=null;j.chg=null;j.zoomT=false;$('bzoom').classList.remove('on');if(j.opt.arme!=='pistolet')j.prendArme('pistolet');j.dit('À terre !','Il vous reste le pistolet. Votre partenaire peut vous relever.',4);}
  debout(v){const j=this.j,J=j.joueur;J.bas=0;J.mort=false;J.vie=v;J.blesse=2;J.sauf=2;this.rel=0;this.rendArme();}
  // à terre, on n'a que le pistolet ; ensuite on retrouve son arme
  rendArme(){const a=this.armeAv;this.armeAv=null;if(a&&a!==this.j.opt.arme)this.j.prendArme(a);}
  releve(v){this.debout(v);this.j.dit('Debout !','Votre partenaire vous a relevé',2.5);}
  meurt(){const j=this.j,J=j.joueur;J.bas=0;J.mort=true;J.vie=1;this.rel=0;this.camL=J.lacet;j.dit('Hors de combat','Vous reviendrez dès que la vague sera repoussée',4);}
  // vague repoussée : celui qui était tombé revient près de l'autre
  repos(){const j=this.j,J=j.joueur;if(!this.enjeu||!J.mort&&!J.bas)return;const m=J.mort;if(m){const P=this.P;J.pos=[...P.pos];J.lacet=P.lacet;J.tang=0;J.v=[0,0];j.W.deplace(J.pos,-Math.sin(P.lacet)*1.2,Math.cos(P.lacet)*1.2,.34);j.rech.vide();}this.debout(m?70:50);}
  // hors de combat : on regarde par-dessus l'épaule du partenaire
  camera(dt){const j=this.j,J=j.joueur,P=this.P,l=this.camL=(this.camL??P.lacet)+tour(P.lacet-(this.camL??P.lacet))*Math.min(1,dt*4),t=-.14,d=direction(l,t),r=[Math.cos(l),0,Math.sin(l)],o=[P.pos[0],P.pos[1]+(P.bas?1.2:1.75),P.pos[2]],b=v3.add(v3.mul(d,-2.7),v3.mul(r,.55)),n=v3.len(b),u=v3.mul(b,1/n),m=j.W.rayon(o,u,n+.25);j.cam=v3.add(o,v3.mul(u,m?Math.max(.2,m.t-.25):n));J.dir=d;J.lacet=l;J.pos=[...P.pos];J.v=[0,0];j.droite=r;j.haut=v3.cross(r,d);j.fov=1.02;j.secousse*=1-Math.min(1,dt*7);}
  // l'image du partenaire et des zombies est reconstituée avec un dixième de seconde de retard, entre deux nouvelles reçues
  suit(dt){const f=this.file,j=this.j,P=this.P,W=j.W;if(f.length){const tr=this.h()+this.dec-this.ret;while(f.length>2&&f[1].t<=tr)f.shift();const a=f[0],b=f[1]||a,e=b.t-a.t,k=e>0?borne((tr-a.t)/e,0,1+.12/e):0,X=k<.5?a:b;this.q={a,b,k};
      const x=mel(a.x,b.x,k),z=mel(a.z,b.z,k);if(loin([x,0,z],P.pos)>3)P.pos=[x,W.sol(x,z),z];P.pos[0]=x;P.pos[2]=z;P.pos[1]+=(W.sol(x,z)-P.pos[1])*Math.min(1,dt*13);P.v=e>0&&e<.6?[(b.x-a.x)/e,(b.z-a.z)/e]:[0,0];P.lacet=a.lacet+tour(b.lacet-a.lacet)*k;P.tang=mel(a.tang,b.tang,Math.min(k,1));
      const ba=P.bas,mo=P.mort;P.vie=X.vie;P.bas=X.bas;P.rel=X.rel;P.mort=X.mort;P.arme=X.arme;if(P.bas&&!ba&&!j.fini){j.dit('Partenaire à terre','Restez tout près quatre secondes pour l’aider à se relever',3.5);j.sons.radio();}if(P.mort&&!mo&&!j.fini)j.dit('Vous êtes seul','Repoussez la vague pour faire revenir votre partenaire',3.5);
      if(this.vu===null)this.vu=X.coups;const n=X.coups-this.vu&255;if(n&&n<128){this.salve=Math.min(6,this.salve+n);this.vu=X.coups;}
      // la dernière position connue sert de cible aux zombies
      const D=this.der,B=this.but,hy=D.bas?.9:1.6;B.pos=[D.x,W.sol(D.x,D.z),D.z];B.dir=direction(D.lacet,D.tang);B.oeil=[D.x,B.pos[1]+hy,D.z];}
    this.anime(dt);}
  anime(dt){const j=this.j,P=this.P,c=j.horde.corps;let a=this.avatar;if(!a)return;const X=this.q?this.q.k<.5?this.q.a:this.q.b:null;
    if(a.mort){if(!P.mort){this.neuf();return;}if(a.pantin&&!a.fige&&!c.simule(a,Math.min(dt,.02),(x,w)=>j.W.sol(x,w),(x,w,y)=>j.W.pousse(x,w,.12,y)))a.fige=true;a.tm+=dt;if(a.tm>8)a.fond=Math.min(1,a.fond+dt*.8);return;}
    if(P.mort){a.mort=true;c.tombe(a,[0,.3,0],OS.S2,[0,0,0]);return;}
    a.pos=[...P.pos];const v=Math.hypot(...P.v);a.vit+=(v-a.vit)*Math.min(1,dt*10);if(v>.25)a.pas=Math.atan2(P.v[0],P.v[1]);a.vise=Math.PI-P.lacet;a.tang=P.tang;a.arme=P.arme;const va=(n,o,s)=>{a[n]+=borne((o?1:0)-a[n],-dt*s,dt*s);};va('bas',P.bas,3);va('charge',X?.recharge,4);a.recul=Math.max(0,a.recul-dt*12);if(X?.geste&&a.jet<0&&!this.avG)a.jet=0;this.avG=X?.geste;if(a.jet>=0&&(a.jet+=dt/.82)>=1)a.jet=-1;
    if((a.tl-=dt)<=0){a.tl=.2;j.M.sonde(a.pos[0],a.pos[1]+1,a.pos[2],a.lum);}c.tireur(a,dt,j.t);a.loin=loin(a.pos,j.cam);
    this.ecl=Math.max(0,this.ecl-dt*19);this.tS-=dt;if(this.salve>0&&this.tS<=0){this.salve--;this.tS=ARMES[P.arme].cadence*.92;this.tir();}}
  bouche(){const a=this.avatar,W=a.arm,b=this.j.M.armes[ARMES[a.arme].f].bouche;return v3.add(W.p,v3.add(v3.mul(W.R,b[0]),v3.add(v3.mul(W.U,b[1]),v3.mul(W.F,-b[2]))));}
  // un coup de feu du partenaire, tel qu'on le voit d'ici ; ce qu'il fait aux zombies vient à part
  tir(){const j=this.j,a=this.avatar,f=ARMES[this.P.arme],bo=this.bouche();this.ecl=1;this.er=hasard(6.28);this.ei=36+(Math.random()<.5?0:1);a.recul=1;for(let n=f.plombs?4:1;n--;)this.balle(f,bo);j.sons.tirDe(a.pos,f.son);}
  balle(f,bo){const j=this.j,P=this.P,a=this.avatar,o=v3.add(a.pos,[0,P.bas?.9:1.66,0]),q=f.gerbe||f.disp*2,e=()=>hasard(-q,q),d=v3.nor(v3.add(direction(P.lacet,P.tang),[e(),e(),e()]));
    const m=j.W.rayon(o,d,f.portee),h=j.horde.touche(o,d,m?m.t:f.portee),fin=v3.add(o,v3.mul(d,h?h.t:m?m.t:100));if(h){if(!this.hote){j.horde.impact(h,fin,d,f.degats);j.sons.chair(fin,h.tete);}}else if(m){j.effets.impact(m,d);if(Math.random()<.3)j.sons.mur(m.p);}
    if(this.coupV=!this.coupV)j.effets.trait(bo,fin);}
  // flamme au bout de son canon ; renvoie sa lumière
  dessine(M){const a=this.avatar;if(!a||a.mort||this.ecl<=0)return null;const b=this.bouche(),k=ARMES[a.arme].flamme,s=(.13+.05*Math.sin(this.er*9))*this.ecl*k;M.particule(b[0],b[1],b[2],s,this.er,1,this.ei,1,7,4.6,2.3,this.ecl);M.particule(b[0],b[1],b[2],s*1.8,0,1,39,1,2.2,1.1,.35,.5*this.ecl);return[b[0],b[1],b[2],this.ecl*3*k];}
  ombre(M){const a=this.avatar;if(!a||a.loin>26)return;const x=a.J[0],w=a.J[2];M.tache([x,this.j.W.sol(x,w)+.02,w],[0,1,0],a.mort?.85:.62,0,[.5,.75,.25,.25],.10,.09,.08,.6*(1-a.fond));}
  get porte(){const a=this.avatar;if(!a||a.mort||!a.arm)return[];return[{n:ARMES[a.arme].f,p:a.arm.p,r:a.arm.r,sans:a.charge>.6}];}
  // ───── positions : quelques centaines d'octets ─────
  envoie(){const j=this.j,J=j.joueur,D=this.D,S=j.surv,e8=(o,v)=>D.setUint8(o,borne(Math.round(v),0,255)),cm=v=>borne(Math.round(v*100),-32767,32767),an=a=>Math.round((a/6.283185+1000)%1*65535);D.setUint8(0,this.hote?2:1);D.setUint8(1,this.partie);D.setUint32(2,Math.round(this.h()*1000)>>>0,true);D.setInt16(6,cm(J.pos[0]),true);D.setInt16(8,cm(J.pos[2]),true);D.setUint16(10,an(J.lacet),true);D.setInt8(12,borne(Math.round(J.tang*95),-127,127));e8(13,J.vie*2);
    D.setUint8(14,({pistolet:1,fusil:32,assaut:64}[j.opt.arme]||0)|(j.rech.a?2:0)|(j.gren.geste?4:0)|(J.mort?8:0)|(j.fini?16:0));D.setUint8(15,this.coups&255);e8(16,J.bas>0?Math.max(1,J.bas*8):0);e8(17,this.rel*255);if(!this.hote){this.lien.etat(this.tampon.slice(0,18));return;}
    const V=S.V;e8(18,S.n);D.setUint16(19,Math.min(65535,S.tues),true);D.setUint16(21,V?V.total:0,true);e8(23,S.repos*20);D.setUint32(24,S.points,true);e8(28,S.mult*2);let n=0,o=TETE;for(const z of j.horde.l){if(z.mort||n>=80)continue;D.setUint16(o,z.id,true);D.setUint8(o+2,z.type|(z.rapide?16:0)|(z.vise===this.but?32:0)|(z.attG?64:0)|(z.chocT?128:0));D.setInt16(o+3,cm(z.pos[0]),true);D.setInt16(o+5,cm(z.pos[2]),true);D.setUint8(o+7,an(z.cap)>>8);e8(o+8,z.vit*30);e8(o+9,z.att<0?0:1+z.att*254);e8(o+10,z.hurle<0?0:1+z.hurle/3*254);e8(o+11,z.enfle<0?0:1+z.enfle*254);e8(o+12,Math.max(0,z.choc)*500);D.setUint8(o+13,z.perdu|(z.rampe>0?16:0));e8(o+14,Math.max(1,z.vie/z.vie0*255));e8(o+15,(z.but??99)*4);o+=OCTETS;n++;}
    D.setUint8(29,n);this.lien.etat(this.tampon.slice(0,o));}
  recoit(b){if(!this.enjeu)return;const D=new DataView(b),L=b.byteLength;if(L<18||D.getUint8(0)!==(this.hote?1:2)||D.getUint8(1)!==this.partie)return;const t=D.getUint32(2,true)/1000,h=this.h();if(this.der&&t<=this.der.t)return;const u=o=>D.getUint8(o),fl=u(14),s={t,x:D.getInt16(6,true)/100,z:D.getInt16(8,true)/100,lacet:D.getUint16(10,true)/65535*6.283185,tang:D.getInt8(12)/95,vie:u(13)/2,arme:fl&1?'pistolet':fl&32?'fusil':fl&64?'assaut':'mitrailleuse',recharge:!!(fl&2),geste:!!(fl&4),mort:!!(fl&8),coups:u(15),bas:u(16)/8,rel:u(17)/255};
    if(!this.hote){if(L<TETE)return;const n=u(29);if(L!==TETE+n*OCTETS)return;s.n=u(18);s.tues=D.getUint16(19,true);s.total=D.getUint16(21,true);s.repos=u(23)/20;s.points=D.getUint32(24,true);s.mult=u(28)/2;s.Z=new Map();for(let i=0,o=TETE;i<n;i++,o+=OCTETS){const f=u(o+2),g=u(o+13),q=k=>u(o+k)?(u(o+k)-1)/254:-1;s.Z.set(D.getUint16(o,true),{type:f&15,rapide:!!(f&16),moi:!!(f&32),g:!!(f&64),ct:!!(f&128),x:D.getInt16(o+3,true)/100,z:D.getInt16(o+5,true)/100,cap:u(o+7)/256*6.283185,vit:u(o+8)/30,att:q(9),hurle:u(o+10)?q(10)*3:-1,enfle:q(11),choc:u(o+12)/500,perdu:g&15,rampe:!!(g&16),vie:u(o+14)/255,but:u(o+15)/4});}}
    // l'écart entre les deux horloges se lit sur la nouvelle la moins retardée ; plus le Wi-Fi est irrégulier, plus on garde de marge
    const e=t-h;this.dec=this.dec===null?e:Math.max(this.dec-.02*(t-this.der.t),e);this.gigue=Math.max(this.gigue*.97,this.dec-e);this.ret+=(borne(.065+this.gigue*1.1,.085,.3)-this.ret)*.06;this.der=s;this.recu=h;this.file.push(s);if(this.file.length>14)this.file.shift();if(!this.hote)this.arrive(s);}
  // ───── côté invité ─────
  arrive(s){const j=this.j,S=j.surv,H=j.horde;for(const [id,r]of s.Z)if(!this.morts.has(id)&&!this.trouve(id)){const g=GENRES[r.type-7]||null,z=H.ajoute(r.x,r.z,{id,spe:g,type:r.type,rapide:r.rapide,cap:r.cap,rampe:false,perdu:r.perdu});z.eveil=1;if(r.rampe)z.rampe=1;}
    if(s.total){if(!S.V||S.n!==s.n)S.V={n:s.n,total:s.total};S.n=s.n;S.tues=s.tues;S.reste=Math.max(0,s.total-s.tues);}else{S.V=null;S.n=s.n;S.repos=s.repos;}const p=s.points-S.points;if(p>0){if(p<400&&s.total)S.gain={p,m:s.mult,t:j.t};S.points=s.points;}}
  // un zombie vivant suit ce que dit l'hôte ; faux : il n'y est plus
  place(z,dt){const Q=this.q;if(!Q)return true;const A=Q.a.Z.get(z.id),B=Q.b.Z.get(z.id);if(!A&&!B){z.sans=(z.sans||0)+dt;z.vit*=.9;return z.sans<.6;}z.sans=0;const X=A||B,Y=B||A,k=Q.k,N=k<.5?X:Y,H=this.j.horde,s=this.j.sons,W=this.j.W;z.pos[0]=mel(X.x,Y.x,k);z.pos[2]=mel(X.z,Y.z,k);z.pos[1]+=(W.sol(z.pos[0],z.pos[2])-z.pos[1])*Math.min(1,dt*12);z.cap=X.cap+tour(Y.cap-X.cap)*k;z.vit=Math.max(0,mel(X.vit,Y.vit,Math.min(1,k)));z.vie=N.vie*z.vie0;z.but=N.but;z.vise=N.moi?this.j.joueur:this.P;
    const at=X.att>=0&&Y.att>=X.att?Math.min(1,mel(X.att,Y.att,k)):N.att;if(z.att<0&&at>=0)H.crie(z,2);z.att=at;z.attG=N.g;const hu=N.hurle<0?-1:X.hurle>=0&&Y.hurle>=X.hurle?mel(X.hurle,Y.hurle,k):N.hurle;if(z.hurle>=0&&hu<0&&z.hurle<2.7)H.tait(z);if(z.hurle<.75&&hu>=.75)z.son=s.hurle(z.pos);if(z.hurle<1.6&&hu>=1.6)this.j.secousse=Math.max(this.j.secousse,.5*borne(1-z.loin/40,0,1));z.hurle=hu;if(z.enfle<0&&N.enfle>=0)s.enfle(z.pos);z.enfle=X.enfle>=0&&Y.enfle>=0?Math.min(1,mel(X.enfle,Y.enfle,k)):N.enfle;
    if(z.choc>0)z.choc-=dt;if(N.choc>z.choc+.12){z.choc=N.choc;z.chocT=N.ct;}if(N.rampe&&!z.rampe){z.rampe=.02;z.cri=.2;s.chute(z.pos);}if(z.rampe>0&&z.rampe<1)z.rampe=Math.min(1,z.rampe+dt/.62);const p=N.perdu&~z.perdu;if(p){z.perdu|=p;H.moignon(z,p);}z.pres+=((z.but<4.2?1:0)-z.pres)*Math.min(1,dt*2.6);return true;}
  vagues(dt){const S=this.j.surv;S.t+=dt;if(!S.V&&!this.der)S.repos=Math.max(0,S.repos-dt);const W=this.j.W,s=W.avance(this.j.joueur.pos[0],this.j.joueur.pos[2]);if(s>=0)this.j.s=s;}
  jette(g){this.dit({e:'l',p:g.p.map(r2),v:g.v.map(r2)});}
  touche(h,p,d,deg,po){this.dit({e:'t',...(po>1?{r:po}:{}),i:h.z.id,o:h.os,k:h.k,h:h.tete?1:0,q:v3.sub(p,h.z.pos).map(r2),d:d.map(r2),g:deg});}
  // ───── côté hôte ─────
  mort(z,imp,os,v){if(this.enjeu)this.dit({e:'m',i:z.id,p:imp.map(r2),o:os,v:v.map(r2),a:z.par??0,h:z.parTete?1:0,x:z.perdu});}
  blesse(n,de,roc){this.dit({e:'b',n:r2(n),p:de.map(r2),r:roc?roc.map(r2):0});}
  // ───── événements reçus ─────
  message(m){if(!this.actif)return;const j=this.j,H=j.horde,X=j.expl;switch(m.e){
    case'bonjour':if(m.v!==VERSION){this.ferme();j.menu();j.alerte('Les deux téléphones n’ont pas la même version du jeu. Fermez-le puis rouvrez-le sur chacun, avec Internet.');return;}this.maxZ=borne(m.z|0,6,20);j.salon.relie(this);return;
    case'adieu':this.perdu(true);return;
    case'carte':if(!this.hote)this.suitCarte(m.c);return;
    case'go':if(!this.hote){this.partie=m.n&255;j.difDuo(m.d);if(j.etat!=='menu')j.menu();this.suitCarte(m.c,true);}return;
    case'pret':if(this.hote)this.pret();return;case'rate':if(this.hote)this.rate();return;
    case'part':if(!this.hote)j.nouvelle();return;case'menu':if(!this.hote&&j.etat!=='menu'&&j.etat!=='charge')j.menu();return;
    case'pause':j.pause(true);return;case'reprise':if(j.etat==='pause')j.reprend(true);return;}
    if(!this.enjeu)return;const o=X.l[m.i];switch(m.e){
    case'l':j.gren.recue(trois(m.p),trois(m.v));return;case'g':j.gren.eclatee(trois(m.p));return;}
    if(this.hote)switch(m.e){
      case't':{const z=this.trouve(m.i);if(!z||z.mort||!(m.o>=0&&m.o<22))return;const p=v3.add(z.pos,trois(m.q)),d=v3.nor(trois(m.d));H.frappe({z,os:m.o|0,k:borne(+m.k||0,0,5),tete:!!m.h,t:0},p,d,borne(+m.g||0,0,420),1,borne(+m.r||1,1,4));j.sons.chair(p,!!m.h);return;}
      case'o':if(o)X.blesse(o,borne(+m.d||0,0,240),1);return;}
    else switch(m.e){
      case'm':{const z=this.trouve(m.i);this.morts.add(m.i);if(!z||z.mort||!(m.o>=0&&m.o<22))return;const p=m.x&~z.perdu&15;if(p){z.perdu|=p;H.moignon(z,p);}z.par=m.a;z.parTete=!!m.h;H.abat(z,trois(m.p),m.o|0,trois(m.v));if(Math.random()<.5)j.sons.grogne(z.pos,3,z.S?.voix);if(m.a===1){j.st.tues++;if(m.h)j.st.tetes++;j.marque(true);}return;}
      case'b':j.atteint(j.joueur,borne(+m.n||0,0,100),trois(m.p),Array.isArray(m.r)?m.r.map(v=>borne(+v||0,-12,12)):null);return;
      case'x':if(o)X.explose(o);return;case'f':if(o&&!o.mort&&!o.meche)X.prend(o);return;case'c':{const z=this.trouve(m.i??m.id);if(z&&z.mort)j.spe.eclate(z);return;}
      case'v':j.surv.annonce({n:m.n|0,total:m.t|0,spe:{colosse:m.c|0}});return;case'w':for(const i of m.r||[])if(X.l[i]?.mort)X.neuf(X.l[i]);j.surv.repoussee(m.p|0);return;
      case'fin':j.surv.points=m.p|0;j.surv.n=m.n|0;this.tues=m.k?.[0]|0;j.termine(false);return;}}
  // ───── fin de la liaison ─────
  // je pars : on prévient l'autre
  quitte(){this.dit({e:'adieu'});const l=this.lien;this.oublie();setTimeout(()=>l.ferme(true),250);}
  ferme(){const l=this.lien;this.oublie();l.ferme(true);}
  oublie(){const j=this.j;this.rendArme();this.actif=this.enjeu=false;j.duo=null;j.moi=0;j.yeux=j.proies=[j.joueur];document.body.classList.remove('lie');$('ami').hidden=$('secours').hidden=true;j.difDuo(null);j.salon.fini();}
  // l'autre est parti ou le Wi-Fi a lâché : l'hôte continue seul, l'invité revient au menu
  perdu(volontaire){if(!this.actif)return;const j=this.j,J=j.joueur,h=this.hote,enjeu=j.etat==='jeu'||j.etat==='pause',t=volontaire?'Votre partenaire a quitté la partie.':'La liaison avec votre partenaire est coupée.';if(h&&enjeu&&!j.fini&&(J.bas||J.mort)){if(J.mort)this.repos();else this.debout(50);}if(volontaire)this.lien.ferme(true);this.oublie();if(h&&enjeu)j.dit(t,'Vous continuez seul',4);else{if(j.etat!=='charge')j.menu();j.alerte(t);}}
  // ───── affichage ─────
  hud(){const j=this.j,P=this.P,J=j.joueur,e=$('ami'),a=this.avatar,V=j.M.VP;if(!a||!V||!this.enjeu)return;const vu=!j.fini&&!J.mort;if(e.hidden===vu)e.hidden=!vu;
    if(vu){const p=[a.pos[0],a.pos[1]+(P.bas?1.35:2.06),a.pos[2]],h=k=>V[k]*p[0]+V[4+k]*p[1]+V[8+k]*p[2]+V[12+k],w=h(3),x=h(0)/w,y=h(1)/w,L=innerWidth,T=innerHeight,ici=w>.2&&Math.abs(x)<.94&&Math.abs(y)<.86;let X,Y;if(ici){X=(x*.5+.5)*L;Y=(.5-y*.5)*T;}else{const g=tour(Math.atan2(p[0]-j.cam[0],-(p[2]-j.cam[2]))-J.lacet);X=L*.5+Math.sin(g)*Math.min(L*.21,T*.5);Y=T*.5-Math.cos(g)*T*.2;$('amif').style.transform=`rotate(${g}rad)`;}e.style.transform=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;const d=Math.round(loin(a.pos,J.pos)),et=P.mort?'Hors de combat':P.bas?'À terre · '+Math.ceil(P.bas)+' s':'Partenaire',k=et+(ici?1:0)+(d>12?d:0)+Math.ceil(P.vie)+(this.muet?1:0);if(k!==this.hk){this.hk=k;$('amin').textContent=et+(d>12?' · '+d+' m':'');$('amiv').style.width=(P.mort?0:P.bas?P.bas/A_TERRE*100:P.vie)+'%';e.classList.toggle('bas',!!P.bas);e.classList.toggle('mort',!!P.mort);e.classList.toggle('bord',!ici);}}
    // barre de secours : la même pour celui qui est à terre et celui qui relève
    const s=$('secours'),aide=P.bas&&!J.bas&&!J.mort&&loin(P.pos,J.pos)<PRES,m=j.fini?'':J.mort?'Retour à la fin de la vague':J.bas?this.rel>0?'Votre partenaire vous relève':'À terre · '+Math.ceil(J.bas)+' s':aide?'Vous relevez votre partenaire':'',r=J.bas?this.rel>0?this.rel:J.bas/A_TERRE:aide?P.rel:0;if(m!==this.hm){this.hm=m;s.hidden=!m;$('secourst').textContent=m;s.classList.toggle('vie',J.bas&&!(this.rel>0));$('secoursb').parentNode.hidden=!!J.mort;}if(m&&r!==this.hr){this.hr=r;$('secoursb').style.width=(r*100).toFixed(1)+'%';}
    const mu=this.recu&&this.h()-this.recu>1.2&&j.etat==='jeu';if(mu!==this.muet){this.muet=mu;$('faible').hidden=!mu;}}
}
