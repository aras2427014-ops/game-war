# game-war

**چیایێ سەرمایێ**: a three.js first person shooter in Badini Kurdish, with six live graphics levels (keys 0–5), following "6 prompts that make any game realistic".

## Play

`index.html` is built, not stored here. Run `node build.mjs`, then open `index.html` in a browser. It loads three.js and the font online.

## Playing with friends

Up to 8 players: together against the enemy soldiers, everyone for themselves, or blue team against red team. One player makes a room and sends its 5-character code.

- On a normal web page the browsers connect directly (WebRTC). The free public PeerJS broker only introduces them. The host has to stay in the game.
- Inside a claude.ai artifact WebRTC is blocked, so the page uses the artifact's own `room`; players must be signed in and have the page shared with them.

To get a public link: repository Settings > Pages > Source: GitHub Actions, then run the "Play page" workflow.

## Files

- `page.html`, `shaders.js`, `models.js`, `world.js`, `audio.js`, `net.js`, `guns.js`, `people.js`, `soldiers.js`, `main.js`: the source that `build.mjs` joins into `index.html`.
- `shot.js`: plays a recorded run in a headless browser and saves any LEVEL, for example `node shot.js out run,fog,ads 0,3,5 1280 720` (needs Playwright).
- `scenes.js`: the recorded runs, including `play` (wins the game) and `die`.
- `test/draw.js`: draws kills, debris and every gun on a map. `test/solo.js`, `test/multiplayer.js`: a bot plays every map; three players play a whole match.
- `tools/guns.py`: turns the downloaded `.glb` guns into `guns.js`.
- `soldiers.js`: bends the soldiers' bodies, puts both hands on the gun, and makes them fall. `people.js` holds the models and pictures; `tools/people_tex.py` and `tools/people.mjs` make it from the Rocketbox files.
- `levels.jpg`: the graphics levels side by side.

The twelve surfaces are drawn by `TEX_FRAG` in `shaders.js` and the sounds by `audio.js`; no Higgsfield files are used.

## Credits

Five guns (AK, SMG, shotgun, sniper rifle, pistol) are by [Quaternius](https://quaternius.com), CC0 1.0 public domain, taken from [shooter-asset-library](https://github.com/Touhid-HZ/shooter-asset-library).

The four soldiers come from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), Copyright (c) 2020 Microsoft, MIT licence (`LICENSE-rocketbox.md`). They were simplified, recoloured, and their flags and unit badges removed.
