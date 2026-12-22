from app.services.matching import score_job

def test_matching_returns_bounded_score():
    result = score_job(
        {"title": "AI Engineer", "description": "LLM RAG agent", "requirements": ["Python", "RAG"]},
        {"skills": ["Python", "RAG"], "experience_summary": "Built LLM applications"}
    )
    assert 0 <= result["score"] <= 100
    assert result["classification"] in {"EXCELLENT", "GOOD", "MODERATE", "POOR"}
