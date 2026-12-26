"""Filter and sort a catalog by rating."""
from dataclasses import dataclass
@dataclass
class Title:
    name: str
    rating: float
    year: int
    genre: str = ""
def filter_by_rating(titles, min_rating):
    """Keep titles with rating >= min_rating, preserving input order."""
    return [t for t in titles if float(t.rating) >= float(min_rating)]
def sort_by_rating(titles, descending=True):
    """Sort by rating, then name for stable, predictable ordering."""
    return sorted(titles, key=lambda t: (-float(t.rating) if descending else float(t.rating), t.name.lower()))
def top_rated(titles, min_rating, limit=None):
    out = sort_by_rating(filter_by_rating(titles, min_rating))
    return out[:limit] if limit is not None else out
def average_rating(titles):
    vals = [float(t.rating) for t in titles]
    return round(sum(vals) / len(vals), 3) if vals else 0.0
