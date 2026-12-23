# Dernier Refuge
Jeu de tir réaliste : traverser une ville en ruine envahie de zombies et atteindre le refuge. Pensé pour téléphone Android (paysage), jouable au PC.

**Jouer : https://jpotron.github.io/dernier-refuge/** · **Application Android : https://github.com/jpotron/dernier-refuge/releases/latest**

- **Jouer sur PC** : `Jouer.bat` (http://localhost:8785). ZQSD, souris, clic gauche = tir, clic droit = zoom, Maj = courir, Échap = pause.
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
| `js/effets.js`, `sons.js` | feu, fumée, sang, impacts ; sons synthétisés |
| `js/jeu.js` | commandes, arme, parcours, difficulté, écrans |

## Refaire les ressources (`outils/`)
- Ville et lumière : `node outils/lumiere.js 33 <tmp> 1.25` (15 min environ ; <tmp> doit contenir `ciel0.npy`), puis `blender -b --python outils/images.py -- <tmp> assets lumiere`.
- Textures : `textures.py` ; zombies : `zombie.py` puis `zombie_peau.py` ; arme : `arme.py` ; mouvements : `animations.js` ; enseignes, calques, flammes : `atelier.html` avec `node serveur.js --atelier`.
- Essais sans jouer : ouvrir `/?test`, puis dans la console `await import('/outils/essai.js')` : `E.partie()` (pilote automatique), `E.planche()` (captures), `E.gpu()` (temps graphique).
- Ciel : `images.py … ciel` attend `belfast_sunset_puresky.hdr` (Poly Haven) dans <tmp>.
- Mise en ligne : commit puis `git push` ; le site et l'application se mettent à jour seuls. Application : voir `app-android/LISEZMOI.md`.
- Changer `VERSION` dans `sw.js` quand `assets/` change.
