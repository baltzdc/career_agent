from app.services.job_sources.greenhouse import GreenhouseSource
from app.services.job_sources.lever import LeverSource
from app.services.job_sources.remoteok import RemoteOKSource

def build_sources(
    names: list[str],
    greenhouse_boards: list[str] | None = None,
    lever_sites: list[str] | None = None,
):
    sources = []
    for name in names:
        if name == "greenhouse":
            sources.append(GreenhouseSource(greenhouse_boards))
        elif name == "lever":
            sources.append(LeverSource(lever_sites))
        elif name == "remoteok":
            sources.append(RemoteOKSource())
    return sources
