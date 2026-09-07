import React, { useState, useEffect } from "react";
import { api } from "../services/api";
import {
  FileCheck2,
  HelpCircle,
  AlertTriangle,
  RefreshCw,
  Clock,
  BookOpen,
  CheckCircle2,
} from "lucide-react";

export default function AnalyticsView() {
  const [summary, setSummary] = useState(null);
  const [recentQuestions, setRecentQuestions] = useState([]);
  const [lowConfidence, setLowConfidence] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [sumRes, recRes, lowRes] = await Promise.all([
        api.getAnalyticsSummary(),
        api.getRecentQuestions(),
        api.getLowConfidenceAnswers(),
      ]);
      setSummary(sumRes);
      setRecentQuestions(recRes);
      setLowConfidence(lowRes);
    } catch (err) {
      setError(err.message || "Failed to load analytics metrics.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8 max-w-7xl mx-auto w-full space-y-8">
      {/* Top Title Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Analytics & Insights
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Overview of lecture notes coverage, question activity, and model confidence scores.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={isLoading}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-medium text-slate-300 hover:text-white hover:border-slate-700 transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {/* Summary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Total Documents */}
        <div className="p-5 rounded-2xl bg-brand-card border border-brand-border flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Uploaded Documents
            </span>
            <div className="text-3xl font-extrabold text-white font-mono">
              {isLoading ? "-" : summary?.total_uploaded_documents ?? 0}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <FileCheck2 className="w-6 h-6" />
          </div>
        </div>

        {/* Total Questions Asked */}
        <div className="p-5 rounded-2xl bg-brand-card border border-brand-border flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Total Questions Asked
            </span>
            <div className="text-3xl font-extrabold text-white font-mono">
              {isLoading ? "-" : summary?.total_questions_asked ?? 0}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <HelpCircle className="w-6 h-6" />
          </div>
        </div>

        {/* Low Confidence Alert Count */}
        <div className="p-5 rounded-2xl bg-brand-card border border-brand-border flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Low Confidence Answers
            </span>
            <div className="text-3xl font-extrabold text-white font-mono">
              {isLoading ? "-" : lowConfidence.length}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Grid Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Questions Panel */}
        <div className="p-6 rounded-2xl bg-brand-card border border-brand-border flex flex-col space-y-4">
          <div className="flex items-center gap-2 text-base font-semibold text-white">
            <Clock className="w-5 h-5 text-indigo-400" />
            <h2>Recent Queries</h2>
          </div>

          <div className="flex-1 space-y-3">
            {isLoading ? (
              <div className="py-8 text-center text-sm text-slate-500">Loading recent questions...</div>
            ) : recentQuestions.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">No questions asked yet.</div>
            ) : (
              recentQuestions.map((q, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex flex-col gap-1.5 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-sm font-medium text-slate-200 leading-snug">
                      {q.question_text}
                    </span>
                    {q.confidence_score !== null && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 shrink-0">
                        {(q.confidence_score * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <BookOpen className="w-3 h-3 text-slate-400" />
                      {q.original_filename || "All documents"}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Low Confidence Answers Alert Panel */}
        <div className="p-6 rounded-2xl bg-brand-card border border-brand-border flex flex-col space-y-4">
          <div className="flex items-center gap-2 text-base font-semibold text-white">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <h2>Low Confidence Alerts</h2>
          </div>

          <div className="flex-1 space-y-3">
            {isLoading ? (
              <div className="py-8 text-center text-sm text-slate-500">Checking confidence logs...</div>
            ) : lowConfidence.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                <span>All recent questions have high retrieval confidence scores!</span>
              </div>
            ) : (
              lowConfidence.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-amber-300">
                      {item.question_text}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold">
                      Confidence: {item.confidence_score}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed bg-slate-900/60 p-2 rounded border border-slate-800">
                    {item.answer_text}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
