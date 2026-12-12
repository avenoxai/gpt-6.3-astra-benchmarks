# Daybreak

Open **Daybreak.html** in Chrome on a WebGL 2 device. The scene runs offline. Move the pointer to change the viewpoint and catch the dragon's eye. Tap, click or press Space to wake it. The action takes about 15 seconds and can then be repeated. The stereo soundtrack is part of the film.

## Source

- `scene.js` drives the live view and the film with the same rig and tap handler. The film takes the integer frame index as its only clock and triggers the response at frame 270.
- `workshop.js` makes gears, hubs, lofted armor, curved blades and other mechanical components. `body.js`, `head.js` and `wings.js` assemble the anatomy and compute the pose.
- `world.js` builds the sky, stone peaks, lighting environment and astrolabe. `moths.js` builds the star, particles, insect wing meshes and flight paths. `lens.js` handles the HDR buffer, depth of field, glow and print curve.
- `score.py` synthesizes the film soundtrack locally at 48 kHz. It uses no samples.
- `frames/` contains the numbered lossless captures, timeline and manifest. `checks/` contains test renders, probe results, the encoding log and stills decoded from the delivered MP4.

## Rebuild

Run the commands below from this directory. The capture was tested on macOS with Node 22, Chrome, Python with NumPy and SciPy, FFmpeg with libx264, and ffprobe. Set CHROME to use another local Chrome executable. No model or texture downloads are needed.

```sh
npm ci
npm run bundle
node check-offline.mjs
npm test
npm run preview
npm run film
python3 score.py
npm run encode
python3 verify.py
```

For live development run `npm start` and visit http://127.0.0.1:4163/. A new capture replaces numbered PNGs in the project. Encoding reserves a fresh name in ~/Desktop/ThreeJS-Renders and skips filenames that already exist. Verification checks the exact 1/60 s cadence, decodes every frame, checks MP4 box order and writes stills to the project.
