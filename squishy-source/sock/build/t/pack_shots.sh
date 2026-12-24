# pack_shots.sh <web> <out dir>
cd /tmp/w; W=$1; O=$2; mkdir -p $O; rm -f $O/log
export H=1152
(node t/sh.mjs $W $O/x 864 1152 rest,side,hw,close,tap,press >>$O/log 2>&1; node t/sh.mjs $W $O/x 864 1152 two,pinch,drag >>$O/log 2>&1) &
(node t/sh.mjs $W $O/x 648 864 seq,steps >>$O/log 2>&1) &
wait; echo done >>$O/log
