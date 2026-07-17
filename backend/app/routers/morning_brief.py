import io
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from datetime import date
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from app.database import get_db
from app.auth import get_current_user
from app import models, schemas

router = APIRouter(prefix="/api/morning-brief", tags=["morning-brief"])

@router.get("", response_model=schemas.MorningBriefResponse)
def get_latest_brief(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Fetches the latest brief or triggers generation if none exists."""
    brief = db.query(models.MorningBrief).filter_by(user_id=current_user.id).order_by(models.MorningBrief.date.desc()).first()
    if not brief:
        # Trigger generation immediately
        from app.scheduler import run_morning_brief_generation
        run_morning_brief_generation()
        brief = db.query(models.MorningBrief).filter_by(user_id=current_user.id).order_by(models.MorningBrief.date.desc()).first()
        
    if not brief:
        raise HTTPException(status_code=404, detail="Briefing could not be generated. Please try again.")
        
    return brief

@router.post("/generate", response_model=schemas.MorningBriefResponse)
def force_generate_brief(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Force creates a new brief for today, replacing old one if exists."""
    today = date.today()
    # Delete today's existing brief to recreate
    db.query(models.MorningBrief).filter_by(user_id=current_user.id, date=today).delete()
    db.commit()
    
    from app.scheduler import run_morning_brief_generation
    run_morning_brief_generation()
    
    brief = db.query(models.MorningBrief).filter_by(user_id=current_user.id, date=today).first()
    if not brief:
        raise HTTPException(status_code=404, detail="Failed to force generate today's brief.")
        
    return brief

@router.get("/export-pdf")
def export_brief_to_pdf(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Generates and downloads the morning brief as a PDF."""
    brief = db.query(models.MorningBrief).filter_by(user_id=current_user.id).order_by(models.MorningBrief.date.desc()).first()
    if not brief:
        raise HTTPException(status_code=404, detail="No briefing found to export.")
        
    # PDF generation buffer
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=50, leftMargin=50, topMargin=50, bottomMargin=50)
    story = []
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor='#8b5cf6', # violet
        alignment=TA_CENTER,
        spaceAfter=20
    )
    section_title = ParagraphStyle(
        'SecTitle',
        parent=styles['Heading2'],
        fontSize=14,
        textColor='#14b8a6', # teal
        spaceBefore=12,
        spaceAfter=6
    )
    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['BodyText'],
        fontSize=10,
        spaceAfter=8,
        leading=14
    )
    quote_style = ParagraphStyle(
        'QuoteStyle',
        parent=styles['BodyText'],
        fontSize=11,
        textColor='#6b7280', # gray
        alignment=TA_CENTER,
        spaceBefore=15,
        spaceAfter=15,
        leading=16
    )
    
    story.append(Paragraph(f"AI Morning Executive Briefing", title_style))
    story.append(Paragraph(f"Date: {brief.date.strftime('%B %d, %Y')}", ParagraphStyle('Sub', alignment=TA_CENTER, fontSize=11, spaceAfter=20)))
    
    story.append(Paragraph("Weather Forecast", section_title))
    temp = brief.weather.get("temp", "72°F")
    cond = brief.weather.get("condition", "Partly Cloudy")
    story.append(Paragraph(f"Current Condition: {temp}, {cond}. {brief.weather_summary or ''}", body_style))
    story.append(Spacer(1, 10))
    
    story.append(Paragraph("Calendar Schedule Summary", section_title))
    story.append(Paragraph(brief.events_summary or "No scheduled events.", body_style))
    story.append(Spacer(1, 10))
    
    story.append(Paragraph("Actionable Task Items", section_title))
    story.append(Paragraph(brief.tasks_summary or "No pending tasks.", body_style))
    story.append(Spacer(1, 10))
    
    story.append(Paragraph("Email Summaries", section_title))
    story.append(Paragraph(brief.emails_summary or "No unread emails.", body_style))
    story.append(Spacer(1, 10))
    
    story.append(Paragraph("News Headlines", section_title))
    story.append(Paragraph(brief.news_summary or "No news headlines ingested.", body_style))
    story.append(Spacer(1, 10))
    
    story.append(Spacer(1, 15))
    story.append(Paragraph(f"<i>\"{brief.motivational_message or 'Make today great!'}\"</i>", quote_style))
    
    doc.build(story)
    
    pdf_bytes = buffer.getvalue()
    buffer.close()
    
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=Morning_Brief_{brief.date}.pdf"
        }
    )
