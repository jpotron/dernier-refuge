// Mode Survie : des vagues de plus en plus dures, des points, pas d'arrivée. On tient le plus longtemps possible.
import {borne,hasard} from './maths.js';
const PAUSE=8;   // secondes de répit entre deux vagues
const POINTS={normal:10,gonfle:25,hurleur:40,colosse:150},TETE=5,LONGUE=3;   // une série continue si le mort suivant arrive avant LONGUE secondes
export const PALIERS=[5,10,15];   // vagues à atteindre pour une, deux, trois étoiles
// composition de la vague n (nb : quantité selon la difficulté)
export function vague(n,nb=1){const s={gonfle:Math.min(4,n>1?1+(n-2>>1):0),hurleur:Math.min(3,n>2?1+((n-3)/3|0):0),colosse:n%5===0?Math.min(3,n/5):n>7&&n%3===2?1:0};const t=Math.round((6+3*n)*nb);return{n,total:Math.max(t,4+s.gonfle+s.hurleur+s.colosse),spe:s,ensemble:5+1.2*n,delai:Math.max(.3,1.6-.14*n),course:Math.min(.8,.02+.065*n),vie:Math.min(2.2,1+.05*(n-1)),vit:Math.min(1.35,1+.03*(n-1))};}
export class Survie{
  constructor(j){this.j=j;this.vide();}
  vide(){this.V=null;this.n=0;this.tues=0;this.points=0;this.repos=0;this.serie=0;this.tSerie=0;this.t=0;this.attente=0;this.reste=0;this.gain=null;}
  get actif(){return this.j.opt.mode!=='mission';}
  debute(){this.vide();this.repos=5;const C=this.j.C.survie;this.j.dit('Tenez bon',C.nom+'. La première vague arrive.',4);}
  // à deux : moitié plus de zombies, et un tiers de plus à la fois
  lance(){const j=this.j,V=vague(this.n+1,j.dif.nb*(j.hote?1.5:1));if(j.hote)V.ensemble*=1.35;this.attente=.4;this.partis={gonfle:0,hurleur:0,colosse:0};if(j.hote)j.duo.dit({e:'v',n:V.n,t:V.total,c:V.spe.colosse});this.annonce(V);}
  annonce(V){const j=this.j,s=V.spe;this.V=V;this.n=V.n;this.tues=0;this.t=0;j.dit('Vague '+this.n,s.colosse>1?s.colosse+' colosses arrivent':s.colosse?'Un colosse arrive':this.n===2?'Des gonflés s’en mêlent : gardez vos distances':this.n===3?'Une hurleuse approche : faites-la taire':V.total+' zombies',3.4);j.sons.radio();}
  // une vague repoussée : points, grenades, et les épaves lointaines redeviennent des voitures à faire sauter
  finie(){const j=this.j,p=50*this.n;this.points+=p;const L=j.expl.repare(j.yeux);if(j.hote)j.duo.dit({e:'w',p,r:L});this.repoussee(p);}
  repoussee(p){const j=this.j;this.V=null;this.repos=PAUSE;j.gren.n=3;j.gren.rech=0;j.duo?.repos();j.dit('Vague '+this.n+' repoussée','+'+p+' points. Grenades au complet, reprenez votre souffle.',4);}
  compte(){const j=this.j;for(const z of j.horde.l){if(!z.mort||z.compte)continue;z.compte=1;this.tues++;if(z.S&&this.partis)this.partis[z.genre]++;if(z.seul)continue;this.serie=this.tSerie>0?this.serie+1:1;this.tSerie=LONGUE;const m=this.mult,p=Math.round((POINTS[z.genre||'normal']+(z.parTete?TETE:0))*m);this.points+=p;this.gain={p,m,t:j.t};if(z.par===1&&j.duo)j.duo.tues++;}}
  // de ×1 à ×3 : un demi-point de plus tous les quatre morts d'affilée
  get mult(){return Math.min(3,1+(this.serie>>2)*.5);}
  // un zombie de plus, hors de vue, à quelques secondes de marche du joueur
  ajoute(){const j=this.j,H=j.horde,V=this.V,p=H.autour(17,36)||H.autour(30,56);if(!p)return;
    // les spéciaux arrivent au fil de la vague, jamais tous ensemble
    let spe;const part=(this.tues+H.actifs)/V.total;for(const g of['colosse','hurleur','gonfle']){const la=j.spe.combien(g),faits=this.partis[g]+la;if(!spe&&faits<V.spe[g]&&la<(g==='gonfle'?2:g==='colosse'&&this.n>14?2:1)&&part>=faits/V.spe[g]*.8+(g==='hurleur'?.12:0))spe=g;}
    const z=H.ajoute(p[0],p[1],{spe,course:V.course,rampe:false});z.eveil=1;z.vie*=spe==='colosse'?.55+.45*V.vie:V.vie;z.vie0=z.vie;z.vmax*=V.vit;}
  pas(dt){const j=this.j,H=j.horde,W=j.W,s=W.avance(j.joueur.pos[0],j.joueur.pos[2]);if(s>=0)j.s=s;this.t+=dt;this.tSerie-=dt;if(this.tSerie<=0)this.serie=0;this.compte();if(j.fini)return;
    if(!this.V){this.repos-=dt;if(this.repos<=0)this.lance();return;}
    const V=this.V;this.reste=Math.max(0,V.total-this.tues);if(!this.reste){this.finie();return;}
    // de loin, ils pressent le pas ; ceux qui sont trop loin, sans chemin ou bloqués sont retirés ici et remplacés plus près
    for(let i=H.l.length-1;i>=0;i--){const z=H.l[i];if(z.mort)continue;if(z.but>13)z.exc=Math.max(z.exc,.25);z.perd=z.but>5&&z.hurle<0&&(z.vit<.25||z.but>7&&!W.versJoueur(z.pos[0],z.pos[2]))?(z.perd||0)+dt:0;if(z.but>50||z.perd>3.5&&(z.perd>9||!j.yeux.some(J=>W.voit(J.oeil||j.cam,[z.J[9],z.J[10],z.J[11]]))))H.l.splice(i,1);}
    let n=0;for(const z of H.l)if(!z.mort)n++;const cap=Math.round(j.hote?Math.min(j.maxZ,j.duo.maxZ)*1.3:j.maxZ*1.15),vise=Math.min(cap,Math.round(V.ensemble*Math.sqrt(j.dif.nb)),this.reste);
    this.attente-=dt;if(j.ruee>0){j.ruee-=dt;this.attente-=dt;}if(this.attente<=0&&n<vise){this.attente=V.delai*hasard(.6,1.4);this.ajoute();}
    // les derniers se pressent : pas de cache-cache en fin de vague
    if(this.reste<=3)for(const z of H.l)if(!z.mort&&!z.S)z.exc=Math.max(z.exc,.5);}
  // sirène au début de chaque vague
  get sirene(){return this.V&&this.t<5?.12*borne((5-this.t)/2,0,1):0;}
}
