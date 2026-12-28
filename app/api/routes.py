from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr, Field
from app.config import settings
from app.services.matching import score_job
from app.services.application import create_application_draft
from app.worker import run_discovery_once

router = APIRouter()


class ConfigurationUpdate(BaseModel):
    telegram_enabled: bool | None = None
    telegram_bot_token: str | None = Field(default=None, max_length=512)
    telegram_allowed_user_ids: str | None = Field(default=None, max_length=512)
    telegram_polling_enabled: bool | None = None
    approval_expiry_hours: int | None = Field(default=None, ge=1, le=720)
    gmail_enabled: bool | None = None
    gmail_client_id: str | None = Field(default=None, max_length=512)
    gmail_client_secret: str | None = Field(default=None, max_length=512)
    gmail_redirect_uri: str | None = Field(default=None, max_length=1024)
    gmail_sender_email: str | None = Field(default=None, max_length=320)
    gmail_monitoring_enabled: bool | None = None
    email_sending_enabled: bool | None = None
    email_daily_limit: int | None = Field(default=None, ge=1, le=1000)
    email_min_interval_seconds: int | None = Field(default=None, ge=0, le=86400)
    email_reply_to: str | None = Field(default=None, max_length=320)
    email_display_name: str | None = Field(default=None, max_length=160)
    discovery_enabled: bool | None = None
    discovery_interval_hours: int | None = Field(default=None, ge=1, le=720)
    job_sources: str | None = Field(default=None, max_length=512)


def _save_environment_values(values: dict[str, object]) -> None:
    """Persist locally managed settings while keeping secrets write-only in reads."""
    env_path = Path(".env")
    lines = env_path.read_text(encoding="utf-8").splitlines() if env_path.exists() else []
    pending = {key.upper(): str(value).lower() if isinstance(value, bool) else str(value) for key, value in values.items()}
    updated: list[str] = []
    for line in lines:
        key, separator, _ = line.partition("=")
        if separator and key in pending:
            updated.append(f"{key}={pending.pop(key)}")
        else:
            updated.append(line)
    updated.extend(f"{key}={value}" for key, value in pending.items())
    env_path.write_text("\n".join(updated) + "\n", encoding="utf-8")


class JobInput(BaseModel):
    title: str
    company: str
    description: str = ""
    location: str | None = None
    url: str | None = None
    requirements: list[str] = Field(default_factory=list)


class CandidateInput(BaseModel):
    skills: list[str] = Field(default_factory=list)
    experience_summary: str = ""
    projects: list[str] = Field(default_factory=list)
    preferences: dict = Field(default_factory=dict)


class JobSearchInput(BaseModel):
    query: str = Field(default="", max_length=160)
    location: str = Field(default="", max_length=160)
    limit: int = Field(default=25, ge=1, le=100)


@router.post("/matching/preview")
async def matching_preview(job: JobInput, candidate: CandidateInput):
    return score_job(job.model_dump(), candidate.model_dump())


@router.post("/applications/draft")
async def application_draft(job: JobInput, candidate: CandidateInput):
    return await create_application_draft(job.model_dump(), candidate.model_dump())


@router.post("/jobs/search")
async def search_jobs(search: JobSearchInput):
    """Fetch permitted public listings on demand and return matching results.

    This intentionally uses the configured source APIs rather than scraping
    job boards that do not provide a supported public feed.
    """
    jobs = await run_discovery_once()
    query_terms = search.query.casefold().split()
    location = search.location.casefold().strip()

    def match_score(job: dict) -> int:
        title_and_company = " ".join(str(job.get(field) or "") for field in ("title", "company")).casefold()
        searchable = " ".join(
            str(job.get(field) or "") for field in ("title", "company", "description", "tags")
        ).casefold()
        job_location = str(job.get("location") or "").casefold()
        location_matches = (
            not location
            or location in job_location
            or (location in {"remote", "anywhere", "worldwide"} and job.get("source") == "remoteok")
        )
        if not location_matches:
            return -1
        if not query_terms:
            return 0
        matched_terms = sum(term in searchable for term in query_terms)
        if not matched_terms:
            return -1
        # Prefer title/company matches, while still returning relevant listings
        # whose skills appear in the description or tags.
        return matched_terms + sum(term in title_and_company for term in query_terms) * 10

    scored_jobs = [(match_score(job), job) for job in jobs]
    matches_found = [job for score, job in sorted(scored_jobs, key=lambda item: item[0], reverse=True) if score >= 0]
    return {
        "count": len(matches_found),
        "jobs": matches_found[: search.limit],
        "sources": settings.source_names,
    }


@router.get("/config/status")
async def config_status():
    from app.config import settings
    return {
        "discovery_enabled": settings.discovery_enabled,
        "telegram_enabled": settings.telegram_enabled,
        "gmail_enabled": settings.gmail_enabled,
        "email_sending_enabled": settings.email_sending_enabled,
        "gmail_monitoring_enabled": settings.gmail_monitoring_enabled,
        "approval_required": True,
    }


@router.get("/config")
async def get_configuration():
    """Return editable configuration while keeping tokens and secrets write-only."""
    from app.config import settings
    return {
        "telegram_enabled": settings.telegram_enabled,
        "telegram_bot_configured": bool(settings.telegram_bot_token),
        "telegram_allowed_user_ids": settings.telegram_allowed_user_ids,
        "telegram_polling_enabled": settings.telegram_polling_enabled,
        "approval_expiry_hours": settings.approval_expiry_hours,
        "gmail_enabled": settings.gmail_enabled,
        "gmail_client_id": settings.gmail_client_id,
        "gmail_client_secret_configured": bool(settings.gmail_client_secret),
        "gmail_redirect_uri": settings.gmail_redirect_uri,
        "gmail_sender_email": settings.gmail_sender_email,
        "gmail_monitoring_enabled": settings.gmail_monitoring_enabled,
        "email_sending_enabled": settings.email_sending_enabled,
        "email_daily_limit": settings.email_daily_limit,
        "email_min_interval_seconds": settings.email_min_interval_seconds,
        "email_reply_to": settings.email_reply_to,
        "email_display_name": settings.email_display_name,
        "discovery_enabled": settings.discovery_enabled,
        "discovery_interval_hours": settings.discovery_interval_hours,
        "job_sources": settings.job_sources,
    }


@router.patch("/config")
async def update_configuration(update: ConfigurationUpdate):
    from app.config import settings

    changes = update.model_dump(exclude_none=True)
    for field, value in list(changes.items()):
        if isinstance(value, str) and ("secret" in field or "token" in field) and not value:
            changes.pop(field)
            continue
        if isinstance(value, str) and ("\n" in value or "\r" in value):
            raise HTTPException(status_code=422, detail="Configuration values cannot contain line breaks.")
        setattr(settings, field, value)
    _save_environment_values(changes)
    return await get_configuration()
