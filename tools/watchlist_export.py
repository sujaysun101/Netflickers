"""Formula-safe CSV and JSON exporters for personal Netflickers watchlists."""
from __future__ import annotations

import csv
import io
import json

from tools.catalog import Title, card_line


def csv_cell(value: object) -> str:
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + text
    return text


def export_watchlist_csv(titles: list[Title]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow(["name", "year", "runtime_min", "actors", "card"])
    for title in titles:
        writer.writerow([
            csv_cell(title.name),
            "" if title.year is None else title.year,
            "" if title.runtime is None else title.runtime,
            csv_cell("; ".join(title.actors)),
            csv_cell(card_line(title)),
        ])
    return buf.getvalue()


def export_watchlist_json(titles: list[Title]) -> str:
    payload = [
        {
            "name": t.name,
            "year": t.year,
            "runtime_min": t.runtime,
            "actors": list(t.actors),
            "card": card_line(t),
        }
        for t in titles
    ]
    return json.dumps(payload, indent=2, sort_keys=True)
