import httpx
from app.services.job_sources.base import JobSource

class GreenhouseSource(JobSource):
    name = "greenhouse"

    def __init__(self, board_tokens: list[str] | None = None):
        self.board_tokens = board_tokens or []

    async def fetch_jobs(self) -> list[dict]:
        results = []
        async with httpx.AsyncClient(timeout=20) as client:
            for token in self.board_tokens:
                url = f"https://boards-api.greenhouse.io/v1/boards/{token}/jobs?content=true"
                response = await client.get(url)
                if response.status_code == 404:
                    continue
                response.raise_for_status()
                for item in response.json().get("jobs", []):
                    results.append({
                        "source": self.name,
                        "source_id": str(item.get("id")),
                        "title": item.get("title"),
                        "company": token,
                        "location": (item.get("location") or {}).get("name"),
                        "url": item.get("absolute_url"),
                        "description": item.get("content", ""),
                    })
        return results
