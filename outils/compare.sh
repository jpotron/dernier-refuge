# clarté (sombre/milieu/clair) de deux séries de vues : sh outils/compare.sh avant neuf
cd "$(dirname "$0")/.."; MAX=30 node "../Moteur commun/outils/banc.mjs" "http://localhost:8785/captures/" 400x300 "return (await import('/outils/compare-vues.js')).compare('$1','$2')" | grep -v JOURNAL | sed 's/],/],\n/g'
