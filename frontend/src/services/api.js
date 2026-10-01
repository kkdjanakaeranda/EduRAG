const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

async function handleResponse(response) {
  if (!response.ok) {
    let errorMsg = "An error occurred";
    try {
      const data = await response.json();
      if (typeof data.detail === "string") {
        errorMsg = data.detail;
      } else if (data.detail?.message) {
        errorMsg = data.detail.message;
      } else if (Array.isArray(data.detail)) {
        errorMsg = data.detail.map(d => d.msg).join(", ");
      }
    } catch {
      errorMsg = `Server error (${response.status})`;
    }
    throw new Error(errorMsg);
  }
  return response.json();
}

export const api = {
  // Check Health
  async getHealth() {
    try {
      const response = await fetch(`${API_BASE}/health`);
      return await response.json();
    } catch {
      return { status: "OFFLINE" };
    }
  },

  // Sessions
  async getSessions() {
    const res = await fetch(`${API_BASE}/sessions/`);
    return handleResponse(res);
  },

  async createSession(sessionName = "New Chat") {
    const res = await fetch(`${API_BASE}/sessions/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_name: sessionName }),
    });
    return handleResponse(res);
  },

  async deleteSession(sessionId) {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}`, {
      method: "DELETE",
    });
    return handleResponse(res);
  },

  async getSessionHistory(sessionId) {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/history`);
    return handleResponse(res);
  },

  async getSessionDocuments(sessionId) {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/documents`);
    return handleResponse(res);
  },

  // Upload PDF Document
  async uploadDocument(file, sessionId, subjectName = "General") {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("subject_name", subjectName);
    if (sessionId) {
      formData.append("session_id", sessionId);
    }
    const res = await fetch(`${API_BASE}/upload/`, {
      method: "POST",
      body: formData,
    });
    return handleResponse(res);
  },

  // Ask Question
  async askQuestion(questionText, sessionId, answerMode = "short_note", documentId = null) {
    const payload = {
      question: questionText,
      answer_mode: answerMode,
      document_id: documentId,
      session_id: sessionId,
    };
    const res = await fetch(`${API_BASE}/ask/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  // Analytics
  async getAnalyticsSummary() {
    const res = await fetch(`${API_BASE}/analytics/summary`);
    return handleResponse(res);
  },

  async getRecentQuestions() {
    const res = await fetch(`${API_BASE}/analytics/recent-questions`);
    return handleResponse(res);
  },

  async getLowConfidenceAnswers() {
    const res = await fetch(`${API_BASE}/analytics/low-confidence`);
    return handleResponse(res);
  },
};
