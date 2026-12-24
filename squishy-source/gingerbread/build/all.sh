set -e; PY=/tmp/bv/bin/python; $PY build1.py >b1.log 2>&1; $PY maps.py >maps.log 2>&1 & A=$!
wait $A; $PY film.py >film.log 2>&1; $PY cloth.py 40 >cloth.log 2>&1; $PY bl.py >bl.log 2>&1; $PY pack.py >pack.log 2>&1; echo ALLDONE; tail -n4 pack.log; ls -la out
