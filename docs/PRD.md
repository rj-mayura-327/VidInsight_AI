# Product Requirements Document (PRD)

## Project: SnipTube — VidInsight AI
**Version:** 1.0.0
**Date:** June 2026
**Status:** Active Development
**Owner:** AIML Internship Team

---

## 1. Executive Summary

**SnipTube (VidInsight AI)** is an AI-powered web application that enables users to extract meaningful insights from any YouTube video in seconds. By pasting a video URL, users receive an AI-generated summary, timestamped chapter breakdown, key takeaways, and an interactive RAG-based chatbot that can answer questions about the video's content — all without watching the video.

The product targets learners, researchers, content creators, and professionals who need to consume video content efficiently.

---

## 2. Problem Statement

| Problem | Impact |
|---|---|
| Videos are time-consuming to watch fully | Low productivity, information overload |
| No searchable interface for video content | Hard to find specific information in long videos |
| No quick way to extract key insights | Users skip, miss, or forget important content |
| No conversational access to video knowledge | One-way consumption without comprehension verification |

---

## 3. Goals & Objectives

### Primary Goals
- Allow users to paste any YouTube URL and receive a structured AI summary in under 60 seconds.
- Provide an interactive chatbot that can answer user questions grounded in the video's transcript.
- Enable export of summaries in multiple formats (PDF, Markdown, Plain Text).

### Secondary Goals
- Support multiple LLM providers (Grok/xAI, OpenAI) through a configurable interface.
- Maintain zero-database architecture — all state stored client-side (localStorage) or in-memory (FAISS).
- Deliver a premium, responsive UI with dark/light theme support.

---

## 4. Target Audience

| Persona | Description | Use Case |
|---|---|---|
| **Student / Researcher** | Academic users consuming educational YouTube content | Summarize lecture videos, extract key points for study notes |
| **Content Creator** | YouTubers, bloggers researching competitor content | Quickly analyze video trends and insights |
| **Professional** | Business users watching long webinars/talks | Extract action items and key takeaways without watching fully |
| **Developer / Tinkerer** | Technically inclined users who want flexible AI tooling | Self-host, customize LLM models, and integrate into workflows |

---

## 5. Product Scope

### In Scope (v1.0)
- YouTube URL input and video metadata fetching
- Transcript extraction using `youtube-transcript-api`
- AI-powered video summarization (executive summary, detailed sections, takeaways, action items, chapters)
- Retrieval-Augmented Generation (RAG) chatbot with transcript citation and timestamp references
- Export to PDF, Markdown, and Plain Text
- Dark / Light theme toggle
- Summary history via browser localStorage
- Custom API key configuration (Grok, OpenAI, or other OpenAI-compatible LLMs)
- Interactive transcript viewer with search and click-to-seek
- Interactive YouTube video player embedded in the dashboard

### Out of Scope (v1.0)
- User authentication and persistent accounts
- External database (PostgreSQL, MongoDB, etc.)
- Playlist-level batch summarization
- Mobile native applications (iOS / Android)
- Real-time streaming video (non-YouTube platforms like Twitch)
- Social sharing features

---

## 6. Key Features

### F1 — Video Analysis
- Accept YouTube video URLs in any standard format (`youtube.com/watch?v=`, `youtu.be/`, `youtube.com/embed/`)
- Fetch video metadata: title, channel name, thumbnail, duration, view count
- Extract full transcript with timestamps using `youtube-transcript-api`

### F2 — AI Summarization
- Generate structured summary using Groq `llama-3.3-70b-versatile` or any OpenAI-compatible model
- Output format includes:
  - **Quick Summary** — 3–5 sentence executive overview
  - **Detailed Summary** — Section-by-section breakdown with headings
  - **Key Takeaways** — Bulleted list of top insights
  - **Action Items** — Actionable next steps from the video
  - **Chapters / Timestamps** — Auto-generated timestamp markers

### F3 — RAG Chatbot
- Embed transcript chunks into a FAISS vector store using HuggingFace `all-MiniLM-L6-v2` local embeddings
- Retrieve semantically relevant chunks for each user question
- Generate grounded answers with timestamp-linked citations via the LLM
- Render cited sources with click-to-seek on the embedded video player

### F4 — Export
- Export summary to:
  - **PDF** — Server-side rendered using `fpdf2`
  - **Markdown** — Structured `.md` file
  - **Plain Text** — `.txt` file

### F5 — Configuration
- Settings modal allowing users to set custom API key, base URL, and model name at runtime
- Fallback to server `.env` configuration if no client override is provided

### F6 — History
- Store past analysis sessions in browser `localStorage`
- Sidebar to view, restore, or delete historical summaries

---

## 7. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Performance** | Analysis response delivered in < 60 seconds for videos up to 90 minutes |
| **Availability** | Backend server up during development sessions; no uptime SLA for v1.0 |
| **Scalability** | FAISS index held in-memory per video ID; rebuilds automatically on cache miss |
| **Security** | API keys never stored server-side; transmitted per-request via HTTPS |
| **Accessibility** | Keyboard-navigable UI, semantic HTML, ARIA labels on interactive elements |
| **Browser Support** | Latest versions of Chrome, Firefox, Edge, Safari |
| **Responsiveness** | Fully responsive layout for desktop (1024px+), tablet (768px+), and mobile (360px+) |

---

## 8. Tech Stack Summary

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router), TypeScript, Tailwind CSS, Framer Motion, Lucide React |
| **Backend** | Python 3.10+, FastAPI, Uvicorn |
| **AI / LLM** | Groq API (`llama-3.3-70b-versatile`), OpenAI-compatible SDKs |
| **Embeddings** | HuggingFace `sentence-transformers` (`all-MiniLM-L6-v2`) — local/CPU |
| **Vector Store** | FAISS (in-memory, `faiss-cpu`) |
| **Transcript** | `youtube-transcript-api` |
| **PDF Export** | `fpdf2` |
| **State** | Browser `localStorage` (frontend), Python dict (backend in-memory cache) |

---

## 9. Success Metrics

| Metric | Target (v1.0) |
|---|---|
| Time to first summary | < 60 seconds for a 30-min video |
| Chatbot answer relevance | Grounded in transcript context (RAG) |
| Export functionality | All 3 formats (PDF, MD, TXT) working |
| Theme support | Both light and dark modes fully styled |
| History restoration | Full session restored from localStorage |

---

## 10. Timeline

| Milestone | Status |
|---|---|
| Backend API (FastAPI + FAISS + transcript) | ✅ Complete |
| Frontend (Next.js UI, dashboard, chatbot) | ✅ Complete |
| Export endpoints (PDF, MD, TXT) | ✅ Complete |
| Groq `llama-3.3-70b-versatile` integration | ✅ Complete |
| `.gitignore` and environment setup | ✅ Complete |
| Documentation (PRD, FRD, README) | ✅ Complete |

---

## 11. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| YouTube video has no transcript | High | High | Return informative error; suggest captioned videos |
| Groq API rate limits | Medium | Medium | Per-request key config; user can use own key |
| FAISS memory loss on restart | Medium | Low | Auto-rebuilds on cache miss before chat response |
| Large videos exceed context window | Medium | Medium | Transcript chunked into segments; RAG retrieves top-k |
| `sentence-transformers` slow first load | Low | Low | Model cached locally after first download |

---

*Document maintained by the SnipTube development team.*
