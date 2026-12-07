# Bethlehem Sky (AppADay 214)

Replay the night sky over Bethlehem between 10 BC and AD 1 and test the main theories of the Star of Bethlehem against where the planets actually were. Pick a theory from the Theory Tour and the app jumps to the date, time and view it points to, shows the separation between the two objects, and lets you scrub, step or play time to watch the planets move and loop. Matthew 2 (Douay-Rheims) sits one tap away, with a short Catholic note. It is an illustration of the theories, not a proof.

Live: https://augustineiacopelli.github.io/appaday/ (portfolio, app 214)

## What you can do

- One stereographic sky view for Bethlehem (31.70 N, 35.20 E). Drag to pan, pinch or wheel to zoom (8 to 200 degrees), double tap to return to the all-sky view.
- Date inputs with a BC/AD toggle (day, month, year; Julian calendar), a time slider in 10 minute steps in Bethlehem local mean time, step buttons (1 hour, 1 day, 1 week) and play or pause at 1 hour, 1 day or 1 week per second.
- Separation readout between any two of the Sun, Moon, five planets, Regulus, Spica, Aldebaran, Antares and Pollux, as degrees and minutes. Tap an object, then long-press (or shift-click) a second one to fill it in.
- Planet trails (2, 6, 12 or 24 weeks either side) fixed against the stars, so retrograde loops show. Dots every 7 days, date labels every 4 weeks.
- Tap cards with magnitude, constellation, altitude and azimuth, rise and set, distance, and "Measure from here".
- Theory Tour: Kepler's three conjunctions of Jupiter and Saturn in 7 BC, Molnar's occultation of Jupiter by the Moon in 6 BC, Martin's six events in 3 and 2 BC, and the 5 BC "broom star" (text only). Each card has a caveats line and the live separation computed by the app.
- Settings (gear): constellation lines and names, star names, planet labels, alt/az grid, horizon fill, default speed, return to the default date (25 Dec 2 BC, 20:00), reset all with an in-app confirm step.

Everything is saved in localStorage under `appaday-214-bethlehemsky`. There is no Claude API, no key, and no network use apart from the portfolio backlink and the Save to Phone files.

## Accuracy notes

- Years are astronomical inside the code (1 BC = 0, 7 BC = -6). Dates use the Julian calendar only (Meeus ch. 7). Time is Bethlehem local mean time (UT plus 2 h 20.8 m for 35.20 E). Delta T uses the Espenak and Meeus polynomial for -500 to 500 (about 2.9 hours), which matters for the Moon.
- Mercury, Venus, Mars and the Earth-Moon barycenter use the JPL "Approximate Positions of the Planets" Table 2a elements. Jupiter and Saturn use mean elements fitted locally to VSOP87 over 11 BC to AD 1 (fit residual about 0.01 degree), because the long-span elements drifted by several degrees for those two planets when tested at this date. The app is limited to that date range.
- The Moon uses Meeus ch. 47 in full, with topocentric parallax for Bethlehem (775 m) before alt/az and before any Moon separation shown.
- Precession is Meeus 21.2 (rigorous). Nutation and aberration are ignored (each under about 0.01 degree). Light time is ignored. Refraction is a fixed 0.57 degree lift used only for rise and set.
- "In" or "near" a constellation is the constellation of the nearest catalog star (planets, Sun and Moon are matched against zodiac stars only), because the app carries no boundary data.
- Martin's Venus and Jupiter merger is about half an arcminute in precise ephemerides. This app's approximate math may show a few arcminutes.
- The Molnar occultation happened in daylight (Sun about 67 degrees high), so it could not have been seen.

## Tests

`node test.js` extracts the data and ASTRO regions from `index.html` and runs them in Node's vm. It checks the Meeus calendar, Moon and precession examples, then scans the app's own separations for every event in the Tour (three Jupiter-Saturn conjunctions, the Moon-Jupiter occultation geocentric and topocentric, three Jupiter-Regulus passes, two Venus-Jupiter conjunctions, four Jupiter stations), the constellations, and that every Tour card's time has the pair above 10 degrees with the Sun below -6 (Molnar excepted). Expected values were verified with PyEphem (VSOP87 and ELP2000).

## Credits

- Star data: HYG database v4.1 (astronexus), CC BY-SA 4.0, https://github.com/astronexus/HYG-Database. The packed star list in `index.html` is a derived work and is shared under the same license.
- Constellation lines: d3-celestial by Olaf Frohn, BSD-3, https://github.com/ofrohn/d3-celestial.
- Planet elements: JPL Solar System Dynamics, Approximate Positions of the Planets.
- Algorithms: Jean Meeus, Astronomical Algorithms (calendar, sidereal time, precession, Moon, parallax).
- Scripture: Douay-Rheims Bible, Challoner revision, public domain.

## Files

- `index.html`: the whole app (HTML, CSS and JS inline, no frameworks, no build step).
- `test.js`: the astronomy tests.
- `README.md`: this file.

## Run it

Open `index.html` in a browser, or serve the folder with `python3 -m http.server`.
