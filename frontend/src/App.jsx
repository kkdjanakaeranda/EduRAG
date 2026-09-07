import React, { useState, useEffect, useRef } from "react";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import ChatMessage from "./components/ChatMessage";
import ChatInput from "./components/ChatInput";
import AnalyticsView from "./components/AnalyticsView";
import { api } from "./services/api";
import { Sparkles, FileText, Upload, AlertCircle, Bot } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState("chat");
  const [isServerOnline, setIsServerOnline] = useState(true);

  // Sessions state
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(
    () => Number(localStorage.getItem("active_session_id")) || null
  );
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Active chat state
  const [messages, setMessages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [answerMode, setAnswerMode] = useState("short_note");

  // Input states
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [stagedFile, setStagedFile] = useState(null);
  const [errorBanner, setErrorBanner] = useState(null);

  const chatFeedRef = useRef(null);

  // Scroll to bottom of chat
  const scrollToBottom = () => {
    if (chatFeedRef.current) {
      chatFeedRef.current.scrollTop = chatFeedRef.current.scrollHeight;
    }
  };

  // Check server health
  useEffect(() => {
    const checkHealth = async () => {
      const res = await api.getHealth();
      setIsServerOnline(res.status === "OK");
    };
    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  // Load Sessions
  const loadSessions = async (preferId = null) => {
    try {
      const data = await api.getSessions();
      setSessions(data);

      if (data.length === 0) {
        setActiveSessionId(null);
        localStorage.removeItem("active_session_id");
        setMessages([]);
        setDocuments([]);
        return;
      }

      let targetId = preferId || activeSessionId;
      const exists = data.some((s) => s.session_id === targetId);
      if (!exists) {
        targetId = data[0].session_id;
      }

      setActiveSessionId(targetId);
      localStorage.setItem("active_session_id", targetId);
    } catch (err) {
      console.error("Failed to load sessions:", err);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  // Load History & Documents when activeSessionId changes
  useEffect(() => {
    if (!activeSessionId) return;

    const loadSessionData = async () => {
      setIsLoadingHistory(true);
      setErrorBanner(null);
      try {
        const [history, docs] = await Promise.all([
          api.getSessionHistory(activeSessionId),
          api.getSessionDocuments(activeSessionId),
        ]);

        setDocuments(docs);

        // Format history into UI message items
        const formatted = [];

        if (docs.length === 0 && history.length === 0) {
          formatted.push({
            id: "welcome",
            type: "system",
            text: "Welcome to your chat workspace! Attach lecture PDF notes using the 📎 icon below to begin asking questions grounded in your course materials.",
          });
        } else {
          docs.forEach((doc) => {
            formatted.push({
              id: `doc-${doc.document_id}`,
              type: "system",
              text: `Attached notes document: <strong>${doc.file_name}</strong>`,
            });
          });

          history.forEach((h) => {
            formatted.push({
              id: `q-${h.qa_id}`,
              type: "user",
              text: h.question_text,
            });
            if (h.answer_text) {
              formatted.push({
                id: `a-${h.qa_id}`,
                type: "ai",
                text: h.answer_text,
                confidenceScore: h.confidence_score,
                timestamp: h.created_at,
              });
            }
          });
        }

        setMessages(formatted);
        setTimeout(scrollToBottom, 100);
      } catch (err) {
        setErrorBanner(`Failed to load chat data: ${err.message}`);
      } finally {
        setIsLoadingHistory(false);
      }
    };

    loadSessionData();
  }, [activeSessionId]);

  // Create New Session
  const handleCreateSession = async () => {
    setIsCreatingSession(true);
    try {
      const sessionName = `Chat ${new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })}`;
      const newSession = await api.createSession(sessionName);
      await loadSessions(newSession.session_id);
    } catch (err) {
      alert(`Could not create session: ${err.message}`);
    } finally {
      setIsCreatingSession(false);
    }
  };

  // Delete Session
  const handleDeleteSession = async (sessionId) => {
    try {
      await api.deleteSession(sessionId);
      if (activeSessionId === sessionId) {
        setActiveSessionId(null);
        localStorage.removeItem("active_session_id");
      }
      loadSessions();
    } catch (err) {
      alert(`Could not delete session: ${err.message}`);
    }
  };

  // Upload PDF Handler
  const handleAttachFile = async (file) => {
    if (!activeSessionId) {
      alert("Please create or select a chat session before uploading notes.");
      return;
    }

    setIsUploading(true);
    const tempId = Date.now();
    setMessages((prev) => [
      ...prev,
      {
        id: `system-uploading-${tempId}`,
        type: "system",
        text: `Indexing document <strong>${file.name}</strong>... Please wait.`,
      },
    ]);
    setTimeout(scrollToBottom, 50);

    try {
      const data = await api.uploadDocument(file, activeSessionId);
      setMessages((prev) => [
        ...prev,
        {
          id: `system-success-${tempId}`,
          type: "system",
          text: `Successfully indexed <strong>${file.name}</strong> (${data.chunks_created} vectors generated).`,
        },
      ]);

      // Refresh documents
      const docs = await api.getSessionDocuments(activeSessionId);
      setDocuments(docs);
      loadSessions(activeSessionId);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `system-err-${tempId}`,
          type: "system",
          text: `<span className="text-rose-400">Failed to process ${file.name}: ${err.message}</span>`,
        },
      ]);
    } finally {
      setIsUploading(false);
      setTimeout(scrollToBottom, 100);
    }
  };

  // Send Question Handler
  const handleSendMessage = async (text) => {
    if (!activeSessionId) {
      // Auto-create a session if none selected
      const newSess = await api.createSession("New Conversation");
      setActiveSessionId(newSess.session_id);
      localStorage.setItem("active_session_id", newSess.session_id);
    }

    const userMsgId = Date.now();
    setMessages((prev) => [
      ...prev,
      {
        id: `user-${userMsgId}`,
        type: "user",
        text,
      },
    ]);
    setIsSending(true);
    setTimeout(scrollToBottom, 50);

    try {
      const data = await api.askQuestion(text, activeSessionId, answerMode);

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${userMsgId}`,
          type: "ai",
          text: data.answer,
          confidenceScore: data.confidence_score,
          sources: data.sources,
        },
      ]);

      if (data.session_name) {
        loadSessions(activeSessionId);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${userMsgId}`,
          type: "system",
          text: `<span className="text-rose-400 font-semibold">Error: ${err.message}</span>`,
        },
      ]);
    } finally {
      setIsSending(false);
      setTimeout(scrollToBottom, 100);
    }
  };

  const activeSessionObj = sessions.find((s) => s.session_id === activeSessionId);

  return (
    <div className="flex flex-col h-screen bg-brand-dark text-slate-100 overflow-hidden font-sans">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isServerOnline={isServerOnline}
      />

      {/* Main Workspace Body */}
      {activeTab === "chat" ? (
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <Sidebar
            sessions={sessions}
            activeSessionId={activeSessionId}
            onSelectSession={(id) => {
              setActiveSessionId(id);
              localStorage.setItem("active_session_id", id);
            }}
            onCreateSession={handleCreateSession}
            onDeleteSession={handleDeleteSession}
            isCreating={isCreatingSession}
            isCollapsed={isSidebarCollapsed}
            setIsCollapsed={setIsSidebarCollapsed}
          />

          {/* Chat Workspace Section */}
          <section className="flex-1 flex flex-col bg-brand-dark relative overflow-hidden">
            {/* Header Header Bar */}
            <div className="h-14 border-b border-brand-border bg-brand-sidebar/40 px-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h1 className="font-semibold text-sm text-white truncate max-w-md">
                  {activeSessionObj?.session_name || "Select or start a chat"}
                </h1>
                {documents.length > 0 && (
                  <div className="hidden md:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300">
                    <FileText className="w-3 h-3 text-indigo-400" />
                    <span>
                      {documents.length} Note{documents.length > 1 ? "s" : ""} Attached
                    </span>
                  </div>
                )}
              </div>

              {documents.length > 0 && (
                <div className="text-xs text-slate-400 truncate max-w-xs font-mono">
                  {documents.map((d) => d.file_name).join(", ")}
                </div>
              )}
            </div>

            {/* Error Banner if any */}
            {errorBanner && (
              <div className="bg-rose-500/10 border-b border-rose-500/20 px-4 py-2 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{errorBanner}</span>
              </div>
            )}

            {/* Chat Messages Feed */}
            <div
              ref={chatFeedRef}
              className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 max-w-4xl w-full mx-auto"
            >
              {isLoadingHistory ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-500 text-sm gap-2">
                  <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  <span>Loading workspace notes & history...</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6 text-slate-400 space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-inner">
                    <Bot className="w-8 h-8" />
                  </div>
                  <div className="space-y-1 max-w-md">
                    <h3 className="text-lg font-semibold text-white">
                      EduRAG+ Academic Assistant
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Upload your lecture slides or textbook PDFs to generate exam-ready answers, notes, and definitions grounded in your materials.
                    </p>
                  </div>
                </div>
              ) : (
                messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
              )}

              {/* Typing Loader Indicator */}
              {isSending && (
                <div className="flex gap-3 my-4 justify-start">
                  <div className="w-8 h-8 rounded-xl bg-indigo-700 flex items-center justify-center text-white shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" />
                    <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.2s]" />
                    <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.4s]" />
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Input Area */}
            <div className="max-w-4xl w-full mx-auto">
              <ChatInput
                onSendMessage={handleSendMessage}
                onAttachFile={handleAttachFile}
                answerMode={answerMode}
                setAnswerMode={setAnswerMode}
                isSending={isSending}
                isUploading={isUploading}
                stagedFile={stagedFile}
                setStagedFile={setStagedFile}
              />
            </div>
          </section>
        </div>
      ) : (
        /* Analytics View */
        <AnalyticsView />
      )}
    </div>
  );
}
