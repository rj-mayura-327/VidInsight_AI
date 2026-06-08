"use client";

import { useEffect, useState } from "react";
import { History, X, Trash2, Calendar, Play } from "lucide-react";

interface HistoryItem {
  video_id: string;
  metadata: {
    title: string;
    author_name: string;
    thumbnail_url: string;
    video_url: string;
    video_id: string;
  };
  summary: any;
  transcript: any[];
  savedAt: string;
}

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (item: HistoryItem) => void;
  currentVideoId?: string;
}

export default function HistorySidebar({ isOpen, onClose, onSelect, currentVideoId }: HistorySidebarProps) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const loadHistory = () => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("vidinsight_history");
        if (stored) {
          const parsed = JSON.parse(stored) as HistoryItem[];
          // Sort by date descending
          parsed.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
          setHistory(parsed);
        }
      } catch (e) {
        console.error("Error loading history from localStorage:", e);
      }
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadHistory();
    }
  }, [isOpen]);

  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to clear your entire search history?")) {
      localStorage.removeItem("vidinsight_history");
      setHistory([]);
    }
  };

  const handleDeleteItem = (e: React.MouseEvent, videoId: string) => {
    e.stopPropagation();
    const updated = history.filter(item => item.video_id !== videoId);
    localStorage.setItem("vidinsight_history", JSON.stringify(updated));
    setHistory(updated);
  };

  const filteredHistory = history.filter(item =>
    item.metadata.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.metadata.author_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 left-0 z-40 w-80 bg-card border-r border-border shadow-2xl flex flex-col transition-all duration-300">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-accent/30">
        <div className="flex items-center gap-2 font-semibold text-foreground text-sm">
          <History className="w-4.5 h-4.5 text-primary" />
          <span>Analysis History</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-full hover:bg-accent text-secondary hover:text-foreground transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Search Bar */}
      <div className="p-4 border-b border-border bg-accent/10">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter previous videos..."
          className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/50"
        />
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredHistory.length > 0 ? (
          filteredHistory.map((item) => {
            const isActive = item.video_id === currentVideoId;
            const dateStr = new Date(item.savedAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric"
            });
            return (
              <div
                key={item.video_id}
                onClick={() => {
                  onSelect(item);
                  onClose();
                }}
                className={`group relative flex items-start gap-3 p-2.5 rounded-xl border cursor-pointer transition-all duration-200 ${
                  isActive
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border bg-background hover:bg-accent/40"
                }`}
              >
                {/* Thumbnail */}
                <div className="relative w-20 aspect-video rounded-lg overflow-hidden border border-border/30 shrink-0 bg-accent flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.metadata.thumbnail_url}
                    alt={item.metadata.title}
                    className="object-cover w-full h-full"
                  />
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Play className="w-4 h-4 text-white fill-white" />
                  </div>
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 pr-6">
                  <h5 className="font-bold text-xs text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                    {item.metadata.title}
                  </h5>
                  <p className="text-[10px] text-secondary truncate mt-0.5">
                    {item.metadata.author_name}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[9px] text-secondary mt-1.5">
                    <Calendar className="w-2.5 h-2.5" />
                    <span>{dateStr}</span>
                  </span>
                </div>

                {/* Delete button */}
                <button
                  onClick={(e) => handleDeleteItem(e, item.video_id)}
                  className="absolute right-2.5 bottom-2.5 p-1 rounded hover:bg-red-500/10 text-secondary hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-150"
                  title="Remove from history"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-secondary py-12 text-center">
            <History className="w-10 h-10 opacity-30 mb-2" />
            <p className="text-sm">No analysis history found.</p>
            <p className="text-[11px] opacity-75 max-w-[180px] mt-1 mx-auto">
              Summarize your first video to start building history!
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      {history.length > 0 && (
        <div className="p-4 border-t border-border bg-accent/10 flex justify-center">
          <button
            onClick={handleClearAll}
            className="flex items-center gap-1.5 text-xs text-red-500 font-semibold hover:bg-red-500/10 px-4 py-2 rounded-xl transition-colors w-full justify-center"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        </div>
      )}
    </div>
  );
}
