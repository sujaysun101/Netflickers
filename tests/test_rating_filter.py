import sys; sys.path.insert(0, "tools")
from rating_filter import Title, filter_by_rating, sort_by_rating, top_rated, average_rating
T = [Title("Beta", 7.5, 2020), Title("Alpha", 9.0, 2021), Title("Gamma", 9.0, 2019), Title("Low", 4.0, 2022)]
def test_filter():
    assert [t.name for t in filter_by_rating(T, 7.5)] == ["Beta", "Alpha", "Gamma"]
    assert filter_by_rating(T, 9.5) == []
def test_sort_and_top():
    assert [t.name for t in sort_by_rating(T)] == ["Alpha", "Gamma", "Beta", "Low"]
    assert [t.name for t in sort_by_rating(T, descending=False)] == ["Low", "Beta", "Alpha", "Gamma"]
    assert [t.name for t in top_rated(T, 7.0, limit=2)] == ["Alpha", "Gamma"]
def test_average():
    assert average_rating(T) == round((7.5+9.0+9.0+4.0)/4, 3)
    assert average_rating([]) == 0.0
