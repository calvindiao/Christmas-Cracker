# var.sh <n> <sed expression>: makes a variant v<n> that changes only toy.js
cd /tmp/w; rm -rf v$1; mkdir v$1; for f in out/*; do ln -s ../$f v$1/; done; rm v$1/toy.js; sed "$2" out/toy.js > v$1/toy.js
