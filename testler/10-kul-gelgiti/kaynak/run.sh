set -e
node render.cjs final
python3 -u finish.py
python3 inspect.py

python3 package.py
node render.cjs ui
