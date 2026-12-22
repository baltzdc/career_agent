import base64
from email.message import EmailMessage
from app.config import settings

def _gmail_service():
    if not settings.gmail_enabled:
        raise RuntimeError("Gmail is disabled")
    from pathlib import Path
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build
    token_path = Path(settings.gmail_token_path)
    if not token_path.exists():
        raise RuntimeError("Gmail OAuth token is missing; complete OAuth first")
    creds = Credentials.from_authorized_user_file(str(token_path))
    return build("gmail", "v1", credentials=creds, cache_discovery=False)

def send_approved_email(*, recipient: str, subject: str, body: str,
                        approved_payload_hash: str, current_payload_hash: str,
                        idempotency_key: str, attachments: list[str] | None = None):
    if not settings.email_sending_enabled:
        raise RuntimeError("Email sending is disabled by configuration")
    if approved_payload_hash != current_payload_hash:
        raise PermissionError("Approved payload changed; request approval again")
    if not idempotency_key:
        raise ValueError("Idempotency key is required")
    if not recipient or "\n" in recipient or "\r" in recipient:
        raise ValueError("Invalid recipient")
    if not subject.strip():
        raise ValueError("Subject is required")

    # Production implementation must persist/check idempotency_key in DB before calling Gmail.
    msg = EmailMessage()
    msg["To"] = recipient
    msg["From"] = settings.gmail_sender_email
    msg["Subject"] = subject
    if settings.email_reply_to:
        msg["Reply-To"] = settings.email_reply_to
    msg.set_content(body)

    for path in attachments or []:
        from pathlib import Path
        p = Path(path)
        if not p.is_file():
            raise FileNotFoundError(path)
        if p.stat().st_size > settings.max_attachment_mb * 1024 * 1024:
            raise ValueError("Attachment exceeds configured size limit")
        ext = p.suffix.lower().lstrip(".")
        allowed = {x.strip().lower() for x in settings.allowed_attachment_extensions.split(",")}
        if ext not in allowed:
            raise ValueError(f"Attachment extension not allowed: {ext}")
        msg.add_attachment(p.read_bytes(), maintype="application", subtype="octet-stream", filename=p.name)

    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode()
    return _gmail_service().users().messages().send(userId="me", body={"raw": raw}).execute()
