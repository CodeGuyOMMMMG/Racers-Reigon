# 🏁 Turbo Tumble

A colorful 2D kart racer for the browser — play solo against bots or with a friend in local split-screen.

**Just open `index.html` in a browser.** No build step, no server required.

## Features

- **1 player vs 5 bots** or **2 players local split-screen**
- **18 huge themed tracks** based on real F1 circuit outlines: Monza, Barcelona, Sepang, Red Bull Ring, Istanbul Park, Albert Park, Imola, Hungaroring, Nelson Piquet, Mugello, Watkins Glen, Gálvez, Zandvoort, Interlagos, Estoril, Losail, Kyalami and Indianapolis
- **4 bot difficulty levels** (Easy, Normal, Hard, Insane) selectable before every race
- **Different road surfaces** that change the driving feel: asphalt, sticky sugar, light-up neon road, slippery ice, loose sand and mud
- **Tyre-barrier guardrails** on the outside of the sharpest corners so you can't fly off
- **8-checkpoint anti-cheat lap system** &mdash; cut the course and the finish line won't count
- **8 characters** and a garage full of car parts: pick a body, wheels and paint; parts change your speed, acceleration and grip
- **Weighty, drifty arcade physics** with real slide, angular inertia and drifting
- **17 chaos items** in rows of boxes: turbo, rocket, banana, shield, oil, mega/mini size, blur bomb, mirror madness, freeze ray, teleport swap, rainbow rush, mine, rocket storm, black hole, confetti chaos and ghost
- Boost pads, rubber-banding bots, particles and juicy arcade feedback
- Live positions, minimap, lap banners and a results screen

## Controls

| | Drive | Use item |
|---|---|---|
| **Player 1** | `W` `A` `S` `D` | `E` |
| **Player 2** | `↑` `←` `↓` `→` | `Shift` |

In single-player the arrow keys and `Shift` also work for Player 1.

`Esc` / `P` pauses the race. `M` mutes sound.

## Tips

- Hold the accelerator in the last half second of the countdown for a **rocket start**.
- Item boxes give better items if you're further back in the pack.
- Off-road grass is slow and slippery — stay on the asphalt.
- Grippy wheels + a handling body make the twisty tracks much easier.

## Project layout

```
index.html      – game shell and menu screens
style.css       – colorful arcade UI
js/util.js      – math helpers
js/audio.js     – procedural WebAudio sound effects
js/characters.js– roster, car parts and stat calculations
js/circuits.js  – real-world circuit outlines (generated)
js/tracks.js    – track definitions, geometry and baked track artwork
js/render.js    – kart, item icon and text drawing
js/racer.js     – kart physics, laps, items and bot AI
js/game.js      – race logic, split-screen rendering, HUD and menus
```

## Credits

Circuit outlines are based on [f1-circuits](https://github.com/bacinger/f1-circuits) by Tomislav Bacinger, used under the MIT license:

> Copyright (c) 2019-2025 Tomislav Bacinger
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
