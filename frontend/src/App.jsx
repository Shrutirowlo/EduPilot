import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import DocumentLibrary from './components/DocumentLibrary';
import AskAI from './components/AskAI';
import VersionsView from './components/VersionsView';
import DocumentEditor from './components/DocumentEditor';
import EvidenceEchoModal from './components/EvidenceEchoModal';
import ProfileSettingsModal from './components/ProfileSettingsModal';
import DocumentUploadModal from './components/DocumentUploadModal';
import DocumentViewerModal from './components/DocumentViewerModal';
import DeadlinesView from './components/DeadlinesView';
import PlayAndProgressView from './components/gamification/PlayAndProgressView';
import { CheckCircle2, AlertCircle, ExternalLink, X, Calendar } from 'lucide-react';

// Initial default sessions if none stored in localStorage

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'library' | 'deadlines' | 'ask-ai' | 'versions' | 'editor'
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Application Data State
  const [documents, setDocuments] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(true);

// Persistent Multi-Session Chat State
const createInitialSession = () => ({
  id: 'session_default',
  title: 'Research Session',
  snippet: 'Ready for cross-document query...',
  time: 'Just now',
  timestamp: Date.now(),
  messages: [
    {
      id: 'welcome_init',
      role: 'assistant',
      content: 'Welcome to EduMind AI. What would you like to explore across your documents today?',
      citations: [],
      chartData: null,
      conflicts: []
    }
  ]
});

const [chatSessions, setChatSessions] = useState(() => {
  try {
    const saved = localStorage.getItem('docuintel_chat_sessions');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const realSessions = parsed.filter(
          (session) =>
            !String(session?.id || '').startsWith('session_revenue_') &&
            !String(session?.id || '').startsWith('session_monthly_')
        );

        if (realSessions.length > 0) {
          return realSessions;
        }
      }
    }
  } catch (e) {
    console.warn('Error reading chat sessions from localStorage:', e);
  }

  return [createInitialSession()];
});

const [activeSessionId, setActiveSessionId] = useState(() => {
  try {
    const savedId = localStorage.getItem('docuintel_active_session_id');
    if (
      savedId &&
      !savedId.startsWith('session_revenue_') &&
      !savedId.startsWith('session_monthly_')
    ) {
      return savedId;
    }
  } catch (e) {
    console.warn('Error reading active session:', e);
  }

  return 'session_default';
});

  // Ensure activeSessionId is always aligned with an existing session
  useEffect(() => {
    if (chatSessions.length > 0 && (!activeSessionId || !chatSessions.some((s) => s.id === activeSessionId))) {
      setActiveSessionId(chatSessions[0].id);
    }
  }, [chatSessions, activeSessionId]);

  // Save chatSessions & activeSessionId to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('docuintel_chat_sessions', JSON.stringify(chatSessions));
    } catch (e) {
      console.warn("Failed to persist chat sessions:", e);
    }
  }, [chatSessions]);

  useEffect(() => {
    try {
      if (activeSessionId) {
        localStorage.setItem('docuintel_active_session_id', activeSessionId);
      }
    } catch (e) {
      console.warn("Failed to persist active session id:", e);
    }
  }, [activeSessionId]);

  // Interactive Flow States
  const [askAiQuery, setAskAiQuery] = useState(null);
  const [voiceChatLaunchRequested, setVoiceChatLaunchRequested] = useState(false);
  const [editorDocId, setEditorDocId] = useState(null);
  const [versionsDocId, setVersionsDocId] = useState(null);
  const [editorInstruction, setEditorInstruction] = useState("Make the executive summary concise and include the 2026 revenue findings");

  // Modals & 3D Echo State
  const [isEchoOpen, setIsEchoOpen] = useState(false);
  const [echoData, setEchoData] = useState(null);
  const [isEchoConflictMode, setIsEchoConflictMode] = useState(false);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isProfileSettingsOpen, setIsProfileSettingsOpen] = useState(false);
  const [viewerDocId, setViewerDocId] = useState(null);

  // Toast Notification State
  const [toast, setToast] = useState(null);

  const showToast = (toastObj) => {
    setToast(toastObj);
    setTimeout(() => {
      setToast((prev) => (prev === toastObj ? null : prev));
    }, 6000);
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, []);

  useEffect(() => {
    fetchWorkspaceData();
  }, []);

  const fetchWorkspaceData = async () => {
    try {
      const [docsRes, confRes] = await Promise.all([
        fetch('/api/documents'),
        fetch('/api/conflicts')
      ]);

      if (docsRes.ok) {
        const docs = await docsRes.json();
        setDocuments(docs);
      }
      if (confRes.ok) {
        const confJson = await confRes.json();
        setConflicts(confJson.conflicts || []);
      }
    } catch (err) {
      console.error('Failed to load workspace data:', err);
      setDocuments([]);
      setConflicts([]);
    } finally {
      setLoading(false);
    }
  };

  // Chat History Management Handlers
  const activeSession = chatSessions.find((s) => s.id === activeSessionId) || chatSessions[0] || createInitialSession();

  const handleUpdateMessages = (newMessages) => {
    setChatSessions((prevSessions) => {
      if (!prevSessions || prevSessions.length === 0) {
        const targetId = activeSessionId || 'session_default';
        const firstUserMsg = newMessages.find((m) => m.role === 'user');
        const title = firstUserMsg
          ? (firstUserMsg.content.slice(0, 42) + (firstUserMsg.content.length > 42 ? '...' : ''))
          : 'New Research Session';
        return [{
          id: targetId,
          title,
          snippet: newMessages[newMessages.length - 1]?.content?.slice(0, 75) + '...' || '',
          time: 'Just now',
          timestamp: Date.now(),
          messages: newMessages
        }];
      }

      const targetId = (activeSessionId && prevSessions.some((s) => s.id === activeSessionId))
        ? activeSessionId
        : prevSessions[0].id;

      return prevSessions.map((session) => {
        if (session.id === targetId) {
          const lastMsg = newMessages[newMessages.length - 1];
          const firstUserMsg = newMessages.find((m) => m.role === 'user');
          let title = session.title;
          if ((!title || title === 'New Research Session' || title === 'Research Session') && firstUserMsg) {
            title = firstUserMsg.content.slice(0, 42) + (firstUserMsg.content.length > 42 ? '...' : '');
          }

          return {
            ...session,
            title,
            snippet: lastMsg?.content?.slice(0, 75) + '...' || session.snippet,
            time: 'Just now',
            timestamp: Date.now(),
            messages: newMessages
          };
        }
        return session;
      });
    });
  };

  const handleStartNewChat = () => {
    const newSessionId = `session_${Date.now()}`;
    const newSession = {
      id: newSessionId,
      title: 'New Research Session',
      snippet: 'Ready for cross-document query...',
      time: 'Just now',
      timestamp: Date.now(),
      messages: [
        {
          id: `welcome_${Date.now()}`,
          role: 'assistant',
          content: "New Research Session initialized. What statutory filing or data would you like to explore?",
          citations: [],
          chartData: null,
          conflicts: []
        }
      ]
    };
    setChatSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSessionId);
    setAskAiQuery(null);
  };

  const handleClearHistory = () => {
    if (confirm("Clear messages in this conversation?")) {
      handleUpdateMessages([
        {
          id: `welcome_${Date.now()}`,
          role: 'assistant',
          content: "Conversation cleared. Ready for your next query.",
          citations: [],
          chartData: null,
          conflicts: []
        }
      ]);
    }
  };

  const handleSelectSession = (sessionId) => {
    setActiveSessionId(sessionId);
    setAskAiQuery(null);
  };

  const handleUpdatePermission = async (docId, permission) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, permission } : d))
    );

    try {
      await fetch(`/api/documents/${docId}/permissions`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permission })
      });
    } catch (e) {
      console.warn("Could not patch permissions to backend:", e);
    }
  };

  const handleDeleteDocument = async (docId) => {
    setDocuments((prev) => prev.filter((d) => d.id !== docId));
    try {
      const res = await fetch(`/api/documents/${docId}?user_role=Admin`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Delete failed');
      }
      fetchWorkspaceData();
    } catch (e) {
      console.warn("Delete endpoint error:", e);
    }
  };

  // Triggering the Signature 3D Evidence Echo
  const handleOpenEvidenceEcho = (evidenceItem) => {
    setEchoData({
      docId: evidenceItem.doc_id || evidenceItem.docId || 'doc_annual_report_2026',
      docName: evidenceItem.doc_name || evidenceItem.docName || 'Annual Report 2026',
      location: evidenceItem.location || `Page ${evidenceItem.page || 42}`,
      section: evidenceItem.section || 'Revenue Performance',
      score: evidenceItem.relevance_score || evidenceItem.score || 0.984,
      excerpt: evidenceItem.excerpt,
      fullText: evidenceItem.full_text || evidenceItem.excerpt
    });
    setIsEchoConflictMode(false);
    setIsEchoOpen(true);
  };

  // Triggering Conflict 3D Evidence Echo
  const handleOpenConflictEcho = (conflictItem) => {
    const details = conflictItem?.details || [];
    setEchoData({
      conflictCardA: {
        docName: details[0]?.doc_name || "Annual Report 2026",
        docId: details[0]?.doc_id || "doc_annual_report_2026",
        pageLocation: "Page 42 · Revenue Performance",
        reportedValue: details[0]?.reported_value || "₹82 Cr",
        excerpt: details[0]?.excerpt || "Total consolidated statutory revenue for fiscal year 2026 achieved ₹82 Cr across enterprise software subscriptions, cloud platforms, and expansion accounts..."
      },
      conflictCardB: {
        docName: details[1]?.doc_name || "Audit Report 2026",
        docId: details[1]?.doc_id || "doc_audit_report_2026",
        pageLocation: "Page 17 · Statutory Financial Reconciliations",
        reportedValue: details[1]?.reported_value || "₹76 Cr",
        excerpt: details[1]?.excerpt || "Following an independent statutory audit of deferred subscription contracts and revenue realization adjustments, net verified revenue for fiscal year 2026 is reconciled to ₹76 Cr..."
      }
    });
    setIsEchoConflictMode(true);
    setIsEchoOpen(true);
  };

  // Navigating to Ask AI from any view
  const handleNavigateToAskAI = (query = null) => {
    if (query) {
      setAskAiQuery(query);
    }
    setActiveTab('ask-ai');
  };

  const handleStartVoiceChat = () => {
    setAskAiQuery(null);
    setVoiceChatLaunchRequested(true);
    setActiveTab('ask-ai');
  };

  // Navigating to Editor
  const handleNavigateToEditor = (docId = null, instruction = null) => {
    if (docId) setEditorDocId(docId);
    if (instruction) setEditorInstruction(instruction);
    setActiveTab('editor');
  };

  // Navigating to Versions
  const handleNavigateToVersions = (docId = null) => {
    if (docId) setVersionsDocId(docId);
    setActiveTab('versions');
  };
  const handleLogout = () => {
    if (confirm("Sign out of Aethel Intelligence Workspace?")) {
      window.location.reload();
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#070A12] text-[#F1F5F9] font-sans antialiased selection:bg-indigo-600 selection:text-white">
      {/* ========================================================================= */}
      {/* MINIMAL LEFT SIDEBAR SHELL                                                */}
      {/* ========================================================================= */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === 'ask-ai') setAskAiQuery(null);
          setActiveTab(tab);
        }}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        onOpenProfileSettings={() => setIsProfileSettingsOpen(true)}
        onLogout={handleLogout}
      />

      {/* ========================================================================= */}
      {/* MAIN WORKSPACE VIEWPORT                                                   */}
      {/* ========================================================================= */}
      <main
        className={`flex-1 h-screen overflow-y-auto relative transition-all duration-300 ${
          isEchoOpen ? 'workspace-receded' : ''
        }`}
      >
        {activeTab === 'dashboard' && (
          <Dashboard
            documents={documents}
            conflicts={conflicts}
            recentConversations={chatSessions}
            onNavigateToAskAI={handleNavigateToAskAI}
            onStartVoiceChat={handleStartVoiceChat}
            onOpenUpload={() => setIsUploadOpen(true)}
            onInspectDoc={(id) => setViewerDocId(id)}
            onOpenConflictEcho={handleOpenConflictEcho}
            onSelectConversation={(sessionId) => {
              setActiveSessionId(sessionId);
              setActiveTab('ask-ai');
            }}
          />
        )}

        {activeTab === 'library' && (
          <DocumentLibrary
            documents={documents}
            onOpenUpload={() => setIsUploadOpen(true)}
            onSelectDoc={(id) => setViewerDocId(id)}
            onNavigateToAskAI={handleNavigateToAskAI}
            onNavigateToVersions={handleNavigateToVersions}
            onNavigateToEditor={handleNavigateToEditor}
            onExtractDeadlines={(docId) => setActiveTab('deadlines')}
            onDeleteDoc={handleDeleteDocument}
            onUpdatePermission={handleUpdatePermission}
          />
        )}

        {activeTab === 'deadlines' && (
          <DeadlinesView
            documents={documents}
            onShowToast={showToast}
            userEmail="julian.vance@intelligence.ai"
          />
        )}

        {activeTab === 'play-progress' && (
          <PlayAndProgressView onShowToast={showToast} />
        )}

        {activeTab === 'ask-ai' && (
          <div className="p-4 h-full">
            <AskAI
              documents={documents}
              initialQuery={askAiQuery}
              messages={activeSession?.messages || []}
              onUpdateMessages={handleUpdateMessages}
              chatSessions={chatSessions}
              activeSessionId={activeSessionId}
              onSelectSession={handleSelectSession}
              onStartNewChat={handleStartNewChat}
              onClearHistory={handleClearHistory}
              onOpenEvidenceEcho={handleOpenEvidenceEcho}
              onOpenConflictEcho={handleOpenConflictEcho}
              onOpenDocument={(id) => setViewerDocId(id)}
              startVoiceChat={voiceChatLaunchRequested}
              onVoiceChatStarted={() => setVoiceChatLaunchRequested(false)}
            />
          </div>
        )}

        {activeTab === 'versions' && (
          <VersionsView
            document={documents.find((d) => d.id === (versionsDocId || editorDocId)) || documents[3] || documents[0]}
            documents={documents}
            onSelectDocument={(id) => setVersionsDocId(id)}
            onEditCurrentVersion={(id) => handleNavigateToEditor(id || versionsDocId || editorDocId)}
            onRestoreVersion={() => fetchWorkspaceData()}
          />
        )}

        {activeTab === 'editor' && (
          <DocumentEditor
            document={documents.find((d) => d.id === editorDocId) || documents[3] || documents[0]}
            documents={documents}
            initialInstruction={editorInstruction}
            onSelectDocument={(id) => setEditorDocId(id)}
            onApprovedChange={() => {
              fetchWorkspaceData();
            }}
            onNavigateToVersions={(docId) => handleNavigateToVersions(docId || editorDocId)}
          />
        )}
      </main>

      {/* ========================================================================= */}
      {/* SIGNATURE 3D EVIDENCE ECHO OVERLAY                                        */}
      {/* ========================================================================= */}
      <EvidenceEchoModal
        isOpen={isEchoOpen}
        onClose={() => setIsEchoOpen(false)}
        evidenceData={echoData}
        isConflictMode={isEchoConflictMode}
        onOpenDocument={(id) => setViewerDocId(id)}
        onOpenEditor={(instruction) => handleNavigateToEditor(null, instruction)}
      />

      {/* Document Upload Modal */}
      <DocumentUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploadSuccess={fetchWorkspaceData}
      />

      {/* Document Content & Chunk Inspector Modal */}
      <DocumentViewerModal
        docId={viewerDocId}
        isOpen={viewerDocId !== null}
        onClose={() => setViewerDocId(null)}
        onDocumentUpdated={fetchWorkspaceData}
      />

      {/* Profile & Settings Modal */}
      <ProfileSettingsModal
        isOpen={isProfileSettingsOpen}
        onClose={() => setIsProfileSettingsOpen(false)}
        onLogout={handleLogout}
      />

      {/* Floating Success / Action Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-start gap-3 p-4 rounded-2xl bg-[#0E1528] border border-indigo-500/40 text-white shadow-2xl shadow-black/80 max-w-sm animate-in fade-in slide-in-from-bottom-5">
          <div className="mt-0.5 shrink-0">
            {toast.type === 'error' ? (
              <AlertCircle className="w-5 h-5 text-rose-400" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-semibold text-white tracking-tight">{toast.title}</h4>
            <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.message}</p>
            {toast.link && (
              <a
                href={toast.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 mt-2 underline underline-offset-2"
              >
                <span>{toast.linkLabel || 'Open in Google Calendar'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}