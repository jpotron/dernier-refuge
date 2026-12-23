// Application Android « Dernier Refuge » : affiche le jeu publié sur GitHub Pages en plein écran.
// Le jeu se met à jour tout seul : pas besoin de refaire l'APK quand il change.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationBar } from 'expo-navigation-bar';
import { WebView } from 'react-native-webview';

const URL_JEU = 'https://jpotron.github.io/dernier-refuge/';
const DEPART = URL_JEU + '?tactile=1'; // commandes tactiles, même si le téléphone a un stylet
const FOND = '#0d0b09';

// Touche retour : window.retour() dans js/jeu.js (pause, reprise, menu, puis message « quitter »).
const RETOUR = `(window.retour||function(){window.ReactNativeWebView.postMessage('quitter');})();true;`;
const PAUSE = `window.J&&J.etat==='jeu'&&J.pause();true;`;

export default function App() {
  const web = useRef(null);
  const [erreur, setErreur] = useState(false);
  const [cle, setCle] = useState(0);

  useEffect(() => {
    const retour = BackHandler.addEventListener('hardwareBackPress', () => {
      if (erreur) return false;
      web.current?.injectJavaScript(RETOUR);
      return true;
    });
    // Appel reçu, écran éteint, autre application : le jeu se met en pause.
    const etat = AppState.addEventListener('change', (e) => { if (e !== 'active') web.current?.injectJavaScript(PAUSE); });
    return () => { retour.remove(); etat.remove(); };
  }, [erreur]);

  const surMessage = useCallback((e) => {
    if (e.nativeEvent.data === 'quitter') BackHandler.exitApp();
  }, []);

  // Liens extérieurs éventuels : ouverts dans le navigateur, pas dans l'application.
  const autoriser = useCallback((req) => {
    if (req.url.startsWith(URL_JEU) || req.url.startsWith('about:') || req.url.startsWith('blob:') || req.url.startsWith('data:')) return true;
    Linking.openURL(req.url).catch(() => {});
    return false;
  }, []);

  const recommencer = useCallback(() => { setErreur(false); setCle((k) => k + 1); }, []);

  return (
    <View style={styles.fond}>
      <StatusBar hidden />
      <NavigationBar hidden />
      {erreur ? (
        <View style={styles.centre}>
          <Text style={styles.titre}>Dernier Refuge</Text>
          <Text style={styles.texte}>Le premier lancement a besoin d'Internet (Wi-Fi conseillé : environ 28 Mo).{'\n'}Ensuite, le jeu fonctionne aussi hors ligne.</Text>
          <Pressable style={styles.bouton} onPress={recommencer}>
            <Text style={styles.boutonTexte}>Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <WebView
          key={cle}
          ref={web}
          source={{ uri: DEPART }}
          style={styles.fond}
          containerStyle={styles.fond}
          javaScriptEnabled
          domStorageEnabled
          mediaPlaybackRequiresUserAction={false}
          setSupportMultipleWindows={false}
          overScrollMode="never"
          bounces={false}
          onMessage={surMessage}
          onShouldStartLoadWithRequest={autoriser}
          onError={() => setErreur(true)}
          onRenderProcessGone={recommencer}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: FOND },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  titre: { color: '#f3ead8', fontSize: 34, fontWeight: 'bold', marginBottom: 16 },
  texte: { color: '#d8cdb8', fontSize: 16, textAlign: 'center', lineHeight: 24, marginBottom: 24 },
  bouton: { backgroundColor: '#c4532a', borderRadius: 4, paddingHorizontal: 28, paddingVertical: 12 },
  boutonTexte: { color: '#ffffff', fontSize: 18, fontWeight: 'bold' },
});
