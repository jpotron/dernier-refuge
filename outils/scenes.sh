# sh outils/scenes.sh <nom> <niveau> <carte>
cd "$(dirname "$0")/.."; MAX=70 node "../Moteur commun/outils/banc.mjs" "http://localhost:8785/?carte=$3&q=$2" 1280x592 "const t=Date.now();while(window.J?.etat!=='menu'&&Date.now()-t<40000)await new Promise(r=>setTimeout(r,100));return (await import('/outils/scenes.js')).scenes('$1')" 2>&1 | grep -v "favicon\|vibrate" | cut -c1-900
