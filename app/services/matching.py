from app.config import settings

WEIGHTS = {
    "technical_skills": 0.30,
    "experience": 0.25,
    "ai_specialization": 0.20,
    "responsibilities": 0.15,
    "preferences": 0.10,
}


def _overlap_score(required: list[str], available: list[str]) -> float:
    if not required:
        return 70.0
    req = {x.lower().strip() for x in required if x.strip()}
    have = {x.lower().strip() for x in available if x.strip()}
    return 100.0 * len(req & have) / max(1, len(req))


def score_job(job: dict, candidate: dict) -> dict:
    skills = candidate.get("skills", [])
    requirements = job.get("requirements", [])
    technical = _overlap_score(requirements, skills)

    description = (job.get("description") or "").lower()
    ai_terms = {"llm", "rag", "agent", "machine learning", "generative ai", "python"}
    candidate_terms = {s.lower() for s in skills}
    ai_score = 100.0 * len(ai_terms & candidate_terms) / max(1, len(ai_terms))

    experience_text = candidate.get("experience_summary", "").lower()
    exp_score = 75.0 if experience_text else 35.0
    if any(term in experience_text for term in ("llm", "ai", "machine learning", "agent")):
        exp_score = 90.0

    responsibility_score = 70.0 if description else 40.0
    preferences_score = 70.0

    components = {
        "technical_skills": round(technical, 2),
        "experience": exp_score,
        "ai_specialization": round(ai_score, 2),
        "responsibilities": responsibility_score,
        "preferences": preferences_score,
    }
    total = round(sum(components[k] * WEIGHTS[k] for k in WEIGHTS), 2)
    gaps = [r for r in requirements if r.lower() not in {s.lower() for s in skills}]
    return {
        "score": total,
        "classification": (
            "EXCELLENT" if total >= 85 else
            "GOOD" if total >= 70 else
            "MODERATE" if total >= 55 else "POOR"
        ),
        "components": components,
        "gaps": gaps,
        "meets_configured_threshold": total >= settings.job_match_threshold,
        "note": "Starter heuristic only. Calibrate against reviewed examples before relying on rankings.",
    }
