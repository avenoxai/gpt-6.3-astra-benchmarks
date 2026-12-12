# The Universe Is Watching You

Open **The Universe Is Watching You.html** in a WebGL 2 browser. This standalone file includes Three.js and every shader. The scene starts immediately and stays interactive after the camera settles. It is silent.

Move the pointer or drag on the screen once the eye wakes up. The gaze trails your movement, and a fast gesture tightens the pupil. A click, tap, or Space triggers a reflex blink. Press R to start again.

## The take

The same spinning disc of stars, foreground worlds, and luminous dust remain visible through the pupil throughout the pullback. The spherical surface rotates under the eyelids. Its gaze changes the space visible through the aperture, while the corneal highlights shift separately. All geometry, noise, clouds, and materials are generated locally.

| Time | Action |
| --- | --- |
| 0 to 7.8 s | The camera backs away from a ringed world across the tilted galactic disc. |
| 7.8 to 11.6 s | The iris and lids come into view. The eye looks away. |
| 11.6 to 15.9 s | The viewer moves up and right, then down and across. The gaze catches up. |
| 15.9 to 20 s | A simulated click triggers a blink. The pupil opens wider and locks on the lens. |

## Project

- `src/choreography.js` contains the recorded movement, eye dynamics and fixed time step.
- `src/main.js` sets up the shared renderer and the live pointer or recorded input.
- `src/space.js` creates the Three.js cameras, planetary geometry and seeded stellar particles.
- `src/*.glsl` contains the disc integration, rings, planets, eye, lighting, and final color pass.
- `frames/` contains 1,200 lossless bottom-up RGBA files, 1920 by 1080, and `timeline.json` with the simulated state per frame.
- `review/` holds the encode, frame checks and verification records. `delivered.json` identifies the delivered copy.

## Run or reproduce

The production setup uses Node, npm, Google Chrome on macOS, FFmpeg with libx264, and ffprobe. Run these commands from this directory. Dependencies are pinned in package-lock.json. Use `npm ci` for a fresh installation.

| Command | Purpose |
| --- | --- |
| `npm start` | Serve the source version on http://127.0.0.1:4174/ |
| `npm run build` | Rebuild the standalone HTML |
| `node run.mjs test offline` | Exercise pointer movement, reflex blink and restart in the standalone version |
| `node run.mjs preview 0,510,720,961,1199 1920` | Save selected frames in review |
| `npm run render` | Regenerate frames 0000 through 1199 in frames, replacing previous captures |
| `npm run encode` | Encode review/master.mp4 from the captured frames, then probe it |
| `npm run inspect` | Verify frame timestamps and continuity, and extract frames from the encoded file |
| `node encode.mjs deliver` | Copy the verified master to the desktop render folder using the next available name |

The renderer loads the shader text, builds seeded geometry, compiles its passes, and finishes a warm-up draw before resetting simulation state. The capture loop advances explicit integer frame indices at 60 Hz. Each rendered sample uses time i / 60, ending at 1199 / 60. The film uses four spatial samples per output pixel. WebGL readback bypasses the page and browser UI.

FFmpeg flips the raw WebGL rows vertically, converts full-range RGB to limited-range BT.709, and encodes H.264 High at CRF 14 with the slow preset, yuv420p and fast start. The master runs for 20 seconds.
