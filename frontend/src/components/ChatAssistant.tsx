"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Clock, AlertCircle } from "lucide-react";

interface Source {
  timestamp: string;
  seconds: number;
}

interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
  sources?: Source[];
}

interface ChatAssistantProps {
  videoId: string;
  videoTitle: string;
  onSeek: (seconds: number) => void;
}

export default function ChatAssistant({ videoId, videoTitle, onSeek }: ChatAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "bot",
      text: `Hi! I'm your VidInsight Assistant. I've indexed this video. You can ask me anything about "${videoTitle}"!`,
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: input.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);
    setErrorMsg(null);

    // Retrieve settings from localStorage
    const apiKey = localStorage.getItem("vidinsight_api_key") || "";
    const baseUrl = localStorage.getItem("vidinsight_base_url") || "";
    const modelName = localStorage.getItem("vidinsight_model_name") || "";
    const backendUrl = localStorage.getItem("vidinsight_backend_url") || "http://localhost:8000";

    try {
      const response = await fetch(`${backendUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          video_id: videoId,
          question: userMessage.text,
          api_key: apiKey || null,
          base_url: baseUrl || null,
          model_name: modelName || null,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Failed to communicate with RAG engine.");
      }

      // De-duplicate sources
      const uniqueSourcesMap: Record<string, Source> = {};
      (data.sources || []).forEach((s: Source) => {
        uniqueSourcesMap[s.timestamp] = s;
      });
      const uniqueSources = Object.values(uniqueSourcesMap);

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: data.answer,
        sources: uniqueSources,
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };  const parseTimestampToSeconds = (ts: string): number => {
    const clean = ts.replace(/[\[\]]/g, "");
    const parts = clean.split(":").map(Number);
    if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    } else if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    }
    return 0;
  };

  const renderMessageText = (text: string) => {
    return text.split("\n").map((line, lineIdx) => {
      // Regex matches bold blocks (**text**) or timestamp formats like [02:30] or [01:05:30]
      const regex = /(\*\*.*?\*\*|\[\d{2}:\d{2}\]|\[\d{2}:\d{2}:\d{2}\])/g;
      const parts = line.split(regex);
      
      const renderedLine = parts.map((part, partIdx) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={partIdx} className="font-extrabold text-foreground dark:text-white">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("[") && part.endsWith("]")) {
          const seconds = parseTimestampToSeconds(part);
          return (
            <button
              key={partIdx}
              onClick={() => onSeek(seconds)}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 mx-0.5 font-mono text-[11px] font-semibold bg-primary/15 border border-primary/25 rounded text-primary hover:bg-primary hover:text-white transition-all duration-150"
              title={`Seek to ${part}`}
              type="button"
            >
              {part}
            </button>
          );
        }
        return part;
      });

      return (
        <div key={lineIdx} className={lineIdx > 0 ? "mt-1" : ""}>
          {renderedLine}
        </div>
      );
    });
  };


  return (
    <div className="w-full rounded-2xl border border-border bg-card shadow-sm overflow-hidden flex flex-col h-[500px]">
      {/* Header */}
      <div className="border-b border-border bg-accent/30 px-6 py-4 flex items-center gap-2">
        <Bot className="w-5 h-5 text-primary" />
        <div>
          <h4 className="font-bold text-foreground text-sm">Chat with Video</h4>
          <p className="text-[11px] text-secondary truncate max-w-[240px]">
            {videoTitle}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-2.5 ${msg.sender === "user" ? "flex-row-reverse" : ""}`}
          >
            {/* Avatar */}
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs shrink-0 ${
                msg.sender === "user" ? "bg-primary text-white" : "bg-accent text-secondary"
              }`}
            >
              {msg.sender === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            {/* Bubble */}
            <div className="max-w-[85%] space-y-2">
              <div
                className={`rounded-2xl px-4 py-2.5 text-sm ${
                  msg.sender === "user"
                    ? "bg-primary text-white rounded-tr-none"
                    : "bg-accent/60 text-foreground rounded-tl-none border border-border/45"
                }`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">
                  {renderMessageText(msg.text)}
                </div>
              </div>

              {/* Source citations */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="flex flex-wrap gap-1.5 px-1">
                  <span className="text-[10px] text-secondary self-center">Sources:</span>
                  {msg.sources.map((src, i) => (
                    <button
                      key={i}
                      onClick={() => onSeek(src.seconds)}
                      className="inline-flex items-center gap-1 font-mono text-[10px] bg-background hover:bg-primary/10 border border-border hover:border-primary/30 text-primary px-2 py-0.5 rounded transition-all duration-150"
                    >
                      <Clock className="w-2.5 h-2.5" />
                      <span>{src.timestamp}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-full bg-accent text-secondary flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-accent/60 border border-border/45 rounded-2xl rounded-tl-none px-4 py-2.5 max-w-[80%]">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-secondary animate-bounce [animation-delay:-0.3s]" />
                <span className="w-2 h-2 rounded-full bg-secondary animate-bounce [animation-delay:-0.15s]" />
                <span className="w-2 h-2 rounded-full bg-secondary animate-bounce" />
              </div>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2 text-xs bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl p-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <p className="flex-1">{errorMsg}</p>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} className="border-t border-border p-3 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about this video..."
          className="flex-1 rounded-xl border border-border bg-background px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="rounded-xl bg-primary hover:bg-primary-hover disabled:bg-secondary/40 text-white p-2.5 transition-colors shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
