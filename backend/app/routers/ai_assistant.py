from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth import get_current_user
from app import models, schemas, ai_service

router = APIRouter(prefix="/api/ai-assistant", tags=["ai-assistant"])

@router.post("/chat", response_model=schemas.ChatResponse)
def assistant_chat(
    request: schemas.ChatRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    history_dicts = [{"role": h.get("role", "user"), "content": h.get("content", "")} for h in request.history]
    
    reply, rec_triggered = ai_service.chat_assistant(request.message, history_dicts)
    
    # If a recommendation was triggered, we can create one dynamically
    if rec_triggered:
        new_rec = models.Recommendation(
            user_id=current_user.id,
            content=f"AI Suggestion: {reply[:100]}...",
            type="task",
            status="pending"
        )
        db.add(new_rec)
        db.commit()
        
    return {"reply": reply, "recommendation_triggered": rec_triggered}

@router.post("/summarize-doc")
async def summarize_document_upload(
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        content = await file.read()
        text_content = content.decode("utf-8", errors="ignore")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read file: {e}")
        
    summary = ai_service.summarize_document(file.filename, text_content)
    
    # Log notification that document was summarized
    notif = models.Notification(
        user_id=current_user.id,
        title="Document Analysis Completed",
        message=f"Successfully analyzed '{file.filename}'. Summary generated.",
        type="custom"
    )
    db.add(notif)
    db.commit()
    
    return {"filename": file.filename, "summary": summary}

@router.get("/recommendations", response_model=list[schemas.RecommendationResponse])
def get_recommendations(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.Recommendation).filter_by(
        user_id=current_user.id, status="pending"
    ).order_by(models.Recommendation.created_at.desc()).all()

@router.post("/recommendations/{rec_id}/dismiss")
def dismiss_recommendation(
    rec_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rec = db.query(models.Recommendation).filter_by(id=rec_id, user_id=current_user.id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recommendation not found")
        
    rec.status = "dismissed"
    db.commit()
    return {"status": "success", "message": "Recommendation dismissed"}

@router.post("/recommendations/{rec_id}/apply")
def apply_recommendation(
    rec_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rec = db.query(models.Recommendation).filter_by(id=rec_id, user_id=current_user.id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recommendation not found")
        
    rec.status = "applied"
    
    # Create a task representing the applied action
    task = models.Task(
        user_id=current_user.id,
        title=f"Applied suggestion: {rec.content}",
        description="Task created automatically from assistant recommendation.",
        status="todo",
        priority="high"
    )
    db.add(task)
    db.commit()
    
    return {"status": "success", "message": "Recommendation applied as task."}
