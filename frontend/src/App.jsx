import React, { useState, useEffect } from "react";
import {
  Sparkles,
  MessageCircle,
  Briefcase,
  Copy,
  Check,
  RotateCcw,
  Cpu,
  Activity,
  Languages,
  CornerDownRight,
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000";

const STARTER_PROMPTS = [
  "Kal ki meeting ka ",
  "Aaj thoda ",
  "Main ",
  "Is task ko ",
  "Thanks for ",
];

export default function App() {
  const [tone, setTone] = useState("CASUAL"); // "CASUAL" or "PROFESSIONAL"
  const [docTitle, setDocTitle] = useState("Team Standup & Client Follow-Up Draft");
  const [editorText, setEditorText] = useState("Kal ki meeting ka ");
  const [copied, setCopied] = useState(false);

  // Live BiGRU Telemetry State
  const [prediction, setPrediction] = useState({
    tone: "CASUAL",
    tone_token: "<TONE_CASUAL>",
    top_predictions: [],
    ghost_text: "",
    latency_ms: 0,
    stats: { word_count: 4, hindi_pct: 75, english_pct: 25 },
  });

  // Trigger Live Hinglish BiGRU Prediction on every keystroke or tone switch
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`${API_BASE}/api/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          tone,
          text: editorText,
        }),
      })
        .then((res) => res.json())
        .then((data) => setPrediction(data))
        .catch(() => {});
    }, 45);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [tone, editorText]);

  const acceptGhostText = () => {
    if (!prediction.ghost_text) return;
    setEditorText((prev) => prev + prediction.ghost_text + " ");
  };

  const insertWordChip = (word) => {
    setEditorText((prev) => {
      const trimmed =
        prev.endsWith(" ") || prev.endsWith("\n") || prev === ""
          ? prev
          : prev.replace(/\S+$/, "");
      return trimmed + word + " ";
    });
  };

  const handleKeyDown = (e) => {
    if (e.key === "Tab" && prediction.ghost_text) {
      e.preventDefault();
      acceptGhostText();
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(editorText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const isCasual = tone === "CASUAL";

  return (
    <div className="flex h-screen bg-[#fbfbfa] text-slate-900 overflow-hidden font-sans">
      {/* MAIN DISTRACTION-FREE EDITOR AREA */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Minimal Notion/Grammarly Top Bar */}
        <header className="h-14 bg-white/80 backdrop-blur border-b border-slate-200/80 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center text-white shadow-sm">
              <Languages className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 leading-tight">
                BhashaFlow AI
              </h1>
              <p className="text-[11px] text-slate-500">
                Hinglish &amp; Code-Mixed Smart Editor
              </p>
            </div>
          </div>

          {/* TONE SWITCHER (CASUAL VS PROFESSIONAL) */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80">
            <button
              onClick={() => setTone("CASUAL")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                isCasual
                  ? "bg-white text-amber-700 shadow-sm border border-slate-200/60"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Casual (WhatsApp / Slack)
            </button>

            <button
              onClick={() => setTone("PROFESSIONAL")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                !isCasual
                  ? "bg-white text-violet-700 shadow-sm border border-slate-200/60"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Professional (Email)
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditorText("")}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition"
              title="Clear Document"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Clear
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-1.5 rounded-lg transition shadow-sm"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Text
                </>
              )}
            </button>
          </div>
        </header>

        {/* Centered Notion-Style Writing Canvas */}
        <main className="flex-1 overflow-y-auto px-6 py-8">
          <div className="max-w-3xl mx-auto">
            {/* Quick Hinglish Starter Prompts */}
            <div className="flex items-center gap-2 flex-wrap mb-6">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Try Starters:
              </span>
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => setEditorText(prompt)}
                  className="text-xs px-2.5 py-1 rounded-full bg-white hover:bg-violet-50 text-slate-600 hover:text-violet-700 border border-slate-200 transition shadow-2xs"
                >
                  &ldquo;{prompt.trim()}...&rdquo;
                </button>
              ))}
            </div>

            {/* Paper Sheet */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-8 min-h-[440px] flex flex-col justify-between">
              <div>
                {/* Editable Notion-style Page Title */}
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="w-full text-2xl font-extrabold text-slate-900 tracking-tight bg-transparent focus:outline-none mb-2"
                  placeholder="Untitled Draft..."
                />

                <div className="flex items-center gap-3 text-xs text-slate-400 pb-5 mb-5 border-b border-slate-100">
                  <span
                    className={`inline-flex items-center gap-1 font-medium px-2 py-0.5 rounded-md ${
                      isCasual
                        ? "bg-amber-50 text-amber-700"
                        : "bg-violet-50 text-violet-700"
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    {isCasual ? "Casual Hinglish Mode" : "Formal Email Mode"}
                  </span>
                  <span>•</span>
                  <span>
                    Press{" "}
                    <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-[11px] font-mono text-slate-600">
                      Tab ⇥
                    </kbd>{" "}
                    to accept inline suggestion
                  </span>
                </div>

                {/* Dual-Layer Ghost-Text Smart Editor */}
                <div className="relative w-full h-64">
                  {/* Mirror Layer (Typed Text Transparent + Inline Grey Ghost Text) */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 text-base leading-8 font-sans whitespace-pre-wrap break-words pointer-events-none select-none"
                  >
                    <span className="text-transparent">{editorText}</span>
                    <span className="text-slate-400">{prediction.ghost_text}</span>
                  </div>

                  {/* Interactive Foreground Textarea */}
                  <textarea
                    value={editorText}
                    onChange={(e) => setEditorText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      prediction.ghost_text
                        ? ""
                        : "Hinglish mein type karna shuru karein (e.g., 'Kal ki meeting ka...')..."
                    }
                    className="relative z-10 w-full h-full text-base leading-8 font-sans bg-transparent text-slate-800 resize-none focus:outline-none"
                  />
                </div>
              </div>

              {/* Bottom Quick Chips & Accept Bar */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-slate-400 flex items-center gap-1 mr-1">
                    <CornerDownRight className="w-3.5 h-3.5" /> Suggestions:
                  </span>
                  {prediction.top_predictions.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => insertWordChip(item.word)}
                      className="text-xs px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-violet-50 hover:text-violet-700 text-slate-700 border border-slate-200 transition font-medium"
                    >
                      {item.word}
                    </button>
                  ))}
                </div>

                {prediction.ghost_text && (
                  <button
                    onClick={acceptGhostText}
                    className="text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white px-3 py-1.5 rounded-lg transition shadow-2xs"
                  >
                    Accept Phrase (Tab ⇥)
                  </button>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* RIGHT SIDEBAR: LIVE TOP-3 NEXT WORD PROBABILITIES & TELEMETRY */}
      <aside className="w-80 bg-white border-l border-slate-200 p-5 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
            <Cpu className="w-5 h-5 text-violet-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">BiGRU Live Engine</h2>
              <p className="text-xs text-slate-500">Code-Mixed Sequence Model</p>
            </div>
          </div>

          {/* Latency & Active Tone Control Token */}
          <div className="grid grid-cols-2 gap-2.5 my-4">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Latency
              </span>
              <span className="text-base font-mono font-bold text-emerald-600 flex items-center gap-1 mt-0.5">
                <Activity className="w-3.5 h-3.5" /> {prediction.latency_ms} ms
              </span>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Tone Prefix
              </span>
              <span className="text-[11px] font-mono font-bold text-violet-700 block mt-1.5 truncate">
                {prediction.tone_token}
              </span>
            </div>
          </div>

          {/* TOP-3 NEXT WORD PROBABILITIES (%) */}
          <div className="mt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Top-3 Next Word Probabilities
            </h3>
            <div className="space-y-3">
              {prediction.top_predictions.length > 0 ? (
                prediction.top_predictions.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-50/90 p-3 rounded-xl border border-slate-200/70"
                  >
                    <div className="flex justify-between items-center text-xs mb-1.5">
                      <span className="font-mono font-bold text-slate-800">
                        {idx + 1}. {item.word}
                      </span>
                      <span className="font-mono font-semibold text-violet-700">
                        {item.probability}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-violet-600 h-full rounded-full transition-all duration-150"
                        style={{ width: `${Math.min(100, item.probability)}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400 bg-slate-50 p-3 rounded-xl border border-dashed border-slate-200">
                  Start typing to view live softmax probabilities.
                </div>
              )}
            </div>
          </div>

          {/* Live Hinglish Code-Mix Meter */}
          <div className="mt-6 bg-slate-50 p-3.5 rounded-xl border border-slate-200/70">
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-2">
              <span>Code-Mix Ratio</span>
              <span className="font-mono text-slate-500">
                {prediction.stats?.word_count || 0} words
              </span>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden flex bg-slate-200">
              <div
                className="bg-amber-500 h-full transition-all duration-200"
                style={{ width: `${prediction.stats?.hindi_pct || 0}%` }}
                title="Hindi Romanized Tokens"
              />
              <div
                className="bg-violet-600 h-full transition-all duration-200"
                style={{ width: `${prediction.stats?.english_pct || 0}%` }}
                title="English Tokens"
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500 mt-1.5 font-mono">
              <span>Hindi: {prediction.stats?.hindi_pct || 0}%</span>
              <span>English: {prediction.stats?.english_pct || 0}%</span>
            </div>
          </div>
        </div>

        <div className="bg-violet-50/70 border border-violet-200/70 rounded-xl p-3 text-xs text-slate-600 leading-relaxed">
          <span className="text-violet-900 font-bold block mb-0.5">
            Model Architecture:
          </span>
          2-Layer Bidirectional GRU conditioned on tone control tokens for Romanized Hindi-English sequence prediction.
        </div>
      </aside>
    </div>
  );
}