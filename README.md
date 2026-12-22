# Whiteout · Dragon Chase

An engine-free downhill snowboarding game in JavaScript, WebGL 2 and Web Audio. Carve through snowy forests, outrun Rimehorn, and launch from the summit with twin thrusters and a steerable parachute.

![Whiteout at sunset](screens/whiteout.jpg)

## Play

Download [index.html](index.html) using GitHub’s **Download raw file** button, then open the saved file in a modern browser with WebGL 2 enabled. It contains the game, artwork, fonts and sound code and works offline. For a local web server, run `python3 -m http.server 3000` from this folder and visit `http://localhost:3000`.

Choose a course with the lower-left arrows, then select **Drop In**. The sky follows the device clock. Tap the sky button to cycle through day, sunset, night and local time.

| Course | Length | Difficulty | Cliff jumps |
| --- | ---: | --- | ---: |
| Glacier Pass | 2.4 km | Easy | 4 |
| Timber Ridge | 3.2 km | Medium | 5 |
| Midnight Peak | 4 km | Hard | 7 |

<p>
  <img src="screens/chase.jpg" width="32%" alt="Dragon and reindeer on the course">
  <img src="screens/gear.jpg" width="32%" alt="Winter Guard preview in the locker">
  <img src="screens/glide.jpg" width="32%" alt="Parachuting over the valley">
</p>

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer on snow, in the air or under the chute | A / D or left / right | Hold or slide across the arrows |
| Tuck or brake | W / S or up / down | Tuck / Brake |
| Jump | Hold and release Space | Hold and release Jump |
| Grab in the air | Hold X or Shift | Hold Grab |
| Spin in the air | Hold X or Shift while steering | Hold Grab while steering |
| Fire thrusters | Hold B or Z | Hold the lightning bolt |
| Open parachute on summit drops | E | Open chute |
| Look behind | Hold V | Tap Dragon, then Return |
| Switch camera | C | Camera icon |
| Pause | Esc or P | Pause icon |
| Restart | R | Pause, then Restart run |
| Sound | M | Speaker icon |
| Fullscreen | F | Fullscreen icon where supported |

## Riding tips

- Pass between green flags to recharge boost and build a multiplier up to 5×. Blue chevrons fire the thrusters automatically.
- Use the arrows to adjust your landing line. Release Grab to straighten the board after a spin. Landing a half-turn switches your leading foot.
- Orange cliff markers lead to long jumps. Cyan markers signal a summit drop. Open the chute early for more steering time, or wait for automatic deployment. Steer left and right under the canopy.
- A tree impact at 72 km/h or a rock impact at 87 km/h ends the run. Slower crashes cost speed and reset the multiplier. Brake too long and Rimehorn catches you.
- Finishing or losing banks the run score as XP. Preview and equip eight original riders and six boards in the Locker. Decks change edge response, top speed and thruster duration. Progress and settings are saved in local browser storage when available.

## Build and test

With Node.js installed, run `node tools/build.js` to rebuild the standalone index file. Run `node tools/test.js` to simulate all three descents and check impacts, boost, the dragon chase, landings, glides, unlocks and character geometry. Both commands use Node built-ins.

For optional touch tests, install Playwright and Chromium and run `node tools/mobile-test.js` after building. This uses Chromium phone and tablet emulation to check control visibility, simulated safe areas, two-finger steering, jump cancellation, spins, boost, chute deployment and pause recovery. Set `CHROME` to choose a Chromium executable.

- `src/math.js`, `src/shaders.js` and `src/render.js` implement mesh generation and WebGL rendering.
- `src/world.js` and `src/terrain.js` define the mountain, cliff profiles, boost strips and obstacles.
- `src/game.js` runs the 120 Hz fixed-step simulation. `src/expedition.js` implements chase, flight, scoring and progression.
- `src/rider.js`, `src/wildlife.js`, `src/equipment.js` and `src/effects.js` animate the rider, animals, equipment, snow and camera.
- `src/audio.js` generates the soundtrack and effects. `src/ui.js` and `src/locker.js` handle menus and input.

For the smoothest ride, use hardware acceleration. Auto adjusts rendering resolution to frame time. Low reduces terrain and mesh detail and uses a simpler shadow.

### Optional artwork regeneration

The baked textures are included. To change them, run `sh tools/landscape.sh` with g++ and ImageMagick for the mountain panorama. For the tree atlas, `node tools/fir.js` uses Playwright and Chromium. Set `CHROME` if your binary is outside /usr/bin/chromium. Then run `convert assets/fir.png -quality 92 assets/fir.webp` and rebuild the game.

The embedded Anton, Barlow and Barlow Condensed font subsets are distributed under the SIL Open Font License. Their licenses are included in `assets/` and the HTML file.
