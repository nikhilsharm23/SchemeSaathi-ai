import os, httpx
UNKNOWN="This information could not be verified from the official sources available to me."
def answer(s):
    if not s.retrieved_chunks:
        return "उपलब्ध आधिकारिक स्रोतों से यह जानकारी सत्यापित नहीं हो सकी।" if s.language=="hi" else UNKNOWN
    chunk=s.retrieved_chunks[0]
    if chunk.get("document"):
        return ("संबंधित स्रोत देखें: " if s.language=="hi" else "Review the relevant source: ")+chunk["document"]
    c=chunk["scheme"]
    if c.get("description") and c["description"]!="TODO_VERIFY":
        fallback=(c.get("scheme_name_hi",c["scheme_name"])+" — "+c.get("description_hi","आधिकारिक गाइडलाइन देखें।")+" आधिकारिक स्रोत पर सभी शर्तें जाँचें।" if s.language=="hi" else c["scheme_name"]+" — "+c["description"]+" Check the official source for all conditions.")
    else:
        fallback=(f"{c['scheme_name']} के बारे में जानकारी के लिए आधिकारिक पोर्टल देखें। विवरण का सत्यापन बाकी है।" if s.language=="hi" else f"See the official portal for {c['scheme_name']}. Scheme details are pending verification.")
    key=os.getenv("LLM_API_KEY")
    if not key: return fallback
    base=os.getenv("LLM_BASE_URL"); model=os.getenv("LLM_MODEL")
    if not base or not model: return fallback
    try:
        r=httpx.post(base.rstrip("/")+"/chat/completions",headers={"Authorization":"Bearer "+key},json={"model":model,"messages":[{"role":"system","content":"Answer only from the supplied context. Cite source names. State when information is missing. Reply in "+s.language},{"role":"user","content":str({"question":s.query,"context":[c["text"] for c in s.retrieved_chunks]})}]},timeout=15)
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"]
    except Exception:
        s.warnings.append("Language service unavailable; using local response.")
        return fallback
