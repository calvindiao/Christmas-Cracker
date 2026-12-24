# 只重做贴图（形状没变时）：maps → AO → 打包 → 网页
set -e; PY=/tmp/bv/bin/python; cd /tmp/w/sn; $PY maps.py >maps.log 2>&1; $PY bl.py >bl.log 2>&1; $PY pack.py >pack.log 2>&1; $PY smooth_shell.py out/model.json out/albedo.jpg out/m2.json >sm.log 2>&1; mv out/m2.json out/model.json; echo OK
