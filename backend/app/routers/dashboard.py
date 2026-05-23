from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date
from app.database import get_db
from app.models.task import Task
from app.routers.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

@router.get("/stats")
def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    total_tasks = db.query(Task).filter(Task.user_id == current_user.id).count()
    completed_tasks = db.query(Task).filter(Task.user_id == current_user.id, Task.status == "completed").count()
    pending_tasks = db.query(Task).filter(Task.user_id == current_user.id, Task.status == "pending").count()
    
    today = date.today()
    overdue_tasks = db.query(Task).filter(
        Task.user_id == current_user.id, 
        Task.status == "pending", 
        Task.due_date < today
    ).count()
    
    high_priority_tasks = db.query(Task).filter(
        Task.user_id == current_user.id,
        Task.priority == "high"
    ).count()
    
    completion_rate = 0.0
    if total_tasks > 0:
        completion_rate = round((completed_tasks / total_tasks) * 100, 1)
        
    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
        "high_priority_tasks": high_priority_tasks,
        "completion_rate": completion_rate
    }
