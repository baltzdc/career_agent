from fastapi import FastAPI
from app.config import settings
from app.api.routes import router

app = FastAPI(title=settings.app_name, version="0.1.0")
app.include_router(router, prefix="/api")


@app.get("/health")
async def health():
    return {"status": "ok", "app": settings.app_name, "environment": settings.app_env}
