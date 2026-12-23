// Les cartes du jeu : tout ce qui change d'un lieu à l'autre (fichiers, parcours, portail, zombies, ambiance, textes).
const PI=Math.PI;
export const CARTES={
  ville:{nom:'La ville',lieu:'Coucher de soleil, rues et immeubles',f:{json:'ville.json',bin:'ville.bin',monde:'monde.bin',lum:'lumiere',sol:'soleil',ciel:'ciel'},
    accroche:'La ville est tombée. À 400 mètres d’ici, un refuge tient encore : à vous de traverser les rues, avec des munitions sans fin et des morts à chaque coin.',charge:'Mise en place de la ville…',
    // p : portail (x, z du milieu) ; seuil : au nord de ce z, on est dans la dernière rue ; but : case du refuge d'où l'on mesure le chemin
    depart:[0,3,0],p:[38,-188.1],seuil:-150,but:[28,-188],fin:[39,-188],
    etapes:[[0,3,0,'Rue des Lilas'],[3,-94,PI/2,'Boulevard de la Gare'],[104,-98,PI/2,'Place centrale'],[125,-137,0,'La ruelle'],[122,-186,-PI/2,'Avenue du Refuge']],
    debut:['Rejoignez le refuge','Suivez la rue. Ils sont lents, mais ils sont partout.'],derniere:'Le refuge est au bout. Courez !',but_nom:'refuge',portail:['Le portail s’ouvre…','Tenez bon jusqu’à l’ouverture !'],ouvert:['Le portail est ouvert','Entrez !'],gagne:'Les portes du refuge se referment derrière vous. Vous avez survécu.',
    alarme:{etape:2,dans:-2,avant:3,p:[112,1,-79],titre:'Une alarme se déclenche !'},
    zombies:[[-1.5,-24,1],[2,-33,0,1],[-3,-46,1],[2.5,-58,0],[-1,-66,1],[.5,-76,0],[8,-92,1],[20,-93,0],[36,-96,1],[50,-91,0],[63,-95,1],[78,-97,0,1],[90,-90,1],[125,-131,1],[124.5,-147,0,1],[126,-158,1],[120,-181,1],[134,-181,0],[96,-187,1],[86,-187,0,1],[72,-191,1]],
    // caméra du menu : position, cap, puis les zombies qu'elle regarde
    menu:{cam:[2.2,1.55,-93.2],cap:PI/2-.16,z:[[17,-93.6,-1.5],[21.5,-96.8,-1.2],[26,-92.6,-1.9],[33,-95.5,-1.4],[40,-93,-1.6]]},
    panaches:[[60,-150,1],[-60,-60,1.2],[170,-60,1],[-40,-215,1.3],[90,-30,.9]],
    lum:{brA:[.165,.125,.088],brS:[1.05,.60,.27],dens:.0125,nuA:[.60,.52,.44],nuB:[2.1,1.30,.66],nuS:[.20,.18,.165],nuF:.22,toits:[.86,.70],rayons:.34,rayC:[1,.80,.55],hauts:[1.05,1,.92],mouil:0,propre:0,sol:[.10,.085,.07],fum:1},expo:[.42,.92,2.35],torche:[.25,2.3]},
  port:{nom:'Le port',lieu:'Nuit et pluie, conteneurs et hangar',f:{json:'port.json',bin:'port.bin',monde:'port-monde.bin',lum:'port-lumiere',sol:'port-soleil',ciel:'port-ciel'},
    accroche:'Le dernier ferry attend au bout du quai. Entre lui et vous : un parc à conteneurs, un hangar plongé dans le noir, la pluie, et tous ceux qui n’ont pas pu embarquer.',charge:'Mise en place du port…',
    depart:[-9,0,PI/2],p:[2,-93],seuil:-76,but:[-8,-93],fin:[3,-93],
    etapes:[[-9,0,PI/2,'Route des docks'],[54,0,PI/2,'Parc à conteneurs'],[75,-33,0,'Hangar 7'],[99,-84,-PI/2,'Quai de déchargement'],[31,-94.5,-PI/2,'L’embarcadère']],
    debut:['Rejoignez le ferry','Traversez les docks. Méfiez-vous des coins sombres.'],derniere:'Le ferry est au bout. Courez !',but_nom:'ferry',portail:['L’équipage ouvre la grille…','Tenez bon jusqu’à l’ouverture !'],ouvert:['La grille est ouverte','Embarquez !'],gagne:'Le ferry quitte le quai et la côte s’éloigne dans la pluie. Vous avez survécu.',
    alarme:{etape:2,dans:3,avant:6,p:[75,3,-37],titre:'L’alarme du hangar se déclenche !'},
    zombies:[[9,1.5,1],[17,-1,0],[27,2.4,0,1],[35,-.5,1],[44,1.5,0],[59.5,-4.4,1],[67.5,-10,0],[69,-18,1],[63,-27,0,1],[78,-27.6,1],[80,2.2,0],[92,-15.2,1],[77.6,-45,0,1],[79,-55,1],[73.6,-63,0],[87,-62,1],[95,-66,0,1],[97.5,-73,1],[92,-90,1],[82,-87.6,0],[71,-94,1],[58,-88,0,1],[52,-94.6,1],[40,-89,0],[34.5,-99,1]],
    menu:{cam:[33.6,1.6,2.6],cap:PI/2-.24,z:[[40.5,1.2,-1.6],[44,-1.2,-1.3],[47.5,2.4,-1.9],[52,-.6,-1.5],[57,1,-1.4]]},
    panaches:[[-70,70,1.3],[60,90,1.2],[150,50,1]],
    lum:{brA:[.036,.046,.062],brS:[.075,.105,.15],dens:.0155,nuA:[.050,.062,.085],nuB:[.17,.225,.32],nuS:[.030,.036,.050],nuF:.10,toits:[.72,.55],rayons:.07,rayC:[.62,.80,1],hauts:[1.0,1.0,.985],mouil:1,propre:1,sol:[.030,.034,.040],fum:.22},expo:[.54,1.05,3.3],torche:[1.1,3.9],pluie:1}};
export const NOMS=Object.keys(CARTES);
