const API_BASE = "http://127.0.0.1:8000";

let activeSessionId = localStorage.getItem("active_session_id") 
    ? Number(localStorage.getItem("active_session_id")) 
    : null;

const conversationList = document.getElementById("conversationList");
const chatTitle = document.getElementById("chatTitle");
const chatFeed = document.getElementById("chatFeed");
const questionText = document.getElementById("questionText");
const sendMsgBtn = document.getElementById("sendMsgBtn");
const pdfAttachment = document.getElementById("pdfAttachment");
const attachBtn = document.getElementById("attachBtn");
const answerMode = document.getElementById("answerMode");
const newChatBtn = document.getElementById("newChatBtn");

function showMessage(element, message, isError = false) {
    if (!element) return;
    element.textContent = message;
    element.className = isError ? "error" : "success";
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

function appendMessage(text, type, extraHtml = "") {
    if (!chatFeed) return null;
    
    const firstMsg = chatFeed.querySelector(".msg-system");
    if (firstMsg && firstMsg.textContent.includes("Select a conversation")) {
        chatFeed.innerHTML = "";
    }
    
    const bubble = document.createElement("div");
    bubble.className = `msg-bubble msg-${type}`;
    
    if (type === "system") {
        bubble.innerHTML = `<span>${text}</span>${extraHtml}`;
    } else {
        bubble.innerHTML = `${text}${extraHtml}`;
    }
    
    chatFeed.appendChild(bubble);
    chatFeed.scrollTop = chatFeed.scrollHeight;
    return bubble;
}

function appendLoadingIndicator() {
    if (!chatFeed) return null;
    const bubble = document.createElement("div");
    bubble.className = "msg-bubble msg-ai msg-loading";
    bubble.innerHTML = `
        <div class="loading-dot"></div>
        <div class="loading-dot"></div>
        <div class="loading-dot"></div>
    `;
    chatFeed.appendChild(bubble);
    chatFeed.scrollTop = chatFeed.scrollHeight;
    return bubble;
}

async function loadConversations() {
    if (!conversationList) return;
    try {
        const response = await fetch(`${API_BASE}/sessions/`);
        if (!response.ok) throw new Error("Could not fetch sessions.");
        const sessions = await response.json();
        
        if (sessions.length === 0) {
            conversationList.innerHTML = '<p class="muted" style="font-size: 0.85rem; padding: 10px;">No chats yet.</p>';
            chatTitle.textContent = "Start a new conversation";
            chatFeed.innerHTML = `
                <div class="msg-bubble msg-system">
                    <span>Click "+ New Chat" in the sidebar to begin.</span>
                </div>
            `;
            activeSessionId = null;
            localStorage.removeItem("active_session_id");
            return;
        }
        
        conversationList.innerHTML = sessions.map(session => {
            const isActive = session.session_id === activeSessionId;
            return `
                <div class="conv-item ${isActive ? 'active' : ''}" onclick="selectConversation(${session.session_id}, '${session.session_name.replace(/'/g, "\\'")}')">
                    <span>${session.session_name}</span>
                    <button class="conv-delete-btn" onclick="event.stopPropagation(); deleteConversation(${session.session_id})">Delete</button>
                </div>
            `;
        }).join("");
        
        const active = sessions.find(s => s.session_id === activeSessionId);
        if (active) {
            chatTitle.innerHTML = `
                <div style="display: flex; flex-direction: column; gap: 4px;">
                    <div>${active.session_name}</div>
                    <div id="sourcesSubTitle" style="font-size: 0.8rem; font-weight: 500; color: var(--accent);">Loading sources...</div>
                </div>
            `;
            loadHistoryAndSources(activeSessionId);
        } else {
            selectConversation(sessions[0].session_id, sessions[0].session_name);
        }
    } catch (err) {
        console.error(err);
    }
}

async function selectConversation(id, name) {
    activeSessionId = id;
    localStorage.setItem("active_session_id", id);
    loadConversations();
}

async function deleteConversation(id) {
    if (!confirm("Are you sure you want to delete this chat conversation? All documents and messages will be permanently lost.")) return;
    try {
        const response = await fetch(`${API_BASE}/sessions/${id}`, { method: "DELETE" });
        if (!response.ok) throw new Error("Delete failed.");
        if (activeSessionId === id) {
            activeSessionId = null;
            localStorage.removeItem("active_session_id");
        }
        loadConversations();
    } catch (err) {
        alert(err.message);
    }
}

async function loadHistoryAndSources(sessionId) {
    if (!chatFeed) return;
    try {
        const [historyResp, docsResp] = await Promise.all([
            fetch(`${API_BASE}/sessions/${sessionId}/history`),
            fetch(`${API_BASE}/sessions/${sessionId}/documents`)
        ]);
        
        if (!historyResp.ok || !docsResp.ok) throw new Error("Could not load workspace data.");
        
        const history = await historyResp.json();
        const docs = await docsResp.json();
        
        const sourcesSubTitle = document.getElementById("sourcesSubTitle");
        if (sourcesSubTitle) {
            if (docs.length === 0) {
                sourcesSubTitle.textContent = "No documents attached. Attach a PDF below.";
                sourcesSubTitle.style.color = "var(--text-muted)";
            } else {
                const names = docs.map(d => d.file_name).join(", ");
                sourcesSubTitle.textContent = `Attached notes: ${names}`;
                sourcesSubTitle.style.color = "var(--accent)";
            }
        }
        
        chatFeed.innerHTML = "";
        
        if (docs.length === 0 && history.length === 0) {
            appendMessage("Welcome to your chat! Attach a lecture PDF notes file by clicking the 📎 icon below, then ask anything about it.", "system");
            return;
        }
        
        docs.forEach(doc => {
            appendMessage(`Attached notes document: <strong>${doc.file_name}</strong>`, "system", ` <span style="font-size: 0.72rem; color: var(--text-muted);">(${new Date(doc.uploaded_at).toLocaleTimeString()})</span>`);
        });
        
        history.forEach(item => {
            appendMessage(item.question_text, "user");
            if (item.answer_text) {
                appendMessage(
                    item.answer_text, 
                    "ai", 
                    `<div style="margin-top: 10px; font-size: 0.75rem; color: var(--text-muted); display: flex; gap: 12px; border-top: 1px dashed rgba(255, 255, 255, 0.05); padding-top: 8px;">
                        <span>Mode: ${item.answer_mode}</span>
                        <span>Confidence: ${item.confidence_score !== null ? item.confidence_score.toFixed(2) : "n/a"}</span>
                     </div>`
                );
            }
        });
        
        chatFeed.scrollTop = chatFeed.scrollHeight;
    } catch (err) {
        appendMessage(`Error loading history: ${err.message}`, "system");
    }
}

if (newChatBtn) {
    newChatBtn.addEventListener("click", async () => {
        try {
            const response = await fetch(`${API_BASE}/sessions/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ session_name: "New Chat" })
            });
            if (!response.ok) throw new Error("Could not create conversation.");
            const data = await response.json();
            activeSessionId = data.session_id;
            localStorage.setItem("active_session_id", data.session_id);
            loadConversations();
        } catch (err) {
            alert(err.message);
        }
    });
}

if (attachBtn && pdfAttachment) {
    attachBtn.addEventListener("click", () => {
        if (!activeSessionId) {
            alert("Please select or create a chat session from the sidebar before attaching documents.");
            return;
        }
        pdfAttachment.click();
    });
}

if (pdfAttachment) {
    pdfAttachment.addEventListener("change", async () => {
        const file = pdfAttachment.files[0];
        if (!file) return;
        
        const allowedExtensions = [".pdf", ".txt", ".md", ".docx"];
        const extension = "." + file.name.split(".").pop().toLowerCase();
        if (!allowedExtensions.includes(extension)) {
            alert(`Unsupported file format. Allowed formats: ${allowedExtensions.join(", ")}`);
            pdfAttachment.value = "";
            return;
        }
        
        const loadBubble = appendMessage(`Uploading and indexing document: <strong>${file.name}</strong>. Please wait...`, "system");
        
        const formData = new FormData();
        formData.append("file", file);
        formData.append("subject_name", "General");
        formData.append("session_id", activeSessionId);
        
        try {
            const response = await fetch(`${API_BASE}/upload/`, {
                method: "POST",
                body: formData
            });
            
            if (!response.ok) {
                const errMsg = await readApiError(response);
                throw new Error(errMsg);
            }
            
            const data = await response.json();
            loadBubble.innerHTML = `<span>Successfully indexed: <strong>${file.name}</strong> (${data.chunks_created} vectors created)</span>`;
            
            loadHistoryAndSources(activeSessionId);
        } catch (err) {
            loadBubble.className = "msg-bubble msg-system error";
            loadBubble.innerHTML = `<span>Failed to process ${file.name}: ${err.message}</span>`;
        } finally {
            pdfAttachment.value = "";
        }
    });
}

async function sendMessage() {
    const text = questionText.value.trim();
    if (!text) return;
    
    if (!activeSessionId) {
        alert("Select or create a conversation topic first.");
        return;
    }
    
    questionText.value = "";
    questionText.style.height = "auto";
    
    appendMessage(text, "user");
    
    const loader = appendLoadingIndicator();
    
    const payload = {
        question: text,
        answer_mode: answerMode ? answerMode.value : "short_note",
        document_id: null,
        session_id: activeSessionId
    };
    
    try {
        const response = await fetch(`${API_BASE}/ask/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            const errText = await readApiError(response);
            throw new Error(errText);
        }
        
        const data = await response.json();
        
        loader.remove();
        
        let sourcesHtml = "";
        if (data.sources && data.sources.length > 0) {
            const sourceItems = data.sources.map(src => 
                `<div class="citation-item">
                    <strong>Chunk ${src.chunk_index} from ${src.filename}</strong> (similarity ${src.score.toFixed(2)}):
                    <p style="margin-top: 4px; font-size: 0.78rem; line-height: 1.5; color: var(--text-secondary); white-space: pre-wrap;">"${src.text.trim()}"</p>
                 </div>`
            ).join("");
            
            sourcesHtml = `
                <div class="citation-box">
                    <details>
                        <summary style="cursor: pointer; font-weight: 700; color: var(--accent); margin-bottom: 6px;">View Retrieved Context Citations (${data.sources.length})</summary>
                        <div class="citation-list" style="margin-top: 8px;">${sourceItems}</div>
                    </details>
                </div>
            `;
        }
        
        appendMessage(
            data.answer, 
            "ai", 
            `<div style="margin-top: 12px; font-size: 0.75rem; color: var(--text-muted); display: flex; gap: 12px; border-top: 1px dashed rgba(255, 255, 255, 0.05); padding-top: 8px;">
                <span>Mode: ${data.answer_mode}</span>
                <span>Confidence: ${data.confidence_score !== null ? data.confidence_score.toFixed(2) : "n/a"}</span>
             </div>
             ${sourcesHtml}`
        );

        if (data.session_name) {
            const sourcesSubTitle = document.getElementById("sourcesSubTitle");
            const sourcesText = sourcesSubTitle ? sourcesSubTitle.textContent : "";
            chatTitle.innerHTML = `
                <div style="display: flex; flex-direction: column; gap: 4px;">
                    <div>${data.session_name}</div>
                    <div id="sourcesSubTitle" style="font-size: 0.8rem; font-weight: 500; color: var(--accent);">${sourcesText}</div>
                </div>
            `;
            loadConversations();
        }
        
    } catch (err) {
        loader.remove();
        appendMessage(`Error: ${err.message}`, "system");
    }
}

if (sendMsgBtn) {
    sendMsgBtn.addEventListener("click", sendMessage);
}

if (questionText) {
    questionText.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    questionText.addEventListener("input", function() {
        this.style.height = "auto";
        this.style.height = (this.scrollHeight) + "px";
    });
}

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

if (conversationList) {
    loadConversations();
} else {
    loadAnalytics();
}
