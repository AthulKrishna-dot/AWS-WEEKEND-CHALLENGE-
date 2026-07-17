import logging
from datetime import datetime, time, date, timedelta
from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models, ai_service

logger = logging.getLogger(__name__)
scheduler = BackgroundScheduler()

# Mock mock data sources for email ingestion simulation
MOCK_INCOMING_EMAILS = [
    {
        "sender": "david.client@ventures.com",
        "subject": "Urgent: Project Contract Review",
        "body": "Hi, I have attached the updated terms for the partnership. We need to sign this ASAP before our board meeting tomorrow morning at 9:00 AM."
    },
    {
        "sender": "noreply@github.com",
        "subject": "[GitHub] Security Alert: vulnerability in dependency",
        "body": "We found a known vulnerability in one of your project dependencies. Please update package-lock.json to avoid security exploits."
    },
    {
        "sender": "billing@cloudservices.com",
        "subject": "Monthly Invoice Cloud-Usage - Paid",
        "body": "Thank you for your payment. Your credit card ending in 4321 was charged $154.20 for monthly subscription usage."
    },
    {
        "sender": "marketing@traveldeals.com",
        "subject": "Exclusive Discount: 50% Off Flights to Tokyo!",
        "body": "Book your summer holiday now and save big! Code TOKYO50 is valid until midnight."
    },
    {
        "sender": "sarah.manager@company.com",
        "subject": "Weekly Performance Review Agenda",
        "body": "Hi team, please prepare your weekly progress reports and slide decks for our meeting on Friday at 3:00 PM."
    }
]

def check_task_deadlines():
    """Checks tasks due in the next 12 hours and fires notifications."""
    db: Session = SessionLocal()
    try:
        now = datetime.now()
        soon = now + timedelta(hours=12)
        tasks = db.query(models.Task).filter(
            models.Task.due_date.between(now, soon),
            models.Task.status != "done",
            models.Task.reminder_sent == False
        ).all()
        
        for task in tasks:
            # Create notification
            notification = models.Notification(
                user_id=task.user_id,
                title="Upcoming Task Deadline",
                message=f"Task '{task.title}' is due soon at {task.due_date.strftime('%I:%M %p')}.",
                type="deadline",
                is_read=False
            )
            # Create AI Recommendation
            rec = models.Recommendation(
                user_id=task.user_id,
                content=f"Finish '{task.title}' before its deadline at {task.due_date.strftime('%I:%M %p')}.",
                type="task",
                status="pending"
            )
            task.reminder_sent = True
            db.add(notification)
            db.add(rec)
            
        db.commit()
        logger.info(f"Scheduler checked task deadlines. Found {len(tasks)} items.")
    except Exception as e:
        logger.error(f"Error in check_task_deadlines: {e}")
        db.rollback()
    finally:
        db.close()

def simulate_email_ingestion():
    """Simulates periodic email fetching, runs AI classification, and posts notifications."""
    db: Session = SessionLocal()
    try:
        # Ingest for all users in the db
        users = db.query(models.User).all()
        if not users:
            return
            
        import random
        # Pick a random mock email template
        mock_template = random.choice(MOCK_INCOMING_EMAILS)
        
        # Check if email is already ingested for the first user (for demo purposes)
        # To avoid clutter, we don't ingest if the subject already exists
        for user in users:
            exists = db.query(models.Email).filter_by(user_id=user.id, subject=mock_template["subject"]).first()
            if exists:
                continue
                
            # Process with AI
            ai_data = ai_service.analyze_email(
                sender=mock_template["sender"],
                subject=mock_template["subject"],
                body=mock_template["body"]
            )
            
            email = models.Email(
                user_id=user.id,
                sender=mock_template["sender"],
                recipient=user.email,
                subject=mock_template["subject"],
                body=mock_template["body"],
                received_at=datetime.now(),
                is_read=False,
                is_urgent=ai_data["is_urgent"],
                category=ai_data["category"],
                summary=ai_data["summary"],
                draft_reply=ai_data["draft_reply"]
            )
            db.add(email)
            db.flush() # get email ID
            
            # If urgent, create notification and recommendation
            if email.is_urgent:
                notification = models.Notification(
                    user_id=user.id,
                    title="Urgent Email Received",
                    message=f"From {email.sender}: '{email.subject}'",
                    type="follow_up",
                    is_read=False
                )
                rec = models.Recommendation(
                    user_id=user.id,
                    content=f"Review urgent email from {email.sender} and consider sending the AI drafted reply.",
                    type="email",
                    status="pending"
                )
                db.add(notification)
                db.add(rec)
                
            # Trigger automation rules if any match new_email trigger
            automations = db.query(models.AutomationRule).filter_by(
                user_id=user.id, trigger_type="new_email", is_active=True
            ).all()
            for rule in automations:
                # E.g. Action type: auto_reply_email
                if rule.action_type == "auto_reply_email":
                    # Simulate sending auto reply draft
                    auto_notification = models.Notification(
                        user_id=user.id,
                        title="Workflow Activated",
                        message=f"Triggered '{rule.name}' auto-reply for '{email.subject}'",
                        type="custom",
                        is_read=False
                    )
                    db.add(auto_notification)
            
        db.commit()
        logger.info("Simulated email ingestion completed.")
    except Exception as e:
        logger.error(f"Error in simulate_email_ingestion: {e}")
        db.rollback()
    finally:
        db.close()

def check_calendar_conflicts():
    """Detects overlapping calendar events and warns the user."""
    db: Session = SessionLocal()
    try:
        users = db.query(models.User).all()
        for user in users:
            events = db.query(models.CalendarEvent).filter_by(user_id=user.id).all()
            # Basic O(N^2) overlap check
            overlaps = []
            for i in range(len(events)):
                for j in range(i + 1, len(events)):
                    e1, e2 = events[i], events[j]
                    # Check overlap
                    if e1.start_time < e2.end_time and e2.start_time < e1.end_time:
                        overlaps.append((e1, e2))
            
            for e1, e2 in overlaps:
                # Check if recommendation already exists for these
                rec_content = f"Schedule conflict detected: '{e1.title}' and '{e2.title}' overlap. Reschedule suggested."
                exists = db.query(models.Recommendation).filter_by(
                    user_id=user.id, content=rec_content, status="pending"
                ).first()
                if not exists:
                    notification = models.Notification(
                        user_id=user.id,
                        title="Scheduling Conflict Detected",
                        message=f"'{e1.title}' and '{e2.title}' overlap in your calendar.",
                        type="meeting",
                        is_read=False
                    )
                    rec = models.Recommendation(
                        user_id=user.id,
                        content=rec_content,
                        type="meeting",
                        status="pending"
                    )
                    db.add(notification)
                    db.add(rec)
                    
        db.commit()
    except Exception as e:
        logger.error(f"Error checking calendar conflicts: {e}")
        db.rollback()
    finally:
        db.close()

def run_morning_brief_generation():
    """Automatically runs at 6:00 AM (or triggered manually)."""
    db: Session = SessionLocal()
    try:
        users = db.query(models.User).all()
        today = date.today()
        for user in users:
            # Check if brief already exists for today
            exists = db.query(models.MorningBrief).filter_by(user_id=user.id, date=today).first()
            if exists:
                continue
                
            # Collect data
            weather = {"temp": "72°F", "condition": "Partly Cloudy"}
            
            # Events today
            today_start = datetime.combine(today, time.min)
            today_end = datetime.combine(today, time.max)
            events = db.query(models.CalendarEvent).filter(
                models.CalendarEvent.user_id == user.id,
                models.CalendarEvent.start_time.between(today_start, today_end)
            ).all()
            events_data = [{"title": e.title, "start_time": e.start_time.isoformat()} for e in events]
            
            # Tasks pending
            tasks = db.query(models.Task).filter(
                models.Task.user_id == user.id,
                models.Task.status != "done"
            ).all()
            tasks_data = [{"title": t.title, "description": t.description} for t in tasks]
            
            # Emails unread
            emails = db.query(models.Email).filter(
                models.Email.user_id == user.id,
                models.Email.is_read == False
            ).all()
            emails_data = [{"sender": em.sender, "subject": em.subject} for em in emails]
            
            brief_data = ai_service.generate_morning_brief(
                date_str=today.strftime("%A, %B %d, %Y"),
                weather=weather,
                events=events_data,
                tasks=tasks_data,
                emails=emails_data
            )
            
            brief = models.MorningBrief(
                user_id=user.id,
                date=today,
                weather=weather,
                events_summary=brief_data["events_summary"],
                tasks_summary=brief_data["tasks_summary"],
                emails_summary=brief_data["emails_summary"],
                news_summary=brief_data["news_summary"],
                suggested_schedule=brief_data["suggested_schedule"],
                motivational_message=brief_data["motivational_message"]
            )
            db.add(brief)
            
            # Create a notification that morning brief is ready
            notification = models.Notification(
                user_id=user.id,
                title="AI Morning Briefing Ready",
                message=brief_data["motivational_message"] or "Your briefing is prepared for the day.",
                type="custom",
                is_read=False
            )
            db.add(notification)
            
        db.commit()
        logger.info("Morning briefs generated for all users.")
    except Exception as e:
        logger.error(f"Error generating morning briefs: {e}")
        db.rollback()
    finally:
        db.close()

def start_scheduler():
    """Configures and runs background jobs."""
    # Check for deadlines every 60 seconds
    scheduler.add_job(check_task_deadlines, "interval", seconds=60, id="deadlines_check")
    # Simulate email fetching every 90 seconds
    scheduler.add_job(simulate_email_ingestion, "interval", seconds=90, id="email_sync")
    # Check calendar conflicts every 120 seconds
    scheduler.add_job(check_calendar_conflicts, "interval", seconds=120, id="calendar_conflicts")
    # Regular cron for morning brief at 6 AM
    scheduler.add_job(run_morning_brief_generation, "cron", hour=6, minute=0, id="daily_brief")
    
    scheduler.start()
    logger.info("APScheduler background jobs started.")

def stop_scheduler():
    scheduler.shutdown()
    logger.info("APScheduler stopped.")
