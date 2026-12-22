from app.integrations.gmail.monitor import classify_email_stub

def process_incoming_message(message_text: str) -> dict:
    result = classify_email_stub(message_text)
    # No automated replies. Any response remains a draft pending Telegram approval.
    result["outbound_action"] = "NONE"
    result["notification_required"] = result["requires_human"]
    return result
