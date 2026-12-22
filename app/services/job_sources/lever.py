import httpx
from app.services.job_sources.base import JobSource

class LeverSource(JobSource):
    name = "lever"

    def __init__(self, site_names: list[str] | None = None):
        self.site_names = site_names or []

    async def fetch_jobs(self) -> list[dict]:
        results = []
        async with httpx.AsyncClient(timeout=20) as client:
            for site in self.site_names:
                url = f"https://api.lever.co/v0/postings/{site}?mode=json"
                response = await client.get(url)
                if response.status_code == 404:
                    continue
                response.raise_for_status()
                for item in response.json():
                    results.append({
                        "source": self.name,
                        "source_id": item.get("id"),
                        "title": item.get("text"),
                        "company": site,
                        "location": (item.get("categories") or {}).get("location"),
                        "url": item.get("hostedUrl"),
                        "description": item.get("descriptionPlain", ""),
                    })
        return results
