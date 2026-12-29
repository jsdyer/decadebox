**[This section now runs in Decade Box](https://coolcode.ca/decadebox/retrocomputerstore/).** Run the commands below from `merged/retrocomputerstore/`. Publish through the [host build](../../README.md). The original address remains a permanent shortcut.

# Retro Computer Store

[Open Retro Computer Store](https://coolcode.ca/retrocomputerstore/) · By Jeffrey Dyer

Shop vintage computers at documented Canadian and US prices. Browse Newfoundland newspaper ads, set a budget and adjust your order for inflation.

<!-- coolcode:guide -->
Which cost more in 1983, a second disk drive or a second computer? Pick one, swap in another Colour Computer and check the prices in the Newfoundland flyer. Shop the Canadian or US shelf and set a budget. Each market uses its own annual CPI.
<!-- /coolcode:guide -->

## The 1983 price quiz

[Play](https://coolcode.ca/retrocomputerstore/#dilemma=1983&view=play) or [open the receipts](https://coolcode.ca/retrocomputerstore/#dilemma=1983&view=answer). Both imaginary orders start with the 64K one-drive TRS-80 Model 4 (26-1068) at C$2,499. Moving to the two-drive model (26-1069) at C$2,999 adds C$500. Keeping the one-drive model and adding the 16K Extended Colour Computer (26-3002) at the C$499 sale price totals C$2,998. Swap in the 16K Standard or 32K Extended to recompute both totals. Tap a price card after answering to open the exact machine on the Canadian shelf.

[The Pilot, May 18, 1983, Radio Shack flyer page 7](https://dai.mun.ca/pdfs/lewispilot/Pilot19830518.pdf#page=41) in Memorial University’s collection puts both offers on the same page. The ad lists May 30 availability for the Model 4 and June 25 expiry for the Colour Computer sale. The comparison uses advertised Canadian dollars before tax and excludes a separate TV. The illustrations are original. The shop’s inflation-adjusted counter is separate from these 1983 totals. Links to saved carts and searches still open the shop directly.

## Sources and interpretation

Four Newfoundland newspaper issues in the Memorial University Digital Archives Initiative supply 14 Canadian offers. Each advert entry links to the original scan and uses the issue year. The 8K Model 100 pair shares catalogue number 26-3801. The reference shelf covers configurations from 1971–2007. Each record links to its price source, including the Computer History Museum timeline, IBM’s August 1981 press release (archived by DOS History), IBM History, the Stanford archive and Apple Newsroom. The dates identify the particular quote or configuration. Silhouettes are original CSS illustrations. The order contains at most one of each item. Source currencies stay separate. Each line rounds to cents after multiplying the historical price by the base index divided by the price-year index. Approximate source amounts carry through to the total. These are purchasing power estimates, with no resale or availability claims.

US data in web/data/cpi.json come from [BLS](https://download.bls.gov/pub/time.series/cu/cu.data.1.AllItems), series CUUR0000SA0, period M13. Canadian data in canada.json come from [Statistics Canada](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000501), vector v41693271, under the Statistics Canada Open Licence. Both are annual national all-items averages through 2025.

## Expand or customize

Add a unique id, name, quote year, existing CSS shape, original note, publisher, approximate flag (approx) and market-specific [number, source URL] pairs in web/data/machines.json. Verify the linked configuration. An optional further list holds additional [label, URL] references. Add a silhouette in web/style.css for a new shape. Update both country index files from the series above before changing the common base year in web/data/settings.json and the method note. Edit example, picks, currency and budget there. For the quiz, keep four1 and four2 as the two base configurations. List the comparable Colour Computer IDs in colourComputers in web/data/settings.json, first item as the opening comparison. Verify the same 1983 flyer page, exact CAD prices and edition labels before adding a choice. Historical prices require editorial verification and have no automatic import.

## Build, test and publish

Use Python 3.12 and Node 24. The ordinary build requires no network. Install browser test support once with `python3 -m pip install -r tests/browser-requirements.txt` and `python3 -m playwright install chromium`.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Commit the reviewed inputs, source, tests, tool.json and this guide. Push main with GitHub Pages set to GitHub Actions. Verify the published link and source dates. In the CoolCode hub follow docs/tool-lifecycle.md, import the guide with `python3 scripts/sync_guides.py --with-manifests --tool retrocomputerstore`, regenerate README and check the catalogue, Worker and watchdog registrations. Assets stay project-relative. The final build adds the shared search navigation.

## Privacy

No account, ads or saved profiles. Controls run in the browser. A shared link can include selections in its fragment. The shared counter receives aggregate tool events without the entered values. The manuals link opens Manual Shelf, which sends the published model name to Internet Archive.

Search by a full name or an exact model code such as **C64**. Spaces and hyphens in that code are optional. The market and decade still apply.
