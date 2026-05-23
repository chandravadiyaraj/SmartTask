from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Literal
from app.database import get_db
from app.models.task import Task
from app.schemas.task import TaskCreate, TaskUpdate, TaskResponse
from app.routers.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

@router.get("", response_model=List[TaskResponse])
def get_tasks(
    search: Optional[str] = Query(None, description="Search by task title or description"),
    status: Optional[Literal["pending", "completed"]] = Query(None, description="Filter by status"),
    priority: Optional[Literal["low", "medium", "high"]] = Query(None, description="Filter by priority"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Task).filter(Task.user_id == current_user.id)
    
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            (Task.title.ilike(search_filter)) | 
            (Task.description.ilike(search_filter))
        )
        
    if status:
        query = query.filter(Task.status == status)
        
    if priority:
        query = query.filter(Task.priority == priority)
        
    # Sort tasks: pending first, then sort by due date (earlier first), then creation date
    return query.order_by(
        Task.status.desc(), # 'pending' starts with p, 'completed' with c. Descending puts pending (p) after completed (c)? Wait, 'pending' > 'completed' in alphabet. Let's see: 'pending' (p) comes after 'completed' (c) alphabetically. So pending first would be order_by(Task.status.desc()).
        # Or, we can just sort by status (completed tasks at the bottom):
        # We can sort by status. Wait, status is a string. If we sort status ascending: completed comes before pending.
        # So status descending puts pending before completed.
        # Let's sort: completed tasks at the bottom, pending at the top. Let's order by status descending, then by due date ascending (nulls last), then by id descending.
        Task.status.desc(),
        Task.due_date.asc().nullslast(),
        Task.created_at.desc()
    ).all()

@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    task_in: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_task = Task(
        title=task_in.title,
        description=task_in.description,
        priority=task_in.priority,
        due_date=task_in.due_date,
        user_id=current_user.id
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    task_update: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id).first()
    if not db_task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found or unauthorized"
        )
    
    update_data = task_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_task, key, value)
        
    db.commit()
    db.refresh(db_task)
    return db_task

@router.delete("/{task_id}")
def delete_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id).first()
    if not db_task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found or unauthorized"
        )
    
    db.delete(db_task)
    db.commit()
    return {"message": "Task deleted successfully", "task_id": task_id}
