
import unittest,sys; sys.path.insert(0,"tools")
from catalog import Title, card_line, search
TS=[Title("Arrival",2016,116,("Amy Adams",)),Title("Short",None,None,())]
class T(unittest.TestCase):
 def test_card(self):
  self.assertEqual(card_line(TS[0]),"Arrival | 2016 | 116 min"); self.assertEqual(card_line(TS[1]),"Short")
 def test_actor_search(self):
  self.assertEqual([t.name for t in search(TS,"adams")],["Arrival"]); self.assertEqual(search(TS,"nobody"),[])
if __name__=="__main__": unittest.main()
