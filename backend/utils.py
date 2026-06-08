import re
import json
import logging
from typing import Dict, List, Any, Optional
import requests
from youtube_transcript_api import YouTubeTranscriptApi
from langchain_core.documents import Document
from langchain_community.vectorstores import FAISS
from langchain_openai import ChatOpenAI, OpenAIEmbeddings
try:
    from langchain_community.embeddings import HuggingFaceEmbeddings
except ImportError:
    try:
        from langchain_huggingface import HuggingFaceEmbeddings
    except ImportError:
        HuggingFaceEmbeddings = None
from fpdf import FPDF

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Pattern to extract video ID from YouTube URL
YOUTUBE_REGEX = re.compile(
    r'(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})'
)

def extract_video_id(url: str) -> Optional[str]:
    """Extracts the 11-character YouTube video ID from a URL."""
    match = YOUTUBE_REGEX.match(url.strip())
    if match:
        return match.group(1)
    # Check if direct 11-char ID was passed
    if len(url.strip()) == 11:
        return url.strip()
    return None

def fetch_video_metadata(video_id: str) -> Dict[str, Any]:
    """Fetches video title and thumbnail using YouTube oEmbed endpoint (no API key needed)."""
    url = f"https://www.youtube.com/watch?v={video_id}"
    oembed_url = f"https://www.youtube.com/oembed?url={url}&format=json"
    try:
        response = requests.get(oembed_url, timeout=10)
        if response.status_code == 200:
            data = response.json()
            return {
                "title": data.get("title", "Unknown Title"),
                "author_name": data.get("author_name", "Unknown Channel"),
                "thumbnail_url": f"https://img.youtube.com/vi/{video_id}/maxresdefault.jpg",
                "video_url": url,
                "video_id": video_id
            }
    except Exception as e:
        logger.error(f"Error fetching oEmbed metadata: {e}")
    
    # Fallback if oembed fails
    return {
        "title": f"YouTube Video ({video_id})",
        "author_name": "YouTube Creator",
        "thumbnail_url": f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg",
        "video_url": url,
        "video_id": video_id
    }

def format_time(seconds: float) -> str:
    """Formats seconds into MM:SS or HH:MM:SS."""
    s = int(seconds)
    h = s // 3600
    m = (s % 3600) // 60
    sec = s % 60
    if h > 0:
        return f"{h:02d}:{m:02d}:{sec:02d}"
    else:
        return f"{m:02d}:{sec:02d}"

def get_video_transcript(video_id: str) -> List[Dict[str, Any]]:
    """Fetches transcript entries with text, start, and duration using youtube-transcript-api."""
    try:
        # Fetch transcript directly. Try English ('en') first, then fall back to default available transcript
        try:
            entries = YouTubeTranscriptApi().fetch(video_id, languages=['en'])
        except Exception:
            # Fall back to any language available
            entries = YouTubeTranscriptApi().fetch(video_id)
        
        formatted_entries = []
        for entry in entries:
            # Handle object vs dictionary compatibility
            if hasattr(entry, 'text'):
                text = entry.text
                start = entry.start
                duration = entry.duration
            else:
                text = entry.get('text', '')
                start = entry.get('start', 0.0)
                duration = entry.get('duration', 0.0)
                
            formatted_entries.append({
                "text": text,
                "start": start,
                "duration": duration,
                "timestamp": format_time(start)
            })
        return formatted_entries
    except Exception as e:
        logger.error(f"Error fetching transcript: {e}")
        raise ValueError(f"Could not retrieve a transcript for this video. Details: {str(e)}")

def group_transcript_into_chunks(entries: List[Dict[str, Any]], chunk_size_chars: int = 1000) -> List[Document]:
    """Groups transcript items into character-limited chunks, preserving timestamps."""
    documents = []
    current_chunk = []
    current_length = 0
    chunk_start_time = 0.0

    for entry in entries:
        if not current_chunk:
            chunk_start_time = entry["start"]
        
        current_chunk.append(entry["text"])
        current_length += len(entry["text"]) + 1 # +1 for space
        
        if current_length >= chunk_size_chars:
            text_content = " ".join(current_chunk)
            formatted_time = format_time(chunk_start_time)
            # Prepend timestamp to help RAG citations
            doc_content = f"[{formatted_time}] {text_content}"
            
            documents.append(Document(
                page_content=doc_content,
                metadata={
                    "start": chunk_start_time,
                    "timestamp": formatted_time,
                }
            ))
            current_chunk = []
            current_length = 0

    # Add final chunk if not empty
    if current_chunk:
        text_content = " ".join(current_chunk)
        formatted_time = format_time(chunk_start_time)
        doc_content = f"[{formatted_time}] {text_content}"
        documents.append(Document(
            page_content=doc_content,
            metadata={
                "start": chunk_start_time,
                "timestamp": formatted_time,
            }
        ))

    return documents

def get_llm_client(api_key: str, base_url: str, model_name: str) -> ChatOpenAI:
    """Returns a ChatOpenAI client pointing to Grok, OpenAI, etc."""
    return ChatOpenAI(
        api_key=api_key,
        base_url=base_url,
        model=model_name,
        temperature=0.2
    )

def generate_video_summary(transcript_text: str, llm_client: ChatOpenAI, language: str = "English") -> Dict[str, Any]:
    """Generates a structured JSON summary from transcript using the Chat LLM client."""
    system_prompt = (
        "You are an expert content analyst. Analyze the provided YouTube transcript and generate a highly detailed summary in JSON format.\n"
        f"Generate the entire output in the language: {language}.\n"
        "Your output must be a valid JSON object with the following exact keys:\n"
        "{\n"
        "  \"quick_summary\": \"A 3-5 paragraph comprehensive summary summarizing the core ideas, background, and structure.\",\n"
        "  \"key_takeaways\": [\"List of 4-6 main ideas and important concepts discussed.\"],\n"
        "  \"action_items\": [\"List of 3-5 clear, actionable insights or next steps derived from the video content. If no actionable items are mentioned, provide practical application ideas based on the concepts.\"],\n"
        "  \"detailed_summary\": [\n"
        "     {\"section\": \"Section Name (e.g. Introduction)\", \"content\": \"Detailed explanation of this section's concepts (2-3 sentences)\"}\n"
        "  ],\n"
        "  \"chapters\": [\n"
        "     {\"timestamp\": \"MM:SS or HH:MM:SS\", \"seconds\": 120, \"title\": \"Short descriptive chapter name\"}\n"
        "  ]\n"
        "}\n"
        "Make sure to scan the timeline of the transcript and produce relevant, logically spaced chapters with exact timestamps based on where those topics are introduced in the text.\n"
        "Do not include any wrapping markdown code blocks (like ```json ... ```). Output raw JSON only."
    )
    
    user_prompt = f"Transcript:\n{transcript_text[:120000]}" # Limit to ~120k chars to prevent context limits
    
    try:
        response = llm_client.invoke([
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ])
        
        # Clean response if LLM wrapped it in markdown code blocks
        content = response.content.strip()
        if content.startswith("```"):
            # Remove ```json and ``` lines
            lines = content.split("\n")
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines[-1].startswith("```"):
                lines = lines[:-1]
            content = "\n".join(lines).strip()
            
        summary_data = json.loads(content)
        return summary_data
    except Exception as e:
        logger.error(f"Error generating summary from LLM: {e}")
        # Return fallback structured response
        return {
            "quick_summary": "We were unable to generate the summary automatically. Please verify your LLM API Key and connection.",
            "key_takeaways": [f"Error occurred: {str(e)}"],
            "action_items": ["Verify your environment variable configuration."],
            "detailed_summary": [{"section": "Error", "content": "The LLM request failed."}],
            "chapters": [{"timestamp": "00:00", "seconds": 0, "title": "Start"}]
        }

def initialize_embeddings(embeddings_type: str, openai_api_key: Optional[str] = None):
    """Initializes embeddings depending on type ('local' or 'openai')."""
    if embeddings_type == "openai":
        if not openai_api_key:
            raise ValueError("OpenAI API Key is required for OpenAI embeddings.")
        return OpenAIEmbeddings(api_key=openai_api_key)
    else:
        if HuggingFaceEmbeddings is None:
            raise ValueError(
                "Local HuggingFace embeddings are not available because langchain-community/langchain-huggingface is not installed correctly. "
                "Please run: pip install langchain-huggingface sentence-transformers"
            )
        # Default to local CPU embeddings (sentence-transformers)
        logger.info("Initializing local HuggingFace embeddings (all-MiniLM-L6-v2)")
        return HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

def build_faiss_index(documents: List[Document], embeddings) -> FAISS:
    """Builds a FAISS index in-memory from LangChain documents."""
    return FAISS.from_documents(documents, embeddings)

def answer_rag_question(
    question: str,
    db: FAISS,
    llm_client: ChatOpenAI,
    video_title: str
) -> Dict[str, Any]:
    """Answers a question about the video using retrieved transcript chunks (RAG)."""
    # 1. Retrieve relevant docs
    docs = db.similarity_search(question, k=5)
    context = "\n\n".join([doc.page_content for doc in docs])
    
    # 2. Extract timestamps for citation
    sources = []
    for doc in docs:
        ts = doc.metadata.get("timestamp", "00:00")
        sec = doc.metadata.get("start", 0.0)
        sources.append({"timestamp": ts, "seconds": sec})
    
    system_prompt = (
        f"You are a helpful AI assistant answering questions about the YouTube video: '{video_title}'.\n"
        "You must answer the question based strictly on the provided transcript chunks.\n"
        "Always cite specific video timestamps (e.g., [02:30] or [14:05]) from the context when discussing corresponding points.\n"
        "Be direct, accurate, and concise. If the context does not contain the answer, say that you couldn't find it in the video.\n\n"
        f"Transcript Context:\n{context}"
    )
    
    try:
        response = llm_client.invoke([
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": question}
        ])
        
        return {
            "answer": response.content,
            "sources": sources
        }
    except Exception as e:
        logger.error(f"Error running RAG answer: {e}")
        return {
            "answer": f"Error communicating with the LLM: {str(e)}",
            "sources": []
        }

class PDFGenerator(FPDF):
    def header(self):
        self.set_font('helvetica', 'B', 15)
        self.cell(0, 10, 'VidInsight AI - Video Summary & Insights', border=False, new_x="LMARGIN", new_y="NEXT", align='C')
        self.ln(5)

    def footer(self):
        self.set_y(-15)
        self.set_font('helvetica', 'I', 8)
        self.cell(0, 10, f'Page {self.page_no()}/{{nb}}', align='C')

def generate_pdf_bytes(metadata: Dict[str, Any], summary: Dict[str, Any]) -> bytes:
    """Generates PDF bytes using fpdf2."""
    pdf = PDFGenerator()
    pdf.alias_nb_pages()
    pdf.add_page()
    
    # Title Page / Video Metadata
    pdf.set_font('helvetica', 'B', 16)
    # Safe encoding for PDF titles
    title_text = metadata.get("title", "Video Summary").encode('latin-1', 'replace').decode('latin-1')
    pdf.multi_cell(0, 10, title_text)
    pdf.ln(3)
    
    pdf.set_font('helvetica', '', 10)
    channel_text = f"Channel: {metadata.get('author_name', 'Unknown')}".encode('latin-1', 'replace').decode('latin-1')
    pdf.cell(0, 8, channel_text, new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 8, f"Video URL: {metadata.get('video_url', '')}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)
    
    # 1. Quick Summary
    pdf.set_font('helvetica', 'B', 12)
    pdf.cell(0, 8, "1. Executive Summary", new_x="LMARGIN", new_y="NEXT")
    pdf.line(pdf.get_x(), pdf.get_y(), pdf.get_x() + 190, pdf.get_y())
    pdf.ln(3)
    
    pdf.set_font('helvetica', '', 10)
    quick_summary = summary.get("quick_summary", "").encode('latin-1', 'replace').decode('latin-1')
    pdf.multi_cell(0, 6, quick_summary)
    pdf.ln(5)
    
    # 2. Key Takeaways
    pdf.set_font('helvetica', 'B', 12)
    pdf.cell(0, 8, "2. Key Takeaways", new_x="LMARGIN", new_y="NEXT")
    pdf.line(pdf.get_x(), pdf.get_y(), pdf.get_x() + 190, pdf.get_y())
    pdf.ln(3)
    
    pdf.set_font('helvetica', '', 10)
    for kt in summary.get("key_takeaways", []):
        kt_text = f"- {kt}".encode('latin-1', 'replace').decode('latin-1')
        pdf.multi_cell(0, 6, kt_text)
    pdf.ln(5)
    
    # 3. Action Items
    pdf.set_font('helvetica', 'B', 12)
    pdf.cell(0, 8, "3. Action Items", new_x="LMARGIN", new_y="NEXT")
    pdf.line(pdf.get_x(), pdf.get_y(), pdf.get_x() + 190, pdf.get_y())
    pdf.ln(3)
    
    pdf.set_font('helvetica', '', 10)
    for ai in summary.get("action_items", []):
        ai_text = f"- {ai}".encode('latin-1', 'replace').decode('latin-1')
        pdf.multi_cell(0, 6, ai_text)
    pdf.ln(5)
    
    # 4. Detailed Section Breakdown
    pdf.set_font('helvetica', 'B', 12)
    pdf.cell(0, 8, "4. Detailed Summary", new_x="LMARGIN", new_y="NEXT")
    pdf.line(pdf.get_x(), pdf.get_y(), pdf.get_x() + 190, pdf.get_y())
    pdf.ln(3)
    
    for sect in summary.get("detailed_summary", []):
        pdf.set_font('helvetica', 'B', 10)
        section_title = sect.get("section", "").encode('latin-1', 'replace').decode('latin-1')
        pdf.cell(0, 6, section_title, new_x="LMARGIN", new_y="NEXT")
        
        pdf.set_font('helvetica', '', 10)
        section_content = sect.get("content", "").encode('latin-1', 'replace').decode('latin-1')
        pdf.multi_cell(0, 6, section_content)
        pdf.ln(3)
    pdf.ln(2)
    
    # 5. Chapters
    pdf.set_font('helvetica', 'B', 12)
    pdf.cell(0, 8, "5. Chapters / Timestamps", new_x="LMARGIN", new_y="NEXT")
    pdf.line(pdf.get_x(), pdf.get_y(), pdf.get_x() + 190, pdf.get_y())
    pdf.ln(3)
    
    pdf.set_font('helvetica', '', 10)
    for chap in summary.get("chapters", []):
        ts = chap.get("timestamp", "00:00")
        title = chap.get("title", "").encode('latin-1', 'replace').decode('latin-1')
        pdf.cell(0, 6, f"[{ts}] {title}", new_x="LMARGIN", new_y="NEXT")
        
    return pdf.output()
