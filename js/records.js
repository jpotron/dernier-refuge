// Meilleurs résultats par carte et par difficulté, gardés dans le téléphone.
export const duree=s=>{s=Math.floor(s);return Math.floor(s/60)+' min '+String(s%60).padStart(2,'0');};
export class Records{
  constructor(lire,ecrire){this.lire=lire;this.ecrire=ecrire;
    // premières versions : un seul temps par carte, sans la difficulté ; on le range en normal
    for(const [c,k]of[['ville','record'],['port','record.port'],['vallee','record.vallee']]){const t=+lire(k,0);if(t>0){if(!this.lit(c,'normal'))this.ecrit(c,'normal',{t,e:1});ecrire(k,0);}}}
  // t : temps en secondes ; e : étoiles
  lit(c,d){try{const r=JSON.parse(this.lire('temps.'+c+'.'+d,'null'));return r&&r.t>0?r:null;}catch{return null;}}
  ecrit(c,d,r){this.ecrire('temps.'+c+'.'+d,JSON.stringify(r));}
  // fin de partie réussie : garde le meilleur temps et le plus grand nombre d'étoiles
  pose(c,d,s,chrono){const a=this.lit(c,d),E=[[true,'Arrivé'],[!s.morts,'Sans mourir'],[s.t<=chrono,'En moins de '+duree(chrono).replace(' 00','')]],n=E.filter(x=>x[0]).length,rec=!a||s.t<a.t;this.ecrit(c,d,{t:rec?s.t:a.t,e:Math.max(n,a?.e||0)});return{record:rec,avant:a?.t,etoiles:E};}
}
