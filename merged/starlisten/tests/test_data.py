import json,unittest
from pathlib import Path

class Evidence(unittest.TestCase):
    def test_edition(self):
        path=Path('web/data')
        self.assertEqual(json.loads(Path('config/edition.json').read_text())['reviewed'],'2026-12-23')
        d=json.loads((path/'targets.json').read_text())
        self.assertEqual(len(set(r['name'] for r in d)),1320)
        self.assertEqual(sum(len(r['obs']) for r in d),3033)
        self.assertEqual(sum(len(g) for r in d for g in r['groups'].values()),6154)
        for r in d:
            self.assertTrue(set(r['groups']) <= {str(o[0]) for o in r['obs']})
            self.assertLessEqual(len({x[4] for x in r['obs'] if x[4]}),1)
