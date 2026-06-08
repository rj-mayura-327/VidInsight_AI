# Functional Requirements Document (FRD)

## Project: SnipTube — VidInsight AI
**Version:** 1.0.0
**Date:** June 2026
**Status:** Active Development
**Document Type:** Functional Requirements Document (FRD)

---

## 1. Introduction

This document defines the detailed functional requirements for **SnipTube (VidInsight AI)** — a full-stack, AI-powered YouTube video summarization and chatbot application. Each functional requirement is scoped by module and describes the expected system behavior in precise terms.

---

## 2. System Architecture Overview

```
┌─────────────────────────────────────────────┐
│               USER BROWSER                  │
│                                             │
│  ┌────────────────────────────────────────┐ │
│  │    Next.js 15 Frontend (Port 3000)     │ │
│  │  ┌──────────┐  ┌────────┐  ┌───────┐  │ │
│  │  │ Landing  │  │ Dash-  │  │History│  │ │
│  │  │  Page    │  │ board  │  │Sidebar│  │ │
│  │  └──────────┘  └────────┘  └───────┘  │ │
│  │         localStorage (state)           │ │
│  └─────────────────┬──────────────────────┘ │
└────────────────────┼────────────────────────┘
                     │ HTTP REST
┌────────────────────▼────────────────────────┐
│         FastAPI Backend (Port 8000)          │
│                                             │
│  ┌─────────┐ ┌────────┐ ┌────────────────┐  │
│  │/api/    │ │/api/   │ │ /api/export    │  │
│  │analyze  │ │chat    │ │ (pdf/md/txt)   │  │
│  └────┬────┘ └───┬────┘ └───────┬────────┘  │
│       │          │              │            │
│  ┌────▼──────────▼──────────────▼─────────┐ │
│  │             utils.py                   │ │
│  │  (transcript, FAISS, LLM, PDF export)  │ │
│  └────────────────────────────────────────┘ │
│       │                 │                   │
│  ┌────▼──────┐    ┌─────▼──────────────┐   │
│  │ FAISS     │    │ Groq / OpenAI API  │   │
│  │ (memory)  │    │ (external LLM)     │   │
│  └───────────┘    └────────────────────┘   │
└─────────────────────────────────────────────┘
```

---

## 3. Module FR-1: URL Input & Video Validation

### FR-1.1 — YouTube URL Acceptance
- **Description:** The system shall accept YouTube video URLs submitted by the user via a text input field on the landing page.
- **Supported Formats:**
  - `https://www.youtube.com/watch?v=VIDEO_ID`
  - `https://youtu.be/VIDEO_ID`
  - `https://youtube.com/embed/VIDEO_ID`
  - `https://youtube.com/v/VIDEO_ID`
  - `https://youtube.com/shorts/VIDEO_ID`
- **Validation:** If the URL does not match any known YouTube format, the backend shall return HTTP `400 Bad Request` with a descriptive error message.

### FR-1.2 — Video ID Extraction
- **Description:** The system shall extract the 11-character video ID from the provided URL using regex pattern matching.
- **Function:** `extract_video_id(url: str) -> Optional[str]` in `backend/utils.py`

### FR-1.3 — Metadata Fetching
- **Description:** After successful video ID extraction, the system shall fetch the following metadata using the YouTube oEmbed API (`https://www.youtube.com/oembed`):
  - Video title
  - Channel/author name
  - Thumbnail URL
  - Video URL
- **Fallback:** If oEmbed fails, the system shall return default placeholder values and continue processing.
- **Function:** `fetch_video_metadata(video_id: str) -> Dict` in `backend/utils.py`

---

## 4. Module FR-2: Transcript Extraction

### FR-2.1 — Transcript Retrieval
- **Description:** The system shall fetch the transcript for the provided YouTube video using `youtube-transcript-api`.
- **Output Format:** A list of transcript entries, each containing:
  - `text` (str): The spoken text fragment
  - `start` (float): Start time in seconds
  - `duration` (float): Duration in seconds
- **Function:** `get_video_transcript(video_id: str) -> List[Dict]` in `backend/utils.py`

### FR-2.2 — Language Preference
- **Description:** The system shall attempt to retrieve the transcript in English first. If unavailable, it shall fall back to any available language.

### FR-2.3 — Error Handling
- **Description:** If no transcript is available (e.g., auto-captions disabled), the system shall return a `400 Bad Request` with the message:
  - `"Could not retrieve a transcript for this video."`

### FR-2.4 — Transcript Chunking
- **Description:** The system shall group transcript entries into chunks of approximately 5–10 entries per chunk for FAISS indexing.
- **Output:** Each chunk shall contain the concatenated text and the start timestamp of the first entry in the chunk.
- **Function:** `group_transcript_into_chunks(transcript: List[Dict]) -> List[Dict]` in `backend/utils.py`

---

## 5. Module FR-3: AI Summarization

### FR-3.1 — LLM Client Initialization
- **Description:** The system shall initialize an OpenAI-compatible LLM client using the provided API key, base URL, and model name.
- **Default Configuration (Groq):**
  - Base URL: `https://api.groq.com/openai/v1`
  - Model: `llama-3.3-70b-versatile`
- **Function:** `get_llm_client(api_key, base_url, model_name) -> OpenAI` in `backend/utils.py`

### FR-3.2 — Summary Generation
- **Description:** The system shall send the full video transcript to the LLM and request a structured JSON summary.
- **Required Output Fields:**
  | Field | Type | Description |
  |---|---|---|
  | `quick_summary` | `str` | 3–5 sentence executive overview |
  | `detailed_summary` | `List[{section, content}]` | Section-by-section breakdown |
  | `key_takeaways` | `List[str]` | Top 5–8 bullet point insights |
  | `action_items` | `List[str]` | Actionable next steps |
  | `chapters` | `List[{timestamp, title, description}]` | Auto-detected chapter markers |
  | `sentiment` | `str` | Tone: informative / motivational / technical / etc. |
  | `difficulty` | `str` | Beginner / Intermediate / Advanced |
  | `topics` | `List[str]` | Key topic tags |

- **Language Support:** The summary prompt shall include the user-specified language instruction.
- **Function:** `generate_video_summary(transcript_text, llm_client, language) -> Dict` in `backend/utils.py`

### FR-3.3 — JSON Parsing
- **Description:** The system shall parse the LLM response as JSON. If the response contains markdown code fences (` ```json`), these shall be stripped before parsing.
- **Fallback:** If JSON parsing fails, the system shall return the raw LLM response wrapped in a `quick_summary` field.

---

## 6. Module FR-4: Embeddings & Vector Store

### FR-4.1 — Embeddings Initialization
- **Description:** The system shall initialize an embedding model based on the `EMBEDDINGS_TYPE` environment variable.
- **Supported Types:**
  - `local` (default): HuggingFace `all-MiniLM-L6-v2` via `sentence-transformers`
  - `openai`: OpenAI text embeddings via `langchain-openai`
- **Function:** `initialize_embeddings(embeddings_type, openai_api_key) -> Embeddings` in `backend/utils.py`

### FR-4.2 — FAISS Index Construction
- **Description:** The system shall embed transcript chunks and store them in a FAISS in-memory vector store.
- **Input:** Chunked transcript entries with timestamp metadata
- **Output:** A LangChain `FAISS` vector store object
- **Function:** `build_faiss_index(chunks, embeddings) -> FAISS` in `backend/utils.py`

### FR-4.3 — In-Memory Caching
- **Description:** The system shall cache the FAISS index and metadata in a Python dictionary (`memory_db`) keyed by video ID.
- **Cache Miss Handling:** If the video ID is not in `memory_db` when a chat request arrives, the system shall automatically rebuild the FAISS index before answering.

---

## 7. Module FR-5: RAG Chatbot

### FR-5.1 — Similarity Search
- **Description:** For each user question, the system shall perform a similarity search against the FAISS index to retrieve the top-4 most relevant transcript chunks.

### FR-5.2 — Context-Grounded Answer Generation
- **Description:** The system shall construct a prompt containing the retrieved chunks (with timestamps) and the user's question, then generate an answer using the LLM.
- **Prompt Constraints:**
  - Answer must be grounded in the retrieved transcript context
  - If the context does not contain the answer, LLM must state this clearly
  - Timestamps from source chunks must be referenced in the answer

### FR-5.3 — Source Citation
- **Description:** The API response shall include the source chunks used to generate the answer:
  ```json
  {
    "answer": "...",
    "sources": [
      { "text": "...", "timestamp": "02:15", "start_seconds": 135.0 }
    ]
  }
  ```
- **Function:** `answer_rag_question(question, db, llm_client, video_title) -> Dict` in `backend/utils.py`

### FR-5.4 — Click-to-Seek Integration
- **Description:** The frontend shall use source `start_seconds` values to seek the embedded YouTube IFrame player to the cited timestamp when the user clicks a source citation card.

---

## 8. Module FR-6: REST API Endpoints

### FR-6.1 — Health Check
| Property | Value |
|---|---|
| **Endpoint** | `GET /api/health` |
| **Response** | `{ "status": "ok", "message": "..." }` |
| **Purpose** | Verify the backend is running |

### FR-6.2 — Analyze Video
| Property | Value |
|---|---|
| **Endpoint** | `POST /api/analyze` |
| **Auth** | API key in request body (optional, falls back to `.env`) |
| **Request Body** | `{ url, language, api_key?, base_url?, model_name? }` |
| **Success Response** | `{ success, video_id, metadata, summary, transcript }` |
| **Error Codes** | `400` (invalid URL / no transcript), `500` (LLM failure) |

### FR-6.3 — Chat with Video
| Property | Value |
|---|---|
| **Endpoint** | `POST /api/chat` |
| **Request Body** | `{ video_id, question, api_key?, base_url?, model_name? }` |
| **Success Response** | `{ success, answer, sources[] }` |
| **Error Codes** | `404` (video not analyzed), `500` (LLM failure) |

### FR-6.4 — Export Summary
| Property | Value |
|---|---|
| **Endpoint** | `POST /api/export` |
| **Request Body** | `{ format: "pdf" \| "txt" \| "md", metadata, summary }` |
| **Success Response** | Binary file stream with appropriate `Content-Disposition` header |
| **Supported Formats** | `pdf` (via `fpdf2`), `txt`, `md` |
| **Error Codes** | `400` (unsupported format), `500` (generation failure) |

### FR-6.5 — CORS Policy
- **Description:** The backend shall allow cross-origin requests from the Next.js frontend running on `localhost:3000`.
- **Production:** Origins must be restricted to the deployed frontend URL.

---

## 9. Module FR-7: Frontend Pages

### FR-7.1 — Landing Page (`/`)
- Display a hero section with product name, tagline, and YouTube URL input field
- URL input shall have real-time validation feedback
- "Analyze" button triggers the `POST /api/analyze` call
- Display loading state with an animated progress indicator during analysis
- Navigate to `/dashboard` on success, passing `video_id` as a query parameter

### FR-7.2 — Dashboard Page (`/dashboard?video_id=...`)
- Embed the YouTube video using the IFrame API
- Display video metadata (title, channel, thumbnail)
- Render summary in a tabbed interface:
  - **Quick Summary** — executive paragraph
  - **Detailed** — section cards
  - **Takeaways** — bullet list
  - **Chapters** — clickable timestamp list
- **Interactive Transcript Panel** — searchable, click-to-seek
- **Chat Panel** — message input, chat history, source citation cards

---

## 10. Module FR-8: Frontend Components

| Component | File | Responsibility |
|---|---|---|
| `ThemeToggle` | `ThemeToggle.tsx` | Switch between light and dark CSS themes |
| `SettingsModal` | `SettingsModal.tsx` | Input and persist custom API key / base URL / model name |
| `SummaryCards` | `SummaryCards.tsx` | Tabbed rendering of summary JSON fields |
| `TranscriptViewer` | `TranscriptViewer.tsx` | Scrollable transcript with search highlighting and seek |
| `ChatAssistant` | `ChatAssistant.tsx` | Chat UI with RAG responses and source citation cards |
| `HistorySidebar` | `HistorySidebar.tsx` | Read/write localStorage summary history |

---

## 11. Module FR-9: Data Storage

### FR-9.1 — Client-Side Storage (localStorage)
- **Key:** `vidinsight_history`
- **Value:** JSON array of session objects
- **Session Object Fields:** `video_id`, `title`, `thumbnail`, `channel`, `url`, `summary`, `transcript`, `timestamp`
- **Operations:** Save on successful analysis, Load on history sidebar open, Delete individual entries

### FR-9.2 — Server-Side In-Memory Cache (`memory_db`)
- **Type:** Python `dict`
- **Key:** YouTube `video_id` string
- **Value:** `{ metadata: Dict, transcript: List, vector_store: FAISS }`
- **Lifecycle:** Cleared on server restart; auto-rebuilt on cache miss

---

## 12. Module FR-10: Export

### FR-10.1 — PDF Export
- **Generator:** `fpdf2` library, server-side
- **Content:** Title, channel, URL, executive summary, key takeaways, action items, detailed sections, chapters
- **Filename:** `VidInsight_{video_id}.pdf`

### FR-10.2 — Markdown Export
- **Content:** Full summary formatted as valid GitHub-flavored Markdown
- **Filename:** `VidInsight_{video_id}.md`

### FR-10.3 — Plain Text Export
- **Content:** Summary with section separators using `=` dividers
- **Filename:** `VidInsight_{video_id}.txt`

---

## 13. Module FR-11: Error Handling

| Scenario | HTTP Code | User-Facing Message |
|---|---|---|
| Invalid YouTube URL | 400 | "Invalid YouTube URL. Please make sure it is a valid youtube.com or youtu.be link." |
| No transcript available | 400 | "Could not retrieve a transcript for this video." |
| No API key provided | 400 | "LLM API Key must be provided either in the request payload or set as an environment variable." |
| Video not analyzed (chat) | 404 | "This video has not been summarized yet. Please analyze the video first." |
| LLM API error | 500 | "An unexpected error occurred during analysis: {detail}" |
| Unsupported export format | 400 | "Unsupported export format: {format}. Use pdf, txt, or md." |

---

## 14. Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `LLM_API_KEY` | ✅ Yes | — | Groq or OpenAI API Key |
| `LLM_BASE_URL` | No | `https://api.groq.com/openai/v1` | LLM provider base URL |
| `LLM_MODEL` | No | `llama-3.3-70b-versatile` | Model name |
| `EMBEDDINGS_TYPE` | No | `local` | `local` or `openai` |
| `OPENAI_API_KEY` | No | — | Required only if `EMBEDDINGS_TYPE=openai` |
| `PORT` | No | `8000` | FastAPI server port |

---

*Document maintained by the SnipTube development team.*
