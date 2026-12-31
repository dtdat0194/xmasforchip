# New Year gift for Chip

Original ASCII mini-site at `/newyear/`. The whole scene is characters on a fixed monospace grid. No build step: plain HTML, CSS, and ES modules.

Live path (after Pages deploy): [https://dtdat0194.github.io/xmasforchip/newyear/](https://dtdat0194.github.io/xmasforchip/newyear/)

## Edit the gift

Open `js/config.js` and change the `CONFIG` object at the top.

- Names (`to`, `from`), the letter, midnight greeting, receipt stats, photo captions, bucket list, wish prompt, and finale lines all live there.
- Receipt values such as `late night calls` and `favorite memory` are plain strings, so you can rewrite the year without touching scene code.
- Photos are `{ src: null, label, caption }`. Leave `src` as `null` to keep the ASCII placeholder. Set `src` to a relative path such as `"./photos/1.jpg"` to convert that image live into colored ASCII art.

Put image files under `newyear/photos/` (create the folder if needed) and point `src` at `./photos/1.jpg`.

Serve the repo over HTTP (modules need a server):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080/newyear/`.

## Play

- Tap the sky to launch fireworks. After three taps, or `[ next > ]`, the countdown begins.
- Space or Right advances. Left goes back. `M` mutes.
- On the letter, tap to finish the typewriter.
- On highlights, swipe or tap the left/right edge to change photos.
- On the bucket list, tap a line to check it.
- On the wish screen, type a wish and press Enter or `[ send > ]`, or skip. The wish is not stored or sent anywhere.
- The countdown runs from 10 to 1, then continues to 2027 on its own. `[ next > ]` skips ahead.
- `[ replay ]` on the finale starts over.
- The finale banner stacks as `HAPPY` / `NEW YEAR` / `CHIP` when the grid is wide enough, otherwise `NEW` and `YEAR` split onto their own lines. The bottom hint becomes `[ replay ]`.

Query flags for checking a beat: `?scene=sky|countdown|midnight|letter|receipt|photos|bucket|lantern|finale` and optional `&fast=1`.
