// Rechargement : chaque arme a son chargeur (réserve illimitée). Tant qu'il n'est pas remis en place, on ne tire pas.
import {liss,mel,borne} from './maths.js';import {ARMES} from './armes.js';
const ID=[1,0,0,0,1,0,0,0,1];
// position interpolée en douceur entre des étapes [t,…valeurs]
const suit=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const A=K[i],B=K[i+1],u=liss(A[0],B[0],t);return A.slice(1).map((a,k)=>mel(a,B[k+1],u));};
const tourneX=(a,p)=>{const c=Math.cos(a),s=Math.sin(a);return{R:[1,0,0,0,c,-s,0,s,c],t:[0,p[1]-(c*p[1]-s*p[2]),p[2]-(s*p[1]+c*p[2])]};};
// gestes : arme (x,y,z, tangage, lacet, roulis), main gauche (x,y,z), bruits [instant, son, volume, hauteur]
const GESTES={
  mitrailleuse:{arme:[[0,0,0,0,0,0,0],[.36,-.035,.030,.02,.16,.10,-.30],[1.0,-.035,.020,.02,.13,.10,-.34],[1.7,-.035,.030,.02,.17,.10,-.32],[2.06,-.030,.018,.03,.12,.08,-.26],[2.36,-.01,.0,.035,.05,.03,-.10],[2.46,-.01,-.006,.055,.02,.02,-.07],[2.85,0,0,0,0,0,0]],
    main:[[0,0,0,0],[.16,-.03,-.05,.03],[.36,-.050,.135,.20],[.54,-.050,.180,.12],[.80,.005,-.085,.205],[.88,.005,-.085,.205],[1.14,-.16,-.56,.30],[1.32,-.16,-.56,.30],[1.66,.005,-.090,.205],[1.74,.005,-.085,.205],[1.94,-.050,.180,.12],[2.05,-.045,.135,.20],[2.34,0,0,0],[2.85,0,0,0]],
    capot:[[0,0],[.36,0],[.54,1.12],[1.90,1.12],[2.02,0],[2.85,0]],prise:.86,pose:1.70,plein:2.05,fin:2.85,bruits:[[.34,'clic',.5,.8],[.88,'clac',.5,1.1],[1.30,'bande',.5,1],[1.70,'clac',.6,.85],[1.80,'bande',.35,1.2],[2.02,'clac',.8,.7],[2.40,'culasse',.7,.8]]},
  pistolet:{arme:[[0,0,0,0,0,0,0],[.22,-.055,.088,-.030,.20,.30,-.62],[.80,-.055,.084,-.030,.20,.30,-.66],[.90,-.055,.104,-.032,.23,.30,-.64],[1.02,-.045,.066,-.012,.18,.18,-.36],[1.14,-.020,.030,.024,.12,.06,-.12],[1.5,0,0,0,0,0,0]],
    main:[[0,0,0,0],[.12,-.03,-.03,.01],[.40,-.15,-.42,.16],[.50,-.15,-.42,.16],[.80,-.004,-.150,.052],[.90,0,-.028,.009],[1.0,-.004,-.03,.015],[1.22,0,0,0],[1.5,0,0,0]],
    prise:.12,pose:.90,plein:.92,fin:1.5,bruits:[[.10,'clic',.5,1.25],[.88,'clac',.55,1.35],[1.12,'culasse',.55,1.25]]}};
export class Recharge{
  constructor(j){this.j=j;this.mv={};this.vide();}
  vide(){this.balles={};for(const n in ARMES)this.balles[n]=ARMES[n].chargeur;this.a=null;this.apres=false;this.att=0;}
  get n(){return this.balles[this.j.opt.arme];}get max(){return this.j.fus.chargeur;}
  get pret(){return!this.a&&this.n>0;}
  get libre(){const j=this.j;return j.etat==='jeu'&&!j.fini&&!j.chg&&!j.gren.geste;}
  // demandé par le joueur (bouton ou touche R), ou tout seul quand le chargeur est vide ; retenu pendant une grenade ou un changement d'arme
  demande(){if(this.a||this.n>=this.max)return false;if(!this.libre){this.apres=!!(this.j.gren.geste||this.j.chg);return false;}this.a={t:0,g:GESTES[this.j.opt.arme],k:0,vide:this.n===0};this.apres=false;this.j.arme.serie=0;return true;}
  // une grenade part ou l'arme change : le geste est interrompu ; il reprendra si le chargeur n'était pas encore en place
  coupe(reprendre){if(!this.a)return;this.apres=reprendre&&this.a.t<this.a.g.plein;this.a=null;}
  tire(){this.balles[this.j.opt.arme]--;}
  pas(dt){const a=this.a,j=this.j;if(a){a.t+=dt;while(a.k<a.g.bruits.length&&a.t>=a.g.bruits[a.k][0]){const[,s,g,v]=a.g.bruits[a.k++];if(s!=='culasse'||a.vide||j.opt.arme==='mitrailleuse')j.sons.mec(s,g,v);}if(a.t>=a.g.plein)this.balles[j.opt.arme]=this.max;if(a.t>=a.g.fin||j.fini)this.a=null;return;}
    if(!this.libre){this.att=0;return;}if(this.apres||this.n===0){this.att+=dt;if(this.att>.16){this.att=0;this.demande();}}else this.att=0;}
  // 0 → 1 pendant le geste (cercle autour du viseur et du bouton)
  get part(){return this.a?borne(this.a.t/this.a.g.fin,0,1):0;}
  arme(){return this.a?suit(this.a.g.arme,this.a.t):null;}
  // culasse du pistolet restée en arrière, chargeur vide
  get ouverte(){return this.j.opt.arme==='pistolet'&&(this.a?this.a.vide&&this.a.t<1.12:this.n===0);}
  // pièces mobiles : déplacement de chaque groupe dans le repère de l'arme, et groupes cachés
  pieces(M){const a=this.a,m=this.mv,mg=this.j.opt.arme==='mitrailleuse';m.brasG=m.capot=m.caisse=m.chargeur=null;m.sans='';m.bandes=mg?Math.min(11,this.n):11;if(!a)return m;const g=a.g,t=a.t,h=suit(g.main,t);m.brasG={R:ID,t:h};
    if(mg){m.capot=tourneX(suit(g.capot,t)[0],M.capot);const prise=suit(g.main,g.prise);if(t>g.prise&&t<g.pose)m.caisse={R:ID,t:h.map((v,i)=>v-prise[i])};if(t>g.prise&&t<1.23)m.bandes=0;else if(t>=1.23)m.bandes=11;
      m.bandeT=t>=1.23&&t<g.pose?m.caisse:null;}
    else{const x=M.axe;if(t<.50){const c=Math.max(0,t-g.prise),d=.25*c+4.9*c*c;if(t>g.prise)m.chargeur={R:ID,t:x.map(v=>v*d)};}else if(t<g.pose)m.chargeur={R:ID,t:h.map((v,i)=>v-suit(g.main,g.pose)[i])};}
    return m;}
}
