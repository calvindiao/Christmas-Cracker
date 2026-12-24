# snd.sh <web> <tag> <gestures...>  3 seeds per gesture
cd /home/user; W=$1; T=$2; shift 2
for g in "$@"; do for s in 1 2 3; do echo "$g $s"; done; done | xargs -P 2 -L 1 sh -c 'node scripts/e2e.mjs '$W' scripts/g_$0.json o/m_'$T'_$0_$1.wav $1' > /tmp/multi_$T.log 2>&1
