# Jade Wok — restaurant website

A one-page site for a Chinese kitchen & cocktail bar by the sea. Plain HTML, CSS and JavaScript: no framework, no build step.

## Run it

Either double-click `index.html`, or serve the folder:

```
python -m http.server 5173
```

Then open http://127.0.0.1:5173

## Sections

1. **Hero** — a round table seen from above with 8 signature dishes. Arrows, dashes or drag to rotate; "View the dish" zooms the plate and the ingredients fly out. An "Open now" pill reads the real opening hours.
2. **Set your own table** — tabs + dish list; `+` drops the dish on the table (×2 badge when added twice). A live ticket totals the order, and "Order with my booking" carries it into the booking form as a pre-order.
3. **Kitchen** — live wok-fire canvas, headline, and 4 combo cards.
4. **Dining strips** — expanding photo strips (hover on laptop, tap or scroll on phone).
5. **Cocktail reel** — pinned section; vertical scroll moves the cards sideways, and they tilt with scroll speed. Also has a typed headline and a jelly ribbon that reacts to the mouse.
6. **Offers** — auto-playing promo slider (arrows, dots, swipe).
7. **Menu book** — a 3D book whose pages turn as you scroll, with chapter chips that jump to a spread.
8. **Fire & Steam** — two live stations in one frame, with a drag handle to wipe between them.
9. **Every night has a mood** — endless strip of bar nights; hover or tap opens the details.
10. **Booking** — date chips (closed days greyed out), time slots, seat zones, guests, name and phone, a live ticket and a "Requested" stamp. "Book in 3D" opens a tilted floor plan for picking a seat.

## Edit the content

Everything (name, dishes, prices, hours, cocktails, offers, bar nights, seat zones) is in **`js/data.js`**.

- Rename the restaurant: `brand` at the top.
- Opening hours drive the "Open now" pill, the footer and which booking days are closed.
- `signature: true` puts a dish on the hero table (keep it to 8).

## Photos

The site uses real photos from **Unsplash** (free for commercial use, no attribution required). They're saved locally in `assets/` as compressed WebP files, about 3 MB in total. The original photo pages are listed in `assets/CREDITS.md`.

To swap in your own photos:

- **Dish:** replace `assets/dish-<id>.webp`, or change the dish's `photo:` in `data.js`. Dishes appear as round plates, so use a square photo with the food in the middle (top-down looks best), about 720×720.
- **Cocktail / combo / dining strip / bar night / seat zone:** change the `photo:` on the item (for combos, strips, nights and zones it's inside `scene`).
- **Menu book pages:** `bookPhotos` in `data.js`.
- **Kitchen / Fire / Steam backgrounds:** `media.kitchenPhoto`, `firePhoto` and `steamPhoto`. Live embers and steam are drawn on top.
- **Video instead:** set `media.kitchenVideo`, `fireVideo` or `steamVideo`, e.g. `{ src: 'assets/wok.mp4', phone: 'assets/wok-540.mp4', poster: 'assets/wok.webp' }`. Videos load only when scrolled near, play only while visible, and use the phone version on small screens.

If you delete an item's `photo:` line, it falls back to the drawn illustration in `js/art.js`.

### Up to 4K, loaded smartly
Each photo exists in up to three sizes: `name.webp` (1280 px), `name-2k.webp` (2560 px) and `name-4k.webp` (3840 px). Dishes come in 720 and 1440 px. The page first shows the light version, then swaps in the smallest size that is pin-sharp for that spot on that screen, after it has decoded:
- 4K and retina screens get the 3840 px files for full-width photos.
- Phones get small files.

The sizes are listed in `js/assets.js`. If you replace a photo, regenerate all its sizes (or delete its `-2k`/`-4k` files and its entry in `js/assets.js`).

### Ingredient cut-outs
The ingredients that fly out around a dish are real photos with the background removed: transparent PNGs in `assets/props/`. A dish's `props: [...]` list in `data.js` picks which ones are used. The available names are in `propPhotos`.

## 3D venue ("Book in 3D")
`js/venue3d.js` builds a real-time 3D model of the restaurant with three.js, which is loaded from a CDN only when the 3D view is first opened. It includes:
- **The four areas:** a sunset deck with umbrellas and string lights, a terrace, a lounge, and a bar with stools and a back bar.
- **Surroundings:** palms and an animated sea.

Guests can drag to orbit, scroll or pinch to zoom, or tap a zone button to fly there. Tapping a free table selects it (booked tables are greyed out), and "Choose this table" puts it on the booking ticket, e.g. "Sunset deck · D3". If 3D can't load (old device or offline), the simple floor plan is shown instead.

## Files

```
index.html      markup for every section
css/style.css   all styles + responsive rules
js/data.js      ALL content
js/art.js       drawn dishes, props, cocktails, scenes (SVG)
js/fx.js        live fire & steam canvases
js/main.js      interactions
js/venue3d.js   3D venue / table picker (three.js)
js/assets.js    generated list of photo sizes (up to 4K)
assets/         photos (.webp, 3 sizes) + assets/props/*.png cut-outs
```

Note: the booking form has no backend. It validates the details and shows a confirmation, but doesn't send them anywhere yet. Connect the `submit` handler in `js/main.js` to your email, WhatsApp or booking service.
