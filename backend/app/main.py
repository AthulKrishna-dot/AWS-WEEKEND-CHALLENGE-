import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import datetime, date, timedelta
from app.config import settings
from app.database import Base, engine, SessionLocal
from app import models, auth
from app.scheduler import start_scheduler, stop_scheduler
from app.routers import (
    auth as auth_router,
    tasks as tasks_router,
    calendar as calendar_router,
    emails as emails_router,
    notifications as notifications_router,
    analytics as analytics_router,
    automation as automation_router,
    ai_assistant as ai_router,
    morning_brief as brief_router
)

# Logging configuration
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def seed_data(db: Session):
    """Seed sample data for instant premium experience on first launch."""
    # Check if we already have users
    user_count = db.query(models.User).count()
    if user_count > 0:
        return
        
    logger.info("Database empty. Seeding mock user and records...")
    
    # 1. Create Default User
    hashed_pw = auth.get_password_hash("assistantpass")
    user = models.User(
        email="executive@assistant.ai",
        hashed_password=hashed_pw,
        full_name="Sarah Jenkins",
        settings={
            "theme": "dark",
            "notifications": {
                "email_alerts": True,
                "weather_warnings": True,
                "deadline_reminders": True,
                "sound_enabled": True
            },
            "ai_provider": "gemini",
            "daily_brief_time": "06:00"
        }
    )
    db.add(user)
    db.flush() # Populate user.id
    
    # 2. Create Tasks
    today_afternoon = datetime.now().replace(hour=14, minute=0, second=0, microsecond=0)
    tomorrow_morning = (datetime.now() + timedelta(days=1)).replace(hour=10, minute=0, second=0, microsecond=0)
    next_week = (datetime.now() + timedelta(days=5)).replace(hour=17, minute=0, second=0, microsecond=0)
    
    tasks = [
        models.Task(
            user_id=user.id,
            title="Finalize Quarterly Board Presentation",
            description="Complete the slide layouts, insert the finance charts, and review speaking notes.",
            status="in_progress",
            priority="critical",
            urgency=8.5,
            importance=9.0,
            due_date=today_afternoon + timedelta(hours=4)
        ),
        models.Task(
            user_id=user.id,
            title="Review Vendor Partnership Proposal",
            description="Evaluate the SLAs and financial quotes provided by CloudScale Ventures.",
            status="todo",
            priority="high",
            urgency=6.5,
            importance=8.0,
            due_date=tomorrow_morning
        ),
        models.Task(
            user_id=user.id,
            title="Update team onboarding guide",
            description="Add recent repository URLs and Slack instructions for engineering hires.",
            status="todo",
            priority="medium",
            urgency=4.0,
            importance=5.0,
            due_date=next_week
        ),
        models.Task(
            user_id=user.id,
            title="Schedule quarterly dentist appointment",
            description="Book routine clean up with Apex Dental Clinic.",
            status="todo",
            priority="low",
            urgency=3.0,
            importance=2.0,
            due_date=None
        ),
        models.Task(
            user_id=user.id,
            title="Draft email update to investors",
            description="Summarize monthly active user trends and runway status.",
            status="done",
            priority="high",
            urgency=9.0,
            importance=8.5,
            due_date=datetime.now() - timedelta(days=1),
            completed_at=datetime.now() - timedelta(hours=5)
        )
    ]
    db.add_all(tasks)
    
    # 3. Create Calendar Events
    events = [
        models.CalendarEvent(
            user_id=user.id,
            title="Strategic Alignment Sync",
            description="Internal team alignment to discuss Q3 strategy roadmap.",
            start_time=tomorrow_morning,
            end_time=tomorrow_morning + timedelta(hours=1),
            location="Vantage Zoom Room 1",
            category="work"
        ),
        models.CalendarEvent(
            user_id=user.id,
            title="Cloud Infrastructure Vendor Discussion",
            description="Review AWS credit renewals and migration plan details.",
            start_time=tomorrow_morning + timedelta(hours=1), # Conflict with above overlap for testing scheduler
            end_time=tomorrow_morning + timedelta(hours=2),
            location="Vantage Zoom Room 1",
            category="meeting"
        ),
        models.CalendarEvent(
            user_id=user.id,
            title="Daily Standing Scrum",
            description="Team standup for project status updates.",
            start_time=datetime.now().replace(hour=9, minute=30) + timedelta(days=1),
            end_time=datetime.now().replace(hour=10, minute=0) + timedelta(days=1),
            location="Discord Core Channel",
            category="work"
        ),
        models.CalendarEvent(
            user_id=user.id,
            title="Breathing and Stretch Break",
            description="Mandatory system pause to stretch and hydrate.",
            start_time=datetime.now().replace(hour=15, minute=0),
            end_time=datetime.now().replace(hour=15, minute=15),
            location="Home Office",
            category="break"
        )
    ]
    db.add_all(events)
    
    # 4. Create Emails
    emails = [
        models.Email(
            user_id=user.id,
            sender="david.client@ventures.com",
            recipient=user.email,
            subject="Urgent: Project Contract Review",
            body="Hi, I have attached the updated terms for the partnership. We need to sign this ASAP before our board meeting tomorrow morning at 9:00 AM.",
            received_at=datetime.now() - timedelta(hours=2),
            is_read=False,
            is_urgent=True,
            category="work",
            summary="Client David requests urgent review and signature of partnership terms before 9:00 AM board meeting.",
            draft_reply="Dear David,\n\nI have received the contract details and am reviewing them. I'll make sure our signed agreement is sent back prior to your board meeting tomorrow.\n\nBest,\nSarah"
        ),
        models.Email(
            user_id=user.id,
            sender="noreply@github.com",
            recipient=user.email,
            subject="[GitHub] Security Alert: vulnerability in dependency",
            body="We found a known vulnerability in one of your project dependencies. Please update package-lock.json to avoid security exploits.",
            received_at=datetime.now() - timedelta(hours=5),
            is_read=False,
            is_urgent=True,
            category="work",
            summary="GitHub reports security vulnerability in dependency. Recommends package updates.",
            draft_reply="Hi team,\n\nGitHub flagged a package dependency vulnerability. Let's schedule time to update package-lock.json ASAP.\n\nBest,\nSarah"
        ),
        models.Email(
            user_id=user.id,
            sender="billing@cloudservices.com",
            recipient=user.email,
            subject="Monthly Invoice Cloud-Usage - Paid",
            body="Thank you for your payment. Your credit card ending in 4321 was charged $154.20 for monthly subscription usage.",
            received_at=datetime.now() - timedelta(days=1),
            is_read=True,
            is_urgent=False,
            category="finance",
            summary="Cloud subscription charge of $154.20 processed successfully.",
            draft_reply=""
        )
    ]
    db.add_all(emails)
    
    # 5. Create Automation Rules
    rules = [
        models.AutomationRule(
            user_id=user.id,
            name="Daily Morning Briefing Compilation",
            trigger_type="time",
            trigger_config={"time": "06:00 AM", "recurrence": "daily"},
            action_type="send_digest",
            action_config={"channel": "in_app_notification", "email_copy": True},
            is_active=True
        ),
        models.AutomationRule(
            user_id=user.id,
            name="Auto-Categorize Inbox Mail",
            trigger_type="new_email",
            trigger_config={"source": "any_sender"},
            action_type="auto_reply_email",
            action_config={"priority_tagging": True, "generate_draft": True},
            is_active=True
        ),
        models.AutomationRule(
            user_id=user.id,
            name="Upcoming Deadline Guardian",
            trigger_type="upcoming_deadline",
            trigger_config={"hours_before": 12},
            action_type="send_alert",
            action_config={"alert_sound": True, "urgent_flag": True},
            is_active=True
        )
    ]
    db.add_all(rules)
    
    # 6. Create initial Notifications
    notifications = [
        models.Notification(
            user_id=user.id,
            title="Welcome to Assistant AI",
            message="Your autonomous companion is active. Weather sync, schedule checkers, and email summaries are running.",
            type="custom",
            is_read=False
        ),
        models.Notification(
            user_id=user.id,
            title="Urgent Task Reminder",
            message="Task 'Finalize Quarterly Board Presentation' is due in 4 hours.",
            type="deadline",
            is_read=False
        )
    ]
    db.add_all(notifications)
    
    # 7. Create recommendations
    recommendations = [
        models.Recommendation(
            user_id=user.id,
            content="Urgent email from David Client received regarding Project Contract Review. Please check the draft reply.",
            type="email",
            status="pending"
        ),
        models.Recommendation(
            user_id=user.id,
            content="Task 'Finalize Quarterly Board Presentation' is due at 6:00 PM today. Complete soon.",
            type="task",
            status="pending"
        )
    ]
    db.add_all(recommendations)
    
    db.commit()
    logger.info("Mock seeding finished successfully.")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create tables, seed, start scheduler
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        seed_data(db)
    finally:
        db.close()
        
    start_scheduler()
    logger.info("Lifespan Startup: SQLite synced and Scheduler running.")
    yield
    # Shutdown: Stop scheduler
    stop_scheduler()
    logger.info("Lifespan Shutdown: Background scheduler stopped.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    lifespan=lifespan
)

# CORS Middleware config
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In development, allow Vite development server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(auth_router.router)
app.include_router(tasks_router.router)
app.include_router(calendar_router.router)
app.include_router(emails_router.router)
app.include_router(notifications_router.router)
app.include_router(analytics_router.router)
app.include_router(automation_router.router)
app.include_router(ai_router.router)
app.include_router(brief_router.router)

@app.get("/")
def read_root():
    return {"status": "online", "application": settings.PROJECT_NAME}
