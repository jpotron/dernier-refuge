# parties jouées toutes seules : sh outils/parties.sh <carte> [mission|survie|duo] [niveau]
cd "$(dirname "$0")/.."; B="../Moteur commun/outils/banc.mjs"; A="const t=Date.now();while(window.J?.etat!=='menu'&&Date.now()-t<30000)await new Promise(r=>setTimeout(r,100));return J.etat"; q=${3:-basse}
case ${2:-mission} in
mission) MAX=75 node "$B" "http://localhost:8785/?test&carte=$1&q=$q" 640x300 "$A" "await import('/outils/essai.js');J.opt.mode='mission';J.nouvelle();const r=E.partie(420);J.scene(.016);return ['$1',r.fini,'vie '+r.vie,'t '+r.t,r.st,r.r.filter(x=>typeof x==='string'),J.M.gl.getError()]";;
survie) MAX=75 node "$B" "http://localhost:8785/?test&carte=$1&mode=survie&q=$q" 640x300 "$A" "return JSON.stringify(await (await import('/outils/bilan.js')).survie(['mitrailleuse'])).slice(0,600)";;
duo) MAX=100 node "$B" "http://localhost:8785/outils/duo.html?carte=$1&q=$q" 900x420 "const t=Date.now();while(!(window.D&&D.A&&D.B)&&Date.now()-t<40000)await new Promise(r=>setTimeout(r,200));await D.relie();await D.lance();const r=await D.partie();return JSON.stringify(r).slice(0,700)" photo:captures/duo-$1.jpg;; esac 2>&1 | grep -v "favicon\|vibrate\|^\"menu\"" | cut -c1-900
