"""Reconstruct the 2019 release from four official files. Requires pdftotext."""
from collections import defaultdict
from pathlib import Path
import sys, json, subprocess, re, csv, hashlib

def extract(folder):
    checks = {
        'listen2019_tables.pdf':'a752e07316b3b54a2aafd26f4a6b09407bb30760b15d7096229ff5f987358cc3',
        'lband2019_events.csv':'86ffab24a0725d2f6b5f722973b8a419ac3eeaa3208ac1f18dd0e1f92ac9dcda',
        'sband2019_events.csv':'37e7f97b41dedfcdfb00c96805aee2ae148b51ccc64a534a9ba034c31e3950df',
        'pks10cm2019_events.csv':'0cd55ee1f9af9aa382b827eb7b88106e730d0f50d8378e02947e54cfc096012a'}
    for f,digest in checks.items():
        if hashlib.sha256((folder/f).read_bytes()).hexdigest()!=digest:
            raise ValueError(f'Review a changed source before updating {f}')
    pdf=subprocess.check_output(['pdftotext','-layout',folder/'listen2019_tables.pdf','-'],text=True)
    targets=defaultdict(lambda:dict(obs=[],groups={}))
    for page,part in enumerate(pdf.split('\f'),1):
        if not part.strip():continue
        band=int(re.search(r'Table (\d)\.',part)[1])
        for line in part.splitlines():
            if not re.search(r'\d{5}\.\d+',line):continue
            name,day,ra,dec,*rest=line.split()
            if not re.fullmatch(r'[\d:.]+',ra) or not re.fullmatch(r'[-+\d:.]+',dec):
                raise ValueError(line)
            # Footnote markers are integers. A distance has a decimal point.
            distances=[float(z) for z in rest if re.fullmatch(r'\d+\.\d+',z)]
            if len(distances)>1:raise ValueError(line)
            targets[name]['obs'].append([band,day,ra,dec,next(iter(distances),None),page])
    for band,f in enumerate(list(checks)[1:],1):
        with (folder/f).open(newline='') as file:
            for record in csv.DictReader(file):
                name=record['Source'].removesuffix('_S') if band==3 else record['Source']
                if not any(o[0]==band for o in targets[name]['obs']):raise ValueError(name)
                targets[name]['groups'].setdefault(band,[]).append([record[''],float(record['FreqMid']),int(record['Nevent'])])
    if (len(targets),sum(len(v['obs']) for v in targets.values()),sum(len(g) for v in targets.values() for g in v['groups'].values()))!=(1320,3033,6154):
        raise ValueError('Source record totals changed')
    return [dict(name=k,**targets[k]) for k in sorted(targets)]

if __name__=='__main__':
    records=extract(Path(sys.argv[1]))
    Path('web/data/targets.json').write_text(json.dumps(records,separators=(',',':'))+'\n')
