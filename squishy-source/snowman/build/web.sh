# Puts the web page together: web.sh
set -e; cd /tmp/w/sn; rm -rf web; mkdir web; cp -r /tmp/w/gb/lib /tmp/w/gb/sim.js /tmp/w/gb/audio.js web/; cp /tmp/w/eng/out/app.js /tmp/w/eng/out/film.js web/; cp toy.js index.html web/; cp out/* web/
python3 /mnt/project-files/gingerbread-squishy/merged/fix9.py web
