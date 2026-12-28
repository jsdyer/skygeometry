# Sky Geometry

A local astronomy workbench at [CoolCode](https://coolcode.ca/skygeometry/).
Convert equatorial/horizontal coordinates, inspect a 24-hour altitude curve,
measure angular separations and batch-convert target lists. No API key or data
collector is required.

<!-- coolcode:guide -->
Choose **Birth-year light** to trace light from a year to matching stars and find one on the local sky. Try a round trip to Proxima Centauri from an event date, then see how the return year changes for Vega. Open **Birthday radio** to test a reply from Vega at age 50, then check the telescope logs. Turn the **star wheel** to follow Orion. Find the teal times when it is up in darkness, switch cities at the same instant and open telescope images in Sky Archive. Try **Follow Orion** from Langley. Select **Highest in darkness** to see when and where to look, then open the same moment in Nightfinder for Moon and photography planning. Compare Andromeda from Langley and Halifax to see why a change of latitude matters. You can also enter catalogue coordinates, reverse a telescope bearing or convert a CSV locally.
Try **Orion over Banff** from Sun Ledger’s Terrain sunrise page on December 21, 2026. The nebula starts above level but behind a ridge. Choose **Next point above the ridge** to see when the gap opens. To use your own terrain, select **Load skyline JSON** below the chart.
<!-- /coolcode:guide -->

## First screen

Choose a place and target on the wheel. Read the time and direction together, then choose **Now** or **Highest in darkness**. The winter example stays reproducible. Observation links lead with the selected time on the chart. Birth-year light shows the distance under the year. A shared telescope log puts its selected target before the phone list. Type a label and press Enter for the first match.

## Birthday radio and telescope logs

[Star Listen](https://coolcode.ca/skygeometry/starlisten/) uses the 2019 Breakthrough Listen tables from [the published edition](https://seti.berkeley.edu/listen2019/opendata.html). From **Birth-year light**, choose **Radio targets** and a star. In the return timeline, try the same star at the number of whole birthdays since your departure. In the game, follow the map link to bring that star back with a January 1 launch in the corresponding year. The light ring shows the year of light reaching the selected star today. The launch date is independent.

The [nearby catalogue](web/data/nearby.json) and [telescope pointings](merged/starlisten/web/data/targets.json) each keep their own measured distances. For example, HYG lists Vega at 7.6787 parsecs and the radio table at 7.75 parsecs. Both assume an instantaneous reply. Compare the estimates by opening [the Vega simulation](https://coolcode.ca/skygeometry/starlisten/#radio=50&target=HIP91262&view=answer). Missing distances stay blank. The radio experiment is fictional and does not transmit anything.

The build [joins identifiers](merged/starlisten/scripts/sky_links.py) by exact catalogue codes after removing spaces, plus ProxCen for HIP 70890 and GJ699 for HIP 87937. A system-level AlphaCen observation is left unmatched to individual components. The join index is generated from the two existing editions. Personal dates never enter the URL. A radio link can include the selected target and a simulated age as a fragment, which stays in the browser.

## Birth-year light

[Find a star](https://coolcode.ca/skygeometry/#lightyears) by calendar year, catalogue identifier or name. The cyan ring spans nominal light travel times for that year up to today. Choose a dot or list entry and take it to the observing wheel. The wheel starts at the highest sampled position in darkness in the next 24 hours, or the highest sampled altitude if none is dark and above the horizon. For a birth year with no match, the page explicitly lists stars outside the band. It does not infer an exact birthday, arrival time or visibility. Dates are based on the visitor’s clock in UTC. Distance errors, motion and the Solar System’s small scale relative to these distances are ignored. A mean Julian year is 365.25 days. One parsec is approximately 3.26156 light-years. The radial map is a distance plot ordered by right ascension, with declination left out. The wheel uses full sky coordinates.

The round-trip timeline starts on January 1 of the selected year. You can keep a different departure date while comparing stars, or choose Send today. It uses twice the selected catalogue distance in light-years as the elapsed Julian years, with an immediate hypothetical reply. The coloured line shows the fraction of both legs elapsed on the device clock. No date is stored or sent.

Data credit: [David Nash / Astronomy Nexus, HYG 4.1](https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT). The adapted JSON catalogue in web/data/nearby.json is distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), separately from the software. CoolCode kept the nearest 50 parsecs excluding the Sun, selected identifiers, distances, J2000 coordinates, apparent magnitudes and constellation codes, then sorted by distance. Multiple stars can be components of a single system. Magnitude six is an approximate visibility threshold. Other catalogue entries can be too faint to see without optics.

## Turn the night sky

Open [the star wheel](https://coolcode.ca/skygeometry/#play) or its [compact view](https://coolcode.ca/skygeometry/?embed=1#play). The opening winter example is 22:30 in Langley on December 20, 2026. Choose Now to centre the 24-hour window on the current minute, or set a start date. Teal marks samples above the horizon in astronomical darkness, purple marks brighter conditions above the horizon and grey means the target is down. The times below the slider provide the same dark intervals in text. Reset winter example restores Orion over Langley. A city change preserves UTC. A date change starts the 24-hour window at local noon and selects eight hours into that window. The slider, drag gesture and playback use ten-minute steps. The full calculator remains available for arbitrary locations and coordinates.

The map projects altitude linearly from overhead to a level horizon, looking up with east on the left. Astronomy Engine transforms fixed J2000 directions. The dotted gold path is the selected object's above-horizon track. Star symbols use relative brightness. Daylight does not hide the symbols. A high point in darkness is a geometric opportunity, without allowances for weather, Moon, terrain, extinction or proper motion. This is a selection of named stars, not a complete chart.

The wheel and calculator include presets in every province and territory. Ten additional city centres and their time zones come from the November 19, 2026 [GeoNames cities500](https://download.geonames.org/export/dump/) selection in [Nightfinder](https://github.com/jsdyer/nightfinder), adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

**Star credit.** Positions, names and visual magnitudes in `web/stars.mjs` are adapted from the [IAU Working Group on Star Names](https://www.iau.org/public/themes/naming_stars/) under Creative Commons Attribution, using the [April 4, 2022 IAU-CSN table](https://github.com/mirandadam/iau-starnames/blob/master/catalog_data/IAU-CSN.txt). The subset uses ASCII names and V magnitudes up to 4.5. This fixed reference needs no recurring download. To extend it, add rows of name, J2000 right ascension in degrees, declination in degrees and visual magnitude, with attribution. Edit line patterns in `web/wheel-model.mjs` and public cities or the M31/M42 presets in `web/config.mjs`. Rebuild and publish as below. The wheel sends no coordinates automatically. Following a planning link includes the selected preset city, time and target in the fragment. The archive link searches for M31 or M42.

## A short observing demonstration

Start with [Orion from Langley and Halifax at the same moment](https://coolcode.ca/connections/orion/) to compare the two skies side by side. Then explore one site at a time.

1. Open [Orion from Langley](https://coolcode.ca/skygeometry/#demo=orion) at 19:00 Pacific on December 20, 2026. Its centre is about 2.2° below the eastern horizon. Select **Highest in darkness** to jump to the highest sampled point with the Sun at or below −18° and the target at or above 0°. Here that sample is 00:50 the next morning, about 35.5° high. The separately calculated upper transit falls near 00:48. Actual observing conditions depend on Moon, terrain and weather.
2. Open [Andromeda](https://coolcode.ca/skygeometry/#demo=andromeda), inspect the lowest point, then change the site to Halifax. The centre stays above a flat horizon in Langley but sets in Halifax.
3. Compare [Polaris over Halifax](https://coolcode.ca/skygeometry/#demo=polaris) with [summer twilight in Whitehorse](https://coolcode.ca/skygeometry/#demo=summer). Geometric altitude and darkness answer different questions.

Sky Geometry answers where to point and converts either way between catalogue and horizon coordinates. [Nightfinder](https://coolcode.ca/nightfinder/) compares observing nights, Moon and planets, local obstructions and camera framing. The chart link carries a fixed J2000 direction and the inspected instant. Nightfinder selects its nearest time sample and applies its own planner settings. Sky Geometry reads the same fragment fields in return. Neither link transfers a horizon, CSV, refraction preference or camera profile.

## Compare a target with terrain

Open [Banff in Terrain sunrise](https://coolcode.ca/sunledger/horizon/?place=banff&day=2026-12-21) and follow **Try Orion over Banff in Sky Geometry**. At 02:30 UTC on December 22 the Orion Nebula is 7.15° above level and the terrain in that direction reaches 9.83°. The first ten-minute sample above the ridge is 02:50 UTC. At 03:00 UTC the target clears the ridge by about 2.02°. A gap is the difference between unrounded angles. The exact instant of clearance can fall between samples.

For another site, download **Save skyline JSON** in Sun Ledger and choose **Load skyline JSON** in [Sky Geometry](https://coolcode.ca/skygeometry/#terrain). If either coordinate differs, the chart pauses the comparison. Choose **Use skyline location** to move to that point and preserve the start instant. Changing targets keeps the terrain for identical coordinates. **Remove skyline** clears the file or the profile in the current link.

The dashed line follows terrain at the target’s changing azimuth. Sky Geometry interpolates linearly between adjacent heights, wrapping through true north. A 5° target due east at Banff sits 8.4° below the 13.4° ridge. Undefined bearings have no terrain estimate. The line uses the loaded terrain grid, which can miss trees, buildings and narrow ridges. Rise and set events, the star wheel, darkness shortcuts and CSV exports still use the level horizon. The refraction setting affects the target’s height. It does not change the terrain.

## What it calculates

- **RA/Dec → Alt/Az and back:** decimal or sexagesimal input; RA explicitly in hours
  or degrees; azimuth clockwise from north (east 90°, south 180°, west 270°).
- **J2000 versus of date:** Astronomy Engine rotates J2000 coordinates for precession
  and nutation. Of-date inputs use the true equator at the specified time. The curve, crossing and transit calculations rotate that input back to a single J2000 direction before advancing the clock.
- **Observation time:** UTC or an IANA time zone. Spring-forward nonexistent times
  are rejected. Repeated fall-back times have explicit first/second choices.
  Dates 1600–2200 are accepted. Time-zone rules come from the browser's IANA database;
  update the browser when civil-time rules change. The same stale-clock fallback as Nightfinder preserves year-round Pacific time in [Vancouver](https://news.gov.bc.ca/releases/2026AG0013-000209) and UTC−6 for [Edmonton](https://www.alberta.ca/albertas-new-time-system-abt) and [Yellowknife/Inuvik](https://www.gov.nt.ca/en/newsroom/northwest-territories-ends-seasonal-time-change) if the browser still repeats the old winter transition in November 2026. UTC avoids local clock-rule dependencies.
- **Local apparent sidereal time, hour angle, next upper meridian transit.** Transit
  is not uniquely meaningful at a celestial or geographic pole.
- **24-hour altitude curve:** 10-minute default samples, approximate standard
  refraction optional, daylight/twilight/astronomical-night shading from the Sun's
  geometric altitude. Horizon-crossing times refine sampled sign changes; extremely
  brief grazing crossings between samples can be missed. All-sample labels say so.
- **Angular separation:** two directions in the same selected equatorial system.
- **CSV:** `name,ra,dec` columns, quoted fields, per-row errors, 2,000-row/1 MiB limits,
  downloadable results and a separate altitude-curve export. The visible batch preview
  shows the first 100 rows; the download includes all rows. User-supplied text cells
  beginning with spreadsheet formula characters are prefixed with an apostrophe.

These are **fixed-direction** calculations. Proper motion, parallax, annual aberration,
moving-object ephemerides, local obstructions, weather and light pollution are not
applied. Do not use static star presets to predict a moving Solar System body. The
refraction option uses an approximate standard atmosphere and is least reliable close
to the horizon. Numerical digits aid comparison, not a claim of measured accuracy.

For example, M31 is a useful starter from Langley: its declination makes it close to
circumpolar there. The Orion Nebula gives a clearer rise/set example. Check the actual
selected date, timezone and frame printed above every result.

## Privacy

Skyline JSON files are read locally in memory. A Sun Ledger preset link includes the public viewpoint, time, target and skyline in the URL fragment. Anyone with the link can read it. Sky Geometry does not follow URLs in files or send skyline data to Nightfinder.

A Nightfinder link for a public preset includes its coordinates, time zone, selected UTC time, J2000 coordinates and target name in the URL fragment. For other sites the link omits all settings until the visitor ticks the location box. A fragment stays out of the HTTP request, but anyone who receives the link can read it, and browser history can retain it. Example fields are `#lat=49.105&lon=-122.658&zone=America%2FVancouver&at=2026-12-21T02%3A00%3A00Z&ra=5.58813889&dec=-5.39111111&name=M42`. RA is in hours and the input instant resolves to whole seconds. CSVs stay in tab memory. Location permission is optional.
Coordinates are saved only after **Remember location**; **Forget saved location**
removes `coolcode:skygeometry:location`. The app does not save targets or lists to local storage. Geolocation
is provided by the browser/device; this app does not send the result to a server.
The shared CoolCode counter receives aggregate page opens, not observing inputs.

## Expand or customize

Edit the Star Listen sources in [merged/starlisten](merged/starlisten/README.md). Run the Node and Python tests in both folders, then run `python3 scripts/build.py` from this root. Run `python3 tests/browser_smoke.py` here and again from `merged/starlisten`. The one Pages workflow deploys both views. Existing links and counter IDs stay independent. The [original archive](https://github.com/jsdyer/starlisten/tree/79df7e3bf798a44a41b70f845b2886261165c955) holds the earlier history.

The skyline reader in `web/skyline.mjs` accepts Sun Ledger v1 JSON up to 64 KiB. PVGIS files have 48 pairs and Mapzen files have 360. Each pair gives the bearing clockwise from true north and the height above horizontal in degrees. To add a terrain model, update both the reader and Sun Ledger’s `web/horizon/skyline.mjs` exporter, check spacing and units against an independent bearing, then extend `tests/skyline.test.mjs` in both tools. Run the build and browser checks below. Publish the reader before the new exporter. Existing files need no data refresh.

To reproduce the dated HYG subset run `python3 scripts/nearby.py /path/to/hygdata_v41.csv` with the HYG 4.1 CSV from the source above. Review any edition, hash, licence and distance cut changes in the importer before replacing this static reference. The tab derives the earliest year from the file and updates departure years locally.


Edit `web/config.mjs`:

- Add any number of `locations` with `name`, `latitude`, `longitude`, `timeZone`.
- Add targets with `name`, `ra`, `dec`, `epoch` (`J2000` or `ofdate`). The bundled
  fixed J2000 directions are convenient approximate reference points, not a current
  astrometric catalogue. Use your own catalogue's correct epoch and position.
- Add a `demos` entry with a unique URL-safe ID, clear label, exact place and target names, local start time and an explanation. Verify its reference results and share it using `#demo=ID`.
- Set `plotStepMinutes` between 1 and 60 (10 by default). Smaller intervals produce
  denser plots and more CPU work. `maxCsvRows`/`maxCsvBytes` bound batch processing.

Example additional preset:

```js
{name:'Sydney, Australia',latitude:-33.8688,longitude:151.2093,timeZone:'Australia/Sydney'}
```

Visitors can always enter other valid coordinates and locations. Tests exercise an
extra location and target beyond the bundled starter configuration. Push a reviewed
configuration/source change after normal checks; there is no remote-data refresh.

## Develop and publish

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

Python 3.12+ and Node 24+; build and runtime require no network/package install.
`dist/` is generated and ignored. Pages source should be **GitHub Actions**. The
workflow checks units/build and runs browser smoke tests in CI before deploying
successful `main` builds; PRs do not deploy. Assets are relative to the project path.

The tests include a published Meeus spherical-astronomy example, known pole/zenith
geometry, both-frame/refraction round trips, transit residuals, DST gaps/folds,
invalid coordinates and CSV injection protection.

`tool.json` supplies the reviewed catalogue record. Shared hub/Worker/sitemap/watchdog
registration is separate from this repository. No data collection schedule, collector
secret or freshness timestamp is required.

## Independent numerical check

The two-coast Orion regression uses ERFA via PyERFA 2.0.1.5. This optional reference calculation is independent of the browser library. It uses UT1 approximately equal to UTC and the IAU 2006/2000A rotation. The comparison checks geometric angles at one instant, without atmosphere, aberration, proper motion or polar motion. It does not predict pointing accuracy in the field.

```python
import erfa as e, numpy as np
rad = np.pi/180
ut = e.dtf2d("UTC", 2026, 12, 21, 2, 0, 0.)
tt = e.taitt(*e.utctai(*ut))
direction = e.s2c(5.588138888888889*15*rad, -5.391111111111111*rad)
ra, dec = e.c2s(e.pnm06a(*tt) @ direction)
for lat, lon in [(49.105, -122.658), (44.649, -63.575)]:
    az, alt = e.hd2ae(e.gst06a(*ut, *tt) + lon*rad - ra, dec, lat*rad)
    print(alt/rad, az/rad)
```

Reference altitude and azimuth are −2.199117° and 95.670597° in Langley, +34.000104° and 145.596009° in Halifax. The tests allow 0.0001° for this comparison. The [US Naval Observatory](https://aa.usno.navy.mil/faq/alt_az) explains the underlying hour-angle geometry.

## Astronomy Engine and licence

Vendored unmodified ESM source from **Astronomy Engine v2.1.19**:
`https://raw.githubusercontent.com/cosinekitty/astronomy/v2.1.19/source/js/esm/astronomy.js`.
`web/vendor/astronomy.mjs` is the same source with an `.mjs` filename; the original MIT
licence is in `web/vendor/astronomy-LICENSE.txt`. See
[upstream documentation](https://github.com/cosinekitty/astronomy/blob/v2.1.19/source/js/README.md).
Vendoring makes normal builds offline and reproducible. Review and re-run numerical
tests before updating the vendored version. No code is copied from astronomy.tools.
Application code is MIT; see `LICENSE`.
