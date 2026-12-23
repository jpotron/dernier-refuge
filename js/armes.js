// Les deux armes. Réserve de munitions illimitée, mais il faut recharger ; chacune a son intérêt.
// chargeur : balles avant de recharger (durée et gestes dans recharge.js)
// cadence en s, degats par balle (tête ×4,2), disp : dispersion à froid / à chaud, bruit : distance où les dormeurs se réveillent
export const ARMES={
  mitrailleuse:{nom:'Mitrailleuse',cal:'7,62 mm',f:'mitrailleuse',chargeur:50,cadence:.085,degats:29,disp:.0045,chauffe:.055,dispC:.013,recul:.62,monte:.0052,ecart:.0042,bruit:38,marche:3.0,course:5.7,zoom:.70,zoomA:.74,flamme:1,sec:.05,trait:2,son:'tir',queue:5,vise:[-.060,.030],rx:.014,rz:.024,pivot:[.115,-.16,-.22],portee:160},
  pistolet:{nom:'Pistolet',cal:'9 mm',f:'pistolet9',chargeur:15,cadence:.165,degats:27,disp:.0022,chauffe:.05,dispC:.006,recul:.95,monte:.0068,ecart:.0026,bruit:15,marche:4.2,course:6.3,zoom:.66,zoomA:.62,flamme:.62,sec:.045,trait:3,son:'tirP',queue:0,vise:[-.060,.0585],rx:.062,rz:.017,pivot:[.060,-.19,-.30],portee:120}};
export const ORDRE=['mitrailleuse','pistolet'];
