const API_BASE = "http://127.0.0.1:8000";

// Global Session State
let activeSessionId = localStorage.getItem("active_session_id") 
    ? Number(localStorage.getItem("active_session_id")) 
    : null;

function showMessage(element, message, isError = false) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("error", isError);
    element.classList.remove("muted");
}

async function readApiError(response) {
    try {
        const data = await response.json();
        if (typeof data.detail === "string") {
            return data.detail;
        }
        if (data.detail?.message) {
            return data.detail.message;
        }
        return "Something went wrong.";
    } catch {
        return "Something went wrong.";
    }
}

// Populate Sessions Dropdown on Upload Page
async function populateUploadSessions() {
    const uploadSessionSelect = document.getElementById("uploadSessionSelect");
    if (!uploadSessionSelect) return;

    try {
        const response = await fetch(`${API_BASE}/sessions/`);
        if (!response.ok) throw new Error("Could not load sessions.");
        const sessions = await response.json();

        // Clear existing dynamic options (keep first "Global" option)
        uploadSessionSelect.innerHTML = '<option value="">Global (No Session)</option>';

        sessions.forEach(session => {
            const option = document.createElement("option");
            option.value = session.session_id;
            option.textContent = session.session_name;
            if (activeSessionId === session.session_id) {
                option.selected = true;
            }
            uploadSessionSelect.appendChild(option);
        });
    } catch (err) {
        console.error("Error loading sessions for upload dropdown:", err);
    }
}

// Upload Form Handler
const uploadForm = document.getElementById("uploadForm");
if (uploadForm) {
    // Populate session dropdown immediately on load
    populateUploadSessions();

    uploadForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const result = document.getElementById("uploadResult");
        const fileInput = document.getElementById("pdfFile");
        const subjectName = document.getElementById("subjectName").value || "General";
        const sessionSelect = document.getElementById("uploadSessionSelect");
        const sessionId = sessionSelect ? sessionSelect.value : "";

        if (!fileInput.files.length) {
            showMessage(result, "Please choose a PDF file.", true);
            return;
        }

        const formData = new FormData();
        formData.append("file", fileInput.files[0]);
        formData.append("subject_name", subjectName);
        if (sessionId) {
            formData.append("session_id", sessionId);
            // Save last used session
            localStorage.setItem("active_session_id", sessionId);
        }

        showMessage(result, "Uploading and indexing PDF. This may take a moment...");

        try {
            const response = await fetch(`${API_BASE}/upload/`, {
                method: "POST",
                body: formData,
            });

            if (!response.ok) {
                throw new Error(await readApiError(response));
            }

            const data = await response.json();
            showMessage(
                result,
                `Uploaded successfully.\nDocument ID: ${data.document_id}\nChunks created: ${data.chunks_created}`
            );
            uploadForm.reset();
            if (sessionSelect) populateUploadSessions(); // Refresh select select list
        } catch (error) {
            showMessage(result, error.message, true);
        }
    });
}

// Session Management on Ask Page
const sessionListContainer = document.getElementById("sessionList");
const activeSessionIndicator = document.getElementById("activeSessionIndicator");
const sessionHistoryList = document.getElementById("sessionHistoryList");

async function loadSessionsList() {
    if (!sessionListContainer) return;

    try {
        const response = await fetch(`${API_BASE}/sessions/`);
        if (!response.ok) throw new Error("Could not load sessions.");
        const sessions = await response.json();

        if (sessions.length === 0) {
            sessionListContainer.innerHTML = '<p class="muted" style="font-size: 0.85rem;">No sessions created yet.</p>';
            activeSessionId = null;
            localStorage.removeItem("active_session_id");
            updateActiveSessionUI(null);
            return;
        }

        // Render sessions
        sessionListContainer.innerHTML = sessions.map(session => {
            const isActive = session.session_id === activeSessionId;
            return `
                <div class="list-item" style="padding: 10px 12px; display: flex; align-items: center; justify-content: space-between; border-color: ${isActive ? 'var(--accent)' : 'var(--border-color)'}; background: ${isActive ? 'rgba(79, 70, 229, 0.08)' : 'rgba(15, 23, 42, 0.25)'}; cursor: pointer;" onclick="selectSession(${session.session_id}, '${session.session_name.replace(/'/g, "\\'")}')">
                    <span style="font-weight: ${isActive ? '700' : '500'}; color: ${isActive ? 'var(--text-primary)' : 'var(--text-secondary)'}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 170px;">
                        ${session.session_name}
                    </span>
                    <button class="button" style="min-height: 24px; padding: 2px 8px; font-size: 0.75rem; background: rgba(239, 68, 68, 0.1); color: var(--danger); border: 1px solid rgba(239, 68, 68, 0.2);" onclick="event.stopPropagation(); deleteSession(${session.session_id})">
                        Delete
                    </button>
                </div>
            `;
        }).join("");

        // Sync active session UI if session is in list
        const activeSession = sessions.find(s => s.session_id === activeSessionId);
        if (activeSession) {
            updateActiveSessionUI(activeSession.session_name);
        } else {
            // Auto-select first session if none selected
            selectSession(sessions[0].session_id, sessions[0].session_name);
        }
    } catch (err) {
        sessionListContainer.innerHTML = `<p class="error">${err.message}</p>`;
    }
}

function updateActiveSessionUI(name) {
    if (!activeSessionIndicator) return;
    if (name) {
        activeSessionIndicator.textContent = name;
        activeSessionIndicator.style.background = 'rgba(6, 182, 212, 0.1)';
        activeSessionIndicator.style.borderColor = 'rgba(6, 182, 212, 0.25)';
        loadSessionHistory(activeSessionId);
    } else {
        activeSessionIndicator.textContent = "No active session selected";
        activeSessionIndicator.style.background = 'rgba(255, 255, 255, 0.02)';
        activeSessionIndicator.style.borderColor = 'var(--border-color)';
        if (sessionHistoryList) {
            sessionHistoryList.innerHTML = '<p class="muted" style="font-size: 0.85rem;">Create a session or select one to begin.</p>';
        }
    }
}

async function selectSession(id, name) {
    activeSessionId = id;
    localStorage.setItem("active_session_id", id);
    // Refresh lists
    loadSessionsList();
}

async function deleteSession(id) {
    if (!confirm("Are you sure you want to delete this session? All associated documents and Q&A history will be deleted.")) return;

    try {
        const response = await fetch(`${API_BASE}/sessions/${id}`, { method: "DELETE" });
        if (!response.ok) throw new Error("Could not delete session.");
        
        if (activeSessionId === id) {
            activeSessionId = null;
            localStorage.removeItem("active_session_id");
        }
        loadSessionsList();
    } catch (err) {
        alert(err.message);
    }
}

async function loadSessionHistory(sessionId) {
    if (!sessionHistoryList) return;

    try {
        const response = await fetch(`${API_BASE}/sessions/${sessionId}/history`);
        if (!response.ok) throw new Error("Could not load history.");
        const history = await response.json();

        if (history.length === 0) {
            sessionHistoryList.innerHTML = '<p class="muted" style="font-size: 0.85rem;">No conversation history in this session yet.</p>';
            return;
        }

        sessionHistoryList.innerHTML = history.map(item => `
            <div class="list-item" style="padding: 12px; background: rgba(15, 23, 42, 0.15);">
                <strong style="font-size: 0.9rem; color: var(--text-primary);">Q: ${item.question_text}</strong>
                <p style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 4px; border-top: 1px dashed rgba(255, 255, 255, 0.05); padding-top: 4px; white-space: pre-wrap;">
                    A: ${item.answer_text || "(No answer generated)"}
                </p>
                <div style="display: flex; gap: 8px; font-size: 0.75rem; color: var(--text-muted); margin-top: 4px;">
                    <span>Mode: ${item.answer_mode}</span>
                    <span>Confidence: ${item.confidence_score !== null ? item.confidence_score.toFixed(2) : "n/a"}</span>
                </div>
            </div>
        `).join("");
        
        // Auto scroll to bottom
        sessionHistoryList.scrollTop = sessionHistoryList.scrollHeight;
    } catch (err) {
        sessionHistoryList.innerHTML = `<p class="error" style="font-size: 0.85rem;">History error: ${err.message}</p>`;
    }
}

// Create Session Form Submit Handler
const createSessionForm = document.getElementById("createSessionForm");
if (createSessionForm) {
    createSessionForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const input = document.getElementById("newSessionName");
        const sessionName = input.value.trim();
        if (!sessionName) return;

        try {
            const response = await fetch(`${API_BASE}/sessions/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ session_name: sessionName })
            });
            if (!response.ok) throw new Error("Could not create session.");
            const session = await response.json();
            
            activeSessionId = session.session_id;
            localStorage.setItem("active_session_id", session.session_id);
            input.value = "";
            loadSessionsList();
        } catch (err) {
            alert(err.message);
        }
    });
}

// Ask Form Handler
const askForm = document.getElementById("askForm");
if (askForm) {
    // Initial load of sessions on ask page
    loadSessionsList();

    askForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const result = document.getElementById("answerResult");
        const documentId = document.getElementById("documentId").value;
        
        if (!activeSessionId) {
            showMessage(result, "Please select or create a session first before generating answers.", true);
            return;
        }

        const payload = {
            question: document.getElementById("questionText").value,
            answer_mode: document.getElementById("answerMode").value,
            document_id: documentId ? Number(documentId) : null,
            session_id: activeSessionId
        };

        showMessage(result, "Generating answer from session lecture notes...");

        try {
            const response = await fetch(`${API_BASE}/ask/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                throw new Error(await readApiError(response));
            }

            const data = await response.json();
            const sources = data.sources
                .map((source) => `Chunk ${source.chunk_index} from ${source.filename} (${source.score.toFixed(2)})`)
                .join("\n");

            showMessage(
                result,
                `${data.answer}\n\nConfidence: ${data.confidence_score}\n\nSources:\n${sources}`
            );
            
            // Reload history to display current question
            loadSessionHistory(activeSessionId);
            document.getElementById("questionText").value = "";
        } catch (error) {
            showMessage(result, error.message, true);
        }
    });
}

// Load Analytics Handler
async function loadAnalytics() {
    const totalDocuments = document.getElementById("totalDocuments");
    if (!totalDocuments) return;

    const totalQuestions = document.getElementById("totalQuestions");
    const recentQuestions = document.getElementById("recentQuestions");
    const lowConfidence = document.getElementById("lowConfidence");

    try {
        const [summaryResponse, recentResponse, lowResponse] = await Promise.all([
            fetch(`${API_BASE}/analytics/summary`),
            fetch(`${API_BASE}/analytics/recent-questions`),
            fetch(`${API_BASE}/analytics/low-confidence`),
        ]);

        if (!summaryResponse.ok || !recentResponse.ok || !lowResponse.ok) {
            throw new Error("Unable to load analytics. Check that the backend is running.");
        }

        const summary = await summaryResponse.json();
        const recent = await recentResponse.json();
        const low = await lowResponse.json();

        totalDocuments.textContent = summary.total_uploaded_documents;
        totalQuestions.textContent = summary.total_questions_asked;

        recentQuestions.innerHTML = recent.length
            ? recent.map((item) => `
                <article class="list-item">
                    <strong>${item.question_text}</strong>
                    <p>${item.original_filename || "All documents"} | ${item.answer_mode || "No answer yet"} | confidence ${item.confidence_score ?? "n/a"}</p>
                </article>
            `).join("")
            : "<p class='muted'>No questions have been asked yet.</p>";

        lowConfidence.innerHTML = low.length
            ? low.map((item) => `
                <article class="list-item">
                    <strong>${item.question_text}</strong>
                    <p>Confidence ${item.confidence_score} | ${item.answer_mode}</p>
                    <p>${item.answer_text}</p>
                </article>
            `).join("")
            : "<p class='muted'>No low-confidence answers found.</p>";
    } catch (error) {
        recentQuestions.innerHTML = `<p class="error result">${error.message}</p>`;
        lowConfidence.innerHTML = "";
    }
}

// Run analytics if on the page
loadAnalytics();
