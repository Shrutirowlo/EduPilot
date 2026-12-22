# DocuIntel AI - Enterprise Document Intelligence & Analytics

A modern, full-stack, AI-powered **Document Intelligence SaaS Web Application**. Users can upload multiple documents (PDFs, Word documents, financial spreadsheets, and raw text), ask complex cross-document questions, interact via voice speech-to-text, generate dynamic interactive charts from statistical/financial data, detect contradictions/conflicts across documents without silently picking one value, and manage document modifications through an audit-grade Admin approval workflow.

---

## Key Features

### 1. Multi-Format Document Ingestion & Chunking
- **Supported Formats**:
  - **PDFs** (`.pdf`): Extracted page-by-page using `pypdf`, preserving page numbers and paragraph boundaries.
  - **Word Documents** (`.docx`): Extracted headings, paragraphs, and tables using `python-docx`.
  - **Spreadsheets** (`.xlsx`, `.xls`, `.csv`): Extracted using `openpyxl` and `pandas`. Automatic generation of numerical summaries, totals, averages, column structures, and row-level citations.
  - **Plain Text / Markdown** (`.txt`, `.md`): Cleaned and chunked with configurable overlap.
- **Drag-and-Drop Ingestion Hub**: Upload progress indicators, batch processing, and instant semantic indexing.

### 2. Multi-Document AI Question-Answering & Conversational Memory
- Query across **all uploaded documents** or filter focus to specific documents.
- **Source Citations**: Every answer includes grounded citations (e.g. `[S1: HR_Workforce_Census_Report.docx, Section 1]`).
- **Interactive Source Drawer**: Clicking any citation displays the exact quoted passage, metadata, and semantic relevance score.
- **Conversational Memory**: Maintains multi-turn context for natural follow-up questions.
- **Hybrid AI Architecture**:
  - Built-in, high-accuracy local semantic RAG engine (TF-IDF vector space with cosine similarity).
  - Optional live **Google Gemini API** integration (configurable directly from UI Settings).

### 3. Voice-Based Question Asking (Speech-to-Text)
- Microphone button directly in the chat interface.
- Browser-native Web Speech API with audio recording waveform visualizer and elapsed time indicator.
- **Editable Transcript Preview**: Shows the recognized text before submission, allowing the user to review, edit, or re-record.
- Microphone permission error handling and fallback guidance.
- **Voice Chat**: Enable voice chat next to the microphone to automatically send a recognized question when recording stops, hear the answer using OmniVoice Studio's local TTS engine, and resume listening for the next turn.

To use voice chat, start OmniVoice Studio so its API is available at `http://127.0.0.1:3900` (see [OmniVoice Studio setup](./omnivoice-studio/README.md)). You can set `VITE_OMNIVOICE_API_URL` in the frontend environment to use a different address; configure `OMNIVOICE_ALLOWED_ORIGINS` on OmniVoice if the frontend runs on another origin. If OmniVoice is unavailable, the chat reports the issue and falls back to browser speech when supported.

### 4. Dynamic Data Visualizations & Interactive Charts
- Automatically identifies numerical, financial, and industrial trend data in queries and context.
- Renders responsive, interactive charts using **Recharts**:
  - **Bar Charts**: e.g., Quarterly revenue, operating costs, and net profit.
  - **Line Charts**: e.g., Industrial factory energy consumption and telemetry trends over time.
  - **Pie Charts**: e.g., Departmental workforce distributions.
  - **Comparison Charts**: Side-by-side discrepancy bars (e.g. Strategy Deck vs. HR Census).
- **Data Table Toggle**: Switch between visual chart view and raw tabular data with one click.

### 5. Cross-Document Comparison & Conflict Detection
- Scans active documents to identify conflicting information about identical entities (e.g., headcount figures, budgets, dates).
- **Does not silently choose one value**:
  - Highlights the contradiction with severity rating (High, Medium).
  - Shows both values side-by-side with exact citations and excerpts from Document A and Document B.
  - Provides root cause analysis and AI reconciliation recommendations.
  - Allows Admins to launch a proposed reconciliation directly from the conflict alert!
- **Side-by-Side Document Comparator**: Select any two documents to compare formats, sizes, chunk distributions, and contents.

### 6. Admin Permission System & Change-Management Workflow
- **Role-Based Access Control (RBAC)**:
  - **Normal Member**: Read-only analysis, query documents, inspect citations, and view proposed changes. Cannot approve modifications or rollback versions.
  - **Admin**: Full authority to create modification proposals, review pending requests, approve/reject changes, and rollback document versions.
  - Quick **Role Switcher** in the top navigation bar for testing both roles.
- **Visual Diff Viewer**:
  - Side-by-side comparison showing original baseline content in red and proposed amendment in green.
  - Requires explicit Admin confirmation to approve or reject (with optional rejection feedback).
- **Audit-Grade Versioning & Rollback**:
  - Original baseline files are never destroyed.
  - Approved modifications mint a new incremented version (e.g., `v1.0` $\rightarrow$ `v1.1`), re-index knowledge chunks, and log full audit details.
  - 1-click rollback restores any earlier version.
- **System Audit Trail**: Complete immutable event log tracking ingestions, proposals, approvals, rejections, and rollbacks.

---

## Architecture

```
hackathon/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI REST endpoints & CORS configuration
│   │   ├── parsers.py           # Multi-format parsers (PDF, DOCX, XLSX, CSV, TXT)
│   │   ├── rag_engine.py        # TF-IDF RAG, Conflict Detector, Chart Generator, Gemini API
│   │   ├── storage.py           # Document store, versioning, proposal queue, audit logs
│   │   └── sample_generator.py  # Realistic demo file generators (XLSX, DOCX, CSV, TXT)
│   └── data/                    # JSON database, uploads, and immutable version backups
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx               # SaaS header, role switcher, navigation tabs
│   │   │   ├── Dashboard.jsx            # KPI cards, conflict spotlight, quick prompt shortcuts
│   │   │   ├── DocumentList.jsx         # Document management table, filters, actions
│   │   │   ├── AIChat.jsx               # Multi-document conversation, citations, charts
│   │   │   ├── DynamicChart.jsx         # Interactive Recharts (Bar, Line, Pie, Comparison)
│   │   │   ├── VoiceModal.jsx           # Speech-to-text mic modal with waveform & preview
│   │   │   ├── SourceInspector.jsx      # Slide-out citation explorer with exact quotes
│   │   │   ├── ConflictMatrix.jsx       # Cross-document conflict cards & comparator
│   │   │   ├── AdminApprovals.jsx       # Side-by-side diff viewer & approval workflow
│   │   │   ├── AuditTrail.jsx           # Immutable event governance log
│   │   │   ├── DocumentUploadModal.jsx  # Drag-and-drop file uploader
│   │   │   ├── DocumentViewerModal.jsx  # Full document viewer, chunk inspector & rollback
│   │   │   ├── AdminProposalModal.jsx   # Create document amendment proposals
│   │   │   └── ApiKeyModal.jsx          # AI model settings (Gemini API key / Local engine)
│   │   ├── App.jsx                      # Main React container & state manager
│   │   ├── index.css                    # Tailwind CSS v4 styling & animations
│   │   └── main.jsx                     # Vite React entry point
│   ├── package.json
│   └── vite.config.js                   # Vite config with Tailwind & backend proxy
└── run_app.bat                          # One-click Windows startup script
```

---

## Running the Application

### 1. Launching Both Servers

You can launch both the backend and frontend with the batch script:
```powershell
.\run_app.bat
```

Or run them individually in separate terminals:

**Backend (FastAPI)**:
```powershell
$env:PYTHONPATH="."
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

**Frontend (Vite + React)**:
```powershell
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

- **Frontend Application**: [http://127.0.0.1:5173](http://127.0.0.1:5173)
- **FastAPI Interactive Docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

---

## Pre-Loaded Demonstration Datasets

The application automatically seeds 4 realistic enterprise documents to test all features immediately:
1. `Executive_Annual_Strategy_2025.txt`: Contains strategy goals and states employee headcount is **450** (with 120 in Engineering).
2. `HR_Workforce_Census_Report.docx`: Audited HR census document stating verified headcount is **520** (with 165 in Engineering) post-merger with Zenith Labs. $\rightarrow$ *Triggers Conflict Detection*.
3. `Q1_Q4_Financial_Performance.xlsx`: Multi-sheet spreadsheet with quarterly revenues, costs, margins, and departmental expenditures. $\rightarrow$ *Triggers Financial Bar Charts*.
4. `Industrial_Plant_Telemetry.csv`: Multi-facility IoT sensor data with monthly energy consumption and uptime across Detroit, Stuttgart, and Yokohama plants. $\rightarrow$ *Triggers Industrial Line Charts*.
