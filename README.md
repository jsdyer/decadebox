# Decade Box

By Jeffrey Dyer · [Explore a Canadian day in 1995](https://coolcode.ca/decadebox/)

<!-- coolcode:guide -->
On July 1, 1995, Vancouver airport reached 24.6 °C and Halifax airport reached 16.0 °C. Switch stations, then jump a week to see Rod Stewart take over from Bryan Adams. The sample grocery basket still costs $5.59 because prices are monthly national averages.
<!-- /coolcode:guide -->

## Try the desk

- [Canada Day at Halifax airport](https://coolcode.ca/decadebox/#date=1995-07-01&station=8202250) shows 2.8 mm of total precipitation. Pick a nearby day on the temperature plot or jump to the highest reported daily maximum for the year. The plot rescales within each seven-day window.
- [The following Saturday](https://coolcode.ca/decadebox/#date=1995-07-08&station=8202250) draws its single from the July 3 RPM listing. Open the source record or follow the date into [Chart Time Machine](https://coolcode.ca/charttimemachine/#date=1995-07-08).
- Start with $10. One litre of homogenized milk, a 675 g loaf, a dozen eggs and a kilogram of bananas total $1.32 + $1.24 + $1.60 + $1.43 in July. Add or remove individual products. Compare that basket with December in [Yesterday’s Groceries](https://coolcode.ca/yesterdaysgroceries/#s=survey&p=1995-07&c=1995-12&q=v735169.1,v735175.1,v735174.1,v735182.1). December desks compare with January.
- [A 1,440 kB demo at 14.4 kbit/s](https://coolcode.ca/decadebox/#kb=1440&bps=14400) takes an ideal 800 seconds. Switch to 28.8 kbit/s to halve the time. No file is transferred.

## Edition and evidence

The [December 18, 2026 capture](web/desk-2026-12-18.json) covers every day of 1995 at 17 stations, 51 grocery packages in each of 12 months, and 52 chart listings plus December 26, 1994 for the opening Sunday. Weather alone varies by station. The receipt is an illustration built from averages. The cassette and the date selector evoke a desk in 1995.

**Environment and Climate Change Canada.** [GeoMet daily observations](https://api.weather.gc.ca/collections/climate-daily?lang=en) use the local date, the seven-character climate identifier and the publisher’s present station name and province code. In each station’s days array, January 1 is row zero. Each triple holds MAX_TEMPERATURE and MIN_TEMPERATURE in °C and TOTAL_PRECIPITATION in mm, including melted snow. Trace precipitation is T. We omit estimates, flagged temperatures and missing values from the display and peak calculation. Gaps are stored as null. A tie selects the earliest date. Check [Halifax on July 1](https://api.weather.gc.ca/collections/climate-daily/items/8202250.1995.7.1?f=json). Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

**Statistics Canada.** Adapted from [Table 18-10-0002-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000201), released March 16, 2022, under the [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence). The adaptation carries no endorsement from Statistics Canada. Select GEO Canada and the monthly REF_DATE. Match VECTOR on the receipt to Products and VALUE. The 51 food vectors follow the supermarket selection in Yesterday’s Groceries. Each item contains a name and twelve monthly integer cents. We sum one unit of each distinct selection.

**RPM.** We selected the relevant dated rows from [Chart Time Machine at 6d24f16](https://github.com/jsdyer/charttimemachine/blob/6d24f1625f5ffb561e862d699016ee2f0cb520b5/web/data/charts.json). Chart dates and credits are adapted from Wikipedia contributors’ [1994](https://en.wikipedia.org/wiki/List_of_number-one_singles_of_1994_(Canada)) and [1995](https://en.wikipedia.org/wiki/List_of_number-one_singles_of_1995_(Canada)) Canadian lists and shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Each row has the date, song, artist and corresponding record IDs matched using [RPMD by cdrini](https://github.com/cdrini/rpmd). The most recent listing on or before the chosen day supplies the song. Dates may represent combined issues. [Library and Archives Canada](https://www.canada.ca/en/library-archives/collection/research-help/arts-culture/rpm.html) holds the original charts. Matching a catalogue date does not independently verify each title against a scan. Where no item matches, the link goes to the annual list.

**Modems.** [ITU-T V.32bis](https://www.itu.int/rec/T-REC-V.32bis/) and [V.34 from September 1994](https://www.itu.int/ITU-T/recommendations/rec.aspx?rec=2756) supply nominal rates. Multiply decimal kilobytes by 8,000 and divide by bits per second, rounding seconds up. The model omits handshakes, protocol overhead, compression and retries. File sizes and the $10 budget are examples.

## Privacy

The tool loads its settings and the saved edition from CoolCode. Interactions run in memory. Only copying or opening a desk link includes all selected values in its URL fragment. The song link carries the chosen date. The grocery link carries the package vectors, quantities and two months. Outside references open on request. The shared aggregate counter receives the tool ID. No API keys, accounts or uploaded files are needed.

## Expand or customize

Edit [web/settings.json](web/settings.json) to change the opening date, default station, sample cart, rate options, maximum whole kilobytes or sample file sizes. For example, add a 500 kB file to files. Keep the default station and products in the selected data. Changing observed coverage requires a manual capture.

1. Add a seven-character ECCC climate ID and its short label to stations. For example, 6158733 adds Toronto Pearson alongside Toronto. Use a station with a full 1995 file. For groceries, retain the matching supermarket vectors from Yesterday’s Groceries. Review the receiving tool before adding vectors to both tools.
2. For a new retrieval, run `python3 scripts/capture.py /tmp/decade-$(date +%Y%m%d)` with a new cache directory. Use `--date YYYY-MM-DD` only to reproduce an existing cache with its original date. To change chart inputs, review and update the pinned CHART commit in scripts/capture.py first.
3. Inspect the new edition against GeoMet, the [StatCan ZIP](https://www150.statcan.gc.ca/n1/tbl/csv/18100002-eng.zip) and archive records. The importer rejects truncated or repeated dates, changed identities, anomalous flags and missing price months. It refuses to overwrite an edition. Preserve previous captures.
4. Update the edition filename in web/app.mjs, scripts/build.py, the tests and this guide. Review the links, examples and any changed dates. This is a fixed historical edition without scheduled collection.

## Verify and publish

Use Python 3.12 and Node 24. Install browser checks once with `python3 -m pip install -r tests/browser-requirements.txt` and `python3 -m playwright install chromium`. The ordinary build is offline.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Commit reviewed changes to main and publish with the repository’s GitHub Pages workflow. Check the live desk, station record and outgoing chart and basket links. Follow the [CoolCode release procedure](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for the catalogue record, guide, edition URL, operations, Worker and live checks.
