set -e
cat base.js light.js skull.js spine.js limbs.js coast.js film.js viewer.js controls.js > scene.js
./node_modules/.bin/esbuild scene.js --bundle --minify --legal-comments=none --outfile=../outputs/tide.js
cp index.html ../outputs/
cp node_modules/three/LICENSE ../outputs/THREE-LICENSE.txt
