"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Settings, History, Sparkles, Youtube, CheckCircle2, MessageSquare, BookOpen, Clock } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import SettingsModal from "@/components/SettingsModal";
import HistorySidebar from "@/components/HistorySidebar";

export default function Home() {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const router = useRouter();

  // Simple validation logic
  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setError("Please paste a YouTube URL first.");
      return;
    }

    // Basic regex check for youtube link
    const isYoutube = trimmedUrl.includes("youtube.com") || trimmedUrl.includes("youtu.be");
    if (!isYoutube) {
      setError("Please enter a valid YouTube URL (youtube.com or youtu.be).");
      return;
    }

    // Redirect to dashboard with url parameter
    router.push(`/dashboard?url=${encodeURIComponent(trimmedUrl)}`);
  };

  const loadExample = (exampleUrl: string) => {
    setUrl(exampleUrl);
    setError(null);
  };

  const handleSelectHistoryItem = (item: any) => {
    // Redirect to dashboard with video_id directly
    router.push(`/dashboard?videoId=${item.video_id}`);
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-background text-foreground overflow-x-hidden selection:bg-primary/30">
      {/* Decorative Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] aspect-square rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[45%] aspect-square rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none" />

      {/* Header */}
      <header className="sticky top-0 z-30 w-full glass border-b border-border transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-foreground">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-primary/20">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
            <span>VidInsight <span className="text-primary font-medium">AI</span></span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsHistoryOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium hover:bg-accent text-secondary hover:text-foreground transition-all duration-200"
            >
              <History className="w-4.5 h-4.5" />
              <span className="hidden sm:inline">History</span>
            </button>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 rounded-full border border-border bg-card hover:bg-accent text-foreground transition-all duration-200"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5 text-secondary hover:text-foreground" />
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center max-w-5xl mx-auto px-6 py-12 text-center z-10">
        {/* Sparkle Tagline */}
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs font-semibold mb-6 animate-pulse">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Next-Gen YouTube Intelligence</span>
        </div>

        {/* Headlines */}
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-foreground max-w-4xl leading-[1.15] mb-6">
          Understand Any YouTube <br />
          Video in <span className="bg-gradient-to-r from-primary to-indigo-500 bg-clip-text text-transparent">Seconds</span>
        </h1>
        
        <p className="text-secondary text-base sm:text-lg max-w-2xl leading-relaxed mb-10">
          AI-powered summaries, key takeaways, clickable chapters, and interactive video chat. Perfect for students, researchers, and professionals.
        </p>

        {/* URL Input Form */}
        <div className="w-full max-w-2xl bg-card border border-border/80 p-4 rounded-2xl shadow-xl shadow-foreground/5 mb-6">
          <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 flex items-center">
              <Youtube className="absolute left-4 w-5 h-5 text-red-500" />
              <input
                type="text"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setError(null);
                }}
                placeholder="Paste YouTube video link (e.g. https://www.youtube.com/watch?v=...)"
                className="w-full rounded-xl border border-border bg-background pl-12 pr-4 py-3.5 text-sm outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200"
              />
            </div>
            <button
              type="submit"
              className="flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white px-7 py-3.5 text-sm font-semibold shadow-lg shadow-primary/25 transition-all duration-200 shrink-0"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Summarize Video</span>
            </button>
          </form>
          {error && (
            <p className="text-xs text-red-500 text-left mt-2.5 px-1 font-medium">
              {error}
            </p>
          )}
        </div>

        {/* Examples Section */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-16 text-xs text-secondary">
          <span>Examples:</span>
          <button
            onClick={() => loadExample("https://www.youtube.com/watch?v=Ke8m6rEoxL4")}
            className="px-2.5 py-1 rounded-full border border-border bg-card hover:bg-accent text-foreground transition-all duration-200"
          >
            Machine Learning Basics
          </button>
          <button
            onClick={() => loadExample("https://www.youtube.com/watch?v=d_2e7sV_Fcw")}
            className="px-2.5 py-1 rounded-full border border-border bg-card hover:bg-accent text-foreground transition-all duration-200"
          >
            Productivity Guide
          </button>
        </div>

        {/* Feature Grid */}
        <div className="grid md:grid-cols-3 gap-6 w-full text-left pt-6 border-t border-border">
          <div className="p-5 rounded-2xl border border-border bg-card space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-500">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-foreground text-base">Multi-Format Summaries</h3>
            <p className="text-secondary text-sm leading-relaxed">
              Get an executive quick summary, a detailed chapter-wise analysis, and key takeaways immediately.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-border bg-card space-y-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-foreground text-base">Conversational RAG Chat</h3>
            <p className="text-secondary text-sm leading-relaxed">
              Chat directly with the video content using semantic search and get verified answers with timestamp citations.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-border bg-card space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-foreground text-base">Clickable Timestamps</h3>
            <p className="text-secondary text-sm leading-relaxed">
              Jump straight to the relevant part of the video by clicking on cited sources in the chat or chapter timeline.
            </p>
          </div>
        </div>
      </main>

      {/* Footer Details */}
      <footer className="w-full border-t border-border py-6 text-center text-xs text-secondary bg-accent/20">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 VidInsight AI. Running completely locally in your browser and CPU embeddings.</p>
          <div className="flex gap-4">
            <a href="#" className="hover:underline">Privacy Policy</a>
            <a href="#" className="hover:underline">Terms of Service</a>
          </div>
        </div>
      </footer>

      {/* Modals & Sidebars */}
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <HistorySidebar
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelect={handleSelectHistoryItem}
      />
    </div>
  );
}
