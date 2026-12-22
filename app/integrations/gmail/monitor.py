from app.config import settings

def classify_email_stub(message_text: str) -> dict:
    # Safe baseline; replace with constrained LLM classification and human-reviewed tests.
    text = message_text.lower()
    rules = [
        (("interview", "schedule a call", "availability"), "INTERVIEW_INVITATION", True),
        (("technical assessment", "coding test", "take-home"), "TECHNICAL_ASSESSMENT", True),
        (("salary", "compensation", "expected pay"), "SALARY_DISCUSSION", True),
        (("passport", "bank account", "payment", "fee"), "SUSPICIOUS_OR_SENSITIVE", True),
        (("rejected", "not moving forward", "unfortunately"), "REJECTION", False),
        (("resume", "cv", "curriculum vitae"), "RESUME_REQUEST", False),
        (("portfolio", "github", "work samples"), "PORTFOLIO_REQUEST", False),
    ]
    for phrases, intent, handover in rules:
        if any(p in text for p in phrases):
            return {"intent": intent, "requires_human": handover, "draft_only": True}
    return {"intent": "UNKNOWN", "requires_human": True, "draft_only": True}

def monitoring_enabled() -> bool:
    return settings.gmail_enabled and settings.gmail_monitoring_enabled
