from app.integrations.gmail.monitor import classify_email_stub

def test_interview_requires_human():
    result = classify_email_stub("We would like to schedule an interview.")
    assert result["intent"] == "INTERVIEW_INVITATION"
    assert result["requires_human"] is True
    assert result["draft_only"] is True
