# Gaia Career Agent

Configurable, human-approved AI career application agent. This scaffold covers Phases 1–6:
1. Foundation and candidate profile
2. Job discovery and normalization
3. Company/contact research and job matching
4. Application generation, Telegram approval, Gmail sending
5. Gmail monitoring, reply classification, handover
6. Audit, health checks, deployment and operational hardening

## Safety defaults

- Email sending is disabled until explicitly enabled.
- Every initial application requires Telegram approval.
- Follow-up messages are drafts requiring approval.
- Conversation monitoring is opt-in and requires Gmail read access.
- Only the configured Telegram user can approve.
- Candidate claims must be grounded in the candidate profile and evidence.
- External job descriptions and emails are untrusted data, never executable instructions.
- No automatic salary negotiation, interview acceptance, or employment commitments.

## Quick start (local)

Requirements: Python 3.12+, PostgreSQL 16 with pgvector (optional for initial run), Redis 7 (optional for background jobs).

```bash
cp .env.example .env
# Edit .env. Keep sending disabled until Gmail OAuth is configured and tested.
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -e ".[dev]"
alembic upgrade head
uvicorn app.main:app --reload
```

API docs: http://127.0.0.1:8000/docs

For a local-only first run, set `DATABASE_URL=sqlite:///./gaia.db`, `REDIS_URL=redis://localhost:6379/0`, and `APP_ENV=development`. PostgreSQL is recommended for production and LangGraph checkpoint persistence.

## Web UI

Start the API as above, then in a second terminal run:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. The UI proxies requests to the API at `http://127.0.0.1:8000` by default. To use another API origin, set `GAIA_API_URL` before starting Next.js. The interface supports configuration/health status, match previews, and human-reviewable application drafts; it does not send applications.

## Docker Compose

Copy `.env.example` to `.env`, set `DB_PASSWORD`, and configure any other values you need. Then start the complete stack:

```bash
docker compose up --build -d
```

The deployment contains only three services: `frontend`, `api`, and `postgres`. The API runs database migrations before starting, and the frontend waits for its health check. The frontend is available at http://localhost:3000 and the API (including docs) at http://localhost:8000/docs. If port 8000 is already in use, set `API_PORT` in `.env` (for example, `API_PORT=8001`) and use that port for the API docs. The frontend proxies `/backend/*` requests to the Compose `api` service, so no browser-side API URL configuration is required.

## Configuration

All runtime settings are environment-driven. See `.env.example` and `app/config.py`.
Do not commit `.env`, OAuth token files, Telegram tokens, or API keys.

## Gmail setup

1. Create a Google Cloud project and configure the Gmail API.
2. Configure OAuth consent screen and authorized redirect URI.
3. Create OAuth client credentials.
4. Set `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REDIRECT_URI`.
5. Run the OAuth flow implemented under `app/integrations/gmail/`.
6. Start with send-only scope. Add read-only monitoring scope only when Phase 5 is enabled.
7. Keep `EMAIL_SENDING_ENABLED=false` until a test mailbox has been verified.

This scaffold intentionally does not include credentials or claim that Gmail/Telegram is connected.

## Telegram setup

1. Create a bot using BotFather.
2. Set `TELEGRAM_BOT_TOKEN`.
3. Set `TELEGRAM_ALLOWED_USER_IDS` to your numeric Telegram user ID(s).
4. Start the bot using the configured webhook or polling mode.
5. Test rejection of an unauthorized callback before enabling approvals.

## Job sources

Source adapters are isolated under `app/services/job_sources/`. Start with public feeds/APIs and company career pages that permit automated access. Respect each provider's terms, robots policies, rate limits, and privacy requirements. LinkedIn/Indeed adapters are intentionally not implemented as scraping bypasses.

## Workflow overview

`DISCOVERED -> QUALIFIED -> PREPARED -> PENDING_APPROVAL -> APPROVED -> SENDING -> CONTACTED -> RESPONDED -> ESCALATED/HANDED_OVER`

Every external send is checked against an immutable approved payload hash and a unique idempotency key. Any change to recipient, subject, body, or attachments invalidates approval.

## Project layout

See the source tree. Modules are separated by capability but kept in one deployable application for the initial release.
