# var.sh <n> <sed 表达式>：做一个只改 toy.js 的变体 v<n>
cd /tmp/w; rm -rf v$1; mkdir v$1; for f in out/*; do ln -s ../$f v$1/; done; rm v$1/toy.js; sed "$2" out/toy.js > v$1/toy.js
