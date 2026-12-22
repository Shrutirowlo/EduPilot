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

// Initial default sessions if none stored in localStorage
const DEFAULT_SESSIONS = [
  {
    id: 'session_revenue_reconciliation',
    title: "FY2026 Statutory Revenue Reconciliation",
    snippet: "Investigated ₹82 Cr in Annual Report vs ₹76 Cr statutory audit baseline...",
    time: "10 mins ago",
    timestamp: Date.now() - 600000,
    messages: [
      {
        id: 'init_welcome',
        role: 'assistant',
        content: "Welcome to the Intelligence Workspace. I can cross-examine statutory filings, verify cross-document discrepancies, and generate contextual visual models from verified numerical evidence.\n\nTry asking about **FY2026 Revenue Performance**, **Monthly Trajectories**, or **Subsidiary Headcount Allocations**.",
        citations: [],
        chartData: null,
        conflicts: []
      },
      {
        id: 'msg_u1',
        role: 'user',
        content: 'How did revenue perform during 2026?'
      },
      {
        id: 'msg_a1',
        role: 'assistant',
        content: 'Total consolidated statutory revenue for fiscal year 2026 reached **₹82 Cr**, representing a **28% year-over-year expansion** driven by enterprise cloud subscriptions and platform expansion accounts. Gross profit margins expanded to **74.2%**, with total operating expenditure managed at **₹54 Cr**.\n\nHowever, an independent statutory audit reconciled recognized net revenue to **₹76 Cr** following an adjustment of **₹6 Cr** in deferred multi-year enterprise contracts reallocated to FY2027 in accordance with statutory accounting standards.',
        citations: [
          {
            doc_id: 'doc_annual_report_2026',
            doc_name: 'Annual Report 2026',
            location: 'Page 42 · Revenue Performance',
            page: 42,
            excerpt: 'Total consolidated statutory revenue for fiscal year 2026 achieved ₹82 Cr across enterprise software subscriptions, cloud platforms, and expansion accounts...'
          },
          {
            doc_id: 'doc_audit_report_2026',
            doc_name: 'Audit Report 2026',
            location: 'Page 17 · Statutory Financial Reconciliations',
            page: 17,
            excerpt: 'Following an independent statutory audit of deferred subscription contracts and revenue realization adjustments, net verified revenue for fiscal year 2026 is reconciled to ₹76 Cr...'
          }
        ],
        conflicts: [
          {
            entity: 'FY2026 Consolidated Revenue',
            discrepancy: '₹82 Cr (Annual Report) vs ₹76 Cr (Audit Report)',
            delta: '-₹6 Cr Statutory Audit Adjustment'
          }
        ]
      }
    ]
  },
  {
    id: 'session_monthly_trajectory',
    title: "Monthly Revenue & Subscription Trajectory",
    snippet: "Synthesized monthly progression from ₹6.1 Cr (Jan) to ₹9.8 Cr (Dec)...",
    time: "2 hours ago",
    timestamp: Date.now() - 7200000,
    messages: [
      {
        id: 'msg_u2',
        role: 'user',
        content: 'Show monthly revenue for 2026'
      },
      {
        id: 'msg_a2',
        role: 'assistant',
        content: 'Across fiscal year 2026, monthly revenue demonstrated continuous acceleration, climbing from **₹6.1 Cr in January** to **₹9.8 Cr in December**. Growth was predominantly propelled by core Cloud Subscriptions (which expanded from ₹4.8 Cr to ₹8.0 Cr), while operating margins improved steadily from 32.4% to 41.2% by year end.',
        chartData: {
          chartType: 'line',
          title: 'Monthly Revenue 2026 (₹ Cr)',
          xKey: 'month',
          unit: '₹ Crores',
          description: 'Continuous monthly trajectory across FY2026 progressing from ₹6.1 Cr in Jan to ₹9.8 Cr in Dec, accompanied by rising operating margins.',
          data: [
            { month: 'Jan', revenue: 6.1, subscriptions: 4.8 },
            { month: 'Feb', revenue: 6.3, subscriptions: 5.0 },
            { month: 'Mar', revenue: 6.8, subscriptions: 5.4 },
            { month: 'Apr', revenue: 7.2, subscriptions: 5.8 },
            { month: 'May', revenue: 7.5, subscriptions: 6.0 },
            { month: 'Jun', revenue: 7.9, subscriptions: 6.4 },
            { month: 'Jul', revenue: 8.2, subscriptions: 6.6 },
            { month: 'Aug', revenue: 8.4, subscriptions: 6.8 },
            { month: 'Sep', revenue: 8.8, subscriptions: 7.1 },
            { month: 'Oct', revenue: 9.1, subscriptions: 7.4 },
            { month: 'Nov', revenue: 9.4, subscriptions: 7.6 },
            { month: 'Dec', revenue: 9.8, subscriptions: 8.0 }
          ],
          series: [
            { key: 'revenue', name: 'Total Revenue (₹ Cr)', color: '#7C7CF8' },
            { key: 'subscriptions', name: 'Cloud Subscriptions (₹ Cr)', color: '#2DD4BF' }
          ]
        },
        citations: [
          {
            doc_id: 'doc_monthly_revenue_2026',
            doc_name: 'FY2026 Monthly Revenue Ledger.xlsx',
            location: 'Sheet 1 · Monthly Breakdown',
            page: 1,
            excerpt: 'ACME GLOBAL ENTERPRISE — FY2026 MONTHLY REVENUE LEDGER (₹ Cr): Jan 6.1 Cr, Dec 9.8 Cr run-rate.'
          }
        ]
      }
    ]
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'library' | 'ask-ai' | 'versions' | 'editor'
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Application Data State
  const [documents, setDocuments] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Persistent Multi-Session Chat State
  const [chatSessions, setChatSessions] = useState(() => {
    try {
      const saved = localStorage.getItem('docuintel_chat_sessions');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn("Error reading chat sessions from localStorage:", e);
    }
    return DEFAULT_SESSIONS;
  });

  const [activeSessionId, setActiveSessionId] = useState(() => {
    try {
      return localStorage.getItem('docuintel_active_session_id') || 'session_revenue_reconciliation';
    } catch (e) {
      return 'session_revenue_reconciliation';
    }
  });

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
      localStorage.setItem('docuintel_active_session_id', activeSessionId);
    } catch (e) {
      console.warn("Failed to persist active session id:", e);
    }
  }, [activeSessionId]);

  // Interactive Flow States
  const [askAiQuery, setAskAiQuery] = useState(null);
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
      console.warn("API initialization offline or local fallback:", err);
      // Fallback sample data if backend is starting up
      setDocuments([
        {
          id: 'doc_annual_report_2026',
          name: 'Annual_Report_2026.pdf',
          title: 'Annual Report 2026',
          file_type: '.pdf',
          pages: 48,
          current_version: 'v1.0',
          permission: 'Read & Write',
          uploaded_at: '2026-09-26T09:15:00',
          status: 'ready'
        },
        {
          id: 'doc_audit_report_2026',
          name: 'Audit_Report_2026.docx',
          title: 'Audit Report 2026',
          file_type: '.docx',
          pages: 24,
          current_version: 'v1.0',
          permission: 'Read',
          uploaded_at: '2026-09-26T09:20:00',
          status: 'ready'
        },
        {
          id: 'doc_monthly_revenue_2026',
          name: 'FY2026_Monthly_Revenue_Ledger.xlsx',
          title: 'FY2026 Monthly Revenue Ledger',
          file_type: '.xlsx',
          pages: 12,
          current_version: 'v1.0',
          permission: 'Read & Write',
          uploaded_at: '2026-09-26T09:25:00',
          status: 'ready'
        },
        {
          id: 'doc_exec_summary_2026',
          name: 'Executive_Summary_2026.docx',
          title: 'Executive Summary 2026',
          file_type: '.docx',
          pages: 6,
          current_version: 'v3',
          permission: 'Read & Write',
          uploaded_at: '2026-09-26T09:30:00',
          status: 'ready'
        },
        {
          id: 'doc_zenith_scan',
          name: 'Zenith_Labs_Merger_Scan.png',
          title: 'Zenith Labs Merger Scan',
          file_type: '.png',
          pages: 2,
          current_version: 'v1.0',
          permission: 'Read',
          uploaded_at: '2026-09-26T09:35:00',
          status: 'ready'
        }
      ]);

      setConflicts([
        {
          entity: "FY2026 Consolidated Revenue",
          severity: "HIGH",
          discrepancy_type: "Statutory vs Audited Revenue",
          description: "Conflict detected between Annual Report provisional revenue and independent Audit Report statutory reconciled revenue.",
          details: [
            {
              doc_name: "Annual Report 2026",
              doc_id: "doc_annual_report_2026",
              reported_value: "₹82 Cr",
              excerpt: "Total consolidated statutory revenue for fiscal year 2026 achieved ₹82 Cr across enterprise software subscriptions, cloud platforms, and expansion accounts..."
            },
            {
              doc_name: "Audit Report 2026",
              doc_id: "doc_audit_report_2026",
              reported_value: "₹76 Cr",
              excerpt: "Following an independent statutory audit of deferred subscription contracts and revenue realization adjustments, net verified revenue for fiscal year 2026 is reconciled to ₹76 Cr..."
            }
          ]
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Chat History Management Handlers
  const activeSession = chatSessions.find((s) => s.id === activeSessionId) || chatSessions[0];

  const handleUpdateMessages = (newMessages) => {
    setChatSessions((prevSessions) => {
      return prevSessions.map((session) => {
        if (session.id === activeSessionId) {
          // Compute summary snippet and title if default
          const lastMsg = newMessages[newMessages.length - 1];
          const firstUserMsg = newMessages.find((m) => m.role === 'user');
          let title = session.title;
          if (title === 'New Research Session' && firstUserMsg) {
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
    if (!confirm("Are you sure you want to permanently delete this document from the repository?")) {
      return;
    }
    setDocuments((prev) => prev.filter((d) => d.id !== docId));
    try {
      await fetch(`/api/documents/${docId}`, { method: 'DELETE' });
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
            onDeleteDoc={handleDeleteDocument}
            onUpdatePermission={handleUpdatePermission}
          />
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
    </div>
  );
}
