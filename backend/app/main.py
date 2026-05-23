from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers.auth import router as auth_router
from app.routers.tasks import router as tasks_router
from app.routers.dashboard import router as dashboard_router

# Create database tables on startup
try:
    print("Creating database tables if they do not exist...")
    # This will create all tables defined by models imported before this block
    # Importing models packages ensures they are registered with Base.metadata
    from app.models.user import User
    from app.models.task import Task
    Base.metadata.create_all(bind=engine)
    print("Database tables synchronized!")
except Exception as e:
    print(f"Warning: Could not create tables automatically: {e}")

app = FastAPI(
    title="Smart Task Management API",
    description="Backend API for Smart Task Management application",
    version="1.0.0"
)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local testing, allow any origin. In production, restrict this.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth_router)
app.include_router(tasks_router)
app.include_router(dashboard_router)

@app.get("/api")
def read_root():
    return {
        "status": "healthy",
        "app": "Smart Task Management API",
        "version": "1.0.0"
    }
