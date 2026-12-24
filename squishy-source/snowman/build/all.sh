set -e; PY=/tmp/bv/bin/python; cd /tmp/w/sn
$PY build1.py >b1.log 2>&1; $PY -c "
import pickle,numpy as np;np.savez('body.npz',V=pickle.load(open('geo.pkl','rb'))['V'])"
($PY maps.py >maps.log 2>&1 && $PY bl.py $1 >bl.log 2>&1) & A=$!
(cd bag && $PY shade.py ../body.npz ../out/shade.jpg >../shade.log 2>&1) & C=$!
wait $A; wait $C
$PY pack.py >pack.log 2>&1; $PY smooth_shell.py out/model.json out/albedo.jpg out/m2.json > sm.log 2>&1; mv out/m2.json out/model.json; tail -n2 pack.log sm.log shade.log; echo ALLDONE
