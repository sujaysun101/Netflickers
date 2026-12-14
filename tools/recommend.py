"""Recommendation state: score by genre affinity, exclude seen/dismissed."""
def recommend(catalog,liked_genres,seen=(),dismissed=(),limit=10):
 skip=set(seen)|set(dismissed)
 scored=[]
 for item in catalog:
  if item["id"] in skip: continue
  score=sum(liked_genres.get(g,0) for g in item.get("genres",[]))+item.get("rating",0)/10
  scored.append((score,item["id"]))
 return [i for _,i in sorted(scored,reverse=True)[:limit]]
