from typing import TypedDict, Any
from langgraph.graph import StateGraph, END

class CareerState(TypedDict, total=False):
    application_id: str
    job: dict
    candidate: dict
    match_report: dict
    draft: dict
    status: str
    error: str

async def match_node(state: CareerState) -> dict:
    from app.services.matching import score_job
    report = score_job(state.get("job", {}), state.get("candidate", {}))
    return {"match_report": report, "status": "QUALIFIED" if report["meets_configured_threshold"] else "ARCHIVED"}

async def draft_node(state: CareerState) -> dict:
    from app.services.application import create_application_draft
    draft = await create_application_draft(state.get("job", {}), state.get("candidate", {}))
    return {"draft": draft, "status": "PREPARED"}

def route_after_match(state: CareerState) -> str:
    return "draft" if state.get("status") == "QUALIFIED" else END

def build_career_graph():
    graph = StateGraph(CareerState)
    graph.add_node("match", match_node)
    graph.add_node("draft", draft_node)
    graph.set_entry_point("match")
    graph.add_conditional_edges("match", route_after_match, {"draft": "draft", END: END})
    graph.add_edge("draft", END)
    return graph.compile()
