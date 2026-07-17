from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth import get_current_user
from app import models, schemas, ai_service

router = APIRouter(prefix="/api/emails", tags=["emails"])

@router.get("", response_model=list[schemas.EmailResponse])
def get_emails(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.Email).filter(models.Email.user_id == current_user.id).order_by(models.Email.received_at.desc()).all()

@router.get("/{email_id}", response_model=schemas.EmailResponse)
def get_email(
    email_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    email = db.query(models.Email).filter(models.Email.id == email_id, models.Email.user_id == current_user.id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")
    return email

@router.put("/{email_id}/read", response_model=schemas.EmailResponse)
def mark_email_read(
    email_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    email = db.query(models.Email).filter(models.Email.id == email_id, models.Email.user_id == current_user.id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")
        
    email.is_read = True
    db.commit()
    db.refresh(email)
    return email

@router.post("/{email_id}/reply", response_model=schemas.EmailDraftReplyResponse)
def draft_email_reply(
    email_id: int,
    request: schemas.EmailDraftReplyRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    email = db.query(models.Email).filter(models.Email.id == email_id, models.Email.user_id == current_user.id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")
        
    reply_content = ai_service.draft_reply(
        original_subject=email.subject,
        original_body=email.body,
        additional_context=request.additional_context or "Please reply politely."
    )
    
    # Store draft back in database
    email.draft_reply = reply_content
    db.commit()
    
    return {"draft_reply": reply_content}

@router.post("/fetch")
def trigger_fetch_simulation(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Triggers the background simulation to pull new emails and run AI classifications immediately."""
    from app.scheduler import simulate_email_ingestion
    simulate_email_ingestion()
    return {"status": "success", "message": "Email ingestion simulated. Inbox refreshed."}
