"""Public government listings. No profile information is sent to source sites."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
import re
import json
from io import BytesIO
import threading
import time
from urllib.parse import urljoin, urlparse
from xml.etree import ElementTree

import httpx
from ..config import DATA

IST = timezone(timedelta(hours=5, minutes=30))
SOURCES = {
    "upsc": ("UPSC", "https://www.upsc.gov.in/active-examinations/"),
    "upsc_notifications": ("UPSC notifications", "https://www.upsc.gov.in/exam-notification/"),
    "upsc_recruitment": ("UPSC recruitment", "https://www.upsc.gov.in/advertisements/"),
    "sarkari_result": ("Sarkari Result", "https://www.sarkariresult.com/latestjob/"),
    "uppsc": ("UPPSC", "https://uppsc.up.nic.in/CandidatePages/Notifications.aspx"),
    "ssc": ("SSC", "https://ssc.gov.in/home/notice-board"),
    "rrb": ("RRB Chandigarh", "https://www.rrbcdg.gov.in/"),
    "myscheme": ("myScheme", "https://www.myscheme.gov.in/search/state/uttar-pradesh"),
    "myscheme_all": ("myScheme directory", "https://www.myscheme.gov.in/search"),
    "pib": ("PIB", "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=1"),
}
BROWSE_URLS = {
    "upsc": "https://www.upsc.gov.in/",
    "upsc_notifications": "https://www.upsc.gov.in/exam-notification/",
    "upsc_recruitment": "https://www.upsc.gov.in/advertisements/",
    "sarkari_result": "https://www.sarkariresult.com/latestjob/",
    "uppsc": "https://uppsc.up.nic.in/",
    "ssc": "https://ssc.gov.in/home/notice-board",
    "rrb": "https://www.rrbcdg.gov.in/",
    "myscheme": "https://www.myscheme.gov.in/find-scheme",
    "myscheme_all": "https://www.myscheme.gov.in/find-scheme",
    "pib": "https://pib.gov.in/",
}
TTL = 900
_cache = {}
_lock = threading.Lock()
_disk_cache = DATA / "public_feed_cache"


def cached_result(key):
    with _lock:
        cached = _cache.get(key)
        if cached:
            return cached
        try:
            result = json.loads((_disk_cache / (key + ".json")).read_text(encoding="utf-8"))
            if not result.get("items") or result.get("status") != "live":
                return None
            age = max(0, (datetime.now(IST) - datetime.fromisoformat(result["checked_at"])).total_seconds())
            cached = (time.monotonic() - age, result)
            _cache[key] = cached
            return cached
        except (OSError, ValueError, KeyError, TypeError):
            return None


def save_result(key, result):
    with _lock:
        _cache[key] = (time.monotonic(), result)
        if result["status"] != "live":
            return
        try:
            _disk_cache.mkdir(parents=True, exist_ok=True)
            temp = _disk_cache / (key + ".tmp")
            temp.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
            temp.replace(_disk_cache / (key + ".json"))
        except OSError:
            pass


def clean(value):
    return " ".join(value.split())


class Page(HTMLParser):
    """Collect table cells, links and the main content of public HTML pages."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.links = []
        self.blocks = []
        self.description = ""
        self.row = None
        self.cell = None
        self.link = None
        self.main_depth = 0
        self.block = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and a.get("name", "").lower() == "description":
            self.description = a.get("content", "")
        if tag in ("main", "article"):
            self.main_depth += 1
        if self.main_depth and tag in ("h1", "h2", "h3", "p", "li"):
            self.block = [tag, []]
        if tag == "tr":
            self.row = []
        if tag in ("td", "th") and self.row is not None:
            self.cell = {"text": [], "links": []}
        if tag == "a" and a.get("href"):
            self.link = {"href": a["href"], "text": []}
        if tag == "br" and self.cell is not None:
            self.cell["text"].append(" ")

    def handle_data(self, data):
        if self.cell is not None:
            self.cell["text"].append(data)
        if self.link is not None:
            self.link["text"].append(data)
        if self.block is not None:
            self.block[1].append(data)

    def handle_endtag(self, tag):
        if tag == "a" and self.link is not None:
            item = {"href": self.link["href"], "text": clean(" ".join(self.link["text"]))}
            self.links.append(item)
            if self.cell is not None:
                self.cell["links"].append(item)
            self.link = None
        if tag in ("td", "th") and self.cell is not None:
            self.cell["text"] = clean(" ".join(self.cell["text"]))
            if self.row is not None:
                self.row.append(self.cell)
            self.cell = None
        if tag == "tr" and self.row is not None:
            if self.row:
                self.rows.append(self.row)
            self.row = None
        if self.block and tag == self.block[0]:
            value = clean(" ".join(self.block[1]))
            if value:
                self.blocks.append({"type": tag, "text": value})
            self.block = None
        if tag in ("main", "article") and self.main_depth:
            self.main_depth -= 1


def page(html):
    p = Page()
    p.feed(html)
    return p


def official_link(href, base, hosts):
    url = urljoin(base, href)
    parsed = urlparse(url)
    return url if parsed.scheme == "https" and parsed.hostname in hosts else None


DATE = re.compile(r"\b\d{1,2}/\d{1,2}/\d{4}(?:,?\s+\d{1,2}:\d{2}\s*[AP]M)?\b|\b\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}(?:,?\s+\d{1,2}:\d{2}\s*[AP]M)?", re.I)


def parse_date(text):
    match = DATE.search(text)
    if not match:
        return None
    value = clean(match.group()).replace(",", "")
    for fmt in ("%d %b %Y %I:%M %p", "%d %B %Y %I:%M %p", "%d/%m/%Y %I:%M %p", "%d %b %Y", "%d %B %Y", "%d/%m/%Y"):
        try:
            dt = datetime.strptime(value, fmt).replace(tzinfo=IST)
            if "%I" not in fmt:
                dt = dt.replace(hour=23, minute=59, second=59)
            return dt
        except ValueError:
            pass
    return None


def qualification(title):
    """Broad education hints only. The notice remains authoritative."""
    t = title.lower()
    if "judicial service" in t or "civil judge" in t:
        return "law"
    if "engineering services" in t or "engineer" in t:
        return "engineering"
    if any(x in t for x in ("civil services", "forest service", "combined geo-scientist")):
        return "graduate"
    if "national defence academy" in t:
        return "class_12"
    if "combined defence services" in t:
        return "graduate"
    return "review"


def jobs_from_html(html, source, now=None):
    now = now or datetime.now(IST)
    base = SOURCES[source][1]
    out = []
    for row in page(html).rows:
        cells = [c["text"] for c in row]
        if source == "upsc":
            if len(cells) < 4:
                continue
            title = cells[0]
            deadline = parse_date(cells[3])
            hrefs = [a["href"] for a in row[0]["links"]]
            hosts = {"www.upsc.gov.in", "upsc.gov.in"}
            apply = "https://upsconline.nic.in/"
        else:
            if len(cells) < 6 or cells[0].lower() != "examination":
                continue
            title = cells[1]
            dates = DATE.findall(" ".join(cells[2:]))
            # Advertisement date, application start, application last date.
            deadline = parse_date(dates[2]) if len(dates) >= 3 else None
            hrefs = [a["href"] for cell in row for a in cell["links"] if "advertisement" in a["text"].lower()]
            hosts = {"uppsc.up.nic.in"}
            apply = "https://uppsc.up.nic.in/"
        if not title or not deadline or deadline < now or "ldce" in title.lower():
            continue
        notice = next((u for h in hrefs if (u := official_link(h, base, hosts))), base)
        published = parse_date(cells[2]) if source == "uppsc" else None
        out.append({"title": title, "source": SOURCES[source][0], "notice_url": notice,
                    "apply_url": apply, "deadline": deadline.isoformat(),
                    "published": published.date().isoformat() if published else None,
                    "qualification_hint": qualification(title)})
    return out


def notifications_from_html(html, now=None):
    """Read dated UPSC exam notices and their individual apply links."""
    now = now or datetime.now(IST)
    base = SOURCES["upsc_notifications"][1]
    hosts = {"www.upsc.gov.in", "upsc.gov.in"}
    out = []
    for row in page(html).rows:
        if len(row) < 5:
            continue
        title = row[0]["text"]
        published = parse_date(row[1]["text"])
        deadline = parse_date(row[4]["text"])
        if not title or not deadline or deadline < now or re.search(r"\bLDCE\b|limited departmental|departmental examination", title, re.I):
            continue
        links = [a for cell in row for a in cell["links"]]
        apply = next((url for a in links if "apply" in a["text"].lower()
                      and (url := official_link(a["href"], base, {"upsconline.nic.in", "www.upsconline.nic.in"}))), None)
        notice = next((url for a in links if "view" in a["text"].lower()
                       and (url := official_link(a["href"], base, hosts))), base)
        out.append({"title": title, "source": "UPSC", "notice_url": notice,
                    "apply_url": apply or "https://upsconline.nic.in/",
                    "deadline": deadline.isoformat(),
                    "published": published.date().isoformat() if published else None,
                    "qualification_hint": qualification(title)})
    return out


def schemes_from_html(html):
    out = {}
    for link in page(html).links:
        url = official_link(link["href"], SOURCES["myscheme"][1], {"www.myscheme.gov.in", "myscheme.gov.in"})
        if not url:
            continue
        match = re.fullmatch(r"/schemes/([a-z0-9-]+)", urlparse(url).path, re.I)
        title = link["text"]
        if match and 3 < len(title) <= 200:
            out[match.group(1)] = {"slug": match.group(1), "title": title, "url": url, "source": "myScheme"}
    return list(out.values())


def recruitment_notices(html, source):
    """Collect notice links without assuming that an application is open."""
    parsed = page(html)
    base = SOURCES[source][1]
    hosts = {"ssc.gov.in", "www.ssc.gov.in"} if source == "ssc" else {"rrbcdg.gov.in", "www.rrbcdg.gov.in"}
    links = list(parsed.links)
    for row in parsed.rows:
        label = clean(" ".join(cell["text"] for cell in row))
        for cell in row:
            links.extend({"href": a["href"], "text": label} for a in cell["links"])
    found = {}
    for link in links:
        title = clean(link["text"])
        url = official_link(link["href"], base, hosts)
        if not url or not 18 <= len(title) <= 500:
            continue
        if not re.search(r"recruitment|vacanc|notification|examination|employment|CEN\s*\d", title, re.I):
            continue
        if not re.search(r"notice|\.pdf|recruit|cen|exam|advertis", url, re.I):
            continue
        dated = re.search(r"(?:published|notice dated|dated)\s*[:\-]?\s*(.+)", title, re.I)
        date = parse_date(dated.group(1)) if dated else None
        found[url] = {"title": title, "url": url, "source": SOURCES[source][0],
                      "published": date.date().isoformat() if date else None}
    return list(found.values())


def advertisements_from_html(html):
    base = SOURCES["upsc_recruitment"][1]
    out = []
    for row in page(html).rows:
        if len(row) < 2 or not re.search(r"advertisement\s+no", row[0]["text"], re.I):
            continue
        notice = next((u for cell in row for a in cell["links"]
                       if "view" in a["text"].lower()
                       and (u := official_link(a["href"], base, {"www.upsc.gov.in", "upsc.gov.in"}))), base)
        published = parse_date(row[1]["text"])
        apply = next((u for cell in row for a in cell["links"]
                      if "apply" in a["text"].lower()
                      and (u := official_link(a["href"], base, {"upsconline.nic.in", "www.upsconline.nic.in"}))), None)
        out.append({"title": "UPSC " + row[0]["text"], "source": "UPSC recruitment",
                    "notice_url": notice, "apply_url": apply or "https://upsconline.nic.in/",
                    "deadline": None, "published": published.date().isoformat() if published else None,
                    "qualification_hint": "review"})
    return out


def news_from_xml(xml):
    root = ElementTree.fromstring(xml)
    out = []
    for item in root.findall(".//item"):
        title = clean(item.findtext("title", ""))
        url = item.findtext("link", "")
        if not title or not official_link(url, "https://pib.gov.in/", {"pib.gov.in", "www.pib.gov.in"}):
            continue
        if not re.search(r"scheme|yojana|scholarship|programme|program|benefit|employment|recruitment", title, re.I):
            continue
        published = item.findtext("pubDate", "")
        try:
            published = parsedate_to_datetime(published).isoformat()
        except (ValueError, TypeError, OverflowError):
            published = None
        description = item.findtext("description", "")
        class PlainText(HTMLParser):
            def __init__(self):
                super().__init__()
                self.parts = []
            def handle_data(self, data):
                self.parts.append(data)
        plain = PlainText()
        plain.feed(description)
        out.append({"title": title, "url": url, "published": published, "source": "PIB",
                    "summary": clean(" ".join(plain.parts))})
    return out


def fetch_source(key, fetch=None, force=False):
    now = datetime.now(IST)
    if fetch is None:
        cached = cached_result(key)
        if not force and cached and time.monotonic() - cached[0] < TTL:
            return cached[1]
    try:
        if fetch:
            content = fetch(SOURCES[key][1])
        else:
            response = httpx.get(SOURCES[key][1], timeout=8, follow_redirects=True)
            response.raise_for_status()
            content = response.text
        if key == "sarkari_result":
            from .sarkari_result import listings
            items = listings(content)
        elif key == "upsc_notifications":
            items = notifications_from_html(content, now)
        elif key in ("upsc", "uppsc"):
            items = jobs_from_html(content, key, now)
        elif key == "upsc_recruitment":
            items = advertisements_from_html(content)
        elif key in ("ssc", "rrb"):
            items = recruitment_notices(content, key)
        elif key in ("myscheme", "myscheme_all"):
            items = schemes_from_html(content)
        else:
            items = news_from_xml(content)
        # An empty parsed page may be a changed layout or a client-rendered page.
        result = {"items": items, "status": "live" if items else "no_items", "checked_at": now.isoformat()}
        if fetch is None:
            save_result(key, result)
        return result
    except (httpx.HTTPError, ValueError, TypeError, AttributeError, ElementTree.ParseError) as exc:
        reason = ("timeout" if isinstance(exc, httpx.TimeoutException) else
                  "connection" if isinstance(exc, httpx.RequestError) else
                  "http_" + str(exc.response.status_code) if isinstance(exc, httpx.HTTPStatusError) else
                  "layout")
        cached = cached_result(key) if fetch is None else None
        if cached and cached[1].get("items"):
            return {**cached[1], "status": "stale", "reason": reason}
        return {"items": [], "status": "unavailable", "reason": reason, "checked_at": now.isoformat()}


def job_match(job, profile):
    if not profile:
        return "review"
    hint = job["qualification_hint"]
    q = profile.get("highest_qualification")
    stream = profile.get("study_stream")
    if hint in ("graduate", "law", "engineering") and profile.get("age", 18) < 18:
        return "unlikely"
    if hint in ("law", "engineering"):
        if stream and stream not in (hint, "other"):
            return "unlikely"
        if stream == hint and q in ("graduate", "postgraduate"):
            return "education_match"
    levels = {"class_10": 1, "class_12": 2, "diploma": 3, "graduate": 4, "postgraduate": 5}
    if hint in ("graduate", "class_12") and q in levels:
        if levels[q] >= levels[hint]:
            return "education_match"
        if q in ("class_10", "class_12", "diploma") and profile.get("education_level") not in ("undergraduate", "postgraduate"):
            return "unlikely"
        # Final-year candidates may be permitted by the notice.
        return "review"
    return "review"


def scheme_relevant(item, profile):
    if not profile:
        return False
    words = {
        "education_scholarship": r"student|scholarship|education|school|college",
        "agriculture_support": r"farm|agricultur|kisan|crop|dairy",
        "business_support": r"enterprise|business|entrepreneur|msme|industry",
        "skill_development": r"skill|training|employment|apprentice",
    }
    pattern = words.get(profile.get("purpose"))
    return bool(pattern and re.search(pattern, item["title"], re.I))


def overview(profile=None, force=False):
    source_keys = [key for key in SOURCES if key != "sarkari_result"]
    with ThreadPoolExecutor(max_workers=len(source_keys)) as pool:
        results = dict(zip(source_keys, pool.map(lambda key: fetch_source(key, force=force), source_keys)))
    jobs = []
    seen_jobs = set()
    for key in ("upsc_notifications", "upsc", "uppsc", "upsc_recruitment"):
        for item in results[key]["items"]:
            identity = (item["source"], item["title"].lower())
            if identity in seen_jobs:
                continue
            if item.get("deadline") and datetime.fromisoformat(item["deadline"]) < datetime.now(IST):
                continue
            seen_jobs.add(identity)
            match = job_match(item, profile)
            jobs.append({**item, "match": match})
    jobs.sort(key=lambda x: ({"education_match": 0, "review": 1, "unlikely": 2}[x["match"]], x["deadline"] or "9999"))
    directory = {s["slug"]: s for key in ("myscheme", "myscheme_all") for s in results[key]["items"]}
    schemes = [{**s, "relevant": scheme_relevant(s, profile)} for s in directory.values()]
    news = [{**n, "relevant": scheme_relevant(n, profile)} for n in results["pib"]["items"]]
    # Keep the locally maintained catalogue available when the public directory
    # cannot be reached or its page cannot be parsed.
    from ..catalog import schemes as local_schemes, recommend
    matching_ids = {s["id"] for s in recommend(profile)} if profile else set()
    local = local_schemes()
    saved = [{"id": s["id"], "title": s["scheme_name"], "description": s["description"],
              "url": s.get("application_url") or s["official_url"],
              "relevant": s["id"] in matching_ids} for s in local]
    notices = [item for key in ("ssc", "rrb") for item in results[key]["items"]]
    return {"jobs": jobs, "schemes": schemes, "news": news, "notices": notices,
            "saved_schemes": saved,
            "sources": [{"id": k, "name": v[0], "url": v[1], "browse_url": BROWSE_URLS[k], "status": results[k]["status"],
                         "reason": results[k].get("reason"),
                         "checked_at": results[k]["checked_at"]} for k, v in SOURCES.items() if k in results]}


def scheme_detail(slug):
    if not re.fullmatch(r"[a-z0-9-]{1,180}", slug):
        raise ValueError("Invalid scheme identifier")
    url = "https://www.myscheme.gov.in/schemes/" + slug
    response = httpx.get(url, timeout=10, follow_redirects=True)
    response.raise_for_status()
    p = page(response.text)
    return {"url": url, "description": p.description, "blocks": p.blocks[:80]}


def job_detail(url, title=None):
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in {
        "www.upsc.gov.in", "upsc.gov.in", "uppsc.up.nic.in"
    }:
        raise ValueError("Unsupported notice URL")
    response = httpx.get(url, timeout=15, follow_redirects=True)
    response.raise_for_status()
    final = urlparse(str(response.url))
    if final.scheme != "https" or final.hostname not in {
        "www.upsc.gov.in", "upsc.gov.in", "uppsc.up.nic.in"
    }:
        raise ValueError("Unsupported notice destination")
    if response.content.startswith(b"%PDF"):
        from pypdf import PdfReader
        from pypdf.errors import PdfReadError
        try:
            reader = PdfReader(BytesIO(response.content))
            return {"url": str(response.url), "blocks": [
                {"type": "p", "text": p.extract_text() or ""} for p in reader.pages[:100]
            ], "truncated": len(reader.pages) > 100}
        except (PdfReadError, ValueError) as exc:
            raise RuntimeError("This PDF could not be read. Open the official notice.") from exc
    p = page(response.text)
    blocks = p.blocks[:100]
    if title:
        for row in p.rows:
            if any(clean(c["text"]) == clean(title) for c in row):
                blocks = [{"type": "p", "text": c["text"]} for c in row if c["text"]]
                break
    pdf = next((u for a in p.links
                if "notification" in a["text"].lower()
                and (u := official_link(a["href"], str(response.url), {"www.upsc.gov.in", "upsc.gov.in"}))
                and urlparse(u).path.lower().endswith(".pdf")), None)
    return {"url": str(response.url), "blocks": blocks, "truncated": len(p.blocks) > 100,
            "notification_url": pdf}
