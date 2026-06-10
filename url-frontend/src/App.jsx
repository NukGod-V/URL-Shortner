import { useState, useEffect, useCallback, useRef } from "react";
import {
  Link2,
  Loader2,
  Copy,
  Check,
  Zap,
  X,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

// ─── Toast Component ────────────────────────────────────────────────────────

const TOAST_TYPES = {
  warning: {
    icon: AlertTriangle,
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    iconColor: "text-amber-400",
    titleColor: "text-amber-300",
    textColor: "text-amber-200/70",
  },
  error: {
    icon: X,
    bg: "bg-red-500/10",
    border: "border-red-500/30",
    iconColor: "text-red-400",
    titleColor: "text-red-300",
    textColor: "text-red-200/70",
  },
};

function Toast({ toasts, removeToast }) {
  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const style = TOAST_TYPES[toast.type] || TOAST_TYPES.error;
        const Icon = style.icon;
        return (
          <div
            key={toast.id}
            className={`
              pointer-events-auto flex items-start gap-3 p-4 rounded-xl border
              ${style.bg} ${style.border}
              backdrop-blur-md shadow-2xl
              animate-slide-in
            `}
          >
            <div className={`mt-0.5 shrink-0 ${style.iconColor}`}>
              <Icon size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-semibold ${style.titleColor}`}>
                {toast.title}
              </p>
              <p className={`text-xs mt-0.5 leading-relaxed ${style.textColor}`}>
                {toast.message}
              </p>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="shrink-0 text-slate-500 hover:text-slate-300 transition-colors mt-0.5"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

// ─── Result Card Component ───────────────────────────────────────────────────

function ResultCard({ shortUrl, originalUrl }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback for older browsers
      const el = document.createElement("textarea");
      el.value = shortUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [shortUrl]);

  const displayShortUrl = shortUrl.replace(/^https?:\/\//, "");

  return (
    <div className="w-full animate-fade-up">
      <div className="relative rounded-2xl border border-indigo-500/20 bg-[#131620] overflow-hidden">
        {/* Subtle top accent line */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent" />

        <div className="p-5 sm:p-6">
          {/* Header */}
          <div className="flex items-center gap-2 mb-4">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/25">
              <Zap size={13} className="text-indigo-400" />
            </div>
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">
              Link Ready
            </span>
          </div>

          {/* Short URL + Copy */}
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0 flex items-center gap-2 px-4 py-3 rounded-xl bg-[#0A0C12] border border-slate-700/50">
              <Link2 size={14} className="text-indigo-400 shrink-0" />
              <span className="text-slate-100 font-mono text-sm sm:text-base font-medium truncate">
                {displayShortUrl}
              </span>
            </div>
            <button
              onClick={handleCopy}
              title={copied ? "Copied!" : "Copy to clipboard"}
              className={`
                shrink-0 flex items-center justify-center w-12 h-12 rounded-xl font-medium text-sm
                border transition-all duration-200 active:scale-95
                ${
                  copied
                    ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                    : "bg-indigo-500/10 border-indigo-500/25 text-indigo-400 hover:bg-indigo-500/20 hover:border-indigo-500/40"
                }
              `}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>

          {/* Original URL */}
          <div className="mt-3 flex items-center gap-1.5 group">
            <span className="text-xs text-slate-600">from</span>
            <a
              href={originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-400 transition-colors truncate min-w-0"
            >
              <span className="truncate">{originalUrl}</span>
              <ExternalLink size={10} className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────

let toastIdCounter = 0;

export default function App() {
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [toasts, setToasts] = useState([]);
  const inputRef = useRef(null);

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const addToast = useCallback((type, title, message, duration = 5000) => {
    const id = ++toastIdCounter;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleShorten = useCallback(async () => {
    const trimmed = url.trim();
    if (!trimmed) return;

    setIsLoading(true);
    setResult(null);

    try {
      const response = await fetch("http://localhost:8000/api/shorten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ long_url: trimmed }),
      });

      const data = await response.json();

      if (response.ok) {
        setResult({ shortUrl: data.short_url, originalUrl: data.original_url });
        return;
      }

      if (response.status === 429) {
        addToast(
          "warning",
          "Whoa there! Rate limit exceeded.",
          "You've made too many requests. Please wait a minute before trying again."
        );
        return;
      }

      if (response.status === 422) {
        addToast(
          "error",
          "Invalid URL",
          "Please enter a valid URL including the protocol (e.g. https://example.com)."
        );
        return;
      }

      // Generic API error
      addToast(
        "error",
        "Something went wrong",
        data?.detail?.message || data?.detail || "An unexpected error occurred. Please try again."
      );
    } catch {
      addToast(
        "error",
        "Connection failed",
        "Unable to reach the server. Make sure the backend is running on localhost:8000."
      );
    } finally {
      setIsLoading(false);
    }
  }, [url, addToast]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter" && !isLoading) handleShorten();
    },
    [handleShorten, isLoading]
  );

  const isValidEnough = url.trim().length > 0;

  return (
    <>
      {/* Global styles injected as a style tag */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');

        *, *::before, *::after { box-sizing: border-box; }

        body {
          margin: 0;
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          background-color: #0A0C12;
          color: #E2E8F0;
          -webkit-font-smoothing: antialiased;
        }

        @keyframes slide-in {
          from { opacity: 0; transform: translateX(1rem); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes fade-up {
          from { opacity: 0; transform: translateY(0.75rem); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes glow-pulse {
          0%, 100% { opacity: 0.5; }
          50%       { opacity: 1; }
        }

        .animate-slide-in  { animation: slide-in  0.3s cubic-bezier(0.16,1,0.3,1) both; }
        .animate-fade-up   { animation: fade-up   0.4s cubic-bezier(0.16,1,0.3,1) both; }
        .animate-spin-icon { animation: spin 0.8s linear infinite; }

        .input-glow-ring:focus-within {
          box-shadow:
            0 0 0 1px rgba(99,102,241,0.5),
            0 0 24px rgba(99,102,241,0.15);
        }

        /* Grid dot background */
        .dot-bg {
          background-image: radial-gradient(circle, rgba(99,102,241,0.08) 1px, transparent 1px);
          background-size: 28px 28px;
        }
      `}</style>

      {/* Toast layer */}
      <Toast toasts={toasts} removeToast={removeToast} />

      {/* Page */}
      <div className="dot-bg min-h-screen flex flex-col items-center justify-center px-4 py-16">

        {/* Ambient glow blobs */}
        <div
          aria-hidden
          style={{
            position: "fixed",
            top: "10%",
            left: "50%",
            transform: "translateX(-50%)",
            width: "600px",
            height: "300px",
            background: "radial-gradient(ellipse, rgba(99,102,241,0.07) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <div className="w-full max-w-2xl flex flex-col gap-10">

          {/* ── Hero ── */}
          <header className="text-center flex flex-col items-center gap-4">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold tracking-wide">
              <span
                style={{
                  display: "inline-block",
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: "#6366F1",
                  animation: "glow-pulse 2s ease-in-out infinite",
                  boxShadow: "0 0 6px #6366F1",
                }}
              />
              Distributed Microservice · Snowflake IDs · Redis Rate Limiting
            </div>

            {/* Headline */}
            <h1
              style={{
                margin: 0,
                fontSize: "clamp(2rem, 6vw, 3.25rem)",
                fontWeight: 900,
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
                color: "#F8FAFC",
              }}
            >
              Shorten any URL.{" "}
              <span
                style={{
                  background: "linear-gradient(135deg, #818CF8 0%, #A78BFA 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Instantly.
              </span>
            </h1>

            <p
              style={{
                margin: 0,
                fontSize: "1rem",
                lineHeight: 1.7,
                color: "#64748B",
                maxWidth: "34ch",
              }}
            >
              Powered by a production-grade distributed backend with
              sliding-window rate limiting and sub-millisecond Redis caching.
            </p>
          </header>

          {/* ── Input Area ── */}
          <div className="flex flex-col gap-4">
            <div
              className="input-glow-ring flex items-center gap-2 p-2 rounded-2xl border border-slate-700/60 bg-[#131620] transition-all duration-300"
            >
              {/* URL Icon */}
              <div className="pl-3 shrink-0">
                <Link2 size={18} className="text-slate-500" />
              </div>

              {/* Input */}
              <input
                ref={inputRef}
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="https://your-very-long-url.com/goes/here"
                spellCheck={false}
                autoComplete="off"
                style={{
                  flex: 1,
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  fontSize: "0.9375rem",
                  color: "#E2E8F0",
                  padding: "0.625rem 0.25rem",
                  fontFamily: "inherit",
                }}
              />

              {/* Shorten Button */}
              <button
                onClick={handleShorten}
                disabled={isLoading || !isValidEnough}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.625rem 1.25rem",
                  borderRadius: "0.875rem",
                  border: "none",
                  cursor: isLoading || !isValidEnough ? "not-allowed" : "pointer",
                  fontSize: "0.875rem",
                  fontWeight: 700,
                  fontFamily: "inherit",
                  letterSpacing: "-0.01em",
                  whiteSpace: "nowrap",
                  transition: "all 0.2s ease",
                  opacity: !isValidEnough && !isLoading ? 0.45 : 1,
                  background:
                    isLoading || !isValidEnough
                      ? "linear-gradient(135deg, #4338CA, #6D28D9)"
                      : "linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)",
                  color: "#fff",
                  boxShadow: isValidEnough && !isLoading
                    ? "0 0 20px rgba(99,102,241,0.35), inset 0 1px 0 rgba(255,255,255,0.1)"
                    : "none",
                }}
                onMouseEnter={(e) => {
                  if (!isLoading && isValidEnough) {
                    e.currentTarget.style.transform = "translateY(-1px)";
                    e.currentTarget.style.boxShadow =
                      "0 0 28px rgba(99,102,241,0.5), inset 0 1px 0 rgba(255,255,255,0.1)";
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = isValidEnough && !isLoading
                    ? "0 0 20px rgba(99,102,241,0.35), inset 0 1px 0 rgba(255,255,255,0.1)"
                    : "none";
                }}
              >
                {isLoading ? (
                  <>
                    <Loader2 size={15} className="animate-spin-icon" />
                    Shortening…
                  </>
                ) : (
                  "Shorten →"
                )}
              </button>
            </div>

            {/* Helper text */}
            <p className="text-center text-xs text-slate-600">
              Paste any URL above and press{" "}
              <kbd
                style={{
                  padding: "1px 6px",
                  borderRadius: 5,
                  background: "#1E2130",
                  border: "1px solid #334155",
                  color: "#64748B",
                  fontFamily: "inherit",
                  fontSize: "0.6875rem",
                }}
              >
                Enter
              </kbd>{" "}
              — rate limited to 5 requests / min
            </p>
          </div>

          {/* ── Result Card ── */}
          {result && (
            <ResultCard
              shortUrl={result.shortUrl}
              originalUrl={result.originalUrl}
            />
          )}

          {/* ── Footer ── */}
          <footer className="text-center text-xs text-slate-700 mt-2">
            Built on FastAPI · Redis · MySQL · Twitter Snowflake IDs
          </footer>
        </div>
      </div>
    </>
  );
}