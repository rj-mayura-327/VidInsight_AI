"use client";

import { useState } from "react";
import { BookOpen, List, Target, Clock, Copy, Check, FileText } from "lucide-react";

interface Chapter {
  timestamp: string;
  seconds: number;
  title: string;
}

interface DetailedSection {
  section: string;
  content: string;
}

interface SummaryData {
  quick_summary: string;
  key_takeaways: string[];
  action_items: string[];
  detailed_summary: DetailedSection[];
  chapters: Chapter[];
}

interface SummaryCardsProps {
  summary: SummaryData;
  onSeek: (seconds: number) => void;
}

type TabType = "quick" | "detailed" | "takeaways" | "chapters";

export default function SummaryCards({ summary, onSeek }: SummaryCardsProps) {
  const [activeTab, setActiveTab] = useState<TabType>("quick");
  const [copied, setCopied] = useState(false);

  const getCopyText = () => {
    let text = `VidInsight Summary\n\n`;
    text += `=== EXECUTIVE SUMMARY ===\n${summary.quick_summary}\n\n`;
    text += `=== KEY TAKEAWAYS ===\n${summary.key_takeaways.map(t => `- ${t}`).join("\n")}\n\n`;
    text += `=== ACTION ITEMS ===\n${summary.action_items.map(a => `- ${a}`).join("\n")}\n\n`;
    text += `=== TIMESTAMPS ===\n${summary.chapters.map(c => `[${c.timestamp}] ${c.title}`).join("\n")}`;
    return text;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getCopyText());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tabClasses = (tab: TabType) =>
    `flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all duration-200 outline-none ${
      activeTab === tab
        ? "border-primary text-primary"
        : "border-transparent text-secondary hover:text-foreground"
    }`;

  return (
    <div className="w-full rounded-2xl border border-border bg-card shadow-sm overflow-hidden flex flex-col h-[500px]">
      {/* Tabs Header */}
      <div className="flex items-center justify-between border-b border-border bg-accent/30 px-4">
        <div className="flex overflow-x-auto">
          <button onClick={() => setActiveTab("quick")} className={tabClasses("quick")}>
            <BookOpen className="w-4 h-4" />
            <span>Executive Summary</span>
          </button>
          <button onClick={() => setActiveTab("detailed")} className={tabClasses("detailed")}>
            <FileText className="w-4 h-4" />
            <span>Detailed Analysis</span>
          </button>
          <button onClick={() => setActiveTab("takeaways")} className={tabClasses("takeaways")}>
            <Target className="w-4 h-4" />
            <span>Key Takeaways</span>
          </button>
          <button onClick={() => setActiveTab("chapters")} className={tabClasses("chapters")}>
            <Clock className="w-4 h-4" />
            <span>Chapters</span>
          </button>
        </div>
        
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-accent text-secondary hover:text-foreground transition-all duration-200"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-emerald-500 font-medium">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Tabs Content */}
      <div className="p-6 overflow-y-auto flex-1 text-sm leading-relaxed">
        {activeTab === "quick" && (
          <div className="space-y-4 text-foreground/90 whitespace-pre-wrap">
            {summary.quick_summary}
          </div>
        )}

        {activeTab === "detailed" && (
          <div className="space-y-6">
            {summary.detailed_summary.map((section, idx) => (
              <div key={idx} className="border-l-2 border-primary/20 pl-4 space-y-1">
                <h4 className="font-bold text-foreground text-base">{section.section}</h4>
                <p className="text-secondary">{section.content}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === "takeaways" && (
          <div className="space-y-6">
            <div>
              <h4 className="font-bold text-foreground mb-3 text-base flex items-center gap-1.5">
                <Target className="w-4 h-4 text-primary" />
                <span>Core Takeaways</span>
              </h4>
              <ul className="space-y-2">
                {summary.key_takeaways.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-secondary">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {summary.action_items && summary.action_items.length > 0 && (
              <div className="pt-4 border-t border-border">
                <h4 className="font-bold text-foreground mb-3 text-base flex items-center gap-1.5">
                  <List className="w-4 h-4 text-primary" />
                  <span>Action Items & Applications</span>
                </h4>
                <ul className="space-y-2">
                  {summary.action_items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-secondary">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeTab === "chapters" && (
          <div className="space-y-2">
            <h4 className="font-bold text-foreground mb-3 text-base">Timeline Chapters</h4>
            <div className="grid gap-2">
              {summary.chapters.map((chapter, idx) => (
                <button
                  key={idx}
                  onClick={() => onSeek(chapter.seconds)}
                  className="flex items-center justify-between p-3 rounded-xl border border-border bg-background hover:bg-primary/5 hover:border-primary/30 text-left transition-all duration-200 group"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs px-2 py-1 rounded bg-accent text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                      {chapter.timestamp}
                    </span>
                    <span className="font-medium text-foreground text-sm group-hover:text-primary transition-colors">
                      {chapter.title}
                    </span>
                  </div>
                  <Clock className="w-4 h-4 text-secondary/40 group-hover:text-primary transition-colors shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
