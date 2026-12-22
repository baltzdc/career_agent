from app.services.job_sources.greenhouse import GreenhouseSource
from app.services.job_sources.lever import LeverSource
from app.services.job_sources.remoteok import RemoteOKSource

def build_sources(names: list[str]):
    registry = {
        "greenhouse": GreenhouseSource,
        "lever": LeverSource,
        "remoteok": RemoteOKSource,
    }
    return [registry[n]() for n in names if n in registry]
