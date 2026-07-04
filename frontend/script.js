const API_BASE = "http://127.0.0.1:8000";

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

const uploadForm = document.getElementById("uploadForm");
if (uploadForm) {
    uploadForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const result = document.getElementById("uploadResult");
        const fileInput = document.getElementById("pdfFile");
        const subjectName = document.getElementById("subjectName").value || "General";

        if (!fileInput.files.length) {
            showMessage(result, "Please choose a PDF file.", true);
            return;
        }

        const formData = new FormData();
        formData.append("file", fileInput.files[0]);
        formData.append("subject_name", subjectName);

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
        } catch (error) {
            showMessage(result, error.message, true);
        }
    });
}

const askForm = document.getElementById("askForm");
if (askForm) {
    askForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const result = document.getElementById("answerResult");
        const documentId = document.getElementById("documentId").value;
        const payload = {
            question: document.getElementById("questionText").value,
            answer_mode: document.getElementById("answerMode").value,
            document_id: documentId ? Number(documentId) : null,
        };

        showMessage(result, "Generating answer from lecture notes...");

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
        } catch (error) {
            showMessage(result, error.message, true);
        }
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

loadAnalytics();
