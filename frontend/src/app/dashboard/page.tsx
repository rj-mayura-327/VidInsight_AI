"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Sparkles,
  ArrowLeft,
  Settings,
  History,
  Download,
  AlertTriangle,
  Play,
  RotateCcw,
  Youtube,
  BookOpen,
  MessageSquare
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import SettingsModal from "@/components/SettingsModal";
import HistorySidebar from "@/components/HistorySidebar";
import SummaryCards from "@/components/SummaryCards";
import TranscriptViewer from "@/components/TranscriptViewer";
import ChatAssistant from "@/components/ChatAssistant";

// Separate search params reading into a nested client-component structure to support static-export optimization in Next.js
function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  
  // Dashboard Core State
  const [urlInput, setUrlInput] = useState("");
  const [videoId, setVideoId] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [transcript, setTranscript] = useState<any[]>([]);

  // Refs for managing the iframe player
  const playerRef = useRef<HTMLIFrameElement>(null);

  // Initialize and analyze
  useEffect(() => {
    const urlParam = searchParams.get("url");
    const idParam = searchParams.get("videoId");

    if (idParam) {
      // Revisit from history
      loadFromHistory(idParam);
    } else if (urlParam) {
      // Direct analyze
      setUrlInput(urlParam);
      runAnalysis(urlParam);
    }
  }, [searchParams]);

  const loadFromHistory = (vid: string) => {
    try {
      const stored = localStorage.getItem("vidinsight_history");
      if (stored) {
        const historyItems = JSON.parse(stored);
        const item = historyItems.find((h: any) => h.video_id === vid);
        if (item) {
          setVideoId(item.video_id);
          setMetadata(item.metadata);
          setSummary(item.summary);
          setTranscript(item.transcript);
          setUrlInput(item.metadata.video_url);
          setError(null);
          return;
        }
      }
      setError("Could not find this video in your local history.");
    } catch (e) {
      console.error(e);
      setError("Error loading history item.");
    }
  };

  const runAnalysis = async (urlStr: string) => {
    setLoading(true);
    setError(null);
    setMetadata(null);
    setSummary(null);
    setTranscript([]);

    // Get settings
    const apiKey = localStorage.getItem("vidinsight_api_key") || "";
    const baseUrl = localStorage.getItem("vidinsight_base_url") || "";
    const modelName = localStorage.getItem("vidinsight_model_name") || "";
    const language = localStorage.getItem("vidinsight_language") || "English";
    const backendUrl = localStorage.getItem("vidinsight_backend_url") || "http://localhost:8000";

    try {
      const response = await fetch(`${backendUrl}/api/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: urlStr,
          language,
          api_key: apiKey || null,
          base_url: baseUrl || null,
          model_name: modelName || null,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Failed to analyze video.");
      }

      setVideoId(data.video_id);
      setMetadata(data.metadata);
      setSummary(data.summary);
      setTranscript(data.transcript);

      // Save to history
      saveToHistory(data.video_id, data.metadata, data.summary, data.transcript);

    } catch (err: any) {
      setError(err.message || "An error occurred during analysis. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const saveToHistory = (vid: string, meta: any, summ: any, tr: any[]) => {
    try {
      const stored = localStorage.getItem("vidinsight_history");
      let historyItems = stored ? JSON.parse(stored) : [];
      
      // De-duplicate: remove older entry of the same video
      historyItems = historyItems.filter((h: any) => h.video_id !== vid);

      // Add to front
      historyItems.unshift({
        video_id: vid,
        metadata: meta,
        summary: summ,
        transcript: tr,
        savedAt: new Date().toISOString()
      });

      // Cap at 20 items
      if (historyItems.length > 20) {
        historyItems.pop();
      }

      localStorage.setItem("vidinsight_history", JSON.stringify(historyItems));
    } catch (e) {
      console.error("Failed to save item to history:", e);
    }
  };

  const handleSearchNewVideo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    router.push(`/dashboard?url=${encodeURIComponent(urlInput.trim())}`);
  };

  const handleSelectHistoryItem = (item: any) => {
    setVideoId(item.video_id);
    setMetadata(item.metadata);
    setSummary(item.summary);
    setTranscript(item.transcript);
    setUrlInput(item.metadata.video_url);
    setError(null);
  };

  // Click-to-seek handler using standard YouTube postMessage
  const handleSeek = (seconds: number) => {
    if (playerRef.current && playerRef.current.contentWindow) {
      try {
        // Send seek command to YouTube embedded frame
        playerRef.current.contentWindow.postMessage(
          JSON.stringify({
            event: "command",
            func: "seekTo",
            args: [seconds, true]
          }),
          "*"
        );
        // Play the video automatically
        playerRef.current.contentWindow.postMessage(
          JSON.stringify({
            event: "command",
            func: "playVideo",
            args: []
          }),
          "*"
        );
      } catch (e) {
        console.error("Failed to control video element:", e);
      }
    }
  };

  const handleExport = async (format: "pdf" | "txt" | "md") => {
    if (!metadata || !summary) return;
    setExporting(format);
    
    const backendUrl = localStorage.getItem("vidinsight_backend_url") || "http://localhost:8000";
    
    try {
      const response = await fetch(`${backendUrl}/api/export`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          format,
          metadata,
          summary
        })
      });

      if (!response.ok) throw new Error("Failed to export summary file.");

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `VidInsight_${videoId || "summary"}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: any) {
      alert(err.message || "Failed to download summary.");
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-background text-foreground transition-all duration-300">
      {/* Header */}
      <header className="sticky top-0 z-30 w-full glass border-b border-border transition-all duration-300">
        <div className="max-w-[1400px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo & Back button */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/")}
              className="p-2 rounded-lg hover:bg-accent text-secondary hover:text-foreground transition-colors"
              title="Back to Landing Page"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 font-bold text-lg tracking-tight select-none">
              <div className="w-7.5 h-7.5 rounded-lg bg-gradient-to-tr from-primary to-indigo-500 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="hidden sm:inline">VidInsight AI</span>
            </div>
          </div>

          {/* Search bar inside header */}
          <form onSubmit={handleSearchNewVideo} className="flex-1 max-w-xl relative flex items-center">
            <Youtube className="absolute left-3 w-4 h-4 text-red-500" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste another YouTube URL..."
              className="w-full rounded-xl border border-border bg-background/50 pl-10 pr-20 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200"
            />
            <button
              type="submit"
              className="absolute right-1 px-3 py-1 rounded-lg bg-primary text-white text-[10px] font-semibold hover:bg-primary-hover transition-colors"
            >
              Summarize
            </button>
          </form>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsHistoryOpen(true)}
              className="p-2 rounded-lg hover:bg-accent text-secondary hover:text-foreground transition-colors"
              title="View History"
            >
              <History className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 rounded-lg hover:bg-accent text-secondary hover:text-foreground transition-colors"
              title="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-6 py-6 flex flex-col gap-6">
        
        {/* LOADING STATE */}
        {loading && (
          <div className="flex-1 grid md:grid-cols-3 gap-6 animate-pulse">
            <div className="md:col-span-2 space-y-6">
              <div className="w-full aspect-video bg-card border border-border rounded-2xl flex items-center justify-center">
                <div className="flex flex-col items-center gap-2">
                  <Youtube className="w-10 h-10 text-red-500 animate-bounce" />
                  <span className="text-sm font-semibold text-secondary">Extracting Transcript & Summarizing...</span>
                </div>
              </div>
              <div className="w-full h-80 bg-card border border-border rounded-2xl" />
            </div>
            <div className="bg-card border border-border rounded-2xl h-[600px] flex items-center justify-center">
              <span className="text-xs text-secondary">Preparing Chat Retriever...</span>
            </div>
          </div>
        )}

        {/* ERROR STATE */}
        {error && !loading && (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-4">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h3 className="font-extrabold text-foreground text-lg mb-2">Analysis Failed</h3>
            <p className="text-secondary text-sm leading-relaxed mb-6">
              {error}
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.push("/")}
                className="px-5 py-2.5 rounded-xl border border-border hover:bg-accent text-sm font-semibold transition-colors"
              >
                Go Home
              </button>
              <button
                onClick={() => runAnalysis(urlInput)}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold shadow-md transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        )}

        {/* MAIN ANALYSIS BOARD */}
        {!loading && !error && metadata && summary && (
          <div className="grid lg:grid-cols-3 gap-6 items-start">
            
            {/* Left Column (Video, Summary Tabs, Transcript) */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Video Player Card */}
              <div className="w-full rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
                <div className="relative aspect-video w-full bg-black">
                  <iframe
                    ref={playerRef}
                    id="youtube-player"
                    src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=${typeof window !== "undefined" ? window.location.origin : ""}`}
                    title={metadata.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="absolute inset-0 w-full h-full border-0"
                  />
                </div>
                {/* Title details bar */}
                <div className="p-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="font-extrabold text-foreground text-lg leading-snug line-clamp-1">
                      {metadata.title}
                    </h2>
                    <p className="text-xs text-secondary mt-0.5 font-medium">
                      {metadata.author_name}
                    </p>
                  </div>
                  {/* Export Options */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-secondary font-medium mr-1 hidden sm:inline">Export:</span>
                    <button
                      onClick={() => handleExport("pdf")}
                      disabled={exporting !== null}
                      className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-xl border border-border hover:bg-accent transition-colors text-foreground font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{exporting === "pdf" ? "PDF..." : "PDF"}</span>
                    </button>
                    <button
                      onClick={() => handleExport("txt")}
                      disabled={exporting !== null}
                      className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-xl border border-border hover:bg-accent transition-colors text-foreground font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{exporting === "txt" ? "TXT..." : "TXT"}</span>
                    </button>
                    <button
                      onClick={() => handleExport("md")}
                      disabled={exporting !== null}
                      className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-xl border border-border hover:bg-accent transition-colors text-foreground font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{exporting === "md" ? "MD..." : "MD"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Summary Cards */}
              <SummaryCards summary={summary} onSeek={handleSeek} />

              {/* Interactive Transcript Viewer */}
              {transcript.length > 0 && (
                <TranscriptViewer transcript={transcript} onSeek={handleSeek} />
              )}
            </div>

            {/* Right Column (RAG Assistant Sidebar) */}
            <div className="lg:sticky lg:top-22 space-y-6">
              <ChatAssistant
                videoId={videoId || ""}
                videoTitle={metadata.title}
                onSeek={handleSeek}
              />
            </div>
            
          </div>
        )}

        {/* EMPTY/INIT STATE */}
        {!loading && !error && !metadata && (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
              <Youtube className="w-7 h-7" />
            </div>
            <h3 className="font-extrabold text-foreground text-lg mb-2">No Video Loaded</h3>
            <p className="text-secondary text-sm leading-relaxed mb-6">
              Please enter a YouTube video URL in the search bar above or return to the home page to start.
            </p>
            <button
              onClick={() => router.push("/")}
              className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold shadow-md transition-colors"
            >
              Go to Home Page
            </button>
          </div>
        )}

      </main>

      {/* Modals & Sidebars */}
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <HistorySidebar
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelect={handleSelectHistoryItem}
        currentVideoId={videoId || undefined}
      />
    </div>
  );
}

export default function Dashboard() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground">
        <Sparkles className="w-8 h-8 text-primary animate-spin mb-2" />
        <span className="text-sm font-semibold text-secondary">Loading VidInsight Workspace...</span>
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
