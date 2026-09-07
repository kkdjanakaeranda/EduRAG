import React, { useState } from "react";
import { Plus, MessageSquare, Trash2, Search, FileText, ChevronLeft, ChevronRight } from "lucide-react";

export default function Sidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
  isCreating,
  isCollapsed,
  setIsCollapsed,
}) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredSessions = sessions.filter((s) =>
    s.session_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <aside
      className={`relative border-r border-brand-border bg-brand-sidebar flex flex-col transition-all duration-300 z-30 ${
        isCollapsed ? "w-16" : "w-72"
      }`}
    >
      {/* Toggle button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3.5 top-5 w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center shadow-md transition-colors z-40"
        title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      <div className="p-3 flex flex-col gap-3">
        {/* New Chat Button */}
        <button
          onClick={onCreateSession}
          disabled={isCreating}
          className={`w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition-all disabled:opacity-50 ${
            isCollapsed ? "px-0" : ""
          }`}
          title="Create New Chat"
        >
          <Plus className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>{isCreating ? "Creating..." : "New Chat"}</span>}
        </button>

        {/* Search input (visible when expanded) */}
        {!isCollapsed && sessions.length > 3 && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search chats..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
            />
          </div>
        )}
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-2 py-1 space-y-1">
        {!isCollapsed && (
          <div className="px-2 py-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Recent Conversations
          </div>
        )}

        {filteredSessions.length === 0 ? (
          !isCollapsed && (
            <div className="px-3 py-6 text-center text-xs text-slate-500">
              No conversations found.
            </div>
          )
        ) : (
          filteredSessions.map((session) => {
            const isActive = session.session_id === activeSessionId;
            return (
              <div
                key={session.session_id}
                onClick={() => onSelectSession(session.session_id)}
                className={`group relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                  isActive
                    ? "bg-indigo-600/15 text-indigo-300 border border-indigo-500/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                }`}
                title={session.session_name}
              >
                <MessageSquare
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? "text-indigo-400" : "text-slate-500 group-hover:text-slate-300"
                  }`}
                />

                {!isCollapsed && (
                  <>
                    <span className="truncate flex-1 font-normal">
                      {session.session_name}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (
                          confirm(
                            `Delete conversation "${session.session_name}"? All associated history will be removed.`
                          )
                        ) {
                          onDeleteSession(session.session_id);
                        }
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 rounded transition-opacity"
                      title="Delete chat"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer information */}
      {!isCollapsed && (
        <div className="p-3 border-t border-brand-border text-[11px] text-slate-500 flex items-center justify-between">
          <span>EduRAG+ v1.0</span>
          <span className="flex items-center gap-1">
            <FileText className="w-3 h-3" /> MySQL Grounded
          </span>
        </div>
      )}
    </aside>
  );
}
