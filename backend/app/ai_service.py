import json
import logging
from typing import Any
import google.generativeai as genai
from app.config import settings

logger = logging.getLogger(__name__)

# Initialize Gemini if key is provided
is_gemini_active = False
if settings.GEMINI_API_KEY:
    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        is_gemini_active = True
        logger.info("Gemini API initialized successfully.")
    except Exception as e:
        logger.error(f"Failed to configure Gemini API: {e}")

def _call_gemini(prompt: str, system_instruction: str | None = None) -> str:
    if not is_gemini_active:
        raise ValueError("Gemini is not configured")
        
    try:
        # Defaulting to gemini-1.5-flash as the fast/reliable model
        model_name = "gemini-1.5-flash"
        
        # Configure model with system instruction if provided
        if system_instruction:
            model = genai.GenerativeModel(
                model_name=model_name,
                system_instruction=system_instruction
            )
        else:
            model = genai.GenerativeModel(model_name=model_name)
            
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        logger.error(f"Gemini generation error: {e}")
        raise e

# --- MOCK FALLBACKS (Realistic, premium answers for offline/no-key usage) ---

def mock_prioritize_tasks(tasks: list[dict]) -> list[dict]:
    prioritized = []
    for t in tasks:
        title_lower = t.get("title", "").lower()
        desc_lower = t.get("description", "").lower() or ""
        
        # Heuristics
        urgency = 5.0
        importance = 5.0
        
        if "asap" in title_lower or "urgent" in title_lower or "today" in title_lower or "deadline" in title_lower or "due" in title_lower:
            urgency = 8.5
        if "presentation" in title_lower or "client" in title_lower or "report" in title_lower or "meeting" in title_lower or "boss" in title_lower:
            importance = 9.0
        if "buy" in title_lower or "grocery" in title_lower or "clean" in title_lower:
            importance = 3.0
            urgency = 4.0
            
        score = (urgency * 0.6) + (importance * 0.4)
        if score >= 8.0:
            priority = "critical"
        elif score >= 6.0:
            priority = "high"
        elif score >= 4.0:
            priority = "medium"
        else:
            priority = "low"
            
        prioritized.append({
            "id": t.get("id"),
            "priority": priority,
            "urgency": round(urgency, 1),
            "importance": round(importance, 1)
        })
    return prioritized

def mock_generate_morning_brief(date_str: str, weather: dict, events: list[dict], tasks: list[dict], emails: list[dict]) -> dict:
    events_str = ", ".join([f"'{e['title']}' at {e['start_time']}" for e in events]) or "No scheduled events"
    tasks_str = ", ".join([t['title'] for t in tasks]) or "No pending tasks"
    emails_str = ", ".join([f"'{em['subject']}' from {em['sender']}" for em in emails]) or "No unread emails"
    
    suggested_schedule = []
    # Build schedule times dynamically
    suggested_schedule.append({"time": "08:30 AM", "activity": "AI Morning Brief & Coffee", "type": "routine"})
    if events:
        for idx, e in enumerate(events[:3]):
            suggested_schedule.append({"time": e["start_time"].split("T")[-1][:5] if "T" in e["start_time"] else "09:30 AM", "activity": f"Attend: {e['title']}", "type": "meeting"})
    
    suggested_schedule.append({"time": "11:00 AM", "activity": "Deep Work Focus Hour", "type": "work"})
    
    if tasks:
        suggested_schedule.append({"time": "02:00 PM", "activity": f"Action Item: {tasks[0]['title']}", "type": "task"})
    
    suggested_schedule.append({"time": "04:00 PM", "activity": "Email triage & correspondence", "type": "email"})
    suggested_schedule.append({"time": "05:30 PM", "activity": "Wrap up & Review tomorrow's agenda", "type": "routine"})

    return {
        "weather_summary": f"Currently {weather.get('temp', '70°F')} and {weather.get('condition', 'Clear')}. The day will stay mostly pleasant.",
        "events_summary": f"You have {len(events)} events scheduled today, including {events_str}.",
        "tasks_summary": f"There are {len(tasks)} pending items. Top priority is to address your critical tasks: {tasks_str}.",
        "emails_summary": f"Received {len(emails)} new updates. Priority highlights include: {emails_str}.",
        "news_summary": "Global tech indices rally; Clean energy investment hits new milestone; Local commuter updates show light traffic.",
        "suggested_schedule": suggested_schedule,
        "motivational_message": "Rise and thrive! Remember, productivity isn't about being busy, it's about being intentional. Let's make today count!"
    }

def mock_analyze_email(sender: str, subject: str, body: str) -> dict:
    subject_lower = subject.lower()
    body_lower = body.lower()
    
    category = "personal"
    is_urgent = False
    
    if "invoice" in subject_lower or "bank" in subject_lower or "payment" in body_lower or "bill" in body_lower:
        category = "finance"
    elif "sale" in subject_lower or "discount" in subject_lower or "newsletter" in body_lower or "off" in subject_lower:
        category = "promotions"
    elif "project" in subject_lower or "meeting" in subject_lower or "client" in body_lower or "work" in body_lower or "resume" in body_lower:
        category = "work"
        
    if "asap" in body_lower or "urgent" in subject_lower or "action required" in subject_lower or "deadline" in body_lower or "important" in subject_lower:
        is_urgent = True
        
    summary = f"Discussion regarding {subject.replace('Re:', '').strip()}."
    
    draft = f"Hello,\n\nThank you for reaching out. I have received your email regarding '{subject}' and will review it shortly.\n\nBest regards,\nExecutive Assistant AI"
    if category == "work":
        draft = f"Dear Colleague,\n\nI've received your email regarding '{subject}'. I am prioritizing this work item and will get back to you with updates by the end of today.\n\nBest,\nExecutive Assistant AI"
    elif category == "finance":
        draft = f"Hello,\n\nThank you for sending the document. I will forward this payment details to my finance review queue and notify you once completed.\n\nSincerely,\nExecutive Assistant AI"
        
    return {
        "category": category,
        "is_urgent": is_urgent,
        "summary": summary,
        "draft_reply": draft
    }

def mock_draft_reply(original_subject: str, original_body: str, additional_context: str) -> str:
    return f"Dear Sender,\n\nThank you for your response. Regarding your previous message: '{original_subject}'.\n\nIn addition: {additional_context}\n\nI look forward to our next steps.\n\nBest regards,\nExecutive Assistant"

def mock_optimize_schedule(events: list[dict], tasks: list[dict]) -> list[dict]:
    schedule = []
    # Build a list of events combined with task execution periods
    curr_hour = 9
    for e in events:
        schedule.append({
            "time": f"{curr_hour:02d}:00 AM",
            "duration": "1 Hour",
            "title": f"Meeting: {e['title']}",
            "type": "meeting"
        })
        curr_hour += 1
        
    # Inject work blocks for tasks
    for t in tasks:
        schedule.append({
            "time": f"{curr_hour:02d}:00 PM" if curr_hour >= 12 else f"{curr_hour:02d}:00 AM",
            "duration": "1.5 Hours",
            "title": f"Deep Work: {t['title']}",
            "type": "task"
        })
        curr_hour += 2
        
    # Inject break
    schedule.insert(len(schedule)//2, {
        "time": "12:30 PM",
        "duration": "30 Mins",
        "title": "Rejuvenation Break & Stretch",
        "type": "break"
    })
    
    return schedule

# --- REAL AI WRAPPERS ---

def prioritize_tasks(tasks: list[dict]) -> list[dict]:
    """Prioritizes tasks using Gemini or returns fallback."""
    if not is_gemini_active:
        return mock_prioritize_tasks(tasks)
        
    prompt = f"""
    You are an expert AI productivity assistant. Prioritize the following list of tasks by analyzing their titles and descriptions.
    For each task, calculate an urgency score (1.0 to 10.0) and an importance score (1.0 to 10.0).
    Provide the output in JSON format as a list of objects, each containing:
    "id": (integer), "priority": (string: 'low', 'medium', 'high', or 'critical'), "urgency": (float 1-10), "importance": (float 1-10).

    Tasks:
    {json.dumps(tasks)}
    """
    try:
        res = _call_gemini(prompt, system_instruction="You only output valid JSON arrays. Do not include markdown wraps like ```json ... ```.")
        # Attempt to clean potential markdown formatting
        cleaned_res = res.replace("```json", "").replace("```", "").strip()
        data = json.loads(cleaned_res)
        return data
    except Exception as e:
        logger.error(f"Real task prioritization failed, falling back to mock: {e}")
        return mock_prioritize_tasks(tasks)

def generate_morning_brief(date_str: str, weather: dict, events: list[dict], tasks: list[dict], emails: list[dict]) -> dict:
    """Generates morning briefing using Gemini or returns fallback."""
    if not is_gemini_active:
        return mock_generate_morning_brief(date_str, weather, events, tasks, emails)
        
    prompt = f"""
    Date: {date_str}
    Weather: {json.dumps(weather)}
    Calendar Events: {json.dumps(events)}
    Pending Tasks: {json.dumps(tasks)}
    Unread Emails: {json.dumps(emails)}
    
    You are a proactive digital executive assistant. Review the above agenda items.
    Generate a morning brief in JSON format containing:
    1. "weather_summary": A premium, smart overview of the weather.
    2. "events_summary": A summary of meetings and key schedule landmarks.
    3. "tasks_summary": A summary highlighting high-priority tasks.
    4. "emails_summary": A summary of unread emails and critical action items.
    5. "news_summary": Simulated short premium business/news headlines.
    6. "suggested_schedule": An array of objects: {{"time": "09:00 AM", "activity": "Focus Mode", "type": "work|meeting|break|routine"}}
    7. "motivational_message": A concise, inspiring motivation quote.
    """
    try:
        res = _call_gemini(prompt, system_instruction="You only output valid JSON. Do not include markdown wraps.")
        cleaned_res = res.replace("```json", "").replace("```", "").strip()
        return json.loads(cleaned_res)
    except Exception as e:
        logger.error(f"Real morning brief failed, falling back: {e}")
        return mock_generate_morning_brief(date_str, weather, events, tasks, emails)

def analyze_email(sender: str, subject: str, body: str) -> dict:
    """Classifies, summarizes, and generates responses for emails."""
    if not is_gemini_active:
        return mock_analyze_email(sender, subject, body)
        
    prompt = f"""
    Sender: {sender}
    Subject: {subject}
    Body: {body}
    
    Analyze this email. Return a JSON response with:
    1. "category": 'work', 'personal', 'finance', or 'promotions'
    2. "is_urgent": boolean (true if response required immediately or deadline mentioned)
    3. "summary": One-sentence summary of the email contents.
    4. "draft_reply": A professional draft email response representing the recipient.
    """
    try:
        res = _call_gemini(prompt, system_instruction="You only output valid JSON objects. Do not wrap in markdown.")
        cleaned_res = res.replace("```json", "").replace("```", "").strip()
        return json.loads(cleaned_res)
    except Exception as e:
        logger.error(f"Real email analysis failed, falling back: {e}")
        return mock_analyze_email(sender, subject, body)

def draft_reply(original_subject: str, original_body: str, additional_context: str) -> str:
    """Generates email reply draft."""
    if not is_gemini_active:
        return mock_draft_reply(original_subject, original_body, additional_context)
        
    prompt = f"""
    Original Subject: {original_subject}
    Original Body: {original_body}
    User Request context for response: {additional_context}
    
    Generate a professional email reply. Return only the drafted message text.
    """
    try:
        return _call_gemini(prompt)
    except Exception as e:
        logger.error(f"Real email reply drafting failed: {e}")
        return mock_draft_reply(original_subject, original_body, additional_context)

def optimize_schedule(events: list[dict], tasks: list[dict]) -> list[dict]:
    """Optimizes daily schedule."""
    if not is_gemini_active:
        return mock_optimize_schedule(events, tasks)
        
    prompt = f"""
    Events: {json.dumps(events)}
    Tasks: {json.dumps(tasks)}
    
    You are an expert executive planner. Design a daily schedule matching these parameters.
    Balance work sessions, break periods, and calendar meetings to maximize productivity.
    Return a JSON array of items: [{{"time": "10:30 AM", "duration": "45 Mins", "title": "...", "type": "task|meeting|break"}}]
    """
    try:
        res = _call_gemini(prompt, system_instruction="You only output a valid JSON array. Do not wrap in markdown.")
        cleaned_res = res.replace("```json", "").replace("```", "").strip()
        return json.loads(cleaned_res)
    except Exception as e:
        logger.error(f"Real schedule optimization failed: {e}")
        return mock_optimize_schedule(events, tasks)

def chat_assistant(message: str, history: list[dict[str, str]]) -> tuple[str, bool]:
    """Assistant chat response, optionally flags if it recommends a change."""
    if not is_gemini_active:
        # Mock answers
        msg_l = message.lower()
        reply = "I'm your AI Executive Assistant. I can help organize your tasks, summarize files, and draft email replies. Let me know what you need."
        trigger_recommendation = False
        
        if "schedule" in msg_l or "appointment" in msg_l or "meeting" in msg_l:
            reply = "I notice you have an upcoming scheduling conflict at 2:00 PM. Would you like me to reschedule the overlapping sync?"
            trigger_recommendation = True
        elif "email" in msg_l or "unread" in msg_l:
            reply = "You have 3 unread emails. An urgent email from client David regarding contract terms requires attention. Shall I draft a reply?"
            trigger_recommendation = True
        elif "task" in msg_l or "priority" in msg_l:
            reply = "I've prioritized your pending tasks. It looks like the 'Project Presentation' is critical. Let's tackle that first."
            trigger_recommendation = True
            
        return reply, trigger_recommendation
        
    # Format chat history for Gemini
    formatted_chat = []
    for h in history[-5:]:  # Keep recent history
        role = "user" if h["role"] == "user" else "model"
        formatted_chat.append(f"{role}: {h['content']}")
    
    formatted_chat.append(f"user: {message}")
    chat_str = "\n".join(formatted_chat)
    
    prompt = f"""
    {chat_str}
    
    You are an executive assistant agent. Respond to the user's latest query.
    If your response includes an action recommending that the user finish a task, answer an email, resolve scheduling conflicts, or schedule a break,
    you must append the token [TRIGGER_REC] at the very end of your response.
    """
    try:
        reply = _call_gemini(prompt)
        trigger = "[TRIGGER_REC]" in reply
        reply = reply.replace("[TRIGGER_REC]", "").strip()
        return reply, trigger
    except Exception as e:
        logger.error(f"Real chatbot failed: {e}")
        return "I encountered an error querying my systems, but I am online and ready to assist.", False

def summarize_document(filename: str, content: str) -> str:
    """Summarizes document contents."""
    if not is_gemini_active:
        words = len(content.split())
        return f"Summary of {filename} ({words} words):\nThis document appears to contain executive summaries, tasks, or reference files. Key takeaways include actionable project deliverables, task items, and coordination timelines. Recommend creating a task list for these items."
        
    prompt = f"""
    Filename: {filename}
    Content:
    {content[:10000]} # Trim to avoid context limit
    
    Summarize the document above. Highlight key takeaways, milestones, and action items.
    """
    try:
        return _call_gemini(prompt)
    except Exception as e:
        logger.error(f"Real document summarization failed: {e}")
        return f"Failed to summarize document automatically. File size: {len(content)} characters."
