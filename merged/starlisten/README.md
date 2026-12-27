# Star Listen

Maintained and published by [Sky Geometry](https://github.com/jsdyer/skygeometry). The [parent guide](../../README.md#birthday-radio-and-telescope-logs) explains the connection to the nearby star map, source-specific distances, and how to publish both views together.

[Open Star Listen](https://coolcode.ca/skygeometry/starlisten/) · [Browse the data](web/data/)

Could a radio message sent at birth get a reply by your 50th birthday? Play Birthday radio with the distances from Breakthrough Listen, or search the original pointing logs and event groups.

<!-- coolcode:guide -->
Try Vega at age 50, then move the slider ahead one year. The simulated reply crosses between birthdays. Open the timing list to see which targets could have replied. In Telescope logs, pick HIP105932 for 64 event groups and select a bar to inspect the original rows. The study found zero candidates after screening.
<!-- /coolcode:guide -->

## Birthday radio

- [Try Vega](https://coolcode.ca/skygeometry/starlisten/#radio=50&target=HIP91262&view=play) or [open the answer](https://coolcode.ca/skygeometry/starlisten/#radio=50&target=HIP91262&view=answer). The HIP91262 entry on [Table 2, page 35](https://seti.berkeley.edu/listen2019/listen2019_tables.pdf#page=35) gives 7.75 parsecs. The calculation gives 25.27709 years each way, or 50.55418 years for the round trip.
- [Try Proxima at age 10](https://coolcode.ca/skygeometry/starlisten/#radio=10&target=ProxCen&view=play). Compare the journey with [its 24 Parkes entries](https://coolcode.ca/skygeometry/starlisten/#record=ProxCen). The chart uses distances only. Pointing and event counts have no effect on travel.
- We use the first positive distance for each exact target label. Observations with a distance agree within each label. The simulation covers 1,284 labels. The other 36 are still searchable in Telescope logs. At age 50 a signal could have reached 375 labels, including 95 with time for a reply. The list splits these into replies home, replies in transit and messages still outbound.
- Assume light speed both ways, fixed distances and a reply with no delay. The arrows show elapsed travel on each leg. Comparisons use unrounded times and include arrivals on the selected birthday. The illustration has no angular or size scale. No signal is transmitted and no reply is implied by the observations.

## Reading the chart

The map picks the nearest filtered point in projected display coordinates. Frequency bars count event groups, once per CSV row, by FreqMid in MHz. Each bin starts at its lower edge and omits its upper edge, except for the final inclusive bin. Record links include the receiver and any chosen transmission year. The frequency selection is temporary.

## Data and methods

Breakthrough Listen 2019 observation tables and event group files. Target labels can include calibrators and objects other than stars. This is a fixed edition. Source pages can change independently.

[Price et al.](https://arxiv.org/abs/1906.07750) describe a 1,327-star sample. Here the 1,320 distinct strings are literal labels in 3,033 table rows, not the paper’s population statistic. An observation is [receiver number, MJD, RA, declination, distance in parsecs or null, PDF page]. A group is [source CSV index, FreqMid in MHz, Nevent]. CSV groups join by receiver number and target label after removing a trailing Parkes _S. No group is assigned to a particular observation date. The travel estimate assumes an instantaneous response, fixed distance and 3.26156 light years per parsec. Sky positions use the first occurrence per label.

To reproduce the fixed edition, download [listen2019_tables.pdf](https://seti.berkeley.edu/listen2019/listen2019_tables.pdf) and the three [event CSVs](https://seti.berkeley.edu/listen2019/opendata.html) with their original filenames into a folder. Install Poppler and run `python3 scripts/import_edition.py /path/to/folder`. The importer checks source hashes, matching and totals before replacing targets.json. Add verified alternate names to aliases.json keyed by exact target.

## Using a shared link

Copy link saves the simulated age in whole years, target label and play or answer view in the URL fragment. No birth date or guess is requested for sharing. Telescope logs retain their own links with the record label, optional receiver and sending year. Search text stays in the browser. The standard CoolCode header provides site search, aggregate visit counts by tool ID and the report form. No search text or account information is required. This edition has no scheduled downloads. Updates follow editorial review.

## Expand or customize

Edit `web/data/radio.json` to choose the default label, start age, maximum age (a whole number up to 999) and the featured labels used by Next target. Use exact labels with a distance. These defaults do not limit the destination menu or timing list.

Edit the data under `web/data/` and check each source against its original record. Retain the prior edition in Git. For a new edition, revise `config/edition.json`, the visible dates and examples, the scope in `tool.json` and the evidence checks. Update counts only after reconciling changes. Searches run locally in the tab. No account or API key is required. Opening source links contacts the named provider.

Run the following from the repository root with Python 3.12+ and Node 24+. Building uses only local files.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000/ for a local preview. For the browser tests install `python3 -m pip install -r tests/browser-requirements.txt`, then `python3 -m playwright install chromium` and run `python3 tests/browser_smoke.py`. Set CHROMIUM_PATH to use an existing Chromium binary. Pull requests run checks. After review, a push to main runs the tests and publishes the static build through GitHub Pages. Forks need their own Pages configuration and site metadata.
