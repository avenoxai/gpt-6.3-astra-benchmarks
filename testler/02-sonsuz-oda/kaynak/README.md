# The Infinite Room

Open **The Infinite Room.html** in a desktop browser with WebGL 2. It contains the renderer, the room, the baked lighting and the animation. It works offline. The 20-second camera flight starts when the scene is ready.

## Exploring

- **Drag** to take the camera and look around. Aim at the open face of the model on the desk.
- **W / S** or **up / down** move along your sightline. **A / D** or **left / right** strafe. **E / Q** lift and lower the camera. The wheel or a two-finger pinch also moves along the sightline.
- **Space** pauses or resumes the guided shot. In free flight, Space starts the shot again.
- **R** or a double click replays from the beginning.

Fly over the drawer handles through the brass frame. Turn around, head back through the opening and keep flying toward the study on the ceiling. The horizon will right itself. A full traversal works in both directions. The view is a free camera with bounds at the walls and cabinet, so it can pass through individual furnishings.

## Spatial design

Each workbench carries the same modeled study at 35.5 percent scale. In local coordinates the next room is `P' = 0.355 P + (0, 1.164, -2.36)`. The visible rooms share a mesh and a light bake. Free flight reuses the levels around the camera, so the viewer can keep descending without exhausting coordinate precision. Beyond the outer opening a half turn about the horizontal axis joins the moonlit study to the sunlit one. Its clock runs in reverse.

The film crosses the two openings at frames 316 and 570, then banks past the chair. The little monarch and its larger counterpart gradually fall into step. The camera and both butterflies have continuous 3D trajectories. No edits, video textures, on-screen controls or recorded desktop views are involved.

## Working with the source

Run `npm ci` if the project dependencies are absent. The prepared assets are included. The local build used macOS, Node, Chrome with Metal, FFmpeg with libx264, and ffprobe.

| Command | Result |
| --- | --- |
| `npm start` | Serve the source at http://127.0.0.1:4182/ |
| `npm run bundle` | Repack the single-file offline viewer |
| `npm test` | Exercise movement across scales, reversal and replay in both builds |
| `npm run preview -- 0,5.267,9.5,14.8,19.983 1920` | Render specific times to the review directory |
| `npm run film` | Write a fresh take to frames/ and record its path in tmp/latest |
| `npm run encode` | Encode the latest take and check the bitstream and decoded frames |
| `node deliver.mjs` | Copy the reviewed master to the requested Desktop folder without replacing existing files |

For a geometry change, `npm run build` regenerates the indexed mesh and its irradiance buffer. This optional step uses Apple Clang and Grand Central Dispatch. The clock dial, rug, paper pattern and wings are drawn procedurally. No network requests for artwork or fonts are required.

## Capture and review

Both the guided viewer and the film call the same renderer. After initialization the capture path evaluates frame indices 0 through 1199 divided by 60. Each image integrates 12 positions on a lens aperture at the same instant. The desktop canvas is never screen-recorded. The raw file in each take is 1,200 consecutive bottom-up 1920 × 1080 RGBA buffers of 8,294,400 bytes each, about 9.27 GiB total. FFmpeg flips them upright and converts to limited-range BT.709 YUV before encoding with x264 at CRF 15, High profile, slow preset and fast start. The film is silent.

`review/report.json` records stream properties, MP4 atom order, frame timing and frame differences. `review/overview.png` and `review/inspect-*.png` come from the encoded film. The source indices of the stills are in `review/selected.json`.
