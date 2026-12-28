from datetime import datetime, timedelta

from app.services import opportunities, student_jobs, sarkari_result


def test_education_hints():
    assert student_jobs.education_match("class_12", "class_10") == "higher_qualification"
    assert student_jobs.education_match("class_12", "class_12") == "match"
    assert student_jobs.education_match("graduate", "graduate") == "match"
    assert student_jobs.education_match("law", "graduate", "law") == "match"
    assert student_jobs.education_match("engineering", "graduate", "general") == "subject_mismatch"
    assert student_jobs.education_match("review", "postgraduate") == "review"


def test_dated_notification_links():
    html = """<table><tr><th>Name</th><th>Notification Date</th><th>Exam Date</th>
    <th>Duration</th><th>Last date</th><th>Apply Online</th><th>Documents</th></tr>
    <tr><td>Civil Services Examination</td><td>01/12/2030</td><td>01/06/2031</td>
    <td>One day</td><td>24/12/2030, 06:00 PM</td>
    <td><a href="https://upsconline.nic.in/ora/">Apply Now</a></td>
    <td><a href="/notice.pdf">View</a></td></tr></table>"""
    jobs = opportunities.notifications_from_html(html, datetime(2030, 12, 2, tzinfo=opportunities.IST))
    assert len(jobs) == 1
    assert jobs[0]["published"] == "2030-12-01"
    assert jobs[0]["deadline"] == "2030-12-24T18:00:00+05:30"
    assert jobs[0]["apply_url"] == "https://upsconline.nic.in/ora/"
    assert jobs[0]["notice_url"] == "https://www.upsc.gov.in/notice.pdf"


def test_recent_recruitment_advertisement_needs_deadline_review():
    html = """<table><tr><td>Advertisement No. 1</td><td>01/12/2030</td>
    <td><a href="/advertisement.pdf">View</a></td></tr></table>"""
    item = opportunities.advertisements_from_html(html)[0]
    assert item["published"] == "2030-12-01"
    assert item["deadline"] is None
    assert item["qualification_hint"] == "review"


def test_recent_open_listings_and_sources(client, monkeypatch):
    now = datetime.now(opportunities.IST)
    def job(title, hint, days, published):
        return {"title": title, "source": "UPPSC", "qualification_hint": hint,
                "notice_url": "https://uppsc.up.nic.in/notice",
                "apply_url": "https://uppsc.up.nic.in/",
                "deadline": (now + timedelta(days=days)).isoformat() if days is not None else None,
                "published": (now + timedelta(days=published)).date().isoformat() if published is not None else None}
    items = [job("Graduate opening", "graduate", 10, -2),
             job("Unknown requirements", "review", 12, None),
             job("Expired", "graduate", -1, -5),
             job("Old advertisement", "graduate", 10, -100),
             job("Future advertisement", "graduate", 10, 1),
             job("No deadline", "graduate", None, None),
             job("Subject review", "engineering", 10, -1)]
    def fetch(key, **kwargs):
        return {"items": items if key == "uppsc" else [], "status": "live",
                "checked_at": now.isoformat()}
    monkeypatch.setattr(opportunities, "fetch_source", fetch)
    response = client.get("/api/student-jobs?qualification=graduate&subject=general")
    assert response.status_code == 200
    data = response.json()["data"]
    assert [j["title"] for j in data["jobs"]] == ["Graduate opening", "Unknown requirements"]
    assert data["jobs"][0]["education_match"] == "match"
    assert data["jobs"][1]["education_match"] == "review"
    assert len(data["sources"]) == 4
    assert client.get("/api/student-jobs?qualification=invalid").status_code == 422


def test_sarkari_result_metadata_and_organization_links():
    now = datetime(2030, 12, 2, tzinfo=opportunities.IST)
    html = """<a href="/2030/student-recruitment/">Class 12 Pass Recruitment | Last Date : 24/12/2030</a>
    <a href="/2030/old-online-form/">Old Online Form | Last Date : 01/12/2030</a>
    <a href="https://example.com/2030/unrelated/">Unrelated Recruitment</a>"""
    jobs = sarkari_result.listings(html, now)
    assert len(jobs) == 1 and jobs[0]["source"] == "Sarkari Result"
    assert jobs[0]["deadline"] and jobs[0]["apply_url"] is None
    detail = """<table><tr><td>Apply Online</td><td><a href="https://example.gov.in/apply">Click Here</a></td></tr>
    <tr><td>Official Website</td><td><a href="https://example.ac.in/">Website</a></td></tr></table>"""
    assert sarkari_result.organization_links(detail, jobs[0]["notice_url"]) == {
        "apply": "https://example.gov.in/apply", "website": "https://example.ac.in/"}
    assert sarkari_result.article_path("https://example.com/2030/student-recruitment/") is None
