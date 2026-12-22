from app.workflows.handover_graph import handover_transition

def test_handover_pauses_ai_outbound():
    result = handover_transition({"status": "AI_MONITORING"}, "Interview request")
    assert result["status"] == "HANDED_OVER"
    assert result["ai_outbound_paused"] is True
