from abc import ABC, abstractmethod

class JobSource(ABC):
    name: str

    @abstractmethod
    async def fetch_jobs(self) -> list[dict]:
        raise NotImplementedError
