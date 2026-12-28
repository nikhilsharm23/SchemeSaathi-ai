"""Read listing metadata and organization links from Sarkari Result."""
import re
from datetime import datetime
from urllib.parse import urljoin, urlparse

import httpx

from .opportunities import IST, page, parse_date, qualification

BASE = "https://www.sarkariresult.com/"
LATEST = BASE + "latestjob/"
ARTICLE = re.compile(r"/(?:20\d{2}|[a-z]{2,3})/[a-z0-9-]+/?", re.I)


def article_path(url):
    parsed = urlparse(urljoin(BASE, url))
    if parsed.scheme != "https" or parsed.hostname not in ("www.sarkariresult.com", "sarkariresult.com"):
        return None
    return parsed.path if ARTICLE.fullmatch(parsed.path) else None


def listings(html, now=None):
    now = now or datetime.now(IST)
    out, seen = [], set()
    for link in page(html).links:
        title = link["text"].strip()
        path = article_path(link["href"])
        if not path or path in seen or not re.search(r"online form|recruitment|vacanc(?:y|ies)|apprentice", title, re.I):
            continue
        if re.search(r"answer key|final result|admit card|cut.?off|edit / correction", title, re.I):
            continue
        last_date = re.search(r"\bLast\s+Date\s*:\s*(.+)$", title, re.I)
        deadline = parse_date(last_date.group(1)) if last_date else None
        if deadline and deadline < now:
            continue
        clean_title = re.split(r"\s*\|\s*Last Date\s*:", title, maxsplit=1, flags=re.I)[0].strip()
        hint = qualification(clean_title)
        # Only use an explicit minimum qualification in a title.
        if re.search(r"\b(?:5th|class 5|fifth)\s+pass\b", clean_title, re.I):
            hint = "class_5"
        elif re.search(r"\b(?:8th|class 8|eighth)\s+pass\b", clean_title, re.I):
            hint = "class_8"
        elif re.search(r"\b(?:10th|class 10|tenth)\s+pass\b", clean_title, re.I):
            hint = "class_10"
        elif re.search(r"\b(?:12th|class 12|twelfth)\s+pass\b", clean_title, re.I):
            hint = "class_12"
        out.append({"title": clean_title, "source": "Sarkari Result", "notice_url": urljoin(BASE, path),
                    "apply_url": None, "deadline": deadline.isoformat() if deadline else None,
                    "published": None, "qualification_hint": hint})
        seen.add(path)
        if len(out) >= 40:
            break
    return out


def organization_links(html, article_url):
    result = {}
    for row in page(html).rows:
        label = row[0]["text"].lower() if row else ""
        kind = ("apply" if "apply online" in label else
                "notice" if "download notification" in label else
                "website" if "official website" in label else None)
        if not kind or kind in result:
            continue
        for cell in row:
            for link in cell["links"]:
                url = urljoin(article_url, link["href"])
                parsed = urlparse(url)
                host = parsed.hostname or ""
                if parsed.scheme == "https" and host.endswith((".gov.in", ".nic.in", ".ac.in", ".edu.in")):
                    result[kind] = url
                    break
            if kind in result:
                break
    return result


def fetch_links(path):
    if not ARTICLE.fullmatch(path):
        raise ValueError("Invalid listing path")
    url = urljoin(BASE, path)
    response = httpx.get(url, timeout=12, follow_redirects=True)
    response.raise_for_status()
    if not article_path(str(response.url)):
        raise ValueError("Unexpected listing destination")
    return organization_links(response.text, str(response.url))
