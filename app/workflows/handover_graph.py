HUMAN_CONTROL_STATES = {"ESCALATED", "HANDED_OVER"}

def require_handover(intent: str, settings) -> bool:
    mapping = {
        "INTERVIEW_INVITATION": settings.handover_on_interview,
        "TECHNICAL_ASSESSMENT": settings.handover_on_technical_assessment,
        "SALARY_DISCUSSION": settings.handover_on_salary,
        "SUSPICIOUS_OR_SENSITIVE": True,
        "UNKNOWN": settings.handover_on_uncertain_intent,
    }
    return mapping.get(intent, False)

def handover_transition(conversation: dict, reason: str) -> dict:
    return {
        **conversation,
        "status": "HANDED_OVER",
        "handover_reason": reason,
        "ai_outbound_paused": True,
    }
