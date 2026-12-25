# Idle scenes

Twelve pixel-art scenes drawn for the idle island. Open `idle-scenes.html` to watch them all.

Islet uses `islet_a` and `seasons_a` (rebuilt in C# in `src/Islet/Island`). The other ten are kept here for later.

Each scene is `draw(canvas, seconds)` in `scenes/`, using the helpers in `engine.js`. To rebuild the page after a change,
run `node page.js` followed by the scenes to include, for example `node page.js islet_a whale_a`.
