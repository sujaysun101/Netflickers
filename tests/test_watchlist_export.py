import json
import sys
import unittest

sys.path.insert(0, "tools")
from catalog import Title
from watchlist_export import csv_cell, export_watchlist_csv, export_watchlist_json


class TestWatchlistExport(unittest.TestCase):
    def test_csv_cell_guards_formulas(self):
        self.assertEqual(csv_cell("=Title"), "'=Title")
        self.assertEqual(csv_cell("Arrival"), "Arrival")

    def test_export_watchlist_csv_and_json(self):
        titles = [
            Title(name="=Arrival", year=2016, runtime=116, actors=("Amy Adams", "@Jeremy")),
            Title(name="Heat", year=1995),
        ]
        csv_out = export_watchlist_csv(titles)
        lines = csv_out.strip().splitlines()
        self.assertEqual(lines[0], "name,year,runtime_min,actors,card")
        self.assertTrue(lines[1].startswith("'=Arrival,2016,116,"))
        parsed = json.loads(export_watchlist_json(titles))
        self.assertEqual(parsed[1]["card"], "Heat | 1995")


if __name__ == "__main__":
    unittest.main()
