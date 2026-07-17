from sqlalchemy import Column, Integer, String, Boolean, DateTime, Date, ForeignKey, Float, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    settings = Column(JSON, default=dict) # theme, notification_preferences, etc.

    tasks = relationship("Task", back_populates="user", cascade="all, delete-orphan")
    events = relationship("CalendarEvent", back_populates="user", cascade="all, delete-orphan")
    emails = relationship("Email", back_populates="user", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    automations = relationship("AutomationRule", back_populates="user", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="user", cascade="all, delete-orphan")
    briefs = relationship("MorningBrief", back_populates="user", cascade="all, delete-orphan")


class Task(Base):
    __tablename__ = "tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    status = Column(String, default="todo")  # todo, in_progress, review, done
    priority = Column(String, default="medium")  # low, medium, high, critical
    urgency = Column(Float, default=5.0)  # AI computed
    importance = Column(Float, default=5.0)  # AI computed
    due_date = Column(DateTime, nullable=True)
    reminder_sent = Column(Boolean, default=False)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="tasks")


class CalendarEvent(Base):
    __tablename__ = "calendar_events"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    location = Column(String, nullable=True)
    is_all_day = Column(Boolean, default=False)
    external_event_id = Column(String, nullable=True)  # Mock external sync ID
    category = Column(String, default="work")  # work, personal, meeting, break
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="events")


class Email(Base):
    __tablename__ = "emails"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    sender = Column(String, nullable=False)
    recipient = Column(String, nullable=False)
    subject = Column(String, nullable=False)
    body = Column(String, nullable=False)
    received_at = Column(DateTime, nullable=False)
    is_read = Column(Boolean, default=False)
    is_urgent = Column(Boolean, default=False)  # AI computed
    category = Column(String, default="personal")  # work, personal, finance, promotions
    summary = Column(String, nullable=True)  # AI computed
    draft_reply = Column(String, nullable=True)  # AI computed

    user = relationship("User", back_populates="emails")


class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    type = Column(String, default="custom")  # deadline, meeting, weather, follow_up, custom
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="notifications")


class AutomationRule(Base):
    __tablename__ = "automation_rules"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    trigger_type = Column(String, nullable=False)  # time, event (morning_6am, new_email, upcoming_deadline)
    trigger_config = Column(JSON, default=dict)
    action_type = Column(String, nullable=False)  # send_digest, auto_reply_email, auto_prioritize_tasks, send_alert
    action_config = Column(JSON, default=dict)
    is_active = Column(Boolean, default=True)

    user = relationship("User", back_populates="automations")


class Recommendation(Base):
    __tablename__ = "recommendations"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(String, nullable=False)
    type = Column(String, default="task")  # task, email, meeting, wellness
    status = Column(String, default="pending")  # pending, dismissed, applied
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="recommendations")


class MorningBrief(Base):
    __tablename__ = "morning_briefs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    date = Column(Date, nullable=False)
    weather = Column(JSON, default=dict)
    events_summary = Column(String, nullable=True)
    tasks_summary = Column(String, nullable=True)
    emails_summary = Column(String, nullable=True)
    news_summary = Column(String, nullable=True)
    suggested_schedule = Column(JSON, default=list)
    motivational_message = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="briefs")
