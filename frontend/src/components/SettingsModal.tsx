"use client";

import { useState, useEffect } from "react";
import { X, Settings, ShieldCheck, Eye, EyeOff } from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("https://api.x.ai/v1");
  const [modelName, setModelName] = useState("grok-2-1212");
  const [language, setLanguage] = useState("English");
  const [backendUrl, setBackendUrl] = useState("http://localhost:8000");
  const [showKey, setShowKey] = useState(false);
  const [saveStatus, setSaveStatus] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setApiKey(localStorage.getItem("vidinsight_api_key") || "");
      setBaseUrl(localStorage.getItem("vidinsight_base_url") || "https://api.x.ai/v1");
      setModelName(localStorage.getItem("vidinsight_model_name") || "grok-2-1212");
      setLanguage(localStorage.getItem("vidinsight_language") || "English");
      setBackendUrl(localStorage.getItem("vidinsight_backend_url") || "http://localhost:8000");
    }
  }, [isOpen]);

  const handleSave = () => {
    localStorage.setItem("vidinsight_api_key", apiKey.trim());
    localStorage.setItem("vidinsight_base_url", baseUrl.trim());
    localStorage.setItem("vidinsight_model_name", modelName.trim());
    localStorage.setItem("vidinsight_language", language);
    localStorage.setItem("vidinsight_backend_url", backendUrl.trim());
    
    setSaveStatus(true);
    setTimeout(() => {
      setSaveStatus(false);
      onClose();
    }, 1000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card text-foreground shadow-2xl transition-all duration-300">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2 font-semibold text-lg">
            <Settings className="w-5 h-5 text-primary" />
            <span>VidInsight Configuration</span>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-accent text-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
              LLM API Key
            </label>
            <div className="relative flex items-center">
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Leave blank to use Backend's default key"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 text-secondary hover:text-foreground"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-secondary mt-1">
              For Grok (xAI), enter your x.ai API key. For OpenAI, enter your OpenAI API key.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
                LLM Base URL
              </label>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://api.x.ai/v1"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
                LLM Model Name
              </label>
              <input
                type="text"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="grok-2-1212"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
                Summary Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value="English">English</option>
                <option value="Spanish">Español (Spanish)</option>
                <option value="French">Français (French)</option>
                <option value="German">Deutsch (German)</option>
                <option value="Chinese">中文 (Chinese)</option>
                <option value="Japanese">日本語 (Japanese)</option>
                <option value="Hindi">हिन्दी (Hindi)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
                FastAPI Backend URL
              </label>
              <input
                type="text"
                value={backendUrl}
                onChange={(e) => setBackendUrl(e.target.value)}
                placeholder="http://localhost:8000"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-border px-6 py-4 bg-accent/40 gap-3">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-accent transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saveStatus}
            className="flex items-center gap-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white px-5 py-2 text-sm font-semibold shadow-md transition-colors"
          >
            {saveStatus ? (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Saved!</span>
              </>
            ) : (
              <span>Save Settings</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
