// Les armes. Réserve de munitions illimitée, mais il faut recharger ; chacune a son intérêt.
// chargeur : balles avant de recharger (durée et gestes dans recharge.js)
// cadence en s, degats par balle (tête ×4,2), disp : dispersion à froid / à chaud, bruit : distance où les dormeurs se réveillent
export const ARMES={
  // holo : viseur à point rouge ; vise[2] : l'arme se rapproche de l'œil quand on vise, pour que l'œil passe derrière la vitre
  assaut:{nom:'Fusil d’assaut',cal:'5,56 mm',f:'fusil-assaut2',holo:1,chargeur:30,cadence:.080,degats:33,disp:.0026,chauffe:.045,dispC:.0095,recul:.52,monte:.0046,ecart:.0032,bruit:34,marche:3.7,course:6.1,zoom:.60,zoomA:.60,flamme:.85,sec:.045,trait:2,son:'tirA',queue:4,vise:[-.104,.0438,.150],rx:.011,rz:.022,pivot:[.104,-.17,-.18],portee:170},
  mitrailleuse:{nom:'Mitrailleuse',cal:'7,62 mm',f:'mitrailleuse',chargeur:50,cadence:.085,degats:29,disp:.0045,chauffe:.055,dispC:.013,recul:.62,monte:.0052,ecart:.0042,bruit:38,marche:3.0,course:5.7,zoom:.70,zoomA:.74,flamme:1,sec:.05,trait:2,son:'tir',queue:5,vise:[-.060,.030],rx:.014,rz:.024,pivot:[.115,-.16,-.22],portee:160},
  pistolet:{nom:'Pistolet',cal:'9 mm',f:'pistolet9',chargeur:15,cadence:.165,degats:27,disp:.0022,chauffe:.05,dispC:.006,recul:.95,monte:.0068,ecart:.0026,bruit:15,marche:4.2,course:6.3,zoom:.66,zoomA:.62,flamme:.62,sec:.045,trait:3,son:'tirP',queue:0,vise:[-.060,.0585],rx:.062,rz:.017,pivot:[.060,-.19,-.30],portee:120},
  // plombs : projectiles par coup ; gerbe : demi-angle ; loin : plein effet jusqu'à [0] m, plus que la part [2] au-delà de [1] m ; tete : part du bonus à la tête ; po : poussée ; ressort : retour du recul
  fusil:{nom:'Fusil à pompe',cal:'calibre 12',f:'fusil',chargeur:6,cadence:.78,degats:24,plombs:9,gerbe:.046,loin:[8,26,.25],tete:.5,po:3.2,pompe:1,disp:.012,chauffe:0,dispC:0,recul:1.5,monte:.040,ecart:.010,ressort:7.5,croix:21,bruit:44,marche:3.6,course:6.0,zoom:.74,zoomA:.72,flamme:1.75,sec:.42,trait:1,auto:15,son:'tirF',queue:0,vise:[-.105,.078],rx:.058,rz:.050,pivot:[.105,-.17,-.20],portee:60}};
export const ORDRE=['assaut','mitrailleuse','fusil','pistolet'];
