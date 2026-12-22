from pathlib import Path
from app.config import settings

SCOPES_SEND_ONLY = ["https://www.googleapis.com/auth/gmail.send"]
SCOPES_MONITOR = ["https://www.googleapis.com/auth/gmail.readonly"]

def build_oauth_flow(scopes: list[str] | None = None):
    if not settings.gmail_client_id or not settings.gmail_client_secret:
        raise RuntimeError("Gmail OAuth client credentials are not configured")
    from google_auth_oauthlib.flow import Flow
    client_config = {
        "web": {
            "client_id": settings.gmail_client_id,
            "client_secret": settings.gmail_client_secret,
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
            "redirect_uris": [settings.gmail_redirect_uri],
        }
    }
    flow = Flow.from_client_config(client_config, scopes=scopes or SCOPES_SEND_ONLY)
    flow.redirect_uri = settings.gmail_redirect_uri
    return flow

def save_credentials(credentials):
    path = Path(settings.gmail_token_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(credentials.to_json(), encoding="utf-8")
    path.chmod(0o600)
