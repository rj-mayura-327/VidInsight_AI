"use client";

import { useState } from "react";
import { Search, Clock, ExternalLink } from "lucide-react";

interface TranscriptEntry {
  text: string;
  start: float;
  duration: float;
  timestamp: string;
}

interface TranscriptViewerProps {
  transcript: TranscriptEntry[];
  onSeek: (seconds: number) => void;
}

export default function TranscriptViewer({ transcript, onSeek }: TranscriptViewerProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredTranscript = transcript.filter((entry) =>
    entry.text.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const highlightText = (text: string, query: string) => {
    if (!query) return text;
    const parts = text.split(new RegExp(`(${query})`, "gi"));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === query.toLowerCase() ? (
            <mark key={i} className="bg-yellow-200 dark:bg-yellow-800/60 text-foreground px-0.5 rounded">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  return (
    <div className="w-full rounded-2xl border border-border bg-card shadow-sm overflow-hidden flex flex-col h-[400px]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-accent/30 px-6 py-3">
        <div className="flex items-center gap-2">
          <h4 className="font-bold text-foreground text-sm">Interactive Transcript</h4>
          <span className="text-xs px-2 py-0.5 rounded-full bg-border text-secondary">
            {transcript.length} entries
          </span>
        </div>
        
        {/* Search input */}
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-secondary" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search transcript..."
            className="w-full rounded-lg border border-border bg-background pl-9 pr-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
      </div>

      {/* Content */}
      <div className="p-4 overflow-y-auto flex-1 divide-y divide-border/40">
        {filteredTranscript.length > 0 ? (
          filteredTranscript.map((entry, idx) => (
            <div
              key={idx}
              onClick={() => onSeek(entry.start)}
              className="flex items-start gap-4 py-2.5 px-3 rounded-lg hover:bg-primary/5 cursor-pointer group transition-all duration-150"
            >
              <button
                className="flex items-center gap-1 font-mono text-xs text-primary bg-primary/5 group-hover:bg-primary group-hover:text-white px-2 py-1 rounded transition-colors shrink-0 mt-0.5"
                title={`Seek to ${entry.timestamp}`}
              >
                <Clock className="w-3 h-3" />
                <span>{entry.timestamp}</span>
              </button>
              <p className="text-foreground/90 text-sm leading-relaxed group-hover:text-foreground transition-colors flex-1">
                {highlightText(entry.text, searchQuery)}
              </p>
              <ExternalLink className="w-3.5 h-3.5 text-secondary/30 group-hover:text-primary transition-colors shrink-0 self-center opacity-0 group-hover:opacity-100" />
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-secondary py-12">
            <Search className="w-8 h-8 opacity-40 mb-2" />
            <p className="text-sm">No matching transcript segments found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
