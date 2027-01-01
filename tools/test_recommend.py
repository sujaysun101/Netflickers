from recommend import recommend
CAT=[{"id":1,"genres":["drama"],"rating":8},{"id":2,"genres":["comedy"],"rating":9},{"id":3,"genres":["drama"],"rating":7}]
def test_order_and_exclusions(): assert recommend(CAT,{"drama":2},seen=[3])==[1,2]
def test_dismissed(): assert 1 not in recommend(CAT,{"drama":2},dismissed=[1])
