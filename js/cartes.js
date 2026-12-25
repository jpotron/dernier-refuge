// Les cartes du jeu : tout ce qui change d'un lieu à l'autre (fichiers, parcours, portail, zombies, ambiance, textes).
const PI=Math.PI;
export const CARTES={
  ville:{nom:'La ville',lieu:'Coucher de soleil, rues et immeubles',f:{json:'ville.json',obj:'ville-objets.json',bin:'ville.bin',monde:'monde.bin',lum:'lumiere',sol:'soleil',ciel:'ciel'},
    accroche:'La ville est tombée. À 400 mètres d’ici, un refuge tient encore : traversez les rues, les morts vous y attendent.',charge:'Mise en place de la ville…',
    // p : portail (x, z du milieu) ; seuil : au nord de ce z, on est dans la dernière rue ; but : case du refuge d'où l'on mesure le chemin
    depart:[0,3,0],p:[38,-188.1],seuil:-150,but:[28,-188],fin:[39,-188],
    etapes:[[0,3,0,'Rue des Lilas'],[3,-94,PI/2,'Boulevard de la Gare'],[104,-98,PI/2,'Place centrale'],[125,-137,0,'La ruelle'],[122,-186,-PI/2,'Avenue du Refuge']],
    debut:['Rejoignez le refuge','Suivez la rue. Ils sont lents, mais ils sont partout.'],derniere:'Le refuge est au bout. Courez !',but_nom:'refuge',portail:['Le portail s’ouvre…','Tenez bon jusqu’à l’ouverture !'],ouvert:['Le portail est ouvert','Entrez !'],gagne:'Les portes du refuge se referment derrière vous. Vous avez survécu.',
    chrono:240,survie:{x:104,z:-96,l:Math.PI/2,nom:'Place centrale'},alarme:{etape:2,dans:-2,avant:3,p:[112,1,-79],titre:'Une alarme se déclenche !'},
    zombies:[[-1.5,-24,1],[2,-33,0,1],[-3,-46,1],[2.5,-58,0],[-1,-66,1],[.5,-76,0],[8,-92,1],[20,-93,0],[36,-96,1],[50,-91,0],[63,-95,1],[78,-97,0,1],[90,-90,1],[125,-131,1],[124.5,-147,0,1],[126,-158,1],[120,-181,1],[134,-181,0],[96,-187,1],[86,-187,0,1],[72,-191,1]],
    // caméra du menu : position, cap, puis les zombies qu'elle regarde
    menu:{cam:[2.2,1.55,-93.2],cap:PI/2-.16,z:[[17,-93.6,-1.5],[21.5,-96.8,-1.2],[26,-92.6,-1.9],[33,-95.5,-1.4],[40,-93,-1.6]]},
    panaches:[[60,-150,1],[-60,-60,1.2],[170,-60,1],[-40,-215,1.3],[90,-30,.9]],
    rendu:{fond:.85,ciel:.95,air:[.0019,34,.05,.72],oeil:[.26,.75,2.6,.30],ton:[1.72,1.58,1.14,.72],teinteO:[.92,1,1.10],teinteC:[1.03,1,.97],halo:.05},lum:{voile:.66,brA:[.165,.125,.088],brS:[1.05,.60,.27],dens:.0125,nuA:[.60,.52,.44],nuB:[2.1,1.30,.66],nuS:[.20,.18,.165],nuF:.22,toits:[.86,.70],rayons:.34,rayC:[1,.80,.55],hauts:[1.05,1,.92],mouil:0,propre:0,sol:[.10,.085,.07],fum:1},expo:[.42,.92,2.35],torche:[.25,2.3]},
  port:{nom:'Le port',lieu:'Nuit et pluie, conteneurs et hangar',f:{json:'port.json',obj:'port-objets.json',bin:'port.bin',monde:'port-monde.bin',lum:'port-lumiere',sol:'port-soleil',ciel:'port-ciel'},
    accroche:'Le dernier ferry attend au bout du quai. Avant lui : les conteneurs, un hangar noir, la pluie et les morts.',charge:'Mise en place du port…',
    depart:[-9,0,PI/2],p:[2,-93],seuil:-76,but:[-8,-93],fin:[3,-93],
    etapes:[[-9,0,PI/2,'Route des docks'],[54,0,PI/2,'Parc à conteneurs'],[75,-33,0,'Hangar 7'],[99,-84,-PI/2,'Quai de déchargement'],[31,-94.5,-PI/2,'L’embarcadère']],
    debut:['Rejoignez le ferry','Traversez les docks. Méfiez-vous des coins sombres.'],derniere:'Le ferry est au bout. Courez !',but_nom:'ferry',portail:['L’équipage ouvre la grille…','Tenez bon jusqu’à l’ouverture !'],ouvert:['La grille est ouverte','Embarquez !'],gagne:'Le ferry quitte le quai et la côte s’éloigne dans la pluie. Vous avez survécu.',
    chrono:210,survie:{x:66,z:-3,l:Math.PI/2,nom:'Parc à conteneurs'},alarme:{etape:2,dans:3,avant:6,p:[75,3,-37],titre:'L’alarme du hangar se déclenche !'},
    zombies:[[9,1.5,1],[17,-1,0],[27,2.4,0,1],[35,-.5,1],[44,1.5,0],[59.5,-4.4,1],[67.5,-10,0],[69,-18,1],[63,-27,0,1],[78,-27.6,1],[80,2.2,0],[92,-15.2,1],[77.6,-45,0,1],[79,-55,1],[73.6,-63,0],[87,-62,1],[95,-66,0,1],[97.5,-73,1],[92,-90,1],[82,-87.6,0],[71,-94,1],[58,-88,0,1],[52,-94.6,1],[40,-89,0],[34.5,-99,1]],
    menu:{cam:[33.6,1.6,2.6],cap:PI/2-.24,z:[[40.5,1.2,-1.6],[44,-1.2,-1.3],[47.5,2.4,-1.9],[52,-.6,-1.5],[57,1,-1.4]]},
    panaches:[[-70,70,1.3],[60,90,1.2],[150,50,1]],
    rendu:{fond:.72,ciel:.34,air:[.0035,34,.05,.5],oeil:[.13,.8,4.0,.12],ton:[1.3,1.42,1.28,.72],teinteO:[.96,1,1.05],teinteC:[1.01,1,.99],halo:.06},lum:{voile:.62,brA:[.036,.046,.062],brS:[.075,.105,.15],dens:.0155,nuA:[.050,.062,.085],nuB:[.17,.225,.32],nuS:[.030,.036,.050],nuF:.10,toits:[.72,.55],rayons:.07,rayC:[.62,.80,1],hauts:[1.0,1.0,.985],mouil:1,propre:1,sol:[.030,.034,.040],fum:.22},expo:[.54,1.05,3.3],torche:[1.1,3.9],pluie:1},
  vallee:{nom:'La vallée',lieu:'Petit matin, brume et sapins',f:{json:'vallee.json',obj:'vallee-objets.json',bin:'vallee.bin',monde:'vallee-monde.bin',lum:'vallee-lumiere',sol:'vallee-soleil',ciel:'vallee-ciel'},
    // matières propres à ce lieu, à la place de celles qu'il n'utilise pas (voir outils/geo.js) ; portee : au-delà, la brume cache tout
    couches:{3:'herbe',8:'rocaille',9:'sousbois',13:'feuillage',14:'enseignes-vallee'},portee:135,
    accroche:'L’autoroute est bloquée. Traversez la forêt et le village dans la brume : l’armée tient encore le tunnel.',charge:'Mise en place de la vallée…',
    depart:[-6,3.5,PI/2],p:[2,-138],seuil:-120,but:[-8,-138],fin:[3,-138],
    etapes:[[-6,3.5,PI/2,'Autoroute du Col'],[84,-21,0,'Station-service'],[90,-61,0,'Route forestière'],[69,-138,-PI/2,'Village de Valbrume'],[29,-139,-PI/2,'Le tunnel']],
    debut:['Rejoignez le tunnel','Tirez sur les voitures et les tonneaux en feu : ils explosent.'],derniere:'Le tunnel est au bout. Courez !',but_nom:'tunnel',portail:['Les soldats ouvrent la porte…','Tenez bon jusqu’à l’ouverture !'],ouvert:['La porte est ouverte','Entrez dans le tunnel !'],gagne:'La porte blindée se referme et la brume reste dehors. Vous avez survécu.',
    chrono:240,survie:{x:92,z:-40,l:Math.PI/2,nom:'Station-service'},alarme:{etape:1,dans:12,avant:6,p:[115,3,-39.5],titre:'L’alarme de la station se déclenche !'},
    zombies:[[7,-1.6,1],[14.5,4.6,1],[22,1.8,0,1],[30.5,7,1],[40,-2.2,0],[50,6.6,1],[62.5,-1.4,1],[66,8,0,1],[78.5,-5.4,1],[85,-13,0],[88,-27,1],[95,-37,0,1],[106.4,-37.4,1],[110.5,-46,1],[91,-52,0],[91.4,-66,1],[93.2,-85,0,1],[80.2,-106,1],[84.6,-124,0],[74,-138.6,1],[57,-138.8,1],[49,-136,0,1],[39.4,-146,1],[33,-139.4,0],[22,-136.6,1],[14.6,-141.2,0,1]],
    menu:{cam:[16.5,1.6,.9],cap:PI/2-.10,z:[[24,1.9,-1.6],[27.4,-3.2,-1.3],[31.6,1,-1.8],[37,-1.6,-1.5],[42.5,2.6,-1.4]]},
    panaches:[[104,2,1.4],[69,-3,.7],[25,6,.6]],
    rendu:{fond:.85,ciel:.95,air:[.0016,34,.05,.66],oeil:[.28,.75,2.6,.30],ton:[2.25,1.72,1.22,.66],teinteO:[.96,1,1.05],teinteC:[1.02,1,.97],halo:.05},lum:{voile:.74,brA:[.36,.39,.42],brS:[.46,.33,.19],dens:.0150,nuA:[.62,.66,.70],nuB:[1.7,1.35,.95],nuS:[.34,.37,.41],nuF:.30,toits:[1,1],rayons:.20,rayC:[1,.88,.68],hauts:[1.02,1,.97],mouil:.18,propre:.92,sol:[.10,.10,.08],fum:.8},expo:[.62,.98,2.2],torche:[.25,2.3]},
  hopital:{nom:'L’hôpital',lieu:'En intérieur, à la lampe torche',f:{json:'hopital.json',obj:'hopital-objets.json',bin:'hopital.bin',monde:'hopital-monde.bin',lum:'hopital-lumiere',sol:'hopital-soleil',ciel:'hopital-ciel'},
    couches:{1:'lino',2:'carreau',3:'email',5:'plafond',11:'murh',14:'enseignes-hopital'},
    accroche:'L’hôpital n’a plus de courant. Traversez-le à la lampe torche : un convoi attend derrière les urgences.',charge:'Mise en place de l’hôpital…',
    depart:[-9,0,PI/2],p:[-4,-59],seuil:-40,but:[-14,-59],fin:[-3,-59],
    etapes:[[-9,0,PI/2,'Hall d’accueil'],[31,4.6,PI/2,'Salle d’attente'],[66,-11,0,'Service de médecine'],[60,-46.6,0,'Bloc opératoire'],[48.6,-59,-PI/2,'Les urgences']],
    debut:['Rejoignez le convoi','Suivez les flèches vertes. Les bouteilles d’oxygène explosent.'],derniere:'La cour est au bout. Courez !',but_nom:'convoi',portail:['Les soldats ouvrent la grille…','Tenez bon jusqu’à l’ouverture !'],ouvert:['La grille est ouverte','Montez dans le convoi !'],gagne:'Le convoi s’éloigne, tous phares éteints, et l’hôpital disparaît dans la nuit. Vous avez survécu.',
    chrono:210,survie:{x:36,z:-59.4,l:-PI/2,nom:'Les urgences'},alarme:{etape:2,dans:12,avant:6,p:[71,2,-22.5],titre:'L’alarme incendie se déclenche !'},
    zombies:[[5,-1.6,1],[11,1.6,0,1],[19,-.6,1],[22.4,-4.6,1],[30.4,.4,0],[30.6,8.6,1],[37.4,3.9,0,1],[42.4,10,1],[47,5,1],[52.6,-4.6,0,1],[55,.2,1],[60.2,-7,0],[54.6,-12.6,1],[67,-17,1],[74.6,-16.4,0,1],[68,-24.4,1],[75,-31,1],[67,-34,0,1],[60.2,-38,1],[63.6,-46.4,0,1],[57,-55.6,1],[64.6,-60.6,1],[72.6,-59.4,0,1],[41.6,-59,1],[33.6,-62.4,0],[29,-59.4,1]],
    menu:{cam:[15.2,1.55,.7],cap:PI/2+.04,z:[[21.4,-.7,-1.6],[23.4,.9,-1.4],[26.2,-.2,-1.8],[29.4,.8,-1.5],[31.8,-.8,-1.6]]},
    // dedans : échos et ambiance d'intérieur ; vacille : néons qui s'allument par à-coups
    nb:.7, // couloirs étroits et obscurité : un tiers de zombies en moins
    dedans:1,vacille:[[8.4,4.0,.6],[32.4,2.7,0],[55.8,2.7,0],[35.4,2.7,8.4],[60,2.7,-15.6],[74.4,2.7,-12.6],[67.2,2.7,-27],[60,2.8,-40.2],[55.2,2.8,-60],[49.2,2.7,-59],[41.4,3.3,-59.4]],
    panaches:[[-40,-120,1.3],[60,-140,1.2]],
    rendu:{fond:.46,ciel:.34,air:[.004,30,.03,.4],oeil:[.14,.8,3.6,.12],ton:[1.45,1.46,1.2,.72],teinteO:[.96,1,1.04],teinteC:[1.01,1,.99],halo:.06},lum:{voile:.62,brA:[.016,.022,.026],brS:[.030,.044,.060],dens:.0135,nuA:[.050,.062,.085],nuB:[.17,.225,.32],nuS:[.030,.036,.050],nuF:.10,toits:[1,1],rayons:0,rayC:[.62,.80,1],hauts:[1.0,1.0,.985],mouil:.16,propre:1,sol:[.026,.028,.030],fum:.22},expo:[.62,1.15,2.9],torche:[1.7,1.5]}};
export const NOMS=Object.keys(CARTES);
