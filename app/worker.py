import asyncio
from app.config import settings
from app.services.job_sources import build_sources

async def run_discovery_once():
    if not settings.discovery_enabled:
        return []
    sources = build_sources(
        settings.source_names,
        greenhouse_boards=settings.greenhouse_boards,
        lever_sites=settings.lever_sites,
    )
    collected = []
    for source in sources:
        try:
            collected.extend(await source.fetch_jobs())
        except Exception as exc:
            # Replace with structured logging and persisted source health records.
            print(f"Source {source.name} failed: {exc}")
    return collected

async def main():
    jobs = await run_discovery_once()
    print(f"Collected {len(jobs)} raw listings. Persist/normalize using repository implementation.")

if __name__ == "__main__":
    asyncio.run(main())
