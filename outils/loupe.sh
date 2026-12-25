# agrandit un morceau de capture : sh outils/loupe.sh <image> x,y,l,h [agrandissement] → captures/loupe.jpg
cd "$(dirname "$0")/.."; k=${3:-3}; IFS=, read x y w h <<< "$2"; MAX=25 node "../Moteur commun/outils/banc.mjs" "http://localhost:8785/outils/loupe.html?i=$1&r=$2&k=$k" $((w*k))x$((h*k)) attendre:500 photo:captures/loupe.jpg | grep -v "JOURNAL\|PHOTO"
