from uuid import uuid4
from app.config import settings


async def create_application_draft(job: dict, candidate: dict) -> dict:
    # Safe deterministic starter. Replace with an LLM-backed generator that cites profile evidence.
    title = job.get("title", "the position")
    company = job.get("company", "your company")
    candidate_name = settings.candidate_name
    subject = f"Application — {title}"
    body = (
        f"Hello,\n\n"
        f"I am Gaia, an AI assistant authorized by {candidate_name} to introduce "
        f"his candidacy for the {title} position at {company}.\n\n"
        f"I identified this opportunity as potentially relevant to his AI development "
        f"background. I can provide further information about his verified experience, "
        f"projects, and portfolio. {candidate_name} is the applicant and will personally "
        f"participate in interviews and subsequent discussions.\n\n"
        f"Best regards,\nGaia\nAI assistant to {candidate_name}"
    )
    return {
        "draft_id": str(uuid4()),
        "subject": subject,
        "body": body,
        "recipient": None,
        "attachments": [],
        "status": "DRAFT_ONLY",
        "requires_human_approval": True,
        "warning": "Review and personalize with verified candidate evidence before approval.",
    }
