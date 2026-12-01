# CivicVoice ðŸ‡®ðŸ‡³

### A Voice-First Civic Complaint Assistance Platform

CivicVoice is a multilingual, voice-first civic complaint assistance platform designed to make reporting everyday civic problems easier and more accessible.

Citizens can describe problems using their voice or text, review AI-assisted complaint details, attach photographic evidence, and track their requests through a centralized dashboard.

The platform is designed with accessibility and ease of use in mind, particularly for citizens who may find conventional digital complaint systems difficult to navigate.

> **Project status:** Working prototype. CivicVoice currently manages complaint records within its own application. Direct submission to official government portals is not yet integrated.

---
**Project:** CivicVoice

**Status:** Working prototype

**Domain:** Civic Technology | Voice AI | Multilingual Accessibility | Smart Governance
## 1. The Problem

Many citizens face difficulties when reporting everyday civic issues such as:

- Uncollected garbage
- Damaged roads and potholes
- Water supply problems and leakage
- Non-functional streetlights

Traditional complaint systems can involve complicated forms, language barriers, and limited visibility into complaint progress.

CivicVoice aims to simplify this experience through voice interaction, multilingual input, structured complaint assistance, and complaint tracking.

## 2. Key Features

### Voice-First Complaint Input
- Record complaints directly through the browser microphone.
- Convert speech into text using Faster-Whisper.
- Select a preferred speech-input language.
- Review the generated transcript before proceeding.

### Multilingual Input
The interface provides 25 language options:

- English (India)
- 22 scheduled Indian languages
- Tanglish (Tamil + English)
- Hinglish (Hindi + English)

Whisper language codes are supplied where supported. Other selections use automatic language detection.

Transcription accuracy may vary depending on the language, accent, recording quality, and code-mixing.

### AI-Assisted Complaint Understanding
- Extract complaint categories and relevant details from citizen messages.
- Identify location, duration, severity, and description.
- Use Anthropic Claude when an API key is configured.
- Fall back to rule-based processing when the LLM is unavailable.
- Allow citizens to review and edit extracted information before saving.

### Photo Evidence
- Attach JPG, PNG, and WebP images.
- Preview evidence before submitting.
- Upload evidence to an existing complaint.
- Replace previously uploaded evidence.
- View saved complaint evidence.

### My Actions â€” Complaint Tracking
- View saved complaint records.
- Edit complaint details.
- Update complaint status.
- Withdraw complaints.
- Record follow-up notes and dates.
- Maintain a history of citizen-recorded follow-up updates.

### Government Reference Management
- Save an official government complaint reference number against a CivicVoice record.
- View the saved reference number later.

**Important:** CivicVoice does not currently submit complaints directly to government portals. Citizens must submit complaints through the relevant official government website separately and can then record the reference number in CivicVoice.

### Location-Based Analytics
- Group complaints using citizen-entered location descriptions.
- Identify frequently reported locations.
- Display location-based complaint hotspot insights.

These insights are based on text entered by citizens, not verified GPS coordinates or official geographic boundaries.

### Explainable Complaint Priority
- Apply prototype triage rules to identify potentially critical complaints.
- Provide severity information and reasons.
- Support prioritization within the application.

This is a prototype prioritization mechanism, not an official emergency assessment service.

---

## 3. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React 19 |
| Build tool | Vite 8 |
| Styling | Tailwind CSS 4 |
| Icons | Lucide React |
| Backend | Python, FastAPI |
| Speech recognition | Faster-Whisper |
| AI-assisted understanding | Anthropic Claude API (optional) |
| Fallback processing | Rule-based NLP |
| Database | SQLite |
| Image uploads | FastAPI file handling |
| Web server | Nginx |
| Containerization | Docker and Docker Compose |

---

## 4. System Architecture

```mermaid
flowchart TD
    A[Citizen] --> B[React Frontend]

    B --> C[Voice Input]
    B --> D[Text Input]
    B --> E[Photo Evidence]

    C --> F[FastAPI Backend]
    D --> F
    E --> F

    F --> G[Faster-Whisper]
    F --> H[Complaint Understanding]

    H --> I[Anthropic Claude - Optional]
    H --> J[Rule-Based Fallback]

    F --> K[SQLite Database]
    F --> L[Evidence Storage]

    K --> M[My Actions Dashboard]
    L --> M

    F --> N[Location Analytics]
    F --> O[Follow-up Tracking]
```

### Application Workflow

1. A citizen opens CivicVoice.
2. The citizen selects a language and describes a civic issue using voice or text.
3. The backend transcribes audio when voice input is used.
4. Complaint understanding extracts relevant information.
5. The citizen reviews and edits the complaint details.
6. The complaint is saved in the CivicVoice database.
7. Optional photo evidence is uploaded.
8. The citizen can manage the complaint through My Actions.

---

## 5. Project Structure

```text
CivicVoice/
â”‚
â”œâ”€â”€ backend/
â”‚   â”œâ”€â”€ app/
â”‚   â”‚   â””â”€â”€ main.py
â”‚   â”œâ”€â”€ Dockerfile
â”‚   â””â”€â”€ requirements.txt
â”‚
â”œâ”€â”€ frontend/
â”‚   â”œâ”€â”€ public/
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â”œâ”€â”€ assets/
â”‚   â”‚   â”œâ”€â”€ App.jsx
â”‚   â”‚   â”œâ”€â”€ App.css
â”‚   â”‚   â”œâ”€â”€ index.css
â”‚   â”‚   â””â”€â”€ main.jsx
â”‚   â”œâ”€â”€ Dockerfile
â”‚   â”œâ”€â”€ nginx.conf
â”‚   â”œâ”€â”€ package.json
â”‚   â””â”€â”€ vite.config.js
â”‚
â”œâ”€â”€ .env.example
â”œâ”€â”€ .gitignore
â”œâ”€â”€ docker-compose.yml
â””â”€â”€ README.md
```

Application data such as the SQLite database and uploaded images is stored separately from the source code.

---

## 6. Getting Started with Docker

Docker is the recommended way to run CivicVoice.

### Prerequisites

Install:

- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

Ensure Docker Desktop is running before executing the following commands.

### Step 1: Clone the repository

```bash
git clone https://github.com/sekumohamed/CivicVoice.git
```

### Step 2: Open the project directory

```bash
cd CivicVoice
```

### Step 3: Build and start the application

```bash
docker compose up --build
```

Docker Compose builds the frontend and backend containers and starts the application.

### Step 4: Open CivicVoice

Visit:

**Frontend:** http://localhost:3000

**Backend health check:** http://localhost:3000/api/health

### Step 5: Stop the application

```bash
docker compose down
```

Docker named volumes preserve application database and uploaded evidence data when containers are stopped and restarted.

Avoid `docker compose down -v` unless you intentionally want to remove the persistent application volumes.

---

## 7. Local Development Setup

Alternatively, the frontend and backend can be started independently.

### Backend

Open a terminal in the project root.

Create a Python virtual environment:

```bash
cd backend
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn app.main:app --reload
```

Backend address:

http://localhost:8000

API documentation:

http://localhost:8000/docs

### Frontend

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Frontend address:

http://localhost:5173

The frontend uses the local backend at `http://localhost:8000` by default.

---

## 8. Environment Configuration

CivicVoice supports environment-based configuration.

| Variable | Purpose | Default |
|---|---|---|
| `CIVICVOICE_WHISPER_DEVICE` | Whisper execution device | Automatic selection |
| `CIVICVOICE_WHISPER_MODEL` | Whisper model | `small` |
| `CIVICVOICE_ALLOWED_ORIGINS` | Allowed frontend origins | `http://localhost:5173` |
| `CIVICVOICE_DB_PATH` | SQLite database location | `backend/civicvoice.db` |
| `CIVICVOICE_UPLOAD_DIR` | Evidence upload directory | `backend/uploads` |

The `.env.example` file contains the default speech configuration.

For local development, environment variables must be made available to the backend process.

For Docker deployment, the Compose configuration currently sets CPU-based Whisper execution and persistent database and upload directories.

The optional Anthropic integration requires its API key to be passed to the backend environment. Never commit real API keys or other secrets to GitHub.

---

## 9. Backend API Overview

The FastAPI backend exposes the following endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Backend root |
| GET | `/api/health` | Health check |
| POST | `/api/actions` | Create a complaint |
| GET | `/api/actions` | List complaints |
| GET | `/api/actions/{task_id}` | Retrieve a complaint |
| PUT | `/api/actions/{task_id}` | Edit a complaint |
| PATCH | `/api/actions/{task_id}/withdraw` | Withdraw a complaint |
| PATCH | `/api/actions/{task_id}/status` | Update complaint status |
| POST | `/api/actions/{task_id}/evidence` | Upload evidence |
| GET | `/api/actions/{task_id}/evidence` | Retrieve evidence |
| PATCH | `/api/actions/{task_id}/government-reference` | Save government reference |
| POST | `/api/actions/{task_id}/follow-ups` | Add follow-up update |
| GET | `/api/analytics/location-hotspots` | Retrieve location analytics |
| POST | `/api/understand` | Extract complaint information |
| POST | `/api/transcribe` | Transcribe audio |

Interactive API documentation is available through FastAPI Swagger UI:

http://localhost:8000/docs

---

## 10. Current Limitations

CivicVoice is currently a functional prototype, and the following limitations should be understood:

1. **Government portal integration:** Complaints are saved inside CivicVoice and are not automatically submitted to government departments.
2. **Government reference numbers:** Citizens can manually record reference numbers received from external government portals.
3. **Follow-up tracking:** Follow-up updates are recorded by citizens and are not live government department updates.
4. **Location analytics:** Hotspot grouping is based on entered location text, not verified GPS coordinates.
5. **Speech recognition:** Accuracy can vary across languages, accents, and mixed-language speech.
6. **Complaint priority:** Severity classification is prototype triage, not an official emergency assessment.
7. **AI availability:** Claude-based understanding is optional; rule-based processing provides a fallback.

---

## 11. Future Enhancements

Potential future development includes:

- Integration with official government complaint portals through authorized APIs.
- Real-time complaint status synchronization.
- GPS-based location verification and mapping.
- Improved multilingual and code-mixed speech recognition.
- SMS and WhatsApp complaint notifications.
- Department-level dashboards.
- Secure citizen authentication and role-based access.
- Production deployment with stronger security, monitoring, and scalability.

---

## 12. Project Vision

CivicVoice aims to make civic participation more accessible by reducing the effort required to report local problems.

Its central idea is simple:

**Speak about the problem. Understand the complaint. Track the action.**

A more accessible way for citizens to participate in improving their communities.

---

## 13. Repository

GitHub: https://github.com/sekumohamed/CivicVoice

**Project:** CivicVoice
**Status:** Working prototype
**Domain:** Civic Technology | Voice AI | Multilingual Accessibility | Smart Governance
