"""Make a compact HYG 4.1 subset without network requests at build time."""
import csv
from hashlib import sha1
import json
from pathlib import Path
import sys

SOURCE = 'https://github.com/astronexus/HYG-Database/blob/main/hyg/CURRENT/hygdata_v41.csv'
HASH = 'ba2dec4eb0f6768914c7fc1051258100214ddf84'
LIMIT_PC = 50

def catalogue(path):
    raw=path.read_bytes()
    if sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()!=HASH:
        raise ValueError('Verify the HYG edition and licence before updating the checksum')
    rows=[]
    for r in csv.DictReader(raw.decode('utf-8').splitlines()):
        pc=float(r['dist'])
        if not 0<pc<=LIMIT_PC:
            continue
        code='HIP '+r['hip'] if r['hip'] else r['gl'].strip() or 'HYG '+r['id']
        rows.append([int(r['id']),r['proper'].strip(),code,pc,float(r['ra']),float(r['dec']),float(r['mag']),r['con']])
    return dict(attribution='HYG v4.1, David Nash / Astronomy Nexus. Filtered to 50 pc, selected columns, sorted by distance by CoolCode.',
                source=SOURCE, licence='https://creativecommons.org/licenses/by-sa/4.0/',
                columns=['HYG','name','identifier','pc','RA hours','Dec degrees','visual magnitude','constellation'],
                stars=sorted(rows,key=lambda r:r[3]))

if __name__=='__main__':
    data=catalogue(Path(sys.argv[1]))
    out=Path(__file__).resolve().parents[1]/'web/data/nearby.json'
    out.write_text(json.dumps(data,ensure_ascii=False,separators=(',', ':'))+'\n')
    print(len(data['stars']),'HYG stars')
