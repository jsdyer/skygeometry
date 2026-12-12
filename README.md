# Sky Geometry

A local astronomy workbench at [CoolCode](https://coolcode.ca/skygeometry/).
Convert equatorial/horizontal coordinates, inspect a 24-hour altitude curve,
measure angular separations and batch-convert target lists. Compare AAVSO observing targets using the same sky geometry. No visitor API key is required.

<!-- coolcode:guide -->
Turn the **star wheel** to follow Orion. Find the teal times when it is up in darkness, switch cities at the same instant and open telescope images in Sky Archive. Try **Follow Orion** from Langley. Select **Highest in darkness** to see when and where to look, then open the same moment in Nightfinder for Moon and photography planning. Compare Andromeda from Langley and Halifax to see why a change of latitude matters. You can also enter catalogue coordinates, reverse a telescope bearing or convert a CSV locally.
Open Variable stars and try a winter evening in Langley. Find Pollux and search for Betelgeuse in the second box. Select Best together to see the time when the lower star is highest in the dark. Change to Halifax to see how the observing window moves. The curves show height above the horizon. A star’s listed magnitude range gives no prediction of its exact brightness tonight.
<!-- /coolcode:guide -->

## Variable stars

[Open the observing planner](https://coolcode.ca/skygeometry/?view=variables) to pick a location, date, minimum height and solar depression. Use a city or enter a latitude, longitude and IANA time zone. Tonight starts from the local evening, including the previous day for times before 06:00. Changing cities keeps the selected calendar date. The slider starts at the best shared ten-minute sample when there is one. Local times reflect the chosen site. Use the UTC offset in the slider readout to disambiguate clock changes.

Search for a target name, a constellation abbreviation such as Ori or an observing group. The V limit uses the faint end of the reported V range, with missing values excluded when a cutoff is active. Other filters use the AAVSO category and priority flag at collection time. The second search can find entries outside the first set of filters. Surprise me picks a different entry from the first list.

From local noon the planner samples 24 hours of Sun and target altitudes. A shared Astronomy Engine rotation per sample maps the reported direction, treated as J2000, to the local horizontal frame. The chart uses geometric heights and clips curves below the horizon. Each window covers the first to last qualifying sample, which can miss brief events. Best together maximizes the lower of the two heights while both meet the darkness and height limits. It is possible to have no qualifying times. Cloud, Moon, obstructions, refraction, proper motion and physical brightness variation are outside this model.

### Source and credit

We gratefully acknowledge the American Association of Variable Star Observers, its contributing observers and observing sections for the [AAVSO Target Tool](https://targettool.aavso.org/) catalogue and observing priorities. A target can be an object other than a single star. The [data usage guidelines](https://aavso.org/data-usage-guidelines-2026-07/) also request publication notices. The software licence does not cover source data.

The collector makes a single authenticated GET to [targets](https://targettool.aavso.org/TargetTool/api/v1/targets) with `obs_section=all` using HTTP Basic as described in the [API reference](https://targettool.aavso.org/TargetTool/api). Only public planning fields are retained. The collector discards user-specific visibility calculations, free text and observation details. No account or telescope settings are requested or changed. Merge repeated name and RA/Dec triples, pooling section names and priorities. Different aliases and slightly different positions can describe the same star. The RA and Dec join fields are in degrees. Divide RA by 15 for the calculator and Nightfinder. A “near” label is a positional association within 2.5 arcseconds of the wheel's IAU name list, which may include a companion star. The check timestamp indicates the catalogue retrieval. Looking up different evenings does not retrieve past or future lists.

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
moving-object ephemerides, terrain/obstructions, weather and light pollution are not
applied. Do not use static star presets to predict a moving Solar System body. The
refraction option uses an approximate standard atmosphere and is least reliable close
to the horizon. Numerical digits aid comparison, not a claim of measured accuracy.

For example, M31 is a useful starter from Langley: its declination makes it close to
circumpolar there. The Orion Nebula gives a clearer rise/set example. Check the actual
selected date, timezone and frame printed above every result.

## Privacy

A Nightfinder link for a public preset includes its coordinates, time zone, selected UTC time, J2000 coordinates and target name in the URL fragment. For other sites the link omits all settings until the visitor ticks the location box. A fragment stays out of the HTTP request, but anyone who receives the link can read it, and browser history can retain it. Example fields are `#lat=49.105&lon=-122.658&zone=America%2FVancouver&at=2026-12-21T02%3A00%3A00Z&ra=5.58813889&dec=-5.39111111&name=M42`. RA is in hours and the input instant resolves to whole seconds. CSVs stay in tab memory. Location permission is optional.
Coordinates are saved only after **Remember location**; **Forget saved location**
removes `coolcode:skygeometry:location`. The app does not save targets or lists to local storage. Geolocation
is provided by the browser/device; this app does not send the result to a server.
The shared CoolCode counter receives aggregate page opens, not observing inputs.

## Expand or customize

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
configuration change after normal checks. The planner shares the location list. Edit the height or twilight choices in `web/index.html` and the sample interval in `web/variable-model.mjs` (keep it at ten minutes unless also changing labels, grid ticks and tests).

### Refresh the observing list

Store `AAVSO_TARGET_API_KEY` as a repository Actions secret. In Actions choose **Browser tool · Check and publish**, **Run workflow**, branch **main**. The same workflow runs at 13:27 UTC daily. A push normally builds with the saved list. A missing initial list is fetched on trusted main. Pull requests never receive the key. To refresh locally with the key already in the environment, run `python3 scripts/variables.py` and then the tests below. No key is needed to build an existing edition.

Look for a verified target count in the collector step and the updated `checked` timestamp and `count` in [variables.json](https://coolcode.ca/skygeometry/variables.json). Failed collection or tests leave the previous deployment intact. GitHub saves successful editions in the history of `web/variables.json`. The separate schedule guard lists the Pages workflow. Keep any schedule changes in sync with the shared refresh monitor.

## Develop and publish

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

Python 3.12+ and Node 24+. The build reads the saved edition offline. The browser loads the target file from the tool only when you open Variable stars.
`dist/` is generated and ignored. Pages source should be **GitHub Actions**. The
workflow checks units/build and runs browser smoke tests in CI before deploying
successful `main` builds; PRs do not deploy. Assets are relative to the project path.

The tests include a published Meeus spherical-astronomy example, known pole/zenith
geometry, both-frame/refraction round trips, transit residuals, DST gaps/folds,
invalid coordinates and CSV injection protection.

`tool.json` supplies the reviewed catalogue record. Shared hub/Worker/sitemap/watchdog
registration is separate from this repository. Visitor selections and coordinates stay in the browser and the shared Worker needs no AAVSO secret.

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
