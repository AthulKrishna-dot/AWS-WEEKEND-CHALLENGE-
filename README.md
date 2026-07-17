# AI Personal Executive Assistant (Aegis AI)

A modern, production-ready, autonomous productivity platform designed to act as a proactive digital executive assistant. The application works independently by executing scheduled tasks, parsing emails, managing calendar schedules, and automatically highlighting priority workloads.

## System Features

1. **AI Morning Briefing**: Summarizes weather forecasts, calendar events, pending tasks, unread emails, and motivational highlights. Features browser-based text-to-speech voice narration.
2. **Smart Kanban Board**: Tracks tasks with drag-and-drop state changes and calculates AI-based urgency and importance scores.
3. **Intelligent Calendar**: Displays daily routines, checks for scheduling overlaps, and suggests optimized agendas. Supports Google Calendar synchronization simulation.
4. **Autonomous Email Assistant**: Auto-categorizes emails, extracts short summaries, and drafts professional reply templates using AI.
5. **Productivity Analytics**: Displays line, bar, and pie charts (via Recharts) mapping task completion progress and email volumes.
6. **Automation Rules Builder**: Configures workflows triggered by events (e.g. `new_email`, `upcoming_deadline`) or timers.
7. **Document Summarizer & Chat**: Features a document uploader for summarizing text files and a chatbot for querying task states.

---

## Setup & Launch Instructions

### Prerequisites
- Python 3.10+
- Node.js 18+ (with `npm`)

---

### 1. Start the Backend API

1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment (optional but recommended):
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install required packages:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure environmental variables. Copy `backend/.env` and insert your Google Gemini API Key if desired:
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key
   ```
   *Note: If no API key is specified, the application falls back to a highly realistic mock AI reasoning engine, allowing you to test all features out-of-the-box.*
5. Run the FastAPI application:
   ```bash
   uvicorn app.main:app --reload
   ```
   The backend API will boot on `http://localhost:8000`. You can inspect the Swagger interactive docs at `http://localhost:8000/docs`.

---

### 2. Start the Frontend Client

1. Open a new terminal tab/window and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Launch the Vite local dev server:
   ```bash
   npm run dev
   ```
   Open your browser to `http://localhost:5173`.

---

## Default Auth Credentials

To access the preloaded seed data immediately without registering, use the demo credentials on the Login screen:
- **Email**: `executive@assistant.ai`
- **Password**: `assistantpass`
- Or click the **Launch Preloaded Demo (One-Click)** button.
