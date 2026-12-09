# Milky Way Explorer

A 3D space explorer for school students and curious learners. It starts with a short flight from the edge of the Local Group down to the Sun. After that, you can explore three views:

- **Galaxy:** 11,399 real stars at their measured positions, with their real colours and brightness. The view also has all 88 constellations, all 110 Messier objects, nearby galaxies, black holes and pulsars. Zoom out to see the whole Milky Way, Andromeda, and the Large and Small Magellanic Clouds.
- **Solar System:** the 8 planets, Pluto, 4 more dwarf planets and 20 moons, all moving on their real orbits. It also shows the asteroid belt with its Kirkwood gaps, Jupiter's Trojan asteroids, the Kuiper Belt, Halley's Comet with its tail, and Voyager 1.
- **Earth:** a 3D globe with satellite photos, roads and place names. It also has place search, driving directions and flight paths, plus live tracking of space stations, day and night shading, and an **Open in Google Earth** button.

Everything a student reads is available in **English, Tamil (தமிழ்), Hindi (हिन्दी), German (Deutsch) and Chinese (中文)**.

## What's new in version 3

- **Much more real data:**
  - About 11,400 catalogue stars instead of about 40 hand-placed ones.
  - 88 constellations with stick figures and names in all 5 languages.
  - The full Messier catalogue, plus 5 extra dwarf planets and 17 extra moons.
- **Every star explains itself:** the app works out each star's temperature, colour, size, brightness compared with the Sun, kind (dwarf, giant, supergiant, white dwarf) and speed through space from its catalogue numbers. It then describes this in plain language, in all 5 languages.
- **Stars move:** run time forward or backward thousands of years and watch the constellations slowly change shape (proper motion from the HYG catalogue).
- **Cinematic 3D:**
  - glow (bloom) effects
  - a Sun made with a live shader
  - Earth with a lit day side, city lights at night and shiny oceans
  - glowing atmospheres and fading orbit trails
  - smooth camera flights, with flash transitions between views
- **New interface:**
  - glass panels and an Explore drawer with categories and search
  - breadcrumbs showing where you are (Universe › Milky Way › Sun's neighbourhood › Solar System › Earth)
  - layer switches and an on-screen scale bar
  - a phone layout
- **"See the sky from Earth":** stand at the Sun and look out at the constellations as they appear in our night sky.
- **Space quiz:** 6 questions per round, drawn from a larger set, each with a "learn about it" link.
- **Guided tour:** 26 stops, with narration in the chosen language where the device has a voice for it.

## Project files

```
galaxy-explorer/
├── index.html            page layout
├── css/style.css         styles and animations
├── js/
│   ├── main.js           settings, astronomy maths, data layer, 3D scenes, interface, tour, quiz, intro
│   ├── fx.js             visual effects: bloom, Sun / Earth / atmosphere shaders, belts, comet tail, star field
│   ├── sky.js            loads the star, constellation and Messier catalogues and builds them in 3D
│   ├── describe.js       turns catalogue numbers into plain-language descriptions
│   ├── solar_data.js     moons and dwarf planets (orbits and sizes from JPL)
│   ├── catalog.js        hand-written objects: positions, sizes, orbital elements, science text, glossary
│   ├── content.js        student descriptions and fun facts in 5 languages (version 2 objects)
│   ├── content_v3.js     the same for the objects added in version 3
│   ├── i18n.js           interface text in 5 languages
│   ├── i18n_v3.js        interface text added in version 3
│   ├── textures.js       planet surfaces and detail-panel pictures
│   └── earth.js          the Earth globe: map layers, search, routes, flights, space stations
├── data/
│   ├── stars.json            11,399 stars (HYG v4.1)
│   ├── constellations.json   88 constellations with names in 5 languages
│   └── messier.json          110 Messier objects
├── tools/build_data.py   rebuilds the data/ files from the original catalogues
├── proxy.mjs             small server + API proxy (Node 18+, no dependencies, gzip)
├── start.sh              starts or restarts the server in the background and checks it
└── README.md
```

## Run it

```bash
node proxy.mjs                # then open http://localhost:8080
PORT=3000 node proxy.mjs      # any other port
```

The page must be opened through a web server, not by double-clicking `index.html`. `proxy.mjs` is that server. It also compresses the star catalogue (from about 940 KB to about 350 KB) and lets the page reach archives that block direct browser requests.

### Running and updating it on your InstaBox machine

Start it, or restart it after an update, with the included script. It stops any old copy, starts the server in the background so it keeps running after you close the terminal, and checks that it answers:

```bash
cd ~/galaxy-explorer
git pull          # only when you have pushed new files
bash start.sh     # prints ✅ when the site is up (port 3000; use PORT=8080 bash start.sh for another port)
```

If the page says **"Nothing is listening on this port"**, the machine is on but the server isn't running, for example after the machine was stopped. Run `bash start.sh` again.

The server tells browsers to check for a newer copy of every file each time the page opens. A normal reload therefore always shows the latest version: when a file hasn't changed, the browser gets a quick "not modified" answer and doesn't download it again. When you change the scripts or styles, also raise the `?v=` number in `index.html` and in the `import` lines of `js/*.js`. That makes browsers holding very old copies fetch fresh ones.

### Rebuilding the data files (optional)

The `data/` files are already built. To rebuild them, for example with a fainter star limit:

1. Download the HYG database, OpenNGC and the Stellarium sky-culture files into one folder (the script header lists the paths).
2. Run:

```bash
python3 tools/build_data.py /path/to/that/folder
```

## For students and teachers

- **Begin the journey:** the 20-second intro flight. **Skip intro** goes straight in. Either way, the intro only shows on the first visit. Add `?intro` to the address to see it again.
- **Screen layout:** the 3D view fills the screen. Everything else is in a few places:
  - **Top bar:** where you are (Universe › Milky Way › …), search, Simple / Detailed, language and help.
  - **Tool rail (left; along the bottom on phones):** 🔭 Explore, 👁️ Show, ⏳ Time, ▶️ Tour, 🏆 Quiz, 📡 Data. Only one panel opens at a time, and `Esc` or a click on empty space closes it.
  - **Bottom:** play/pause with the date, and the Galaxy / Solar System / Earth switch.
- **Explore panel:** search, or pick a category: planets and moons, stars, constellations, star clusters, nebulae, black holes and pulsars, or other galaxies. Click any name to fly there and open its card.
- **Object card (right):**
  - a picture, a short explanation and a fun fact
  - easy comparisons such as "11 × as wide as Earth"
  - for stars: temperature, colour, brightness, speed and how long ago the light you see left the star
  - **Read aloud** speaks the card
  - **Detailed** mode (top bar) adds extra rows and the English science notes
- **Show panel:** on/off switches for constellation lines (they switch on by themselves when you pick a constellation or "See the sky from Earth"), star names, deep-sky objects, distance rings, glow effects, orbits, moons, belts and real sizes.
- **Time panel** (or click the date):
  - play, reverse and speed, from real time to millions of years per second
  - a slider covering ±1 billion years, and a year box
  - one-click jumps: 2061 (Halley's Comet returns), −50,000 and +100,000 (watch the constellations change shape)
- **Earth view tabs:** Explore, Directions, Flights, Space stations, Map layers.
- **Keyboard:**

  | Key | Action |
  |---|---|
  | `G`, `S`, `E` | switch views |
  | `Space` | play or pause |
  | `/` | search |
  | `T` | tour |
  | `Q` | quiz |
  | `L` | open or close the drawer |
  | `R` | reset the camera |
  | `?` | help |

## Data sources

| Source | URL | Used for | Licence / key |
|---|---|---|---|
| HYG Database v4.1 | https://github.com/astronexus/HYG-Database | The 11,399 stars: positions, distances, brightness, colour, spectral type, space velocity | CC BY-SA 4.0 |
| OpenNGC | https://github.com/mattiaverga/OpenNGC | Messier object positions, sizes and orientations | CC BY-SA 4.0 |
| Stellarium "modern" sky culture | https://github.com/Stellarium/stellarium | Constellation stick figures; German and Chinese constellation names | GPL-2.0-or-later |
| Wikipedia, List of Messier objects | https://en.wikipedia.org/wiki/List_of_Messier_objects | Messier common names, types and distances | CC BY-SA 4.0 |
| NASA JPL planetary satellite data | https://ssd.jpl.nasa.gov/sats/elem/ | Moon orbits and sizes | Public domain |
| NASA JPL small-body database | https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html | Ceres, Eris, Makemake, Haumea, Pluto and Halley orbits | Public domain |
| JPL approximate planetary elements | https://ssd.jpl.nasa.gov/planets/approx_pos.html | Planet orbits for any date | Public domain |
| NASA JPL Horizons (live) | https://ssd.jpl.nasa.gov/api/horizons.api | Live planet, Pluto and Voyager 1 positions | No key |
| SIMBAD (CDS) (live) | https://simbad.cds.unistra.fr/simbad/sim-tap | Star details | No key |
| ESA Gaia DR3 (live) | https://gea.esac.esa.int/tap-server/tap | Stars within about 40 parsecs | No key |
| NASA Exoplanet Archive (live) | https://exoplanetarchive.ipac.caltech.edu/TAP | Planets around nearby stars | No key |
| CelesTrak (live) | https://celestrak.org/NORAD/elements/ | ISS, Tiangong and Hubble orbits | No key |
| Esri World Imagery and reference layers | https://server.arcgisonline.com/ArcGIS/rest/services/ | Satellite photos, roads, place names, borders | Esri terms |
| OpenStreetMap, Nominatim, OSRM demo | https://www.openstreetmap.org | Street map, place search, road routes | ODbL; light-use policies |
| three.js example textures | https://github.com/mrdoob/three.js/tree/r170/examples/textures/planets | Earth day, night-lights and ocean maps | MIT |
| NASA APOD (optional) | https://api.nasa.gov/planetary/apod | Picture-of-the-day link | `DEMO_KEY` or your own free key |

Tamil and Hindi constellation names were written for this app. Most of them follow the traditional names, such as the rasi names and Saptarishi for the Big Dipper.

Libraries load from the jsDelivr CDN: three.js 0.170.0 (with its bloom post-processing add-ons), MapLibre GL 5.24.0 and satellite.js 5.0.0.

**Licence note:** the files in `data/` are derived from CC BY-SA and GPL sources, so they carry those terms. Keep the credits above if you share them. Your own code can stay under the MIT licence in your repository.

**How live data is refreshed:**
- Saved copies are reused until they are older than `CONFIG.REFRESH_MS` in `js/main.js`.
- Requests are rate-limited per site, retried with back-off, and paused after repeated failures.
- When a source can't be reached, the app keeps working on saved or bundled data, and the 📡 badge says **sample**, **cached** or **live**.

**Adding a NASA API key:** set `CONFIG.API_KEYS.NASA_API` in `js/main.js`, or run this in the browser console:
```js
localStorage.setItem('gx-nasa-key', 'YOUR_KEY'); location.reload();
```

## How the descriptions are generated

Each catalogue star gets a plain-language card. `js/describe.js` builds it from the star's catalogue numbers:

| Card item | Worked out from |
|---|---|
| Temperature | B–V colour index (Ballesteros' formula) |
| Brightness compared with the Sun | absolute magnitude |
| Size | brightness and temperature (Stefan–Boltzmann law) |
| Kind of star | spectral luminosity class, with a fallback to its brightness |
| Speed through space | the HYG velocity components |

Messier objects, constellations and moons use templates filled from their own data, such as type, size in light-years, distance range of the stars, and parent planet. Famous objects keep their hand-written text.

## Extending

- **Add a hand-written object:**
  1. Add an entry to `CATALOG` in `js/catalog.js` and its facts to `FACTS`.
  2. Add its text in 5 languages to `CONTENT` (`js/content.js` or `js/content_v3.js`).
- **Add a moon or dwarf planet:** add a row to `MOONS` or `DWARFS` in `js/solar_data.js`.
- **Add a language:** add it to `LANGS` in `js/i18n.js` and a column to every entry in the i18n and content files. Missing text falls back to English.
- **Debugging:** `window.GX` gives access to the app's state in the browser console.

## Known limitations

- **Scale:**
  - Planets and moons are drawn far larger than real, and moons are spread out so they can be seen. Turn on **Real sizes** to compare.
  - The Milky Way's spiral arms are a computer model; our galaxy has never been photographed from outside.
  - Andromeda, the Magellanic Clouds and the other galaxies use their real positions, sizes and tilts, but with illustrated pictures.
- **Missing stars:** 7 constellation stars have no measured distance in HYG, so a few stick figures miss one line.
- **Star motion:** stars move in straight lines. That is accurate for tens of thousands of years, but only illustrative beyond about ±2 million years, where the app stops moving them.
- **Planet accuracy:** good between 1800 and 2050; illustrative more than 3,000 years away. Moons move on circular orbits.
- **Science notes are English-only:** the "More science details" section stays in English. All other student text is translated.
- **Map labels:** place names on the satellite layers come from Esri and OpenStreetMap, so they show English or local names.
- **Free map services:**
  - Nominatim, OSRM and OpenStreetMap tiles are for light use.
  - For a large school deployment, use your own services.
- **Older or low-power devices:** glow effects switch off automatically on weak graphics. They can also be turned off with the **Glow effects** switch.
- **Narration:** speech depends on the voices installed on the device. Tamil and Hindi voices are missing on many computers.
