# Dernier Refuge : application Android
Petite application Expo qui affiche https://jpotron.github.io/dernier-refuge/ en plein écran, à l'horizontale. Le jeu se met à jour tout seul (`git push`) ; on ne refabrique l'APK que si ce dossier change.

- Compte Expo `potronjm`, projet `@potronjm/dernier-refuge`, paquet `com.potronjm.dernierrefuge`. La clé de signature est gardée par Expo.
- Touche retour : jeu → pause → reprise ; fin de partie → menu ; menu → quitter.
- Appareil photo (`CAMERA`) : sert seulement à lire les QR codes du mode « À deux », depuis la version 1.1.0 (`versionCode` 2). Avec un APK plus ancien, le jeu propose d'échanger les codes par message.
- Icônes : `E.icones()` de `outils/essai.js`, puis copier `captures/app-*.png` dans `assets/`.

Fabriquer (hors du disque E:, synchronisé, qui abîme `node_modules`) : copier ce dossier dans `%USERPROFILE%\refuge-app`, `npm ci`, puis `EAS_NO_VCS=1 eas build -p android --profile apk`. Augmenter `android.versionCode` dans `app.json` avant chaque nouvelle fabrication.
