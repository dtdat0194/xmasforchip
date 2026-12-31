# New Year gift site

Static mini-site at `/newyear/`. No build step: plain HTML, CSS, and an ES module.

Live path (after Pages deploy): [https://dtdat0194.github.io/xmasforchip/newyear/](https://dtdat0194.github.io/xmasforchip/newyear/)

## Edit the gift

Open `app.js` and change the `CONFIG` object at the top.

- All headings, letter copy, stats, captions, bucket-list lines, and the sign-off live there.
- Photos and album art use `{ src: null, label: "Photo 1" }`. Set `src` to a relative path (for example `"./photos/1.jpg"`) to swap in a real image.
- Set `songUrl` to an audio file path to play a real track from the final music player. Leave it `null` to keep the play/pause visuals only.

Serve the repo over HTTP (modules need a server):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080/newyear/`.
