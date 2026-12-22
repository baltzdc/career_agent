import httpx
from app.services.job_sources.base import JobSource

class RemoteOKSource(JobSource):
    name = "remoteok"

    async def fetch_jobs(self) -> list[dict]:
        # Public feed endpoint; check current provider terms and rate limits before production use.
        async with httpx.AsyncClient(timeout=20, headers={"User-Agent": "GaiaCareerAgent/0.1"}) as client:
            response = await client.get("https://remoteok.com/api")
            response.raise_for_status()
            items = response.json()
        results = []
        for item in items:
            if not isinstance(item, dict) or not item.get("id"):
                continue
            results.append({
                "source": self.name,
                "source_id": str(item.get("id")),
                "title": item.get("position"),
                "company": item.get("company"),
                "location": item.get("location"),
                "url": item.get("url"),
                "description": item.get("description", ""),
                "tags": item.get("tags", []),
            })
        return results
