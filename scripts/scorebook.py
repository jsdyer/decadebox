"""Extract a reviewed season from a local Ballpark Diary games.json."""
import json
from datetime import datetime
from pathlib import Path
import sys

def extract(book):
    games = {}
    counts = {'TOR':0, 'MON':0}
    for row in book['games']:
        gid, visitor, _, when, away, home = row[:6]
        if gid[3:7] != '1995':
            continue
        if (len(gid)!=12 or not gid[:3].isalpha() or not gid[3:].isdigit() or gid in games
                or row[-2]!='REG' or row[14] or when not in ('D','N')
                or not all(type(v) is int and v>=0 for v in (away,home))):
            raise ValueError('Invalid, suspended or duplicate game '+gid)
        datetime.strptime(gid[3:11],'%Y%m%d')
        for team in counts:
            if team in (visitor,gid[:3]):
                counts[team]+=1
        games[gid]=[visitor,away,home,when]
    if len(games)!=288 or set(counts.values())!={144}:
        raise ValueError('Check 1995 coverage')
    return dict(notice=book['notice'],retrieved=book['retrieved'],games=games)

if __name__=='__main__':
    source,target=map(Path,sys.argv[1:])
    data=extract(json.loads(source.read_bytes()))
    with target.open('x') as f:
        json.dump(data,f,ensure_ascii=False,indent=1)
        f.write('\n')
