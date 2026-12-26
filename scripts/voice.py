"""Prepare a reusable local telephone voice using the Flite filter in FFmpeg."""
from pathlib import Path
import calendar
import json
import subprocess
import tempfile
import unicodedata
import wave
import sys

WEB=Path(__file__).resolve().parents[1]/'web'
HZ=11025
def words(cfg,desk):
    phrases={'hello':'Welcome to the Canadian time line.', 'year':'Nineteen ninety five.',
        'temp':'The daily high was', 'cold':'minus', 'point':'point','unit':'degrees Celsius.',
        'missing':'The daily high is unavailable.', 'chart':'At number one in Canada,',
        'sports':'Major league baseball.', 'bye':'Thank you for calling. Goodbye.',
        'rest':'No Blue Jays or Expos game today.'}
    for n,m in enumerate(calendar.month_name):
        if m: phrases['m'+str(n)]=m
    for n in range(1,32):
        phrases['d'+str(n)]=str(n)+('th' if 10<n<14 else {1:'st',2:'nd',3:'rd'}.get(n%10,'th'))
    for n in range(7):
        phrases['w'+str((n+1)%7)]=calendar.day_name[n]
    for tag,place in desk['stations'].items():
        phrases[tag]='At '+place['label'].replace('Intl','International')+'.'
    for date,title,artist,_ in desk['charts']:
        phrases[date]=title+', by '+artist.replace('Boyz II Men','Boys to Men').replace('R.E.M.','R E M')+'.'
    for k,name in cfg['clubs'].items():
        phrases[k]=name
    for i in range(0,61):
        phrases[str(i)]=str(i)
    return phrases

def generate(base):
    cfg=json.loads((WEB/'studio/config.json').read_bytes())
    phrases=words(cfg,json.loads((WEB/cfg['desk']).read_bytes()))
    output=bytearray()
    segments={}
    cache={}
    with tempfile.TemporaryDirectory() as d:
        for key,line in phrases.items():
            if line not in cache:
                value=unicodedata.normalize('NFD',line.replace('’',"'").replace('&',' and ')).encode('ascii','ignore')
                Path(d,'line.txt').write_bytes(value)
                raw=subprocess.check_output(['ffmpeg','-v','error','-f','lavfi','-i',
                    'flite=textfile=line.txt:voice=slt','-ac','1','-ar',str(HZ),'-f','u8','-'],cwd=d)
                spoken=[i for i,value in enumerate(raw) if abs(value-128)>2]
                if not spoken:raise ValueError(key)
                fragment=raw[max(0,spoken[0]-300):spoken[-1]+600]+bytes([128])*950
                cache[line]=[len(output),len(fragment)]
                output.extend(fragment)
            segments[key]=cache[line]
    with wave.open(str(base)+'.wav','wb') as w:
        w.setparams((1,1,HZ,0,'NONE','NONE'))
        w.writeframes(output)
    Path(str(base)+'.json').write_text(json.dumps(dict(rate=HZ,cues=segments),indent=1)+'\n')
    print(len(cache),'recordings,',len(output),'bytes')

if __name__=='__main__':
    generate(Path(sys.argv[1]))
