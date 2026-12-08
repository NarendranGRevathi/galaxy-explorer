# Milky Way Explorer

An educational 3D explorer of our galaxy for students and general learners. It is built with Three.js and runs in any modern browser.

```
galaxy-explorer/
├── index.html   ← the whole app (HTML + CSS + JavaScript modules, commented)
├── proxy.mjs    ← optional local server + API proxy (Node 18+, no dependencies)
└── README.md
```

## Setup and run

**Option A: recommended, with live data**

```bash
cd galaxy-explorer
node proxy.mjs              # needs Node.js 18 or newer; no npm install
# open http://localhost:8080
```

`proxy.mjs` serves the page and forwards API calls to the astronomy archives. Several archives, including JPL Horizons, don't send CORS headers. Without those headers, a browser blocks a web page from reading their data directly. The page finds the proxy by itself through `/proxy/health`.

**Option B: no live data**

Open `index.html` directly, or serve the folder with any static server (`python3 -m http.server`). The app works fully with its bundled sample data and with any data it cached earlier. Archives that allow cross-site requests may still load. The 📡 **Data** dialog shows which sources loaded.

An internet connection is needed the first time so the browser can load Three.js from the jsDelivr CDN. To run fully offline, download `three.module.js` and the `examples/jsm` folder, then point the import map at the top of `index.html` to your local copies.

## What's inside

| Feature | Where in `index.html` |
|---|---|
| Settings: API keys, refresh intervals, rate limits | `MODULE 1 — CONFIG` |
| Plain-language glossary (defines each term the first time it appears, then as a tooltip) | `MODULE 2 — GLOSSARY` |
| Bundled catalogue: 44 objects with descriptions, sizes, masses, temperatures and discovery notes | `MODULE 3 — CATALOG` |
| Coordinate conversion (RA/Dec → galactic), Kepler orbits, galactic rotation, calendar ↔ Julian Date | `MODULE 4 — ASTRO` |
| Fetching, caching, retry, rate limiting, circuit breaker, scheduled refresh | `MODULE 5 — DATA` |
| 3D scenes: galaxy model, markers, solar neighbourhood, Solar System | `MODULE 6 — SCENE` |
| Search list, detail panel, time bar, tooltips, guided tour, keyboard controls | `MODULE 7 — UI` |
| Start-up and animation loop | `MODULE 8 — MAIN` |

**Two views:**
- **Galaxy:** real positions, with 1 unit = 1 parsec and the galactic centre at the origin.
- **Solar System:** 1 unit = 1 AU.

They have to be separate because the galaxy is about 6 billion AU wide. Objects that appear in both views, like the Sun, have a button to switch between them.

**Time controls:**
- Play, pause and reverse.
- 11 speeds, from real time up to 10 million years per second.
- A logarithmic slider covering ±1 billion years.
- A "go to year" box: try 1986 or 2061 for Halley's Comet.
- **Now (live)** returns to the present.

The planets follow JPL orbital elements. In the galaxy view, disk objects circle the galactic centre at 230 km/s (one lap of the Sun takes about 220 million years), and the spiral pattern turns more slowly.

**Accessibility:**
- Every control can be reached and used with the keyboard. Press `?` for the full list of shortcuts.
- Every control has a tooltip that appears on hover and on keyboard focus.
- Important changes are read out through an `aria-live` region.
- The colours are high-contrast and the minimum text size is 13 px.
- The app follows `prefers-reduced-motion`: camera moves become instant jumps.
- The guided tour uses the browser's speech synthesis and has a voice on/off toggle.

## Data sources

| Source | URL | Used for | Key? | Refresh |
|---|---|---|---|---|
| NASA JPL Horizons API | https://ssd.jpl.nasa.gov/api/horizons.api | Current heliocentric positions of the 8 planets, Pluto and Voyager 1 | No | 6 h |
| SIMBAD TAP (CDS, Strasbourg) | https://simbad.cds.unistra.fr/simbad/sim-tap/sync | Coordinates, parallax distances and spectral types of the named objects | No | 7 days |
| ESA Gaia DR3 TAP | https://gea.esac.esa.int/tap-server/tap/sync | Up to 4,000 stars within ~40 pc for the solar-neighbourhood layer; refined Proxima and Barnard's Star positions | No | 30 days |
| NASA Exoplanet Archive TAP (NASA/IPAC) | https://exoplanetarchive.ipac.caltech.edu/TAP/sync | Confirmed planets within 20 pc, shown as green rings and listed in object panels | No | 1 day |
| NASA APOD (api.nasa.gov) | https://api.nasa.gov/planetary/apod | Optional "picture of the day" link in the Data dialog | **Yes** (`DEMO_KEY` works) | 12 h |
| JPL approximate planetary elements (Standish) | https://ssd.jpl.nasa.gov/planets/approx_pos.html | Bundled; computes planet positions for any date | (none) | (bundled) |

The queries are in `DataService.fetch*()` in `index.html`.

### How the data layer behaves

1. **On start-up,** it shows bundled data straight away, then applies any copy saved in `localStorage` (`gx-cache-v1:*`).
2. **It re-fetches a source only when the saved copy is older than that source's `CONFIG.REFRESH_MS` value.** A scheduler checks every 10 minutes, and again when the browser comes back online.
3. **Rate limits are handled at every level:**
   - The client waits a minimum time between requests to the same host (`CONFIG.MIN_INTERVAL_MS`).
   - On HTTP 429 or 503 it waits for the time in the `Retry-After` header, or backs off exponentially.
   - It retries at most twice, and each request times out after 20 s.
   - After a failure, a circuit breaker pauses that source for 15 minutes.
   - `proxy.mjs` adds its own limit of 60 requests per host per minute, plus a 10-minute response cache.
4. **If something fails,** the app keeps the last saved copy, or failing that the bundled data. It shows a plain message explaining why, for example *"The browser blocked this request… Run proxy.mjs."*
5. **Every object panel shows a "Last updated" line** with a badge (*live*, *cached* or *sample*) and the source it came from.

### Adding an API key

None of the core sources need a key. For NASA APIs (api.nasa.gov):

1. Get a free key at https://api.nasa.gov.
2. Either set `CONFIG.API_KEYS.NASA_API` in `index.html`, or keep the key out of the file by running this in the browser console:
   ```js
   localStorage.setItem('gx-nasa-key', 'YOUR_KEY'); location.reload();
   ```

To add another keyed service, put its key in `CONFIG.API_KEYS`. Then write a `fetchX()` method and an `Apply.x()` function, and register the source in `DataService.SOURCES`, `CONFIG.REFRESH_MS` and the `fetchers` map. If you use `proxy.mjs`, also add the host to `ALLOWED_HOSTS` there.

> A key placed in a web page can be seen by anyone who opens it. For a public deployment, keep keys on the server: add them in `proxy.mjs` before forwarding the request.

## Extending

- **Add an object:** append an entry to `CATALOG` with `ra`, `dec` (degrees, J2000), `dist` (parsecs), `views: ['galaxy']`, the text fields, and a `simbad` identifier if you want live updates. Use `[[term]]` or `[[term|shown text]]` in descriptions to link glossary terms.
- **Add a tour stop:** add its `id` to `Tour.stops` and give the object a `tour` narration string.
- **Add a glossary term:** add `key: [short definition, long definition]` to `GLOSSARY`.
- **Debugging:** `window.GX` exposes `CONFIG`, `CATALOG`, `DataService`, `Scene`, `State`, `select()`, `flyTo()` and `setView()`.

## Known limitations

- **Scale distortion:** markers are drawn at a fixed screen size, far larger than real (see **📏 About scale** in the app). Planet sizes are enlarged unless you tick **Real sizes**. The galaxy and Solar System can't share one scale.
- **The spiral arms are a model:** a procedural 4-arm logarithmic spiral with a 12° pitch, plus a bar and bulge, based on published fits. It is not an image of the real galaxy. Arm positions far from the Sun are especially uncertain.
- **Galactic motion is simplified:**
  - The rotation curve is flat (230 km/s).
  - The spiral pattern turns rigidly at 25 km/s/kpc.
  - Globular clusters are shown fixed.
  - Stars' own proper motions, and the Sun's up-and-down bobbing through the disk, are not simulated.
- **Planet accuracy depends on the date:**
  - JPL's approximate elements are accurate to about arcminutes between 1800 and 2050.
  - Beyond ±3,000 years, only the mean motion advances, so positions are illustrative.
  - Live Horizons positions are used within ±2 days of the time they were fetched.
  - Voyager 1 is modelled as moving straight outward at 3.58 AU per year.
- **Distances:** some objects have uncertain distances (Deneb, SGR 1806−20, PSR B1919+21). The bundled literature values are used. SIMBAD parallaxes replace them only for stars with a precise parallax (> 1 mas, < 20% error).
- **Data freshness:** live values are only as fresh as the refresh intervals above. Gaia DR3 is a fixed 2022 release.
- **SIMBAD matching:** objects are matched by identifier. If SIMBAD formats an identifier differently than expected, that object keeps its bundled values. The panel shows this as a *sample* badge.
- **Calendar:** dates use the proleptic Gregorian calendar. Dates beyond ±200,000 years are shown as offsets ("≈ 25 million years from now").
- **Narration:** the voice depends on the browser and operating system, and some browsers have no speech synthesis.
