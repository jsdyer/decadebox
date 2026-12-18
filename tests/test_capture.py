import copy
from datetime import date, timedelta
import json
from pathlib import Path
import sys
import unittest

WEB = Path(__file__).resolve().parents[1] / 'web'
sys.path.insert(0, str(WEB.parent/'scripts'))
from capture import groceries, listings, observations


def weather():
    features = []
    for i in range(365):
        day = date(1995,1,1)+timedelta(days=i)
        features.append({'id':f'1234567.1995.{day.month}.{day.day}', 'properties':{
            'LOCAL_DATE':day.isoformat(), 'CLIMATE_IDENTIFIER':'1234567', 'PROVINCE_CODE':'BC',
            'STATION_NAME':'TEST', 'MAX_TEMPERATURE':5, 'MIN_TEMPERATURE':-2,
            'TOTAL_PRECIPITATION':0, 'MAX_TEMPERATURE_FLAG':None, 'MIN_TEMPERATURE_FLAG':None,
            'TOTAL_PRECIPITATION_FLAG':None}})
    return dict(features=features,numberMatched=365,numberReturned=365)


class CaptureTests(unittest.TestCase):
    def test_reordering_and_flags(self):
        raw = weather()
        raw['features'][0]['properties'].update(MIN_TEMPERATURE_FLAG='E',TOTAL_PRECIPITATION_FLAG='T')
        raw['features'].reverse()
        days = observations(raw,'1234567','Test')['days']
        self.assertEqual(days[0],[5,None,'T'])
        self.assertEqual(days[1],[5,-2,0])

    def test_reject_bad_weather(self):
        raw = weather()
        raw['features'].pop()
        with self.assertRaises(ValueError):
            observations(raw,'1234567','Test')
        raw['features'].append(copy.deepcopy(raw['features'][0]))
        with self.assertRaises(ValueError):
            observations(raw,'1234567','Test')
        for patch in [dict(MAX_TEMPERATURE=-5),dict(MIN_TEMPERATURE_FLAG='Z'),dict(CLIMATE_IDENTIFIER='X')]:
            raw = weather()
            raw['features'][0]['properties'].update(patch)
            with self.assertRaises(ValueError):
                observations(raw,'1234567','Test')

    def test_prices(self):
        rows = [dict(REF_DATE=f'1995-{m:02}', VECTOR='v99', GEO='Canada', Products='Test',
                     VALUE=f'1.{m:02}', UOM='Dollars', SCALAR_FACTOR='units', STATUS='') for m in range(1,13)]
        self.assertEqual(groceries(reversed(rows),['v99'])['v99']['cents'],list(range(101,113)))
        for bad in [rows[:-1],rows+[rows[0]],[dict(rows[0],VALUE='1.099')]+rows[1:]]:
            with self.assertRaises(ValueError):
                groceries(bad,['v99'])

    def test_saved_edition_and_coverage(self):
        cfg = json.loads((WEB/'settings.json').read_text())
        data = json.loads((WEB/'desk-2026-12-18.json').read_text())
        self.assertEqual(set(cfg['stations']),set(data['stations']))
        self.assertEqual(cfg['items'],list(data['items']))
        self.assertTrue(set(cfg['defaultCart']).issubset(data['items']))
        self.assertIn(cfg['defaultStation'],data['stations'])
        self.assertIn(cfg['defaultBps'],cfg['rates'])
        for row in data['items'].values():
            self.assertEqual(len(row['cents']),12)
            self.assertTrue(all(type(p) is int and p>0 for p in row['cents']))
        for key,station in data['stations'].items():
            self.assertEqual(station['label'],cfg['stations'][key])
            self.assertEqual(len(station['days']),365)
            for hi,lo,mm in station['days']:
                if None not in (hi,lo):
                    self.assertGreaterEqual(hi,lo)
                if mm not in [None,'T']:
                    self.assertGreaterEqual(mm,0)
        self.assertEqual(listings(reversed(data['charts'])),data['charts'])
        with self.assertRaises(ValueError):
            listings(data['charts'][1:])
