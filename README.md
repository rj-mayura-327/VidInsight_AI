<div align="center">

# 🎬 SnipTube — VidInsight AI

### AI-Powered YouTube Video Summarizer & Chatbot

**Paste a YouTube URL → Get AI summaries, insights, timestamps & chat with the video content**

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js_15-000000?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![Groq](https://img.shields.io/badge/LLM-Groq_Llama_3.3-F55036?style=for-the-badge&logo=meta)](https://groq.com/)
[![FAISS](https://img.shields.io/badge/Vector_Store-FAISS-blue?style=for-the-badge)](https://faiss.ai/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

</div>

---

## 📌 Overview

**SnipTube (VidInsight AI)** is a modern full-stack AI application that transforms any YouTube video into structured, actionable knowledge — in seconds.

> No more watching hour-long videos. Paste the URL and get everything you need.

**What it does:**
- 🧠 **Summarizes** the video using Groq's `llama-3.3-70b-versatile` LLM
- 📑 **Generates** timestamped chapters, key takeaways, and action items
- 💬 **Lets you chat** with the video content via RAG (Retrieval-Augmented Generation)
- 📤 **Exports** summaries to PDF, Markdown, or Plain Text
- 🕐 **Saves** your analysis history locally in the browser (no account needed)

---

## ✨ Key Features

| Feature | Description |
|---|---|
| 🎯 **Smart Summarization** | Executive overview, detailed sections, key takeaways, action items |
| 🗂️ **Auto Chapters** | AI-detected timestamped chapter breakdown |
| 💬 **RAG Chatbot** | Ask questions and get transcript-grounded answers with timestamp citations |
| 🔍 **Interactive Transcript** | Searchable, click-to-seek full transcript viewer |
| 📤 **Multi-format Export** | PDF, Markdown, and Plain Text export |
| 🌙 **Dark / Light Mode** | Beautiful glassmorphic UI in both themes |
| 🔑 **Flexible LLM Config** | Use Groq, OpenAI, or any OpenAI-compatible provider |
| 💾 **No Database** | History stored in localStorage; vectors held in memory |

---

## 🏗️ Architecture

```
SnipTube/
├── 📁 backend/                     # FastAPI Python Backend
│   ├── main.py                     # API routes (/analyze, /chat, /export, /health)
│   ├── utils.py                    # Core logic (transcript, FAISS, LLM, PDF)
│   ├── requirements.txt            # Python dependencies
│   ├── .env                        # Your local config (git-ignored)
│   └── .env.example                # Config template
│
├── 📁 frontend/                    # Next.js 15 App Router Frontend
│   └── src/
│       ├── app/
│       │   ├── globals.css         # Premium CSS theme + glassmorphism
│       │   ├── layout.tsx          # Root layout with metadata
│       │   ├── page.tsx            # Landing page (URL input)
│       │   └── dashboard/
│       │       └── page.tsx        # Analysis dashboard (player + summary + chat)
│       └── components/
│           ├── ThemeToggle.tsx     # Light/dark theme switcher
│           ├── SettingsModal.tsx   # Custom API key configuration
│           ├── SummaryCards.tsx    # Tabbed summary display
│           ├── TranscriptViewer.tsx # Searchable transcript + click-to-seek
│           ├── ChatAssistant.tsx   # RAG chatbot with source citations
│           └── HistorySidebar.tsx  # localStorage history browser
│
├── 📁 docs/                        # Project Documentation
│   ├── PRD.md                      # Product Requirements Document
│   └── FRD.md                      # Functional Requirements Document
│
├── .gitignore
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

Make sure you have the following installed:

| Tool | Version | Download |
|---|---|---|
| Python | 3.8+ | [python.org](https://www.python.org/) |
| Node.js | 18+ | [nodejs.org](https://nodejs.org/) |
| A Groq API Key | — | [console.groq.com](https://console.groq.com/) |

---

### Step 1 — Clone & Navigate

```bash
git clone <your-repo-url>
cd SnipTube
```

---

### Step 2 — Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create and activate a virtual environment (recommended)
python -m venv venv

# Windows
.\venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

**Configure Environment Variables:**

```bash
# Copy the example config
cp .env.example .env
```

Edit `.env` and fill in your credentials:

```env
# ── LLM Configuration ─────────────────────────────
LLM_API_KEY=your-groq-api-key-here
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_MODEL=llama-3.3-70b-versatile

# ── Embeddings ────────────────────────────────────
# Use 'local' (free, no API key) or 'openai' (requires OpenAI key)
EMBEDDINGS_TYPE=local

# ── Server ────────────────────────────────────────
PORT=8000
```

**Start the Backend Server:**

```bash
python main.py
```

> ✅ Backend running at `http://localhost:8000`
> 📄 API Docs available at `http://localhost:8000/docs`

---

### Step 3 — Frontend Setup

Open a **new terminal** and run:

```bash
# Navigate to frontend directory
cd frontend

# Install Node.js dependencies
npm install

# Start the development server
npm run dev
```

> ✅ Frontend running at `http://localhost:3000`

---

## 🔑 Getting a Groq API Key

1. Visit [console.groq.com](https://console.groq.com/)
2. Sign up for a free account
3. Go to **API Keys** → **Create API Key**
4. Copy the key and paste it into `backend/.env` as `LLM_API_KEY`

**Or** — enter your API key directly in the app's **Settings modal** (⚙️ icon in the header) without modifying any files.

---

## 🧠 How It Works

```
User pastes YouTube URL
         │
         ▼
1. Extract Video ID from URL (regex)
         │
         ▼
2. Fetch metadata via YouTube oEmbed API
   (title, channel, thumbnail)
         │
         ▼
3. Fetch transcript via youtube-transcript-api
         │
         ▼
4. Chunk transcript → Build FAISS index
   (using local HuggingFace embeddings)
         │
         ▼
5. Send full transcript to Groq LLM
   → Receive structured JSON summary
   (quick_summary, chapters, takeaways, action_items...)
         │
         ▼
6. Return summary + transcript to frontend
   → Cache FAISS index in memory (by video_id)
         │
         ▼
7. User asks questions in Chat Panel
   → Similarity search on FAISS
   → LLM generates grounded answer with timestamp citations
```

---

## 🔌 API Reference

### `GET /api/health`
Returns the server health status.

```json
{ "status": "ok", "message": "VidInsight AI Backend is running." }
```

---

### `POST /api/analyze`
Analyzes a YouTube video and returns a structured summary.

**Request Body:**
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "language": "English",
  "api_key": "optional-override-key",
  "base_url": "optional-override-url",
  "model_name": "optional-override-model"
}
```

**Response:**
```json
{
  "success": true,
  "video_id": "VIDEO_ID",
  "metadata": { "title": "...", "author_name": "...", "thumbnail_url": "..." },
  "summary": {
    "quick_summary": "...",
    "key_takeaways": ["..."],
    "action_items": ["..."],
    "detailed_summary": [{ "section": "...", "content": "..." }],
    "chapters": [{ "timestamp": "00:00", "title": "..." }]
  },
  "transcript": [{ "text": "...", "start": 0.0, "duration": 2.5 }]
}
```

---

### `POST /api/chat`
Answers a question about an analyzed video using RAG.

**Request Body:**
```json
{
  "video_id": "VIDEO_ID",
  "question": "What is the main argument made in this video?",
  "api_key": "optional-override-key"
}
```

**Response:**
```json
{
  "success": true,
  "answer": "The main argument is...",
  "sources": [
    { "text": "...", "timestamp": "03:45", "start_seconds": 225.0 }
  ]
}
```

---

### `POST /api/export`
Exports the summary as PDF, Markdown, or Plain Text.

**Request Body:**
```json
{
  "format": "pdf",
  "metadata": { "title": "...", "author_name": "...", "video_url": "..." },
  "summary": { "quick_summary": "...", "key_takeaways": ["..."] }
}
```

**Response:** Binary file stream (PDF / MD / TXT).

---

## ⚙️ Configuration Options

### Using Groq (Default)
```env
LLM_API_KEY=gsk_...
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_MODEL=llama-3.3-70b-versatile
```

### Using OpenAI GPT-4o
```env
LLM_API_KEY=sk-...
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o
```

### Using Google Gemini (OpenAI-compatible)
```env
LLM_API_KEY=your-gemini-key
LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
LLM_MODEL=gemini-1.5-pro
```

---

## 📦 Tech Stack

### Backend
| Package | Purpose |
|---|---|
| `fastapi` | REST API framework |
| `uvicorn` | ASGI server |
| `youtube-transcript-api` | Fetch video transcripts |
| `langchain` + `langchain-community` | FAISS vector store integration |
| `faiss-cpu` | In-memory vector similarity search |
| `sentence-transformers` | Local CPU embeddings (`all-MiniLM-L6-v2`) |
| `openai` (via langchain-openai) | LLM client for Groq / OpenAI |
| `fpdf2` | Server-side PDF generation |
| `python-dotenv` | Environment variable management |

### Frontend
| Package | Purpose |
|---|---|
| `next` (v15) | React framework with App Router |
| `react` (v19) | UI library |
| `typescript` | Type safety |
| `tailwindcss` | Utility-first CSS framework |
| `framer-motion` | Smooth animations |
| `lucide-react` | Beautiful icon set |

---

## 📁 Documentation

| Document | Description |
|---|---|
| [PRD.md](./docs/PRD.md) | Product Requirements Document — goals, audience, features, metrics |
| [FRD.md](./docs/FRD.md) | Functional Requirements Document — detailed technical requirements per module |

---

## 🛡️ Design Decisions

| Decision | Reason |
|---|---|
| **No external database** | Simpler deployment; localStorage + in-memory FAISS is sufficient for this use case |
| **Local embeddings (HuggingFace)** | Groq doesn't offer embedding endpoints; local `all-MiniLM-L6-v2` is free and accurate |
| **FAISS in-memory** | Rebuilt automatically on cache miss; no persistence complexity |
| **Groq + llama-3.3-70b** | Fastest inference speed; excellent quality; generous free tier |
| **Per-request API key** | Users can use their own keys without server-side config changes |

---

## 🐛 Troubleshooting

### "Could not retrieve a transcript"
- The video may have captions disabled or blocked in your region
- Try a different video that has auto-generated captions enabled

### "LLM API Key must be provided"
- Make sure your `LLM_API_KEY` is set in `backend/.env`
- Or enter your key in the app's Settings modal (⚙️)

### Frontend can't connect to backend
- Ensure the FastAPI backend is running on port `8000`
- Check for CORS errors in the browser console; backend allows all origins in dev mode

### `sentence-transformers` slow on first run
- The `all-MiniLM-L6-v2` model is downloaded on first use (~90 MB)
- It's cached locally after the first download

---

## 📄 License

This project is licensed under the **MIT License**.

---

<div align="center">

Built with ❤️ using **FastAPI**, **Next.js 15**, and **Groq AI**

**SnipTube — Stop watching. Start knowing.**

</div>
