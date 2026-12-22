import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Mic,
  Sparkles,
  Bot,
  User,
  Layers,
  AlertTriangle,
  Bookmark,
  ExternalLink,
  ChevronDown,
  RotateCcw,
  GitPullRequest,
  CheckCircle2,
  Loader2,
  FileText,
  MessageSquare,
  Clock,
  Plus,
  Search,
  Trash2,
  ArrowRight,
  BarChart3,
  Calendar,
  X
} from 'lucide-react';
import DynamicChart from './DynamicChart';
import SourceInspector from './SourceInspector';
import VoiceModal from './VoiceModal';
import ResponseLanguageControl from './ResponseLanguageControl';


const DEFAULT_WELCOME_MSG = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Welcome to EduMind AI. I can help you search your documents, compare information across files, investigate discrepancies, and review evidence-backed findings.\n\nAsk a question about your uploaded documents to get started.",
  suggested_followups: [
    "Compare employee headcount across the available documents.",
    "Show me the detected document conflicts.",
    "Summarize the key findings from my documents."
  ]
};


const SAMPLE_SESSIONS = [
  {
    id: 'sample_session_headcount',
    title: 'Compare employee headcount figures between Strategy and HR Census',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
    target_doc_ids: [],
    messages: [
      DEFAULT_WELCOME_MSG,
      {
        id: 'msg_sample_user_1',
        role: 'user',
        content: 'Compare employee headcount figures between the Strategy and HR documents.'
      },
      {
        id: 'msg_sample_asst_1',
        role: 'assistant',
        content:
          "Cross-referencing documentation reveals a critical inconsistency regarding global full-time equivalent (FTE) headcount for FY2025:\n\n1. **Annual Strategy Plan 2025.docx (Section 3.1)** reports a projected global headcount of **450 FTEs**.\n2. **Q4 HR Census & Payroll.xlsx (Summary Sheet)** registers active payroll at **520 FTEs**.\n\nThis creates an unbudgeted delta of **70 employees (+15.5%)** that will distort departmental OPEX allocations if not reconciled.",
        conflicts: [
          {
            entity: 'Global Headcount (FY2025)',
            description: 'Conflict between Strategy Plan and HR Census',
            details: [
              {
                doc_name: 'Annual Strategy Plan 2025.docx',
                reported_value: '450 FTEs',
                excerpt: 'Section 3.1: Stabilize global headcount at 450 FTEs'
              },
              {
                doc_name: 'Q4 HR Census & Payroll.xlsx',
                reported_value: '520 FTEs',
                excerpt: 'Summary: Active salaried & hourly headcount: 520 FTEs'
              }
            ],
            recommendation:
              'Submit an administrative proposal to harmonize Strategy baseline to verified payroll records.'
          }
        ],
        citations: [
          {
            source_id: 'SRC-01',
            doc_name: 'Annual Strategy Plan 2025.docx',
            location: 'Section 3.1',
            excerpt:
              'Stabilize global headcount at 450 FTEs across all engineering and operations divisions.'
          },
          {
            source_id: 'SRC-02',
            doc_name: 'Q4 HR Census & Payroll.xlsx',
            location: 'Summary Tab, Row 14',
            excerpt: 'Total Active Headcount: 520 FTEs registered under payroll ID master.'
          }
        ],
        suggested_followups: [
          'What is the budget impact of 70 unbudgeted FTEs?',
          'Which division has the highest headcount variance?'
        ]
      }
    ]
  },
  {
    id: 'sample_session_financials',
    title: 'FY2025 revenue and profit performance across quarters',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
    target_doc_ids: [],
    messages: [
      DEFAULT_WELCOME_MSG,
      {
        id: 'msg_sample_user_2',
        role: 'user',
        content: 'What is our FY2025 revenue and profit performance across quarters?'
      },
      {
        id: 'msg_sample_asst_2',
        role: 'assistant',
        content:
          "According to the quarterly reports in **Q4 Financial Performance & EBITDA.xlsx**, revenue expanded consistently throughout the year, driven by European automotive electrification demand:\n\n- **Q1**: $28.4M Revenue, $4.2M Net Profit\n- **Q2**: $32.1M Revenue, $5.1M Net Profit\n- **Q3**: $36.8M Revenue, $6.4M Net Profit\n- **Q4**: $42.5M Revenue, $8.2M Net Profit\n\nTotal annual revenue reached **$139.8M** with operating margin expanding by 340 bps across all business units.",
        chart_data: {
          chart_type: 'bar',
          title: 'FY2025 Quarterly Revenue & Net Profit ($M)',
          x_axis: 'quarter',
          series: [
            { key: 'revenue', label: 'Revenue ($M)', color: '#6366F1' },
            { key: 'profit', label: 'Net Profit ($M)', color: '#10B981' }
          ],
          data: [
            { quarter: 'Q1', revenue: 28.4, profit: 4.2 },
            { quarter: 'Q2', revenue: 32.1, profit: 5.1 },
            { quarter: 'Q3', revenue: 36.8, profit: 6.4 },
            { quarter: 'Q4', revenue: 42.5, profit: 8.2 }
          ]
        },
        citations: [
          {
            source_id: 'SRC-03',
            doc_name: 'Q4 Financial Performance & EBITDA.xlsx',
            location: 'Consolidated P&L, Row 8',
            excerpt: 'Quarterly Revenue Summary: Q1: 28.4M, Q2: 32.1M, Q3: 36.8M, Q4: 42.5M'
          }
        ],
        suggested_followups: [
          'What was the primary driver of Q4 profit margin expansion?',
          'How does Q4 compare to prior year FY2024?'
        ]
      }
    ]
  },
  {
    id: 'sample_session_telemetry',
    title: 'Energy consumption trends across Detroit, Stuttgart, and Yokohama',
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    updatedAt: new Date(Date.now() - 172800000).toISOString(),
    target_doc_ids: [],
    messages: [
      DEFAULT_WELCOME_MSG,
      {
        id: 'msg_sample_user_3',
        role: 'user',
        content: 'Show energy consumption trends across Detroit, Stuttgart, and Yokohama.'
      },
      {
        id: 'msg_sample_asst_3',
        role: 'assistant',
        content:
          "Telemetry extracts from **Global Plant Telemetry Logs.csv** demonstrate divergence in energy intensity between facilities. Stuttgart shows elevated baseline usage due to thermal cycling processes, whereas Yokohama achieved a 12% efficiency gain following HVAC optimization.",
        chart_data: {
          chart_type: 'line',
          title: 'Weekly Plant Energy Load (MWh)',
          x_axis: 'week',
          series: [
            { key: 'detroit', label: 'Detroit Assembly', color: '#3B82F6' },
            { key: 'stuttgart', label: 'Stuttgart Engine', color: '#E63946' },
            { key: 'yokohama', label: 'Yokohama Battery', color: '#10B981' }
          ],
          data: [
            { week: 'Wk 1', detroit: 142, stuttgart: 189, yokohama: 110 },
            { week: 'Wk 2', detroit: 148, stuttgart: 195, yokohama: 104 },
            { week: 'Wk 3', detroit: 140, stuttgart: 192, yokohama: 98 },
            { week: 'Wk 4', detroit: 139, stuttgart: 185, yokohama: 96 }
          ]
        },
        citations: [
          {
            source_id: 'SRC-04',
            doc_name: 'Global Plant Telemetry Logs.csv',
            location: 'Telemetry Feed #4',
            excerpt: 'Stuttgart thermal unit recorded 195 MWh peak in Week 2.'
          }
        ]
      }
    ]
  }
];

function formatSessionTime(isoString) {
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Recently';
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 2) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch (e) {
    return 'Recently';
  }
}

const SPEECH_LANG_MAP = {
  en: 'en-US',
  hi: 'hi-IN',
  mr: 'mr-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  bn: 'bn-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  gu: 'gu-IN',
  pa: 'pa-IN',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  ar: 'ar-SA',
  pt: 'pt-BR',
  ja: 'ja-JP'
};

export default function AIChat({
  documents,
  apiKey,
  userRole,
  onOpenProposal,
  onOpenDocViewer,
  initialQuery
}) {
  // Chat History Sessions State

const [sessions, setSessions] = useState(() => {
  try {
    const saved = localStorage.getItem('docuintel_chat_history');

    if (saved) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        // Remove the predefined demo conversations but preserve real history.
        const realSessions = parsed.filter(
          (session) =>
            !String(session?.id || '').startsWith('sample_session_')
        );

        if (realSessions.length !== parsed.length) {
          localStorage.setItem(
            'docuintel_chat_history',
            JSON.stringify(realSessions)
          );
        }

        return realSessions;
      }
    }
  } catch (e) {
    console.error('Failed to load chat history:', e);
  }

  return [];
});


  const [activeSessionId, setActiveSessionId] = useState(null);
  const [chatViewMode, setChatViewMode] = useState('active'); // 'active' | 'history'
  const [historySearch, setHistorySearch] = useState('');

  const [messages, setMessages] = useState([DEFAULT_WELCOME_MSG]);
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedDocIds, setSelectedDocIds] = useState([]); // Empty = All Docs
  const [selectedCitation, setSelectedCitation] = useState(null);
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [docFilterOpen, setDocFilterOpen] = useState(false);

  const [responseLanguage, setResponseLanguage] = useState(() => {
    try {
      return localStorage.getItem('docuintel_response_language') || 'auto';
    } catch (e) {
      return 'auto';
    }
  });

  const handleResponseLanguageChange = (newLang) => {
    setResponseLanguage(newLang);
    try {
      localStorage.setItem('docuintel_response_language', newLang);
    } catch (e) {
      console.warn("Could not save response language:", e);
    }
  };

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (chatViewMode === 'active') {
      scrollToBottom();
    }
  }, [messages, loading, chatViewMode]);

  useEffect(() => {
    if (initialQuery) {
      setChatViewMode('active');
      handleSend(initialQuery);
    }
  }, [initialQuery]);

  // Persist sessions helper
  const syncSessionsToStorage = (updatedSessions) => {
    try {
      localStorage.setItem('docuintel_chat_history', JSON.stringify(updatedSessions));
    } catch (e) {
      console.error("Failed to sync chat history to localStorage:", e);
    }
  };

  const saveToHistory = (newMessages, promptText) => {
    const nowIso = new Date().toISOString();
    setSessions((prevSessions) => {
      let updated;
      if (activeSessionId) {
        const existingIdx = prevSessions.findIndex((s) => s.id === activeSessionId);
        if (existingIdx !== -1) {
          const updatedSession = {
            ...prevSessions[existingIdx],
            messages: newMessages,
            updatedAt: nowIso,
            target_doc_ids: selectedDocIds
          };
          updated = [
            updatedSession,
            ...prevSessions.filter((s) => s.id !== activeSessionId)
          ];
        } else {
          const newSession = {
            id: activeSessionId,
            title: promptText.length > 70 ? promptText.substring(0, 67) + '...' : promptText,
            createdAt: nowIso,
            updatedAt: nowIso,
            target_doc_ids: selectedDocIds,
            messages: newMessages
          };
          updated = [newSession, ...prevSessions];
        }
      } else {
        const newId = `session_${Date.now()}`;
        setActiveSessionId(newId);
        const newSession = {
          id: newId,
          title: promptText.length > 70 ? promptText.substring(0, 67) + '...' : promptText,
          createdAt: nowIso,
          updatedAt: nowIso,
          target_doc_ids: selectedDocIds,
          messages: newMessages
        };
        updated = [newSession, ...prevSessions];
      }

      syncSessionsToStorage(updated);
      return updated;
    });
  };

  const handleSend = async (queryText = inputQuery) => {
    const trimmed = queryText.trim();
    if (!trimmed || loading) return;

    const userMsg = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: trimmed,
      target_doc_ids: selectedDocIds.length > 0 ? selectedDocIds : undefined
    };

    const updatedMessagesWithUser = [...messages, userMsg];
    setMessages(updatedMessagesWithUser);
    setInputQuery('');
    setLoading(true);
    setChatViewMode('active');

    try {
      const historyPayload = messages.slice(-6).map((m) => ({
        role: m.role,
        content: m.content
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed,
          target_doc_ids: selectedDocIds.length > 0 ? selectedDocIds : null,
          conversation_history: historyPayload,
          user_role: userRole,
          api_key: apiKey || null,
          response_language: responseLanguage !== 'auto' ? responseLanguage : null
        })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.detail || "Query failed");
      }

      const data = await res.json();

      const assistantMsg = {
        id: `asst_${Date.now()}`,
        role: 'assistant',
        content: data.answer,
        citations: data.citations || [],
        chart_data: data.chart_data || null,
        conflicts: data.conflicts || [],
        suggested_followups: data.suggested_followups || []
      };

      const finalMessages = [...updatedMessagesWithUser, assistantMsg];
      setMessages(finalMessages);
      saveToHistory(finalMessages, trimmed);
    } catch (err) {
      const errorMsg = {
        id: `asst_err_${Date.now()}`,
        role: 'assistant',
        content: `⚠️ **Error retrieving document answer**: ${err.message}. Please verify documents are loaded or check your network connection.`
      };
      const finalMessages = [...updatedMessagesWithUser, errorMsg];
      setMessages(finalMessages);
      saveToHistory(finalMessages, trimmed);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDocFilter = (docId) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleNewChat = () => {
    setActiveSessionId(null);
    setMessages([DEFAULT_WELCOME_MSG]);
    setSelectedDocIds([]);
    setChatViewMode('active');
  };

  const handleResumeSession = (session) => {
    setActiveSessionId(session.id);
    setMessages(session.messages || [DEFAULT_WELCOME_MSG]);
    setSelectedDocIds(session.target_doc_ids || []);
    setChatViewMode('active');
  };

  const handleDeleteSession = (sessionId, e) => {
    e?.stopPropagation();
    setSessions((prev) => {
      const updated = prev.filter((s) => s.id !== sessionId);
      syncSessionsToStorage(updated);
      return updated;
    });
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
      setMessages([DEFAULT_WELCOME_MSG]);
    }
  };

  const handleClearAllHistory = () => {
    if (window.confirm("Are you sure you want to clear all conversation history?")) {
      setSessions([]);
      localStorage.removeItem('docuintel_chat_history');
      setActiveSessionId(null);
      setMessages([DEFAULT_WELCOME_MSG]);
    }
  };

  // Filter sessions by search
  const filteredSessions = sessions.filter((s) => {
    if (!historySearch.trim()) return true;
    const q = historySearch.toLowerCase();
    const titleMatch = s.title?.toLowerCase().includes(q);
    const contentMatch = s.messages?.some((m) =>
      typeof m.content === 'string' && m.content.toLowerCase().includes(q)
    );
    return titleMatch || contentMatch;
  });

  const currentActiveSession = sessions.find((s) => s.id === activeSessionId);

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] min-h-[580px] rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl overflow-hidden backdrop-blur-md">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-slate-800 bg-slate-950/70">
        {/* Left: Branding & Status */}
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-[#F3F6F9]">AI Chat</h3>
              {currentActiveSession && chatViewMode === 'active' && (
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-950/60 border border-indigo-800/40 text-[10px] font-mono text-indigo-300 truncate max-w-[220px]">
                  <MessageSquare className="w-2.5 h-2.5 text-indigo-400 shrink-0" />
                  <span className="truncate">{currentActiveSession.title}</span>
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-400">
              {chatViewMode === 'history'
                ? `${sessions.length} saved inquiry thread${sessions.length === 1 ? '' : 's'}`
                : selectedDocIds.length === 0
                ? `Querying entire knowledge base (${documents.length} documents)`
                : `Focused on ${selectedDocIds.length} selected document${selectedDocIds.length > 1 ? 's' : ''}`}
            </span>
          </div>
        </div>

        {/* Center: Tabs Switcher (Active Chat vs History) */}
        <div className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-slate-800 shadow-inner">
          <button
            onClick={() => setChatViewMode('active')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              chatViewMode === 'active'
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat View</span>
          </button>
          <button
            onClick={() => setChatViewMode('history')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              chatViewMode === 'history'
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>History</span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
                chatViewMode === 'history'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {sessions.length}
            </span>
          </button>
        </div>

        {/* Right: Actions (New Chat & Document Scope Filter) */}
        <div className="flex items-center gap-2">
          {/* New Chat Button */}
          <button
            onClick={handleNewChat}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/50 text-xs text-slate-200 hover:text-white font-medium transition-all cursor-pointer shadow-sm"
            title="Start a fresh question thread"
          >
            <Plus className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">New Chat</span>
          </button>

          {/* Filter Dropdown (Active in Chat View) */}
          {chatViewMode === 'active' && (
            <div className="relative">
              <button
                onClick={() => setDocFilterOpen(!docFilterOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:text-slate-100 hover:border-slate-700 transition-all cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden sm:inline">
                  {selectedDocIds.length === 0 ? 'All Documents' : `${selectedDocIds.length} Docs Filtered`}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {docFilterOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-3 z-30 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold border-b border-slate-800 pb-2">
                    <span>Select Target Scope</span>
                    <button
                      onClick={() => setSelectedDocIds([])}
                      className="text-indigo-400 hover:underline text-[10px]"
                    >
                      Select All
                    </button>
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {documents.map((d) => (
                      <label
                        key={d.id}
                        className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-800/60 text-xs text-slate-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedDocIds.includes(d.id)}
                          onChange={() => handleToggleDocFilter(d.id)}
                          className="rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="truncate">{d.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Content: Either History Catalog View OR Active Chat Feed */}
      {chatViewMode === 'history' ? (
        /* ================= HISTORY TAB VIEW ================= */
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* History Header & Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search past inquiries by question or topic..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30"
              />
              {historySearch && (
                <button
                  onClick={() => setHistorySearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
              <span className="text-slate-400 font-mono text-[11px]">
                Showing {filteredSessions.length} of {sessions.length}
              </span>
              {sessions.length > 0 && (
                <button
                  onClick={handleClearAllHistory}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-800 hover:border-rose-900/60 bg-slate-900/60 hover:bg-rose-950/30 text-[11px] text-slate-400 hover:text-rose-400 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              )}
            </div>
          </div>

          {/* History Sessions List */}
          {filteredSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-center text-slate-400 mb-3">
                <Clock className="w-6 h-6 text-slate-500" />
              </div>
              <h4 className="text-sm font-semibold text-slate-200 mb-1">
                {historySearch ? "No matching inquiries found" : "No conversation history yet"}
              </h4>
              <p className="text-xs text-slate-400 max-w-sm mb-4">
                {historySearch
                  ? `No previous threads match "${historySearch}". Try adjusting your keywords.`
                  : "Your queries and cross-document analysis sessions will be automatically cataloged here for ongoing reference."}
              </p>
              <button
                onClick={handleNewChat}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all cursor-pointer shadow-md shadow-indigo-600/20"
              >
                <Plus className="w-4 h-4" />
                <span>Start New Inquiry</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredSessions.map((session) => {
                const userQueryMsg = session.messages?.find((m) => m.role === 'user');
                const lastAsstMsg = [...(session.messages || [])]
                  .reverse()
                  .find((m) => m.role === 'assistant' && m.id !== 'welcome');
                const hasConflicts = session.messages?.some(
                  (m) => m.conflicts && m.conflicts.length > 0
                );
                const hasChart = session.messages?.some((m) => m.chart_data);
                const citationCount = session.messages?.reduce(
                  (acc, m) => acc + (m.citations ? m.citations.length : 0),
                  0
                );
                const isCurrentlyActive = session.id === activeSessionId;

                return (
                  <div
                    key={session.id}
                    onClick={() => handleResumeSession(session)}
                    className={`group relative p-4 rounded-xl border transition-all cursor-pointer ${
                      isCurrentlyActive
                        ? 'bg-slate-900/90 border-indigo-500/60 shadow-lg shadow-indigo-950/30'
                        : 'bg-slate-950/60 hover:bg-slate-900/80 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 flex-1 min-w-0">
                        {/* Meta Tags Row */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                            <Clock className="w-3 h-3 text-slate-500" />
                            {formatSessionTime(session.updatedAt || session.createdAt)}
                          </span>

                          <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-400">
                            {session.messages ? session.messages.filter((m) => m.role === 'user').length : 0} Qs
                          </span>

                          {session.target_doc_ids && session.target_doc_ids.length > 0 ? (
                            <span className="px-2 py-0.5 rounded-md bg-indigo-950/50 border border-indigo-900/40 text-[10px] text-indigo-300">
                              {session.target_doc_ids.length} docs scope
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-400">
                              All Docs
                            </span>
                          )}

                          {hasConflicts && (
                            <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-950/50 border border-rose-900/60 text-[10px] font-bold text-rose-300">
                              <AlertTriangle className="w-2.5 h-2.5 text-rose-400" />
                              Discrepancy Detected
                            </span>
                          )}

                          {hasChart && (
                            <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950/50 border border-emerald-900/60 text-[10px] font-medium text-emerald-300">
                              <BarChart3 className="w-2.5 h-2.5 text-emerald-400" />
                              Visual Analytics
                            </span>
                          )}

                          {citationCount > 0 && (
                            <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-950/50 border border-sky-900/60 text-[10px] text-sky-300">
                              <Bookmark className="w-2.5 h-2.5 text-sky-400" />
                              {citationCount} Citations
                            </span>
                          )}

                          {isCurrentlyActive && (
                            <span className="px-2 py-0.5 rounded-md bg-indigo-600/30 border border-indigo-500/50 text-[10px] font-bold text-indigo-200">
                              Active Now
                            </span>
                          )}
                        </div>

                        {/* Title / Question */}
                        <h4 className="text-sm font-semibold text-[#F3F6F9] group-hover:text-indigo-200 transition-colors line-clamp-1">
                          {session.title || userQueryMsg?.content || "Untitled Inquiry"}
                        </h4>

                        {/* Assistant Answer Preview */}
                        {lastAsstMsg && (
                          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                            {lastAsstMsg.content?.replace(/\*\*/g, '').replace(/###/g, '')}
                          </p>
                        )}
                      </div>

                      {/* Right Action Buttons */}
                      <div className="flex items-center gap-1 shrink-0 pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleResumeSession(session);
                          }}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 hover:border-transparent text-xs font-medium transition-all cursor-pointer"
                        >
                          <span>Resume</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteSession(session.id, e)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 border border-transparent hover:border-rose-900/50 transition-all cursor-pointer"
                          title="Delete thread"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ================= ACTIVE CHAT FEED VIEW ================= */
        <>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div key={msg.id} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {!isUser && (
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-400 flex items-center justify-center text-white shrink-0 shadow-md shadow-indigo-600/20">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-2xl rounded-2xl p-4 sm:p-5 text-xs sm:text-sm leading-relaxed shadow-md ${
                      isUser
                        ? 'bg-indigo-600 text-white rounded-tr-none'
                        : 'bg-slate-950/80 border border-slate-800 text-slate-200 rounded-tl-none'
                    }`}
                  >
                    {/* Text Markdown-like formatting */}
                    <div className="whitespace-pre-wrap font-sans space-y-2 select-text">
                      {msg.content}
                    </div>

                    {/* Inline Cross-Document Conflict Banner */}
                    {msg.conflicts && msg.conflicts.length > 0 && (
                      <div className="mt-4 p-4 rounded-xl bg-rose-950/30 border border-rose-800/50 space-y-3">
                        <div className="flex items-center gap-2 text-rose-300 font-bold text-xs uppercase tracking-wider">
                          <AlertTriangle className="w-4 h-4 text-rose-400" />
                          Cross-Document Discrepancy Alert
                        </div>

                        {msg.conflicts.map((conf, cIdx) => (
                          <div key={cIdx} className="space-y-2 text-xs">
                            <p className="font-semibold text-rose-200">
                              {conf.entity}: {conf.description}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                              {conf.details.map((d, dIdx) => (
                                <div
                                  key={dIdx}
                                  className="p-2.5 rounded-lg bg-slate-900/90 border border-rose-900/40 text-xs"
                                >
                                  <span className="text-[11px] text-slate-400 block font-mono">
                                    {d.doc_name}
                                  </span>
                                  <span className="font-bold text-rose-300 block text-sm mt-0.5">
                                    {d.reported_value}
                                  </span>
                                  <span className="text-[10px] text-slate-500 italic mt-1 block">
                                    "{d.excerpt}"
                                  </span>
                                </div>
                              ))}
                            </div>

                            {conf.recommendation && (
                              <div className="text-[11px] text-slate-300 bg-slate-900/60 p-2 rounded-lg border border-slate-800 mt-2">
                                <strong className="text-amber-400">Analysis: </strong>
                                {conf.recommendation}
                              </div>
                            )}

                            {userRole?.toLowerCase() === 'admin' && (
                              <button
                                onClick={() =>
                                  onOpenProposal({
                                    doc_id: conf.details[0]?.doc_id,
                                    title: `Harmonize ${conf.entity} across documentation`,
                                    reason: conf.description,
                                    original_content: conf.details[0]?.reported_value,
                                    proposed_content: conf.details[1]?.reported_value
                                  })
                                }
                                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold transition-all cursor-pointer"
                              >
                                <GitPullRequest className="w-3.5 h-3.5" />
                                Propose Admin Modification to Resolve Conflict
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Inline Dynamic Interactive Chart */}
                    {msg.chart_data && <DynamicChart chartData={msg.chart_data} />}

                    {/* Source Citations Tags */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-800/80">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                          Verified Document Citations ({msg.citations.length})
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.citations.map((c) => (
                            <button
                              key={c.source_id}
                              onClick={() => setSelectedCitation(c)}
                              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-300 border border-slate-700/80 hover:border-indigo-500 transition-all cursor-pointer group"
                            >
                              <Bookmark className="w-3 h-3 text-indigo-400" />
                              <span className="font-mono font-bold text-indigo-400">{c.source_id}:</span>
                              <span className="truncate max-w-[140px] text-slate-200">{c.doc_name}</span>
                              <span className="text-slate-500">({c.location})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Suggested Follow-up Chips */}
                    {msg.suggested_followups && msg.suggested_followups.length > 0 && (
                      <div className="mt-4 pt-2 flex flex-wrap gap-1.5">
                        {msg.suggested_followups.map((fPrompt, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSend(fPrompt)}
                            className="px-2.5 py-1 rounded-full bg-slate-900/90 hover:bg-indigo-950/60 text-indigo-300 hover:text-indigo-200 border border-slate-800 hover:border-indigo-500/50 text-[11px] transition-all cursor-pointer"
                          >
                            ⚡ {fPrompt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-400 flex items-center justify-center text-white shrink-0 animate-pulse">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="p-4 rounded-2xl rounded-tl-none bg-slate-950/80 border border-slate-800 text-xs text-slate-300 flex items-center gap-2.5 shadow-md">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                  <span>Analyzing documents, cross-referencing citations & evaluating data trends...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Active Chat Input Area */}
          <div className="p-4 border-t border-slate-800 bg-slate-950/80">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              {/* Voice Input Button */}
              <button
                type="button"
                onClick={() => setIsVoiceOpen(true)}
                className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-indigo-400 border border-slate-800 hover:border-indigo-500/50 transition-all cursor-pointer group shadow-sm"
                title="Ask via Voice (Speech-to-Text)"
              >
                <Mic className="w-4 h-4 group-hover:scale-110 transition-transform" />
              </button>

              {/* Response Language Preference Control */}
              <ResponseLanguageControl
                value={responseLanguage}
                onChange={handleResponseLanguageChange}
                compact={true}
              />

              {/* Text Input Field */}
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder={
                  documents.length > 0
                    ? "Ask anything about your documents, financial metrics, headcounts, or trends..."
                    : "Please upload documents first to start asking questions..."
                }
                disabled={documents.length === 0}
                className="flex-1 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30"
              />

              {/* Send Button */}
              <button
                type="submit"
                disabled={!inputQuery.trim() || loading || documents.length === 0}
                className="p-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 px-1">
              <span>Voice input with preview • Interactive Chart rendering • Grounded Source Citations</span>
              <span>
                Role: <strong className="text-slate-300">{userRole}</strong>
              </span>
            </div>
          </div>
        </>
      )}

      {/* Source Citation Inspector Drawer */}
      <SourceInspector
        citation={selectedCitation}
        onClose={() => setSelectedCitation(null)}
        onOpenDocument={onOpenDocViewer}
      />

      {/* Voice Recognition Modal */}
      <VoiceModal
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
        speechLang={
          responseLanguage && responseLanguage !== 'auto'
            ? (SPEECH_LANG_MAP[responseLanguage.toLowerCase()] || 'en-US')
            : (typeof navigator !== 'undefined' ? navigator.language : 'en-US') || 'en-US'
        }
        onSubmitText={(voiceText) => {
          setInputQuery(voiceText);
          handleSend(voiceText);
        }}
      />
    </div>
  );
}
