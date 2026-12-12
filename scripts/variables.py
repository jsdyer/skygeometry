"""Collect only public planning fields, never observation data or account settings."""
from base64 import b64encode
from datetime import datetime, timezone
from pathlib import Path
import json
import math
import os
import sys
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError

SOURCE = "https://targettool.aavso.org/TargetTool/api/v1/targets"
DEST = Path(__file__).resolve().parents[1] / "web" / "variables.json"


class Direct(HTTPRedirectHandler):
    def redirect_request(self, *a):
        return None


def number(value, low=-50, high=1e8):
    if type(value) not in (int, float, str):
        return None
    try:
        val = float(value)
    except ValueError:
        return None
    return val if math.isfinite(val) and low <= val <= high else None


def text(s, limit=90):
    if not isinstance(s, str) or len(s) > limit or any(c in s for c in '<>\\'):
        return ''
    return ' '.join(s.split())


def targets(document, previous=0):
    rows = document['targets']
    if not isinstance(rows, list) or not rows:
        raise ValueError()
    result = {}
    for row in rows:
        name = text(row.get('star_name'))
        ra, dec = number(row.get("ra"), 0, 360), number(row.get("dec"), -90, 90)
        if not name or ra is None or dec is None:
            continue
        key = (name, ra, dec)
        entry = result.setdefault(key, dict(name=name, ra=ra, dec=dec,
            constellation=text(row.get('constellation'), 25), type=text(row.get('var_type'), 48),
            period=number(row.get('period'), 0), bright=number(row.get('max_mag'), -30, 45),
            faint=number(row.get('min_mag'), -30, 45), brightBand=text(row.get('max_mag_band'), 10),
            faintBand=text(row.get('min_mag_band'), 10), sections=[], modes=[], priority=False))
        entry['priority'] |= row.get("priority") is True
        for source, field in [('obs_section', 'sections'), ('obs_mode','modes')]:
            values = row.get(source)
            for item in values if isinstance(values, list) else [values]:
                val = text(item)
                if val and val not in ('None', 'All') and val not in entry[field]:
                    entry[field].append(val)
    if not result or len(result) < previous * .75:
        raise ValueError()
    return [result[key] for key in sorted(result)]


def collect():
    key = os.environ.get("AAVSO_TARGET_API_KEY","").strip()
    if not key:
        sys.exit("Missing AAVSO_TARGET_API_KEY")
    auth = b64encode((key + ':api_token').encode()).decode()
    req = Request(SOURCE+'?obs_section=all', headers={'Authorization':'Basic '+auth,
        'User-Agent':'CoolCode Sky Geometry (+https://coolcode.ca/skygeometry/)', 'Accept':'application/json'})
    with build_opener(Direct).open(req, timeout=100) as response:
        payload = response.read(32_000_001)
        if response.status != 200 or len(payload) > 32_000_000:
            raise ValueError()
    previous = json.loads(DEST.read_text())['count'] if DEST.exists() else 0
    stars = targets(json.loads(payload), previous)
    if len(stars) < 30:
        raise ValueError()
    stamp = datetime.now(timezone.utc).isoformat(timespec="seconds")
    doc = dict(checked=stamp, source=SOURCE, count=len(stars), stars=stars)
    output = json.dumps(doc, ensure_ascii=False, separators=(',',':')) + '\n'
    if key in output or auth in output:
        raise ValueError()
    pending = DEST.with_suffix('.tmp')
    pending.write_text(output, encoding="utf-8")
    pending.replace(DEST)
    print(f"Verified {len(stars):,} distinct AAVSO targets with both coordinates.")


if __name__ == "__main__":
    try:
        collect()
    except HTTPError as exc:
        sys.exit(f"AAVSO returned HTTP {exc.code}. Previous catalogue retained.")
    except Exception as exc:
        sys.exit(f"Target verification failed ({type(exc).__name__}). Previous catalogue retained.")
