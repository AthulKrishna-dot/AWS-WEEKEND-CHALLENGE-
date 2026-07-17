from pydantic import BaseModel, EmailStr
from datetime import datetime, date
from typing import Any

# Token & Auth Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: str | None = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserBase(BaseModel):
    email: EmailStr
    full_name: str | None = None

class UserCreate(UserBase):
    password: str

class UserSettingsUpdate(BaseModel):
    settings: dict[str, Any]

class UserResponse(UserBase):
    id: int
    created_at: datetime
    settings: dict[str, Any]

    class Config:
        from_attributes = True


# Task Schemas
class TaskBase(BaseModel):
    title: str
    description: str | None = None
    status: str = "todo"
    priority: str = "medium"
    due_date: datetime | None = None

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    status: str | None = None
    priority: str | None = None
    urgency: float | None = None
    importance: float | None = None
    due_date: datetime | None = None
    completed_at: datetime | None = None

class TaskResponse(TaskBase):
    id: int
    user_id: int
    urgency: float
    importance: float
    reminder_sent: bool
    completed_at: datetime | None = None
    created_at: datetime

    class Config:
        from_attributes = True


# Calendar Event Schemas
class CalendarEventBase(BaseModel):
    title: str
    description: str | None = None
    start_time: datetime
    end_time: datetime
    location: str | None = None
    is_all_day: bool = False
    category: str = "work"

class CalendarEventCreate(CalendarEventBase):
    pass

class CalendarEventUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    start_time: datetime | None = None
    end_time: datetime | None = None
    location: str | None = None
    is_all_day: bool | None = None
    category: str | None = None

class CalendarEventResponse(CalendarEventBase):
    id: int
    user_id: int
    external_event_id: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


# Email Schemas
class EmailBase(BaseModel):
    sender: str
    recipient: str
    subject: str
    body: str
    received_at: datetime
    is_read: bool = False

class EmailResponse(EmailBase):
    id: int
    user_id: int
    is_urgent: bool
    category: str
    summary: str | None = None
    draft_reply: str | None = None

    class Config:
        from_attributes = True

class EmailDraftReplyRequest(BaseModel):
    additional_context: str | None = None

class EmailDraftReplyResponse(BaseModel):
    draft_reply: str


# Notification Schemas
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    type: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


# Automation Rule Schemas
class AutomationRuleBase(BaseModel):
    name: str
    trigger_type: str
    trigger_config: dict[str, Any]
    action_type: str
    action_config: dict[str, Any]
    is_active: bool = True

class AutomationRuleCreate(AutomationRuleBase):
    pass

class AutomationRuleUpdate(BaseModel):
    name: str | None = None
    trigger_type: str | None = None
    trigger_config: dict[str, Any] | None = None
    action_type: str | None = None
    action_config: dict[str, Any] | None = None
    is_active: bool | None = None

class AutomationRuleResponse(AutomationRuleBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True


# Recommendation Schemas
class RecommendationResponse(BaseModel):
    id: int
    user_id: int
    content: str
    type: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


# Morning Brief Schemas
class MorningBriefResponse(BaseModel):
    id: int
    user_id: int
    date: date
    weather: dict[str, Any]
    events_summary: str | None = None
    tasks_summary: str | None = None
    emails_summary: str | None = None
    news_summary: str | None = None
    suggested_schedule: list[Any]
    motivational_message: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


# Chat Assistant Schemas
class ChatRequest(BaseModel):
    message: str
    history: list[dict[str, str]] = []

class ChatResponse(BaseModel):
    reply: str
    recommendation_triggered: bool = False
