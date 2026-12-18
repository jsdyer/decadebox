"""Recreate one 1995 edition from annual station files, the StatCan table and the RPM index."""
import argparse
import csv
from datetime import date, timedelta
from decimal import Decimal
import io
import json
from pathlib import Path
import re
from urllib.request import urlopen
import zipfile

WEB = Path(__file__).resolve().parents[1]/'web'
START = date(1995,1,1)
CHART = 'https://raw.githubusercontent.com/jsdyer/charttimemachine/6d24f1625f5ffb561e862d699016ee2f0cb520b5/web/data/charts.json'
PRICES = 'https://www150.statcan.gc.ca/n1/tbl/csv/18100002-eng.zip'
GEO = 'https://api.weather.gc.ca/collections/climate-daily/items?f=json&LOCAL_YEAR=1995&CLIMATE_IDENTIFIER={}&limit=366'


def observations(raw, station, label):
    rows = raw['features']
    if not len(rows) == raw['numberMatched'] == raw['numberReturned'] == 365:
        raise ValueError(f'Incomplete station year {station}')
    names = set()
    days = [None] * 365
    for feature in rows:
        r = feature['properties']
        day = date.fromisoformat(r['LOCAL_DATE'][:10])
        index = (day-START).days
        if (day.year != 1995 or days[index] is not None or station != r['CLIMATE_IDENTIFIER']
                or feature['id'] != f'{station}.1995.{day.month}.{day.day}'):
            raise ValueError('Unexpected day or station')
        names.add((r['STATION_NAME'], r['PROVINCE_CODE']))
        values = []
        for key in ['MAX_TEMPERATURE','MIN_TEMPERATURE','TOTAL_PRECIPITATION']:
            v, flag = r[key], r[key+'_FLAG']
            precipitation = key == 'TOTAL_PRECIPITATION'
            if v is not None and (type(v) not in (float, int) or
                                  not ((0 <= v < 2000) if precipitation else (-100 <= v <= 70))):
                raise ValueError('Invalid reading')
            if flag == 'T' and precipitation and v == 0:
                values.append('T')
            elif flag in (None, 'M', 'E'):
                values.append(v if flag is None else None)
            else:
                raise ValueError('Check observation flag')
        high, low, _ = values
        if high is not None and low is not None and high < low:
            raise ValueError('Inverted temperatures')
        days[index] = values
    if len(names) != 1 or not any(None not in row for row in days):
        raise ValueError('No complete weather or changed station')
    name, province = names.pop()
    return dict(name=name, label=label, province=province, days=days)


def groceries(rows, keys):
    items = {}
    if not keys or len(set(keys)) != len(keys):
        raise ValueError('Empty or repeated product')
    for r in rows:
        key, month = r['VECTOR'],r['REF_DATE']
        if key not in keys or not month.startswith('1995-'):
            continue
        item = items.setdefault(key, dict(name=r['Products'], cents=[None]*12))
        m = int(month[-2:])-1
        if (r['GEO'] != 'Canada' or r['UOM'] != 'Dollars' or r['SCALAR_FACTOR'] != 'units'
                or r['STATUS'] or not 0 <= m < 12 or item['cents'][m] is not None
                or item['name'] != r['Products']):
            raise ValueError('Unexpected price row')
        cents = Decimal(r['VALUE'])*100
        if cents <= 0 or cents != int(cents):
            raise ValueError('Unexpected price')
        item['cents'][m] = int(cents)
    if set(items) != set(keys) or any(None in i['cents'] for i in items.values()):
        raise ValueError('Incomplete price coverage')
    return {key:items[key] for key in keys}


def listings(rows):
    # The first Sunday belongs to the last listing of 1994.
    charts = sorted(row for row in rows if '1994-12-26' <= row[0] < '1996-01-01')
    expected = [(START+timedelta(days=i)).isoformat() for i in range(-6,365,7)]
    if [c[0] for c in charts] != expected or any(not t or not a for d,t,a,ids in charts):
        raise ValueError('Check listing coverage and credits')
    return charts


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('cache',type=Path,help='New directory for raw downloads or existing cache')
    parser.add_argument('--date', default=date.today().isoformat(), help='Retrieval date of the raw files')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    def get(name, url):
        path = args.cache/name
        if not path.exists():
            with urlopen(url, timeout=60) as response:
                path.write_bytes(response.read())
        return path
    config = json.loads((WEB/'settings.json').read_text())
    charts = listings(json.loads(get('charts.json', CHART).read_text()))
    with zipfile.ZipFile(get('prices.zip', PRICES)) as archive:
        with io.TextIOWrapper(archive.open('18100002.csv'), encoding='utf-8-sig') as source:
            items = groceries(csv.DictReader(source),config['items'])
    stations = {}
    for code, label in config['stations'].items():
        if not re.fullmatch('[A-Z0-9]{7}', code):
            raise ValueError('Check climate identifier')
        stations[code] = observations(json.loads(get(code+'.json', GEO.format(code)).read_text()), code, label)
    edition = dict(retrieved=date.fromisoformat(args.date).isoformat(),stations=stations,items=items,charts=charts)
    destination = WEB/f"desk-{edition['retrieved']}.json"
    with destination.open('x') as out:
        out.write(json.dumps(edition,ensure_ascii=False,separators=(',',':'))+'\n')
    print(destination,len(stations),len(items),len(charts))


if __name__ == '__main__':
    main()
