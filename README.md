# changlinwu.github.io

Plain HTML, CSS and JavaScript, published by GitHub Pages from `main`.

| Address | Folder | What it is |
|---|---|---|
| `/` | `index.html`, `assets/js/home.js`, `assets/css/home.css` | The homepage, a terminal. Day and night colours by the visitor's clock |
| `/weather/` | `weather/` | Singapore time, weather and public holidays |
| `/python/` | `python/` | NumPy and Matplotlib lessons, run in the browser by Pyodide |
| `/guestbook/` | `guestbook/` | Messages: this repository's issues whose title begins with `[Guestbook]` |
| `/snowman/` | `snowman/` | The snowman game (generated, see below) |
| `/lab/room/`, `/lab/viewer/` | `lab/` | 3D room and model viewer. `lab/kit.js` holds what they share, and Xiaojie the owl |
| `/yama/` | `yama/` | YaMa and its guide |

The `.html` files with long names at the top level only lead old addresses to the new ones.

## Changing things

- **Add a paper or a project:** edit `works.js`. Nothing else is needed.
- **Add an experiment to the lab list:** `LAB_ITEMS` at the top of `assets/js/home.js`.
- **Put Christmas away:** delete the two lines marked `<!-- Christmas -->` in `index.html`. Everything it needs is in `assets/christmas/`.
- **Public holidays** in `weather/app.js` run to the end of 2027 (source: mom.gov.sg).
- **Use a new Tailwind class:** `npm install` once, then `npm run css`. It writes `assets/css/tw.css`.
- **Before publishing:** `npm run check` finds broken links and scripts that do not parse.
- **See it locally:** `python3 -m http.server` in this folder. Opening the files directly does not work, since addresses begin with `/`.

`snowman/index.html`, `assets/christmas/snow.js` and the pixel pictures are generated from sources kept outside this repository.

## Models in the viewer

Xiaojie is original. The others are [Khronos glTF sample assets](https://github.com/KhronosGroup/glTF-Sample-Assets), loaded from there; authors and licences (CC0, CC BY 4.0) are shown beside each model.
