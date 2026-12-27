import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from sky_links import shared_targets


class SkyLinks(unittest.TestCase):
    def test_shared_catalogue_and_ambiguous_systems(self):
        near = ROOT.parent.parent / 'web/data/nearby.json'
        links = shared_targets(near, ROOT / 'web/data')
        self.assertEqual(len(links), 1246)
        self.assertEqual(sum(bool(pc) for _, pc in links.values()), 1223)
        self.assertEqual(links['HIP91262'], [90979, 7.75])
        self.assertEqual(links['ProxCen'], [70666, 1.30])
        self.assertEqual(links['GJ699'], [87665, 1.83])
        self.assertEqual(links['HIP32349'], [32263, None])
        self.assertNotIn('AlphaCen', links)

    def test_new_data_and_duplicate_positions(self):
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            target = folder / 'targets.json'
            star = folder / 'nearby.json'
            sample = [[17, 'Demo', 'HIP 999999']]
            target.write_text(json.dumps([{'name': 'HIP999999', 'obs': [[1, 2, 3, 4, 2.4]]}]))
            star.write_text(json.dumps({'stars': sample}))
            self.assertEqual(shared_targets(star, folder), {'HIP999999': [17, 2.4]})
            star.write_text(json.dumps({'stars': sample + [[21, '', 'HIP 999999']]}))
            with self.assertRaisesRegex(ValueError, 'Ambiguous'):
                shared_targets(star, folder)
