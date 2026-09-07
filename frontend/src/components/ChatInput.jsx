import React, { useState, useRef } from "react";
import { Paperclip, Send, X, FileText, Loader2, Sparkles } from "lucide-react";

const ANSWER_MODES = [
  { id: "short_note", label: "Short Note" },
  { id: "2_marks", label: "2 Marks" },
  { id: "5_marks", label: "5 Marks" },
  { id: "10_marks", label: "10 Marks" },
  { id: "definition", label: "Definition" },
  { id: "essay", label: "Essay" },
];

export default function ChatInput({
  onSendMessage,
  onAttachFile,
  answerMode,
  setAnswerMode,
  isSending,
  isUploading,
  stagedFile,
  setStagedFile,
}) {
  const [text, setText] = useState("");
  const fileInputRef = useRef(null);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!text.trim() || isSending) return;
    onSendMessage(text);
    setText("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      onAttachFile(file);
      e.target.value = "";
    }
  };

  return (
    <div className="p-4 border-t border-brand-border bg-brand-dark/95 backdrop-blur">
      {/* Answer Mode Selector Pills */}
      <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto pb-1 no-scrollbar">
        <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1 shrink-0 mr-1">
          <Sparkles className="w-3 h-3 text-indigo-400" /> Mode:
        </span>
        {ANSWER_MODES.map((mode) => (
          <button
            key={mode.id}
            onClick={() => setAnswerMode(mode.id)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all shrink-0 ${
              answerMode === mode.id
                ? "bg-indigo-600/30 text-indigo-300 border border-indigo-500/50 shadow-sm"
                : "bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200 hover:border-slate-700"
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {/* Staged File Indicator */}
      {stagedFile && (
        <div className="mb-2.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-xs text-indigo-300">
          <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
          <span className="font-medium truncate max-w-xs">{stagedFile.name}</span>
          <button
            onClick={() => setStagedFile(null)}
            className="p-0.5 hover:bg-indigo-500/20 rounded text-slate-400 hover:text-indigo-200 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Input Form Container */}
      <form
        onSubmit={handleSubmit}
        className="relative flex items-end gap-2 bg-slate-900 border border-slate-800 focus-within:border-indigo-500/60 rounded-2xl p-2 transition-all shadow-inner"
      >
        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="application/pdf,.txt,.md,.docx"
          className="hidden"
        />

        {/* Attachment Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="p-2.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-xl transition-colors shrink-0 disabled:opacity-50"
          title="Attach PDF Notes or Document"
        >
          {isUploading ? (
            <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
          ) : (
            <Paperclip className="w-5 h-5" />
          )}
        </button>

        {/* Text Area */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything about your uploaded notes..."
          rows={1}
          className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none resize-none py-2 px-1 max-h-32 min-h-[40px] font-sans"
        />

        {/* Send Button */}
        <button
          type="submit"
          disabled={!text.trim() || isSending}
          className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl transition-all shrink-0 shadow-md shadow-indigo-600/30"
          title="Send message"
        >
          {isSending ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </button>
      </form>
    </div>
  );
}
