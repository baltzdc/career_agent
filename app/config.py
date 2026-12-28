from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Gaia Career Agent"
    app_env: str = "development"
    app_host: str = "127.0.0.1"
    app_port: int = 8000
    secret_key: str = "CHANGE_ME"
    log_level: str = "INFO"

    database_url: str = "sqlite:///./gaia.db"
    redis_url: str = "redis://localhost:6379/0"

    openai_api_key: str = ""
    openai_model: str = "gpt-6"
    openai_base_url: str | None = None
    llm_temperature: float = 0.2

    discovery_enabled: bool = True
    discovery_interval_hours: int = 24
    discovery_max_results_per_source: int = 100
    job_match_threshold: int = 70
    job_priority_threshold: int = 85
    job_retention_days: int = 180
    job_sources: str = "greenhouse,lever,remoteok"
    company_career_domains: str = ""
    greenhouse_board_tokens: str = ""
    lever_site_names: str = ""

    candidate_name: str = "Baltz"
    candidate_email: str = ""
    candidate_timezone: str = "Asia/Manila"
    candidate_resume_path: str = "storage/candidate/master_resume.pdf"
    candidate_portfolio_url: str = ""
    candidate_github_url: str = ""
    candidate_profile_path: str = "storage/candidate/profile.json"

    telegram_enabled: bool = False
    telegram_bot_token: str = ""
    telegram_allowed_user_ids: str = ""
    telegram_webhook_url: str = ""
    telegram_webhook_secret: str = ""
    telegram_polling_enabled: bool = False
    approval_expiry_hours: int = 48

    gmail_enabled: bool = False
    gmail_client_id: str = ""
    gmail_client_secret: str = ""
    gmail_redirect_uri: str = "http://localhost:8000/integrations/gmail/callback"
    gmail_token_path: str = "storage/secrets/gmail_token.json"
    gmail_sender_email: str = ""
    email_sending_enabled: bool = False
    email_daily_limit: int = 10
    email_min_interval_seconds: int = 60
    email_reply_to: str = ""
    email_display_name: str = "Baltz"

    gmail_monitoring_enabled: bool = False
    gmail_history_sync_interval_seconds: int = 120
    gmail_watch_topic_name: str = ""
    followup_enabled: bool = True
    followup_after_days: int = 7
    followup_max_attempts: int = 2

    handover_on_interview: bool = True
    handover_on_technical_assessment: bool = True
    handover_on_salary: bool = True
    handover_on_personal_data_request: bool = True
    handover_on_uncertain_intent: bool = True

    audit_log_enabled: bool = True
    pii_retention_days: int = 365
    max_attachment_mb: int = 10
    allowed_attachment_extensions: str = "pdf,docx"

    @property
    def telegram_user_ids(self) -> set[int]:
        return {int(x.strip()) for x in self.telegram_allowed_user_ids.split(",") if x.strip()}

    @property
    def source_names(self) -> list[str]:
        return [x.strip().lower() for x in self.job_sources.split(",") if x.strip()]

    @property
    def greenhouse_boards(self) -> list[str]:
        return [x.strip() for x in self.greenhouse_board_tokens.split(",") if x.strip()]

    @property
    def lever_sites(self) -> list[str]:
        return [x.strip() for x in self.lever_site_names.split(",") if x.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
