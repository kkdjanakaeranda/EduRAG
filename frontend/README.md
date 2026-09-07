# EduRAG+ React Frontend

Modern React SPA built with **Vite**, **Tailwind CSS**, **Lucide Icons**, and **React Markdown** for EduRAG+.

## Getting Started

### 1. Install Dependencies
```cmd
npm install
```

### 2. Start Development Server
```cmd
npm run dev
```

The application will run at **`http://127.0.0.1:5173`**.

### 3. Build for Production
```cmd
npm run build
```

To preview the built app:
```cmd
npm run preview
```

## Features & Components
- **Navbar**: View switcher (`Chat Workspace` vs `Analytics`) & backend health status indicator.
- **Sidebar**: Collapsible chat history list with search filter and creation/deletion.
- **ChatMessage**: Markdown-rendered responses, code block copy action, confidence scores.
- **CitationBox**: Interactive RAG context citation preview cards.
- **ChatInput**: Multi-line autosizing input, Answer Mode selector, PDF attachment trigger.
- **AnalyticsView**: Dashboard for document metrics and low-confidence answer alerts.

## Troubleshooting
- **`EACCES: permission denied`**: `vite.config.js` is pre-configured to bind explicitly to `127.0.0.1` on port `5173` to prevent Windows port reservation conflicts.
