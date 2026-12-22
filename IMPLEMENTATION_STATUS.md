
# Implementation status and next engineering tasks

This is a runnable starter scaffold, not a fully integrated production system.

## Present in scaffold
- Configurable environment settings and safe defaults.
- FastAPI health/config endpoints and matching preview.
- Candidate profile example.
- SQLAlchemy models and Alembic initial migration.
- Greenhouse, Lever and Remote OK source adapter starters.
- Basic deterministic matching and draft generation.
- Telegram authorization helper and message sender.
- Gmail OAuth-flow starter and guarded sender.
- Conservative email intent classifier.
- LangGraph application workflow starter.
- Handover state helper.
- Docker Compose, tests and documentation.

## Required before real-world use
1. Implement persistent repositories and transactional application state transitions.
2. Add company/contact research providers and source attribution.
3. Configure provider identifiers for Greenhouse boards and Lever sites.
4. Implement Telegram callback handlers, signed/opaque approval tokens, expiry and message editing.
5. Implement Gmail OAuth callback, token refresh, least-privilege scopes and sender identity validation.
6. Implement database-backed idempotency and daily send limits before enabling delivery.
7. Implement Gmail history synchronization / watch renewal and thread-to-application mapping.
8. Add LLM structured outputs, profile evidence citations, prompt-injection isolation and evaluation tests.
9. Add scheduler, retries, dead-letter handling, rate limiting and source health records.
10. Add encryption at rest, secrets management, backup/restore, privacy retention jobs and security review.
11. Test with a dedicated mailbox and dummy recruiter accounts before using a real employer contact.
12. Set `EMAIL_SENDING_ENABLED=true` only after all approval and delivery safeguards pass.

## Important
The Telegram sender and Gmail sender are integration building blocks. They do not constitute a complete approval UI or production mail-monitoring system yet. The code intentionally defaults to no sending and no monitoring.
