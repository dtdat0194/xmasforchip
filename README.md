# xmasforchip

Interactive gesture-controlled ASCII Christmas tree. The scene is drawn entirely as characters on a fixed grid, with synthesized Web Audio and optional webcam hand tracking.

Live target: [https://dtdat0194.github.io/xmasforchip/](https://dtdat0194.github.io/xmasforchip/)

## Play

Open `index.html` through a local server (camera and modules need HTTP):

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080/`.

- Top-left hand button opens **how to play**.
- On load, only the dusk sky and stars appear. Sequential gestures unlock the film: show your hand (magic ring appears), open both hands (tree grows and spins), snap, twist both hands like light bulbs, clap 3 times, make a heart.
- When the star falls and the magic ring appears, a gentle synthesized Christmas music-box loop starts and keeps playing through the rest of the film. Reset fades it out. The speaker button mutes or unmutes the music.
- Anytime: rub fingers at the top for snow; press `M` for the Merry Xmas Chip comet.
- No webcam: click rows in the card, or use keys `1`–`6`, `Space` (next stage), `S` (snow), `M` (comet), `A` (auto-play), `R` / `0` (reset).

Query flags: `?auto` starts the film, `?nocam` skips the camera, `?t=8` jumps the auto-play clock.

## GitHub Pages

The site uses relative paths, so it works at `/` and at `/xmasforchip/`. Pushing to `main` deploys through `.github/workflows/pages.yml`. In the repository settings, set Pages to **GitHub Actions**.

## Stack

Plain HTML, CSS, and ES modules. Hand tracking loads `@mediapipe/tasks-vision` from jsDelivr. Sound is synthesized with the Web Audio API.
