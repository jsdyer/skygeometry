import unittest
from scripts.variables import targets


class TargetTests(unittest.TestCase):
    def test_group_and_interpret_only_public_fields(self):
        first = {'star_name': 'AB', 'obs_section':['Other'], 'ra':7.815, 'dec':-4.1, 'max_mag':0,
                 'other_info':'ignore', 'last_data_point':'ignore'}
        second = {**first, 'priority':True, 'obs_section':['Alerts']}
        result = targets({'targets':[first,second,{**first,'dec':400}]})
        self.assertEqual(len(result),1)
        self.assertTrue(result[0]['priority'])
        self.assertEqual(result[0]['bright'],0)
        self.assertEqual(result[0]['sections'],['Other','Alerts'])
        self.assertNotIn('ignore',str(result))

    def test_keep_last_good_edition(self):
        with self.assertRaises(ValueError):
            targets({'targets':[{'star_name':'A','ra':0.1,'dec':90}]}, 100)
        with self.assertRaises(ValueError):
            targets({'targets':[]})
