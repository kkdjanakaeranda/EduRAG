import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, User, Copy, Check, Info, ShieldCheck } from "lucide-react";
import CitationBox from "./CitationBox";

export default function ChatMessage({ message }) {
  const [copied, setCopied] = useState(false);

  const { type, text, confidenceScore, sources, timestamp } = message;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // System notification bubble
  if (type === "system") {
    return (
      <div className="flex justify-center my-3">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-800 text-xs text-slate-400 shadow-sm">
          <Info className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span dangerouslySetInnerHTML={{ __html: text }} />
        </div>
      </div>
    );
  }

  const isUser = type === "user";

  return (
    <div className={`flex gap-3 my-4 ${isUser ? "justify-end" : "justify-start"}`}>
      {/* AI Avatar */}
      {!isUser && (
        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-800 flex items-center justify-center text-white shrink-0 shadow-md shadow-indigo-600/20">
          <Bot className="w-4 h-4" />
        </div>
      )}

      {/* Message Bubble Body */}
      <div
        className={`max-w-[85%] md:max-w-[75%] rounded-2xl p-4 shadow-sm border ${
          isUser
            ? "bg-indigo-600 text-white border-indigo-500 rounded-br-xs"
            : "bg-slate-900/90 text-slate-200 border-slate-800 rounded-bl-xs"
        }`}
      >
        {/* User Text */}
        {isUser ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap font-sans">{text}</p>
        ) : (
          <div className="prose prose-invert prose-sm max-w-none text-slate-200 leading-relaxed">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
          </div>
        )}

        {/* AI Bottom Footer Bar (Confidence + Copy button + Citations) */}
        {!isUser && (
          <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              {confidenceScore !== undefined && confidenceScore !== null && (
                <div className="flex items-center gap-1.5 text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    Confidence:{" "}
                    <strong className="text-slate-300 font-mono">
                      {(confidenceScore * 100).toFixed(0)}%
                    </strong>
                  </span>
                </div>
              )}

              <button
                onClick={copyToClipboard}
                className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 ml-auto transition-colors"
                title="Copy answer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {/* Citations block */}
            {sources && sources.length > 0 && <CitationBox sources={sources} />}
          </div>
        )}
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0">
          <User className="w-4 h-4" />
        </div>
      )}
    </div>
  );
}
