import React, { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, FileText } from "lucide-react";

export default function CitationBox({ sources }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
      >
        <BookOpen className="w-3.5 h-3.5" />
        <span>
          {isOpen ? "Hide Context Sources" : "View Context Sources"} ({sources.length})
        </span>
        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {isOpen && (
        <div className="mt-2.5 space-y-2">
          {sources.map((src, idx) => {
            const similarityPercent = Math.round((src.score || 0) * 100);
            return (
              <div
                key={idx}
                className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-slate-300 flex items-center gap-1.5 truncate">
                    <FileText className="w-3 h-3 text-indigo-400 shrink-0" />
                    {src.filename || "Lecture Note"}
                    <span className="text-slate-500 font-normal">
                      (Chunk #{src.chunk_index})
                    </span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 font-mono text-[10px] border border-indigo-500/20">
                    {similarityPercent}% match
                  </span>
                </div>
                <p className="text-slate-400 text-[11px] leading-relaxed bg-slate-950/40 p-2 rounded border border-slate-900 font-sans italic whitespace-pre-wrap">
                  "{src.text?.trim()}"
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
