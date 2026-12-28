from datetime import datetime

from app.services.opportunities import IST
from app.services.sarkari_result import listings
from app.services.student_jobs import education_match


def test_sarkari_result_parses_class_8_and_case_insensitive_deadline():
    html = """<a href="/2026/example-recruitment/">
    Example Recruitment for 8th Pass | LAST DATE: 31/12/2030</a>"""
    jobs = listings(html, datetime(2030, 1, 1, tzinfo=IST))
    assert len(jobs) == 1
    assert jobs[0]["qualification_hint"] == "class_8"
    assert jobs[0]["deadline"] == "2030-12-31T23:59:59+05:30"


def test_student_job_matching_includes_schooling_below_class_8():
    assert education_match("class_5", "no_formal") == "higher_qualification"
    assert education_match("class_8", "no_formal") == "higher_qualification"
    assert education_match("class_8", "class_8") == "match"
    assert education_match("class_10", "class_8") == "higher_qualification"
