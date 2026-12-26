# Dernier Refuge
Jeu de tir réaliste : traverser un lieu envahi de zombies et atteindre un point sûr. Pensé pour téléphone Android (paysage), jouable au PC.

- **Cinq cartes**, choisies dans le menu : *L'avant-poste* (base militaire dans la montagne enneigée, en plein soleil, soldats alliés et hélicoptères, jusqu'à l'héliport), *La ville* (coucher de soleil, jusqu'au refuge), *Le port* (nuit et pluie, conteneurs, hangar, quai, jusqu'au ferry), *La vallée* (brume du matin, autoroute, station-service, forêt, village, jusqu'au tunnel) et *L'hôpital* (en intérieur, dans le noir, à la lampe torche : hall, couloirs, chambres, bloc opératoire, morgue, urgences, jusqu'au convoi).
- **Quatre armes**, échangées par un bouton en pleine partie : fusil d'assaut 5,56 (viseur holographique à point rouge, précis et maniable), mitrailleuse 7,62 (puissante, bruyante, lourde), fusil à pompe calibre 12 (neuf plombs par coup, dévastateur de près, faible de loin) et pistolet 9 mm (moins puissant, précis, discret, marche plus rapide). Réserve illimitée, mais il faut **recharger** : 30 balles puis 2 secondes pour le fusil d'assaut, 50 balles puis 3 secondes pour la mitrailleuse, 15 balles puis 1,5 seconde pour le pistolet, 6 cartouches glissées une par une pour le fusil à pompe. On ne tire pas pendant le rechargement ; seul le fusil à pompe peut l'interrompre, avec les cartouches déjà en place.
- **Explosions** : voitures, bus, camions, pompes à essence tonneaux en feu et bouteilles d'oxygène explosent sous les balles et les grenades. Une voiture prend d'abord feu, puis saute. Les explosions s'enchaînent et blessent aussi le joueur.
- **Grenades** : trois au plus, une nouvelle toutes les 8 secondes. Garder le bouton appuyé pour voir la courbe et viser, relâcher pour lancer. Elles blessent aussi le joueur s'il est trop près.
- **Huit zombies différents** : peau, plaies, vêtements, taille et démarche varient. Certains boitent, rampent ou ont perdu un bras ; tirer dans les jambes les fait ramper.
- **Trois zombies spéciaux** : le *colosse* (très résistant aux balles, craint les explosions, garde toujours l'arrivée), la *hurleuse* (son cri réveille et attire toute la troupe) et le *gonflé* (éclate en mourant ou au contact).
- **Trois modes** : *Mission* (traverser la carte jusqu'à l'arrivée) et *Survie* (des vagues de plus en plus dures sur la même carte, sans arrivée ; des points par zombie, multipliés jusqu'à trois quand on enchaîne ; huit secondes de répit entre deux vagues ; étoiles aux vagues 5, 10 et 15), et *À deux* (la Survie en équipe, chacun sur son téléphone).
- **À deux** : les deux téléphones sont sur le même Wi-Fi (ou l'un au partage de connexion de l'autre) et se relient directement en se montrant deux QR codes ; ni serveur, ni compte. Points communs, moitié plus de zombies. Un joueur sans vie tombe à terre 30 secondes avec son pistolet : l'autre le relève en restant tout près 4 secondes. Sinon il revient à la fin de la vague. La partie s'arrête quand les deux sont tombés.
- **Records** : meilleur temps par carte et par difficulté, affiché dans le menu, avec trois étoiles (arriver, ne pas mourir, aller vite) ; en Survie, meilleur nombre de points.

**Jouer : https://jpotron.github.io/dernier-refuge/** · **Application Android : https://github.com/jpotron/dernier-refuge/releases/latest**

- **Jouer sur PC** : `Jouer.bat` (http://localhost:8785). ZQSD, souris, clic gauche = tir, clic droit = zoom, R = recharger, A ou molette = changer d'arme (1, 2, 3 et 4 aussi), G ou clic du milieu = grenade, Maj = courir, Échap = pause.
- **Téléphone, même wifi** : lancer `Jouer.bat`, puis ouvrir dans Chrome l'adresse affichée dans la fenêtre du serveur.

## Méthode : réaliste et fluide
Le moteur est maison (WebGL2, sans bibliothèque). Ce qui coûte cher est calculé d'avance sur le PC :
1. **Lumière** : soleil, ciel, rebonds et feux par lancer de rayons (`outils/lumiere.js`), rangés dans une image.
2. **Visibilité** : pour chaque case de 4 m, la liste des morceaux de ville visibles ; le reste n'est jamais dessiné.
3. En jeu, les ombres nettes du soleil (ou de la lune) sont dessinées autour du joueur et refaites seulement quand il s'est éloigné ou qu'un objet a explosé ; au-delà, on garde l'ombre calculée d'avance. Reflets des flaques lus dans l'image précédente.
   Tout est calculé en vraie lumière, puis converti pour l'écran à la fin (œil qui s'habitue, halos, rayons dans l'air) ; joints et pavés sont creusés aux niveaux Beaux et Ultra.
4. **Résolution adaptative** : la finesse varie de 50 à 100 % pour garder 60 images par seconde. Quatre niveaux (Légers, Moyens, Beaux, Ultra), choisis selon la puce ; si le téléphone peine quand même, le jeu prend le niveau du dessous au lancement suivant.

## Fichiers
| Fichier | Rôle |
|---|---|
| `moteur/` | moteur 3D commun à tous les jeux : **ne pas modifier ici**, voir « Moteur commun » plus bas |
| `js/moteur.js`, `shaders.js` | rendu propre à ce jeu, bâti sur le moteur commun |
| `js/monde.js`, `bvh.js` | collisions, balles, chemin des zombies |
| `js/horde.js`, `perso.js` | comportement, animation et chute des zombies |
| `js/speciaux.js` | zombies spéciaux : réglages, moment d'arrivée, cri, éclatement |
| `js/survie.js` | mode Survie : composition des vagues, points, arrivée des zombies autour du joueur |
| `js/duo.js` | partie à deux : positions 20 fois par seconde, événements, secours, vue du joueur hors de combat |
| `js/liaison.js`, `qr.js`, `salon.js` | liaison directe entre les téléphones (WebRTC, sans serveur), dessin et lecture des QR codes, écran de connexion |
| `js/records.js` | meilleurs temps et étoiles, gardés dans le téléphone |
| `js/grenades.js` | visée, vol et rebonds des grenades |
| `js/explosifs.js` | ce qui explose (résistance, souffle, réactions en chaîne) et souffle commun à toutes les explosions |
| `js/recharge.js` | chargeurs, gestes et durées du rechargement |
| `js/effets.js`, `sons.js` | feu, fumée, sang, impacts ; sons synthétisés |
| `js/escouade.js` | soldats alliés de l'avant-poste (Mission) : chemin suivi, tirs, sentinelles de la grille |
| `js/helico.js` | hélicoptères de l'avant-poste : ronde, rotors, neige soulevée, bruit |
| `js/cartes.js` | tout ce qui change d'une carte à l'autre : fichiers, parcours, zombies, ambiance, textes |
| `js/armes.js` | réglages des armes : dégâts, cadence, recul, bruit, vitesse de marche |
| `js/jeu.js` | commandes, parcours, difficulté, écrans |

## Moteur commun
`moteur/` est une copie de `E:\JM\Claude\Moteur commun\moteur`. On corrige là-bas, puis `node outils/partage.mjs copie refuge` (dans « Moteur commun ») met la copie à jour. Ambiance de chaque carte : `rendu` dans `js/cartes.js` (`fond` lumière des ombres, `ciel`, `air` rayons, `oeil` adaptation, `ton` [clarté, contraste, couleur, bords sombres], teintes).

## Contrôler après un changement du rendu
Serveur `node serveur.js --atelier`, puis (chacun moins d'une minute) : `sh outils/vues.sh <nom> <niveau>` six vues de chaque carte, toujours les mêmes, dans `captures/` ; `sh outils/compare.sh <nom1> <nom2>` compare leur clarté ; `sh outils/scenes.sh <nom> <niveau> <carte>` tir, explosion, épave, blessure, portail ; `sh outils/parties.sh <carte> mission|survie|duo` parties jouées toutes seules ; `sh outils/cartes-suite.sh` changement de carte ; `sh outils/vitesse.sh index.html <niveau> <carte>` temps de la puce graphique (`R=relief:0,rayons:0` devant pour couper un effet) ; `sh outils/gros.sh` et `bash outils/loupe.sh` pour regarder de près.

## Refaire les ressources (`outils/`)
- Ville et lumière : `node outils/lumiere.js 33 <tmp> 1.25` (15 min environ ; <tmp> doit contenir `ciel0.npy`), puis `blender -b --python outils/images.py -- <tmp> <chemin complet de assets> lumiere`.
- Port : `node outils/lumiere.js 24 <tmp> 1.6 port` (10 min environ), puis `images.py -- <tmp> <chemin complet de assets> carte port`. Brouillon en 1 min : `4 <tmp> 1 port`.
- Vallée : même chose avec `26 <tmp> 2.2 vallee` (5 min environ). Ses matières propres (herbe, sous-bois, roche, feuillage, panneaux) prennent la place de couches qu'elle n'utilise pas : voir `couches` dans `js/cartes.js` et `W.rem` dans `outils/vallee.js`. Feuillages et panneaux : `outils/feuillage.html` avec `node serveur.js --atelier`.
- Hôpital : même chose avec `24 <tmp> 1.6 hopital`. Matières propres (lino, carreau, plafond, murh, email) : `textures.py -- <photos> <sortie> lino,carreau,…` ; panneaux et affiches : `outils/enseignes-hopital.html` avec `node serveur.js --atelier`. Dans `js/cartes.js` : `dedans` (échos, bruits d'intérieur, lampe réglée selon la distance), `vacille` (néons qui grésillent), `nb` (part de zombies).
- Avant-poste (aucun Blender) : `node outils/lumiere.js 128 <tmp> 1 avantposte` (1 min environ), puis `python3 outils/images_pil.py <tmp> avantposte` (demande numpy, scipy et Pillow). Matières propres (neige, piste, roche, gabion), sapins, drapeau et panneaux : `python3 outils/textures_neige.py`. Montagnes au loin : `node outils/montagnes.js avantposte`. Dans `js/cartes.js` : `neige` (neige sur les objets, flocons, bruit des pas), `loin` (montagnes), `soldats` (alliés), `panaches` (fumées noires).
- Après chaque calcul d'une carte : `node outils/objets.js ville|port|vallee|hopital|avantposte`, qui repère les voitures, tonneaux et bouteilles à faire exploser. Pour en ajouter un type : `W.marque(…)` dans la géométrie et une ligne dans `TYPES` de `js/explosifs.js`.
- Géométrie : `outils/ville.js`, `outils/port.js`, `outils/vallee.js`, `outils/hopital.js` et `outils/avantposte.js` (pièces communes dans `briques.js`). Après toute retouche : `node outils/controle.js <carte>` (30 s environ ; `300 1500` à la suite pour aller plus vite) liste les faces à l'envers, les trous vers le vide, les surfaces superposées, les pièces qui flottent, les murs qu'on traverse et les obstacles invisibles ; il recalcule aussi la longueur des parcours. Puis recalculer la lumière de la carte, même si une pièce commune seule a changé. Une nouvelle carte = un fichier de géométrie, une entrée dans `js/cartes.js`, une vignette `icones/carte-….webp` et un bouton dans `index.html`.
- Textures : `textures.py` ; zombies : `zombie.py -- <tmp> z1` (de `z1` à `z11`, les trois derniers étant les spéciaux ; 2 min ; ajouter `maille` pour ne refaire que la forme) puis `zombie_peau.py -- <tmp> z1`, et copier bin, json et webp dans `assets/morts/` ; armes : `arme.py` (`… <assets> <tmp> arme`, `pistolet`, `fusil` ou `grenade`, donne `mitrailleuse.*`, `pistolet9.*`, `fusil.*`, `grenade.*`) ; fusil d'assaut : `node outils/assaut.js`, casque et sac des soldats : `node outils/equipement.js` (formes communes dans `outils/forge.js`, sans Blender) ; mouvements : `animations.js` ; enseignes, calques, flammes : `atelier.html` avec `node serveur.js --atelier`.
- Essais sans jouer : ouvrir `/?test` (ou `/?test&carte=port`, `vallee`, `hopital`, `avantposte`), puis dans la console `await import('/outils/essai.js')` : `E.partie()` (pilote automatique), `E.planche()` (captures), `E.gpu()` (temps graphique). `outils/bilan.js` : parties complètes, avec l'origine des dégâts reçus ; `survie(['mitrailleuse'])` joue la Survie jusqu'à la mort du pilote (ajouter `&mode=survie` à l'adresse). `outils/film.js` : suite d'images d'une action ; `outils/vues.js` : zombies placés devant la caméra.
- Essais à deux sur un seul PC : ouvrir `/outils/duo.html` (`?carte=port`…), puis `await D.relie(); await D.lance(); await D.partie()` : deux jeux côte à côte, Wi-Fi simulé (retard et pertes dans `D.R`). `D.cameras(); await D.branche()` : vraie liaison, QR codes filmés par une fausse caméra ; `D.anime()` pour voir tourner. `D.cameras(); await D.pannes()` : caméra coupée, refusée, occupée, absente ou sans image chez celui qui crée la partie, et ce que l'écran montre à chaque fois.
- **Caméra du mode à deux** (`js/salon.js`) : rendue quand on quitte le jeu, rouverte au retour ; en cas de refus ou de panne, un bouton prend sa place. Le second code visé avec l'appareil photo du téléphone s'ouvre dans un nouvel onglet, qui le passe à celui de la partie (pas possible si la partie est dans l'application : un message l'explique).
- **À deux, l'hôte décide** des zombies, des explosions, des vagues et des points ; chacun est maître de son propre personnage. Changer `VERSION` dans `js/liaison.js` si les messages échangés changent de forme.
- Survivant (`z12`) : `zombie.py -- <tmp> z12`, puis `survivant_peau.py -- <tmp> z12`. Soldat allié (`z13`) : même corps, tenue repeinte par `python3 outils/soldat_peau.py`.
- Ciel : `images.py … ciel` attend `belfast_sunset_puresky.hdr` (Poly Haven) dans <tmp>.
- Hauteurs des joints et des bosses (`assets/tex/h/`) : `blender -b --factory-startup --python outils/hauteurs.py`, à refaire si une image de relief `…n.webp` change. Profondeur de chaque matière : `CREUX` dans `js/moteur.js`.
- Mise en ligne : commit puis `git push` ; le site et l'application se mettent à jour seuls. Application : voir `app-android/LISEZMOI.md`.
- Logo : photo prise dans le jeu (`outils/logo.js`), puis `outils/logo.py`, qui fabrique toutes les tailles.
- À chaque publication : changer `VERSION` dans `sw.js` et `data-version`, `data-date` dans `index.html`. `LOURD` (dans `sw.js`) ne change que si un fichier déjà existant de `assets/` ou une vignette de carte dans `icones/` change (l'icône du jeu, elle, est toujours reprise avec `VERSION`) ; les nouveaux fichiers s'ajoutent simplement à la liste `GROS`. Si le format d'un fichier change, lui donner aussi un nouveau nom : les téléphones gardent l'ancien en mémoire.
