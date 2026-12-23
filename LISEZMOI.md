# Dernier Refuge
Jeu de tir réaliste : traverser un lieu envahi de zombies et atteindre un point sûr. Pensé pour téléphone Android (paysage), jouable au PC.

- **Deux cartes**, choisies dans le menu : *La ville* (coucher de soleil, jusqu'au refuge) et *Le port* (nuit et pluie, conteneurs, hangar, quai, jusqu'au ferry).
- **Deux armes**, échangées par un bouton en pleine partie : mitrailleuse 7,62 (puissante, bruyante, lourde) et pistolet 9 mm (moins puissant, précis, discret, marche plus rapide). Munitions illimitées.
- **Grenades** : trois au plus, une nouvelle toutes les 8 secondes. Garder le bouton appuyé pour voir la courbe et viser, relâcher pour lancer. Elles blessent aussi le joueur s'il est trop près.
- **Huit zombies différents** : peau, plaies, vêtements, taille et démarche varient. Certains boitent, rampent ou ont perdu un bras ; tirer dans les jambes les fait ramper.

**Jouer : https://jpotron.github.io/dernier-refuge/** · **Application Android : https://github.com/jpotron/dernier-refuge/releases/latest**

- **Jouer sur PC** : `Jouer.bat` (http://localhost:8785). ZQSD, souris, clic gauche = tir, clic droit = zoom, A ou molette = changer d'arme (1 et 2 aussi), G ou clic du milieu = grenade, Maj = courir, Échap = pause.
- **Téléphone, même wifi** : lancer `Jouer.bat`, puis ouvrir dans Chrome l'adresse affichée dans la fenêtre du serveur.

## Méthode : réaliste et fluide
Le moteur est maison (WebGL2, sans bibliothèque). Ce qui coûte cher est calculé d'avance sur le PC :
1. **Lumière** : soleil, ciel, rebonds et feux par lancer de rayons (`outils/lumiere.js`), rangés dans une image.
2. **Visibilité** : pour chaque case de 4 m, la liste des morceaux de ville visibles ; le reste n'est jamais dessiné.
3. En jeu, une seule passe d'image : reflets lus dans l'image précédente, ombres mobiles pour les zombies seulement.
4. **Résolution adaptative** : la finesse varie de 50 à 100 % pour garder 60 images par seconde. Trois niveaux (Légers, Moyens, Beaux), choisis selon la puce.

## Fichiers
| Fichier | Rôle |
|---|---|
| `js/moteur.js`, `shaders.js` | rendu 3D |
| `js/monde.js`, `bvh.js` | collisions, balles, chemin des zombies |
| `js/horde.js`, `perso.js` | comportement, animation et chute des zombies |
| `js/grenades.js` | visée, vol, rebonds et explosion des grenades |
| `js/effets.js`, `sons.js` | feu, fumée, sang, impacts ; sons synthétisés |
| `js/cartes.js` | tout ce qui change d'une carte à l'autre : fichiers, parcours, zombies, ambiance, textes |
| `js/armes.js` | réglages des armes : dégâts, cadence, recul, bruit, vitesse de marche |
| `js/jeu.js` | commandes, parcours, difficulté, écrans |

## Refaire les ressources (`outils/`)
- Ville et lumière : `node outils/lumiere.js 33 <tmp> 1.25` (15 min environ ; <tmp> doit contenir `ciel0.npy`), puis `blender -b --python outils/images.py -- <tmp> <chemin complet de assets> lumiere`.
- Port : `node outils/lumiere.js 24 <tmp> 1.6 port` (10 min environ), puis `images.py -- <tmp> <chemin complet de assets> carte port`. Brouillon en 1 min : `4 <tmp> 1 port`.
- Géométrie : `outils/ville.js` et `outils/port.js` (pièces communes dans `briques.js`). Une nouvelle carte = un fichier de géométrie, une entrée dans `js/cartes.js`, une vignette `icones/carte-….webp` et un bouton dans `index.html`.
- Textures : `textures.py` ; zombies : `zombie.py -- <tmp> z1` (2 min ; ajouter `maille` pour ne refaire que la forme) puis `zombie_peau.py -- <tmp> z1`, et copier bin, json et webp dans `assets/morts/` ; armes : `arme.py` (`… <assets> <tmp> arme`, `pistolet` ou `grenade`) ; mouvements : `animations.js` ; enseignes, calques, flammes : `atelier.html` avec `node serveur.js --atelier`.
- Essais sans jouer : ouvrir `/?test` (ou `/?test&carte=port`), puis dans la console `await import('/outils/essai.js')` : `E.partie()` (pilote automatique), `E.planche()` (captures), `E.gpu()` (temps graphique). `outils/film.js` : suite d'images d'une action ; `outils/vues.js` : zombies placés devant la caméra.
- Ciel : `images.py … ciel` attend `belfast_sunset_puresky.hdr` (Poly Haven) dans <tmp>.
- Mise en ligne : commit puis `git push` ; le site et l'application se mettent à jour seuls. Application : voir `app-android/LISEZMOI.md`.
- Changer `VERSION` dans `sw.js` quand `assets/` change. Si le format d'un fichier change, lui donner aussi un nouveau nom : les téléphones gardent l'ancien en mémoire.
