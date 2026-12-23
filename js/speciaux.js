// Les zombies spéciaux : ce qui les distingue des autres, quand ils arrivent, ce qu'ils déclenchent.
import {borne,hasard} from './maths.js';
// type : numéro du corps ; vie : avant la difficulté ; corps, tete, expl : part des dégâts reçus (balles au corps, à la tête, explosions)
// ray : encombrement ; pres, coup, arret : distances d'attaque, de coup porté, d'arrêt ; poids : compte pour tant de zombies dans la troupe
// gab : corpulence par rapport aux autres (bas du tronc, buste, bras, avant-bras, cuisse, mollet, tête)
export const SPE={
  colosse:{type:8,nom:'Un colosse',astuce:'Les balles l’arrêtent à peine : grenades et voitures !',vie:1100,corps:.7,tete:.6,expl:1.8,roc:1,masse:9,ray:.60,pres:1.95,coup:2.4,arret:1.35,geste:1.2,deg:[18,25],vit:[1.15,1.4],ech:[1,1.04],voix:.56,portee:1.80,ep:1.45,poids:3,gab:[1.2,1.45,1.75,1.6,1.4,1.45,1.15]},
  hurleur:{type:9,nom:'Une hurleuse',astuce:'Son cri attire tous les autres : tuez-la d’abord',vie:75,corps:1,tete:1,expl:1.2,hurle:1,masse:1,ray:.34,deg:[5,9],vit:[1.3,1.6],ech:[.98,1.02],voix:1.3,portee:1.35,ep:.9,poids:1,gab:[.92,.9,.85,.9,.85,.85,1.02]},
  gonfle:{type:10,nom:'Un gonflé',astuce:'Il éclate en mourant : jamais de près',vie:125,corps:1,tete:1,expl:1.4,creve:1,masse:2.4,ray:.46,deg:[8,13],vit:[.85,1.15],ech:[.99,1.04],voix:.74,portee:1.45,ep:1.35,poids:1,gab:[1.5,1.32,1.3,1.1,1.25,1.1,1.05]}};
// ce que projette le ventre d'un gonflé : même souffle que les explosions, mais ni feu ni réaction en chaîne sur les voitures
const VENTRE={R:5.2,deg:250,rj:4.4,dj:42,ro:0,do:0,k:.7,chair:1};
// où ils apparaissent, en part du chemin ; [rare] : pas en facile, [dur] : seulement en cauchemar
const PLAN=[['gonfle',.15],['hurleur',.25],['gonfle',.36,'rare'],['colosse',.46],['hurleur',.56],['gonfle',.64],['colosse',.70,'dur'],['gonfle',.74,'rare'],['hurleur',.80],['gonfle',.86,'dur']];
export class Speciaux{
  constructor(j){this.j=j;this.plan=[];this.file=[];}
  vide(){this.plan=[];this.file=[];this.garde=false;this.gros=null;}
  // prépare la partie : départ à a mètres, chemin de fin mètres
  prepare(a,fin){this.vide();this.fin=fin;const d=this.j.opt.dif;this.plan=PLAN.filter(p=>p[2]==='rare'?d!=='facile':p[2]==='dur'?d==='cauchemar':true).map(([g,p])=>[g,(p+hasard(-.025,.025))*fin]).filter(p=>p[1]>a+8);}
  combien(g){let n=0;for(const z of this.j.horde.l)if(z.genre===g&&!z.mort)n++;return n;}
  // le colosse qui attend devant le refuge : au large, tourné vers la rue
  gardien(d0,d1){const j=this.j,H=j.horde,W=j.W;let b=null,bl=-1;for(let i=0;i<14;i++){const p=H.place(d0,d1,i<9);if(!p)continue;let l=0;for(let k=0;k<8;k++){const a=k*.785;for(let r=.5;r<3.1;r+=.5){if(!W.libre(p[0]+Math.sin(a)*r,p[1]+Math.cos(a)*r))break;l++;}}if(l>bl){bl=l;b=p;}}if(!b)return false;const J=j.joueur.pos;H.ajoute(b[0],b[1],{spe:'colosse',dort:true,cap:Math.atan2(J[0]-b[0],J[2]-b[1])});return true;}
  pas(dt){const j=this.j,H=j.horde;
    // les ventres crevés, l'un après l'autre
    for(let i=this.file.length-1;i>=0;i--){const f=this.file[i];if((f.t-=dt)<=0){this.file.splice(i,1);this.eclate(f.z);}}
    // le colosse blessé ou tout proche : sa vie s'affiche
    this.gros=null;for(const z of H.l){if(!z.S||z.mort)continue;if(z.S.roc&&(j.t-(z.touche||-9)<5||z.loin<22&&!z.dort)&&z.loin<60&&(!this.gros||z.loin<this.gros.loin))this.gros=z;
      // première rencontre : on dit ce que c'est
      if(!z.vu&&z.loin<34&&!j.fini&&j.t>(j.ditFin||0)){const J=j.joueur,x=z.pos[0]-J.pos[0],w=z.pos[2]-J.pos[2];if((x*J.dir[0]+w*J.dir[2])/(z.loin||1)>.75&&j.W.voit(j.cam,[z.J[9],z.J[10],z.J[11]])){z.vu=1;j.rencontre(z.genre,z.S);}}}}
  // parcours normal : a = mètres faits
  parcours(a){const j=this.j,H=j.horde;while(this.plan.length&&this.plan[0][1]<a-14)this.plan.shift();const p=this.plan[0];if(p&&a>p[1]-34&&!(j.siege>0)){if(this.combien(p[0])>=(p[0]==='gonfle'?2:1))this.plan.shift();else{const q=H.place(Math.max(a+15,p[1]-10),Math.min(this.fin-10,p[1]+18));if(q){this.plan.shift();const z=H.ajoute(q[0],q[1],{spe:p[0]});z.eveil=1;}}}
    if(!this.garde&&a>this.fin-92)this.garde=this.gardien(this.fin-27,this.fin-13);}
  // un gonflé meurt : son ventre lâche un instant plus tard
  creve(z){if(z.creve)return;z.creve=1;if(!this.j.invite)this.file.push({z,t:hasard(.05,.14)});}
  eclate(z){const j=this.j;if(j.hote)j.duo.dit({e:'c',id:z.id});const p=[z.J[6],z.J[7],z.J[8]],o=z.T.t0[2];z.gv=.70;z.nP=4;z.plaies.set([o[0],o[1]-.02,o[2]+.24,.34],0);z.plaies.set([o[0]+.05,o[1]-.16,o[2]+.20,.24],4);z.plaies.set([o[0]-.08,o[1]+.12,o[2]+.18,.20],8);for(const b of[1,2])if(!(z.perdu&b)&&Math.random()<.45){z.perdu|=b;j.horde.moignon(z,b);}j.expl.boum(p,{...VENTRE,z},undefined,z.par??0);if(z.pantin)j.horde.corps.souleve(z,[hasard(-1.5,1.5),2.4,hasard(-1.5,1.5)]);}
  // le cri de la hurleuse : tout le monde se réveille, accourt, et d'autres arrivent
  appel(z){const j=this.j,H=j.horde;H.bruit(z.pos,60);for(const o of H.l)if(!o.mort&&!o.dort&&o!==z&&!o.S?.roc&&Math.hypot(o.pos[0]-z.pos[0],o.pos[2]-z.pos[2])<48)o.exc=hasard(4,5.5);j.ruee=Math.max(j.ruee||0,2.5);j.secousse=Math.max(j.secousse,.5*borne(1-z.loin/40,0,1));}
}
