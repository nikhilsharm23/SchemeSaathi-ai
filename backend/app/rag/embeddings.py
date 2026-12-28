import re, math
from collections import Counter
class Tfidf:
    def tokens(self,text):
        return re.findall(r"[a-z0-9ऀ-ॿ]+",text.lower())
    def scores(self,query,documents):
        docs=[Counter(self.tokens(d)) for d in documents]
        q=Counter(self.tokens(query))
        df=Counter(t for d in docs for t in d)
        def vec(c): return {t:n*(1+math.log((1+len(docs))/(1+df[t]))) for t,n in c.items()}
        qv=vec(q)
        def cosine(d):
            v=vec(d)
            den=math.sqrt(sum(x*x for x in v.values())*sum(x*x for x in qv.values()))
            return sum(x*qv.get(t,0) for t,x in v.items())/den if den else 0
        return [cosine(d) for d in docs]
