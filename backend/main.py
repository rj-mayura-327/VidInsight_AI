import os
import io
import logging
from typing import Optional, Dict, Any, List
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from dotenv import load_dotenv

from utils import (
    extract_video_id,
    fetch_video_metadata,
    get_video_transcript,
    group_transcript_into_chunks,
    get_llm_client,
    generate_video_summary,
    initialize_embeddings,
    build_faiss_index,
    answer_rag_question,
    generate_pdf_bytes
)

# Load environment variables
load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="VidInsight AI Backend",
    description="FastAPI service for YouTube video transcription, summarization, and RAG chat.",
    version="1.0.0"
)

# Enable CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to the frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for FAISS indices and transcripts
# In a production app, these would be backed by a persistent database/vector DB,
# but as requested, we maintain it in-memory.
memory_db: Dict[str, Dict[str, Any]] = {}

# Pydantic Schemas
class AnalyzeRequest(BaseModel):
    url: str = Field(..., description="The YouTube video URL")
    language: str = Field("English", description="The language for the summary")
    api_key: Optional[str] = Field(None, description="Optional custom LLM API Key")
    base_url: Optional[str] = Field(None, description="Optional custom LLM Base URL")
    model_name: Optional[str] = Field(None, description="Optional custom LLM Model Name")

class ChatRequest(BaseModel):
    video_id: str = Field(..., description="The 11-character YouTube video ID")
    question: str = Field(..., description="The question to ask the AI assistant")
    api_key: Optional[str] = Field(None, description="Optional custom LLM API Key")
    base_url: Optional[str] = Field(None, description="Optional custom LLM Base URL")
    model_name: Optional[str] = Field(None, description="Optional custom LLM Model Name")

class ExportRequest(BaseModel):
    format: str = Field("pdf", description="Export format: pdf, txt, or md")
    metadata: Dict[str, Any] = Field(..., description="Video metadata (title, author, url, etc.)")
    summary: Dict[str, Any] = Field(..., description="Structured summary JSON")

def get_config(
    api_key: Optional[str],
    base_url: Optional[str],
    model_name: Optional[str]
) -> Dict[str, str]:
    """Helper to resolve config prioritizing request payload then environment variables."""
    # Resolve API Key
    final_key = api_key or os.getenv("LLM_API_KEY")
    if not final_key:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="LLM API Key must be provided either in the request payload or set as an environment variable."
        )
    
    # Resolve Base URL
    final_base = base_url or os.getenv("LLM_BASE_URL", "https://api.x.ai/v1")
    
    # Resolve Model Name
    final_model = model_name or os.getenv("LLM_MODEL", "grok-2-1212")
    
    return {
        "api_key": final_key,
        "base_url": final_base,
        "model_name": final_model
    }

@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "VidInsight AI Backend is running."}

@app.post("/api/analyze")
async def analyze_video(payload: AnalyzeRequest):
    video_id = extract_video_id(payload.url)
    if not video_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid YouTube URL. Please make sure it is a valid youtube.com or youtu.be link."
        )
    
    # Resolve API Configuration
    config = get_config(payload.api_key, payload.base_url, payload.model_name)
    
    logger.info(f"Analyzing YouTube Video ID: {video_id} in {payload.language}")
    
    try:
        # 1. Fetch metadata
        metadata = fetch_video_metadata(video_id)
        
        # 2. Extract transcript
        transcript_entries = get_video_transcript(video_id)
        full_text = " ".join([entry["text"] for entry in transcript_entries])
        
        # 3. Create FAISS Vector Store in-memory
        embeddings_type = os.getenv("EMBEDDINGS_TYPE", "local")
        openai_key = os.getenv("OPENAI_API_KEY")
        
        # Use LLM API key for OpenAI embeddings if embeddings type is set to openai
        if embeddings_type == "openai" and not openai_key:
            openai_key = config["api_key"]
            
        embeddings = initialize_embeddings(embeddings_type, openai_key)
        chunks = group_transcript_into_chunks(transcript_entries)
        vector_store = build_faiss_index(chunks, embeddings)
        
        # Cache in memory
        memory_db[video_id] = {
            "metadata": metadata,
            "transcript": transcript_entries,
            "vector_store": vector_store
        }
        
        # 4. Generate Summary via LLM
        llm_client = get_llm_client(
            api_key=config["api_key"],
            base_url=config["base_url"],
            model_name=config["model_name"]
        )
        
        summary_json = generate_video_summary(full_text, llm_client, payload.language)
        
        return {
            "success": True,
            "video_id": video_id,
            "metadata": metadata,
            "summary": summary_json,
            "transcript": transcript_entries
        }
        
    except ValueError as ve:
        # Usually from youtube-transcript-api if no transcript is found
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )
    except Exception as e:
        logger.error(f"Error analyzing video {video_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An unexpected error occurred during analysis: {str(e)}"
        )

@app.post("/api/chat")
async def chat_with_video(payload: ChatRequest):
    video_id = payload.video_id
    config = get_config(payload.api_key, payload.base_url, payload.model_name)
    
    # Check if the video has been analyzed and is in the cache
    if video_id not in memory_db:
        # Try to rebuild cache if possible, otherwise raise error
        logger.info(f"Video {video_id} not in memory cache. Rebuilding cache...")
        try:
            # We can rebuild the metadata and transcript, but it requires doing oEmbed and transcript api
            metadata = fetch_video_metadata(video_id)
            transcript_entries = get_video_transcript(video_id)
            
            embeddings_type = os.getenv("EMBEDDINGS_TYPE", "local")
            openai_key = os.getenv("OPENAI_API_KEY") or config["api_key"]
            embeddings = initialize_embeddings(embeddings_type, openai_key)
            chunks = group_transcript_into_chunks(transcript_entries)
            vector_store = build_faiss_index(chunks, embeddings)
            
            memory_db[video_id] = {
                "metadata": metadata,
                "transcript": transcript_entries,
                "vector_store": vector_store
            }
        except Exception as e:
            logger.error(f"Could not automatically rebuild cache for video {video_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="This video has not been summarized yet. Please analyze the video first before starting a chat."
            )
            
    cached_data = memory_db[video_id]
    vector_store = cached_data["vector_store"]
    metadata = cached_data["metadata"]
    
    try:
        llm_client = get_llm_client(
            api_key=config["api_key"],
            base_url=config["base_url"],
            model_name=config["model_name"]
        )
        
        result = answer_rag_question(
            question=payload.question,
            db=vector_store,
            llm_client=llm_client,
            video_title=metadata["title"]
        )
        
        return {
            "success": True,
            "answer": result["answer"],
            "sources": result["sources"]
        }
    except Exception as e:
        logger.error(f"Error answering question for video {video_id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred while answering your question: {str(e)}"
        )

@app.post("/api/export")
async def export_summary(payload: ExportRequest):
    file_format = payload.format.lower()
    
    if file_format == "pdf":
        try:
            pdf_bytes = generate_pdf_bytes(payload.metadata, payload.summary)
            # Create streaming response
            buffer = io.BytesIO(pdf_bytes)
            return StreamingResponse(
                buffer,
                media_type="application/pdf",
                headers={
                    "Content-Disposition": f"attachment; filename=VidInsight_{payload.metadata.get('video_id', 'summary')}.pdf"
                }
            )
        except Exception as e:
            logger.error(f"Error generating PDF export: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to generate PDF: {str(e)}"
            )
            
    elif file_format == "txt":
        # Simple text representation
        lines = []
        lines.append(f"VidInsight AI Summary - {payload.metadata.get('title')}\n")
        lines.append(f"Channel: {payload.metadata.get('author_name')}")
        lines.append(f"URL: {payload.metadata.get('video_url')}\n")
        lines.append("=" * 60 + "\n")
        lines.append("EXECUTIVE SUMMARY:\n")
        lines.append(payload.summary.get("quick_summary", ""))
        lines.append("\n" + "=" * 60 + "\n")
        lines.append("KEY TAKEAWAYS:\n")
        for kt in payload.summary.get("key_takeaways", []):
            lines.append(f"- {kt}")
        lines.append("\n" + "=" * 60 + "\n")
        lines.append("ACTION ITEMS:\n")
        for ai in payload.summary.get("action_items", []):
            lines.append(f"- {ai}")
        lines.append("\n" + "=" * 60 + "\n")
        lines.append("DETAILED SUMMARY:\n")
        for sect in payload.summary.get("detailed_summary", []):
            lines.append(f"## {sect.get('section')}")
            lines.append(sect.get('content') + "\n")
        lines.append("=" * 60 + "\n")
        lines.append("CHAPTERS / TIMESTAMPS:\n")
        for chap in payload.summary.get("chapters", []):
            lines.append(f"[{chap.get('timestamp')}] {chap.get('title')}")
            
        buffer = io.BytesIO("\n".join(lines).encode('utf-8'))
        return StreamingResponse(
            buffer,
            media_type="text/plain",
            headers={
                "Content-Disposition": f"attachment; filename=VidInsight_{payload.metadata.get('video_id', 'summary')}.txt"
            }
        )
        
    elif file_format == "md":
        # Markdown representation
        lines = []
        lines.append(f"# {payload.metadata.get('title')}\n")
        lines.append(f"- **Channel:** {payload.metadata.get('author_name')}")
        lines.append(f"- **Video URL:** {payload.metadata.get('video_url')}\n")
        lines.append("## Executive Summary\n")
        lines.append(payload.summary.get("quick_summary", "") + "\n")
        lines.append("## Key Takeaways\n")
        for kt in payload.summary.get("key_takeaways", []):
            lines.append(f"- {kt}")
        lines.append("\n## Action Items\n")
        for ai in payload.summary.get("action_items", []):
            lines.append(f"- {ai}")
        lines.append("\n## Detailed Section Breakdown\n")
        for sect in payload.summary.get("detailed_summary", []):
            lines.append(f"### {sect.get('section')}")
            lines.append(sect.get('content') + "\n")
        lines.append("## Chapters & Timestamps\n")
        for chap in payload.summary.get("chapters", []):
            lines.append(f"- **[{chap.get('timestamp')}]** {chap.get('title')}")
            
        buffer = io.BytesIO("\n".join(lines).encode('utf-8'))
        return StreamingResponse(
            buffer,
            media_type="text/markdown",
            headers={
                "Content-Disposition": f"attachment; filename=VidInsight_{payload.metadata.get('video_id', 'summary')}.md"
            }
        )
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported export format: {file_format}. Use pdf, txt, or md."
        )

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
