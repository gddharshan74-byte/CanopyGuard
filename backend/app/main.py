from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routers import analytics, auth, cases, datasets, environment, greenpulse, inspections, operations, risk_assessments, trees
from app.core.config import get_settings
from app.core.database import check_db_health

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version="0.1.0",
    description="CanopyGuard — Bengaluru Urban Tree Intelligence & Environmental Action Platform API",
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
    docs_url=f"{settings.API_V1_PREFIX}/docs",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["System"])
def health():
    return {"status": "ok", "service": settings.APP_NAME}


@app.get("/ready", tags=["System"])
def readiness():
    db_status = check_db_health()
    return {"status": "ready" if db_status["status"] == "healthy" else "degraded", "database": db_status}


app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
app.include_router(datasets.router, prefix=settings.API_V1_PREFIX)
app.include_router(trees.router, prefix=settings.API_V1_PREFIX)
app.include_router(operations.router, prefix=settings.API_V1_PREFIX)
app.include_router(greenpulse.router, prefix=settings.API_V1_PREFIX)
app.include_router(analytics.router, prefix=settings.API_V1_PREFIX)
app.include_router(cases.router, prefix=settings.API_V1_PREFIX)
app.include_router(inspections.router, prefix=settings.API_V1_PREFIX)
app.include_router(risk_assessments.router, prefix=settings.API_V1_PREFIX)
app.include_router(environment.router, prefix=settings.API_V1_PREFIX)
