
"""Title cards with year and runtime, plus actor search."""
from dataclasses import dataclass
@dataclass
class Title: name:str; year:int=None; runtime:int=None; actors:tuple=()
def card_line(t):
    bits=[t.name]
    if t.year: bits.append(str(t.year))
    if t.runtime: bits.append(f"{t.runtime} min")
    return " | ".join(bits)
def search(titles, query):
    q=(query or "").strip().lower()
    if not q: return list(titles)
    return [t for t in titles if q in t.name.lower() or any(q in a.lower() for a in t.actors)]
