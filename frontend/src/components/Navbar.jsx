import React from "react";
import { GraduationCap, MessageSquare, BarChart3, Radio } from "lucide-react";

export default function Navbar({ activeTab, setActiveTab, isServerOnline }) {
  return (
    <header className="h-16 border-b border-brand-border bg-brand-dark/95 backdrop-blur sticky top-0 z-40 px-4 md:px-6 flex items-center justify-between">
      {/* Brand Logo */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <GraduationCap className="w-5 h-5 text-white" />
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-lg leading-none tracking-tight text-white flex items-center gap-1.5">
            EduRAG<span className="text-indigo-400 font-extrabold">+</span>
          </span>
          <span className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">
            AI Academic Assistant
          </span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800">
        <button
          onClick={() => setActiveTab("chat")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === "chat"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
              : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Chat Workspace</span>
        </button>

        <button
          onClick={() => setActiveTab("analytics")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === "analytics"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
              : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Analytics</span>
        </button>
      </nav>

      {/* Server Status Badge */}
      <div className="hidden sm:flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800">
        <Radio className={`w-3.5 h-3.5 ${isServerOnline ? "text-emerald-400 animate-pulse" : "text-rose-500"}`} />
        <span className={isServerOnline ? "text-slate-300" : "text-rose-400"}>
          {isServerOnline ? "Backend Connected" : "Backend Offline"}
        </span>
      </div>
    </header>
  );
}
