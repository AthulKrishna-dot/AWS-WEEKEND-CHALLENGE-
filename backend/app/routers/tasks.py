from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app.auth import get_current_user
from app import models, schemas, ai_service

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

@router.get("", response_model=list[schemas.TaskResponse])
def get_tasks(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.Task).filter(models.Task.user_id == current_user.id).order_by(models.Task.due_date.asc().nullslast()).all()

@router.post("", response_model=schemas.TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    task_in: schemas.TaskCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Run simple priority scoring heuristics on new task
    mock_tasks = [{"title": task_in.title, "description": task_in.description or ""}]
    ai_p = ai_service.prioritize_tasks(mock_tasks)[0]

    task = models.Task(
        user_id=current_user.id,
        title=task_in.title,
        description=task_in.description,
        status=task_in.status,
        priority=ai_p["priority"],
        urgency=ai_p["urgency"],
        importance=ai_p["importance"],
        due_date=task_in.due_date
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task

@router.put("/{task_id}", response_model=schemas.TaskResponse)
def update_task(
    task_id: int,
    task_update: schemas.TaskUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    task = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
        
    update_data = task_update.model_dump(exclude_unset=True)
    
    # Handle completion logic
    if "status" in update_data:
        if update_data["status"] == "done":
            task.completed_at = datetime.now()
        else:
            task.completed_at = None

    for field, value in update_data.items():
        setattr(task, field, value)
        
    db.commit()
    db.refresh(task)
    return task

@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    task = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
        
    db.delete(task)
    db.commit()
    return None

@router.post("/prioritize", response_model=list[schemas.TaskResponse])
def trigger_ai_prioritization(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Triggers AI analysis to update priority, urgency, and importance scores for all incomplete tasks."""
    tasks = db.query(models.Task).filter(
        models.Task.user_id == current_user.id,
        models.Task.status != "done"
    ).all()
    
    if not tasks:
        return []
        
    tasks_payload = [{"id": t.id, "title": t.title, "description": t.description or ""} for t in tasks]
    ai_results = ai_service.prioritize_tasks(tasks_payload)
    
    # Map results and update database
    results_map = {item["id"]: item for item in ai_results}
    for t in tasks:
        if t.id in results_map:
            t.priority = results_map[t.id]["priority"]
            t.urgency = results_map[t.id]["urgency"]
            t.importance = results_map[t.id]["importance"]
            db.add(t)
            
    db.commit()
    
    # Return all tasks
    return db.query(models.Task).filter(models.Task.user_id == current_user.id).order_by(models.Task.due_date.asc().nullslast()).all()
