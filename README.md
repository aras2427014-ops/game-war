# game-war

**چیایێ سەرمایێ**: a three.js first person shooter in Badini Kurdish, with six live graphics levels (keys 0–5), following "6 prompts that make any game realistic".

## Play

`index.html` is built, not stored here. Run `node build.mjs`, then open `index.html` in a browser. It loads three.js and the font online.

## Files

- `page.html`, `shaders.js`, `models.js`, `world.js`, `audio.js`, `main.js`: the source that `build.mjs` joins into `index.html`.
- `shot.js`: plays a recorded run in a headless browser and saves any LEVEL, for example `node shot.js out run,fog,ads 0,3,5 1280 720` (needs Playwright).
- `scenes.js`: the recorded runs, including `play` (wins the game) and `die`.
- `levels.jpg`: the graphics levels side by side.

The twelve surfaces are drawn by `TEX_FRAG` in `shaders.js` and the sounds by `audio.js`; no Higgsfield files are used.
