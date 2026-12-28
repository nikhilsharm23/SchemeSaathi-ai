"""Read the public scholarship listing without sending profile information."""
from datetime import datetime, timezone
from html.parser import HTMLParser
import httpx
from ..catalog import schemes
PORTAL="https://scholarships.gov.in/All-Scholarships"
class Text(HTMLParser):
    def __init__(self):
        super().__init__(); self.parts=[]
    def handle_data(self,data): self.parts.append(data)
def check_portal():
    response=httpx.get(PORTAL,timeout=12,follow_redirects=True)
    response.raise_for_status()
    parser=Text(); parser.feed(response.text)
    text=" ".join(" ".join(parser.parts).lower().replace("–","-").split())
    patterns={"pm-usp":["pm-usp","central sector scheme of scholarship for college"],"nmmss":["national means cum merit","national means-cum-merit"]}
    found=[id for id,terms in patterns.items() if any(t in text for t in terms)]
    return {"url":PORTAL,"checked_at":datetime.now(timezone.utc).isoformat(),"listed_scheme_ids":found}
