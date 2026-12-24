# multi.sh <web目录> <标签> <手势...>：每个手势 3 个种子，三个一组并行
cd /home/user; W=$1; T=$2; shift 2; rm -f o/m_${T}_*.wav
for g in "$@"; do for s in 1 2 3; do echo "$g $s"; done; done | xargs -P 4 -L 1 sh -c 'node scripts/e2e.mjs '$W' scripts/g_$0.json o/m_'$T'_$0_$1.wav $1' > /tmp/multi_$T.log 2>&1
grep -v 404 /tmp/multi_$T.log | grep -v '^o/.*clip 0 ' ; md5sum o/m_${T}_*.wav | awk '{print $1}' | sort | uniq -d | sed 's/^/重复文件 /'
