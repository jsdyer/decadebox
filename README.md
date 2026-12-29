# Decade Box

By Jeffrey Dyer · [Explore a Canadian day in 1995](https://coolcode.ca/decadebox/)

<!-- coolcode:guide -->
On July 1, 1995, Vancouver airport reached 24.6 °C and Halifax airport reached 16.0 °C. Switch stations, then jump a week to see Rod Stewart take over from Bryan Adams. The $5.59 basket uses monthly national averages. Try Date the Tape with just a baseball score, then dial the winning date to hear the news. Step back to a 1983 Radio Shack flyer in the Retro Computer Store. Would you buy a second drive or a second computer?
<!-- /coolcode:guide -->

## Try the desk

- [Canada Day at Halifax airport](https://coolcode.ca/decadebox/#date=1995-07-01&station=8202250) shows 2.8 mm of total precipitation. Pick a nearby day on the temperature plot or jump to the highest reported daily maximum for the year. The plot rescales within each seven-day window.
- [The following Saturday](https://coolcode.ca/decadebox/#date=1995-07-08&station=8202250) draws its single from the July 3 RPM listing. Open the source record or follow the date into [Chart Time Machine](https://coolcode.ca/charttimemachine/#date=1995-07-08).
- Start with $10. One litre of homogenized milk, a 675 g loaf, a dozen eggs and a kilogram of bananas total $1.32 + $1.24 + $1.60 + $1.43 in July. Add or remove individual products. Compare that basket with December in [Yesterday’s Groceries](https://coolcode.ca/yesterdaysgroceries/#s=survey&p=1995-07&c=1995-12&q=v735169.1,v735175.1,v735174.1,v735182.1). December desks compare with January.
- [A 1,440 kB demo at 14.4 kbit/s](https://coolcode.ca/decadebox/#kb=1440&bps=14400) takes an ideal 800 seconds. Switch to 28.8 kbit/s to halve the time. No file is transferred.

## Two ways to explore the same date

- [Date the Tape](https://coolcode.ca/decadebox/date-the-tape/) starts with three fictional home movies. In Tape A, six games match the score. The radio cuts that to two. Both were Sundays, so use the temperature to separate them. Under **My clues**, change the club, opponent, station or temperature tolerance and export candidate days. Unobserved weather is reported separately when it matters. The page never reads a video.
- [Dial a Day](https://coolcode.ca/decadebox/dial-a-day/) takes six digits in MMDD95 order. Dial 072395 to hear the Toronto high, chart credit and both final scores. Pick another station or jump from a matching tape. The synthetic voice plays from local phrases, with no music or historical broadcasts. An optional recording plays after a date’s bulletin in this tab. It stays on the device and is omitted from saved WAVs, transcripts and links.
- For an offline exhibit, follow the [phone player guide](phone/README.md). Try `python3 phone/dial.py 072395 --out july23.wav` before connecting a keypad.

Edit [the studio settings](web/studio/config.json) to change the opening day, station, presets, mysteries or edition paths. Use the same climate IDs as the desk. Each clue pairs a caption with its filter. Check the resulting candidate counts in `tests/studio.test.mjs` after changing the stories.

**Baseball.** The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".

The [Ballpark Diary snapshot](https://github.com/jsdyer/ballparkdiary/blob/691b9f9ea3043c7213a0faca6d3ebe8064bb3087/web/games.json) supplies 144 regular-season games per Canadian team, including separate entries for doubleheaders. Download that file as games.json and run `python3 scripts/scorebook.py games.json web/studio/games-YYYY-MM-DD.json` with a fresh destination named for the capture. Update the scores path, page source links and tests together. Review club labels and compare known scores with Ballpark Diary before publishing.

**Telephone audio.** The supplied phrases use the CMU Flite SLT voice via FFmpeg. To refresh after a station, song or team change, run `python3 scripts/voice.py web/studio/line95-v2` with an FFmpeg build containing the flite filter. Point the voice setting to `studio/line95-v2`, keep both the cue JSON and WAV and run the tests below. No speech service, voice installation or FFmpeg is needed to use the pages.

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

## Retro Computer Store section

[Open Retro Computer Store](https://coolcode.ca/decadebox/retrocomputerstore/) · [Source, inputs and refresh instructions](merged/retrocomputerstore/README.md) · [Original revision](https://github.com/jsdyer/retrocomputerstore/tree/e515dc9746064fffaf5ab0e3ba1693681a6fa2fd)

Maintain this section in `merged/retrocomputerstore/`. The host build runs its offline build before publishing both tools together. Existing URLs under `/retrocomputerstore/` redirect to the same relative paths in the section. Keep its original counter ID, saved settings and data filenames so Decade Box can report the two sections separately and together. The archived repository holds earlier commits. This section has no scheduled collector.

```sh
(cd merged/retrocomputerstore && node --test tests/*.test.mjs && python3 -m unittest discover -s tests && python3 scripts/build.py && python3 tests/browser_smoke.py)
python3 scripts/build.py
```
