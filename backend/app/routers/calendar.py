from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from app.database import get_db
from app.auth import get_current_user
from app import models, schemas, ai_service

router = APIRouter(prefix="/api/calendar", tags=["calendar"])

@router.get("", response_model=list[schemas.CalendarEventResponse])
def get_events(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.CalendarEvent).filter(models.CalendarEvent.user_id == current_user.id).order_by(models.CalendarEvent.start_time.asc()).all()

@router.post("", response_model=schemas.CalendarEventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    event_in: schemas.CalendarEventCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    event = models.CalendarEvent(
        user_id=current_user.id,
        title=event_in.title,
        description=event_in.description,
        start_time=event_in.start_time,
        end_time=event_in.end_time,
        location=event_in.location,
        is_all_day=event_in.is_all_day,
        category=event_in.category
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    
    # Check for conflicts immediately
    from app.scheduler import check_calendar_conflicts
    check_calendar_conflicts()
    
    return event

@router.put("/{event_id}", response_model=schemas.CalendarEventResponse)
def update_event(
    event_id: int,
    event_update: schemas.CalendarEventUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    event = db.query(models.CalendarEvent).filter(models.CalendarEvent.id == event_id, models.CalendarEvent.user_id == current_user.id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
        
    update_data = event_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(event, field, value)
        
    db.commit()
    db.refresh(event)
    
    # Check for conflicts
    from app.scheduler import check_calendar_conflicts
    check_calendar_conflicts()
    
    return event

@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    event = db.query(models.CalendarEvent).filter(models.CalendarEvent.id == event_id, models.CalendarEvent.user_id == current_user.id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
        
    db.delete(event)
    db.commit()
    return None

@router.post("/suggest-schedule")
def suggest_schedule(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Triggers AI to construct an optimized daily schedule from existing tasks and events."""
    events = db.query(models.CalendarEvent).filter(
        models.CalendarEvent.user_id == current_user.id,
        models.CalendarEvent.start_time >= datetime.now() - timedelta(hours=4)
    ).all()
    
    tasks = db.query(models.Task).filter(
        models.Task.user_id == current_user.id,
        models.Task.status != "done"
    ).all()
    
    events_payload = [{"title": e.title, "start_time": e.start_time.isoformat()} for e in events]
    tasks_payload = [{"title": t.title, "priority": t.priority} for t in tasks]
    
    schedule = ai_service.optimize_schedule(events_payload, tasks_payload)
    return {"schedule": schedule}

@router.post("/sync")
def sync_google_calendar(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Simulates syncing calendar with external source (Google Calendar API wrapper simulation)."""
    # Insert a simulated external meeting that creates a conflict
    conflict_time = datetime.now().replace(hour=14, minute=0, second=0, microsecond=0) + timedelta(days=1)
    
    # Check if event already exists
    existing = db.query(models.CalendarEvent).filter_by(
        user_id=current_user.id, title="Google Partner Strategy Sync"
    ).first()
    
    if not existing:
        event = models.CalendarEvent(
            user_id=current_user.id,
            title="Google Partner Strategy Sync",
            description="Discuss cloud infrastructure expansion and Google Gemini credit allocation.",
            start_time=conflict_time,
            end_time=conflict_time + timedelta(hours=1, minutes=30),
            location="Google Meet",
            external_event_id="gcal_mock_992123",
            category="meeting"
        )
        db.add(event)
        
        # Add another casual event
        another_time = datetime.now().replace(hour=16, minute=30, second=0, microsecond=0)
        event2 = models.CalendarEvent(
            user_id=current_user.id,
            title="Dentist Checkup",
            description="Regular cleaning.",
            start_time=another_time,
            end_time=another_time + timedelta(hours=1),
            location="Dr. Smith's Dental Clinic",
            external_event_id="gcal_mock_992124",
            category="personal"
        )
        db.add(event2)
        db.commit()
        
        # Check conflicts
        from app.scheduler import check_calendar_conflicts
        check_calendar_conflicts()
        
        return {"status": "success", "message": "Synced 2 events from Google Calendar. Conflicts verified."}
        
    return {"status": "success", "message": "Calendar is already in sync with Google Calendar."}
