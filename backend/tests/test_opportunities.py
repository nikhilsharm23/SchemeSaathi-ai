from datetime import datetime
from app.services.opportunities import (
    IST, advertisements_from_html, jobs_from_html, job_match, news_from_xml,
    parse_date, schemes_from_html, fetch_source, scheme_relevant
)


def test_upsc_open_exams_and_deadlines():
    html = """<table>
    <tr><th>Examination Name</th><th>Notice</th><th>Exam date</th><th>Last date</th></tr>
    <tr><td><a href="/active-examinations/civil-services/">Civil Services Examination</a></td>
    <td>01/2030</td><td>10 Jun 2030</td><td>24 Dec 2030, 06:00 PM</td></tr>
    <tr><td>Old exam</td><td>02</td><td>10 Jun 2029</td><td>01 Jan 2029</td></tr>
    </table>"""
    jobs = jobs_from_html(html, "upsc", datetime(2030, 12, 1, tzinfo=IST))
    assert len(jobs) == 1
    assert jobs[0]["deadline"] == "2030-12-24T18:00:00+05:30"
    assert jobs[0]["notice_url"].startswith("https://www.upsc.gov.in/")
    assert jobs[0]["qualification_hint"] == "graduate"


def test_uppsc_and_advertisements():
    html = """<table><tr><td>Examination</td><td>Judicial Service Civil Judge</td>
    <td>A-1, 20/11/2030</td><td>21/11/2030</td><td>02/01/2031</td>
    <td><a href="/notice.pdf">View Advertisement</a></td></tr></table>"""
    jobs = jobs_from_html(html, "uppsc", datetime(2030, 12, 1, tzinfo=IST))
    assert jobs[0]["qualification_hint"] == "law"
    assert jobs[0]["notice_url"] == "https://uppsc.up.nic.in/notice.pdf"
    ads = advertisements_from_html("<table><tr><td>Advertisement No. 1</td><td>01/01/2030</td></tr></table>")
    assert ads[0]["deadline"] is None


def test_directory_and_news():
    schemes = schemes_from_html('<a href="/schemes/student-support">Student Support</a>')
    assert schemes[0]["slug"] == "student-support"
    assert scheme_relevant(schemes[0], {"purpose": "education_scholarship"})
    xml = """<rss><channel><item><title>Scholarship programme</title>
    <link>https://pib.gov.in/PressReleasePage.aspx?PRID=1</link>
    <pubDate>Thu, 24 Dec 2026 10:00:00 +0530</pubDate></item></channel></rss>"""
    assert news_from_xml(xml)[0]["title"] == "Scholarship programme"


def test_profile_matching_and_failure():
    job = {"qualification_hint": "graduate"}
    assert job_match(job, {"age": 24, "highest_qualification": "graduate"}) == "education_match"
    assert job_match(job, {"age": 17, "highest_qualification": "class_10"}) == "unlikely"
    def unavailable(url):
        raise ValueError("Unavailable")
    assert fetch_source("upsc", fetch=unavailable)["status"] == "unavailable"
    assert parse_date("not a date") is None


def test_offline_catalogue_and_missing_profile(client, monkeypatch):
    from app.services import opportunities
    def offline(key, **kwargs):
        return {"items": [], "status": "unavailable", "checked_at": "2030-01-01T00:00:00+05:30"}
    monkeypatch.setattr(opportunities, "fetch_source", offline)
    response = client.get("/api/opportunities?profile_id=missing", headers={"X-Session-Id": "offline-test"})
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["profile_missing"] is True
    assert data["jobs"] == []
    assert data["saved_schemes"]
    assert all(s["url"].startswith("https://") for s in data["saved_schemes"])
