from app.config import settings

def is_authorized_telegram_user(user_id: int) -> bool:
    return user_id in settings.telegram_user_ids

def validate_approval_payload(application: dict, approved_version: int) -> None:
    if application.get("status") != "PENDING_APPROVAL":
        raise ValueError("Application is not pending approval")
    if application.get("version") != approved_version:
        raise ValueError("Application changed after review; approval is invalid")
    if application.get("approval_expired"):
        raise ValueError("Approval expired")
    if not application.get("recipient") or not application.get("subject"):
        raise ValueError("Recipient and subject are required")
