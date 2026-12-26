# Sakura Temple Valley
Upload all files to the repo root (GitHub Pages: main / root). Local test: `python -m http.server`.
Controls: WASD or left-side touch to move, drag to look, Shift faster, Q/E down/up in Fly. Tap during the tour to exit.

## Files
- layout.json: positions, rules, camera shots, tour path
- materials.js, lighting.js: all materials and lights (start graphics work here)
- kit.js: shared roofs, columns, windows. models.js: which builder makes which building
- temple-complex.js, landmarks.js, village.js, great-bridge.js: buildings
- terrain.js, water.js, vegetation.js, details.js: land, water, plants, props
- main.js, controls.js, tour.js, export.js, merge.js: app

## Notes for the enhancement chat
Wanted: cinematic dusk look (bloom, tone mapping, softer shadows, richer PBR textures, better night windows), keeping phone frame rate.
Keep walk heights in terrain.js matched to stairs and bridges. Keep files flat (no folders).
GLB export drops custom shaders (live water, waterfall, falling petals); trees use GPU instancing.
