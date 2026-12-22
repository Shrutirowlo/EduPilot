import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Sparkles,
  Filter,
  Search,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  FileText,
  Clock,
  Layers,
  ArrowRight,
  Plus,
  Mail,
  ShieldCheck,
  Globe,
  Circle,
  PlayCircle,
  Check,
  X
} from 'lucide-react';
import DeadlineConfirmationCard from './DeadlineConfirmationCard';

export default function DeadlinesView({
  documents = [],
  onShowToast,
  userEmail = 'student@EduMind AI.app'
}) {
  const [candidates, setCandidates] = useState([]);
  const [confirmed, setConfirmed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'todo' | 'inprogress' | 'done' | 'pending'
  const [googleStatus, setGoogleStatus] = useState({ connected: false });
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);

  // Manual deadline form state
  const [manualTitle, setManualTitle] = useState('');
  const [manualDate, setManualDate] = useState('');
  const [manualTime, setManualTime] = useState('');
  const [manualCourse, setManualCourse] = useState('');
  const [manualStatus, setManualStatus] = useState('todo');
  const [manualNotes, setManualNotes] = useState('');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [confRes, statusRes] = await Promise.all([
        fetch('/api/deadlines/confirmed'),
        fetch('/api/calendar/status')
      ]);

      if (confRes.ok) {
        const confList = await confRes.json();
        setConfirmed(confList);
      }
      if (statusRes.ok) {
        const status = await statusRes.json();
        setGoogleStatus(status);
      }

      // Check URL query parameters for OAuth redirect status
      const params = new URLSearchParams(window.location.search);
      if (params.get('oauth') === 'success') {
        onShowToast?.({
          type: 'success',
          title: 'Google Calendar Connected',
          message: 'Secondary calendar "College Deadlines" created and connected.'
        });
      } else if (params.get('oauth') === 'error') {
        onShowToast?.({
          type: 'error',
          title: 'Calendar Connection Failed',
          message: params.get('msg') || 'Failed to authenticate with Google.'
        });
      }
    } catch (e) {
      console.warn('Failed to load deadlines data:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleExtractFromDocuments = async () => {
    setExtracting(true);
    try {
      let combinedCandidates = [];
      const docsToScan = selectedDocId === 'all'
        ? documents
        : documents.filter(d => d.id === selectedDocId);

      for (const doc of docsToScan) {
        try {
          const res = await fetch('/api/deadlines/extract', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ doc_id: doc.id })
          });
          if (res.ok) {
            const data = await res.json();
            if (data.deadlines && data.deadlines.length > 0) {
              combinedCandidates.push(...data.deadlines);
            }
          }
        } catch (e) {
          console.warn(`Extraction error for ${doc.id}:`, e);
        }
      }

      // Deduplicate by title & date
      const unique = [];
      const seen = new Set();
      for (const c of combinedCandidates) {
        const key = `${c.title.toLowerCase()}_${c.due_date}`;
        if (!seen.has(key)) {
          seen.add(key);
          unique.push(c);
        }
      }

      // Filter out those already confirmed
      const confirmedKeys = new Set(confirmed.map(c => `${c.title.toLowerCase()}_${c.due_date}`));
      const newCandidates = unique.filter(c => !confirmedKeys.has(`${c.title.toLowerCase()}_${c.due_date}`));

      setCandidates(newCandidates);

      onShowToast?.({
        type: 'info',
        title: 'Document Scan Complete',
        message: `Found ${newCandidates.length} candidate deadlines from scanned notices.`
      });
    } catch (e) {
      alert('Failed to extract deadlines: ' + e.message);
    } finally {
      setExtracting(false);
    }
  };

  const handleConfirmDeadline = async (reviewedDeadline) => {
    try {
      const res = await fetch('/api/deadlines/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewedDeadline)
      });
      if (res.ok) {
        const saved = await res.json();
        // Remove from candidates
        setCandidates(prev => prev.filter(c => c.id !== reviewedDeadline.id));
        // Add to confirmed
        setConfirmed(prev => [saved, ...prev.filter(c => c.id !== saved.id)]);
        onShowToast?.({
          type: 'success',
          title: 'Deadline Confirmed',
          message: `"${saved.title}" added to your deadlines.`
        });
      }
    } catch (e) {
      alert('Failed to confirm deadline: ' + e.message);
    }
  };

  const handleCreateManualDeadline = async (e) => {
    e.preventDefault();
    if (!manualTitle.trim()) {
      alert('Please enter a deadline title.');
      return;
    }
    if (!manualDate.trim()) {
      alert('Please select a due date.');
      return;
    }

    try {
      const res = await fetch('/api/deadlines/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: manualTitle.trim(),
          due_date: manualDate.trim(),
          due_time: manualTime.trim() || null,
          source_doc: manualCourse.trim() || 'Manual Entry',
          workflow_status: manualStatus,
          description: manualNotes.trim()
        })
      });

      if (res.ok) {
        const newDl = await res.json();
        setConfirmed(prev => [newDl, ...prev]);
        setIsManualModalOpen(false);
        // Reset form
        setManualTitle('');
        setManualDate('');
        setManualTime('');
        setManualCourse('');
        setManualStatus('todo');
        setManualNotes('');
        onShowToast?.({
          type: 'success',
          title: 'Deadline Created',
          message: `"${newDl.title}" created successfully.`
        });
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.detail || 'Failed to create deadline');
      }
    } catch (err) {
      alert('Error creating deadline: ' + err.message);
    }
  };

  const handleStatusUpdate = async (deadlineId, newStatus) => {
    // Optimistic update
    setConfirmed(prev =>
      prev.map(d => (d.id === deadlineId ? { ...d, workflow_status: newStatus } : d))
    );

    try {
      const res = await fetch(`/api/deadlines/${deadlineId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflow_status: newStatus })
      });
      if (!res.ok) {
        fetchInitialData();
      } else {
        const labels = { todo: 'To Do', inprogress: 'In Progress', done: 'Done' };
        onShowToast?.({
          type: 'info',
          title: 'Status Updated',
          message: `Deadline set to "${labels[newStatus]}".`
        });
      }
    } catch (e) {
      console.warn('Status update network error:', e);
      fetchInitialData();
    }
  };

  const handleIgnoreCandidate = (id) => {
    setCandidates(prev => prev.filter(c => c.id !== id));
    onShowToast?.({
      type: 'info',
      title: 'Candidate Dismissed',
      message: 'Deadline ignored and removed from pending queue.'
    });
  };

  const handleDeleteConfirmed = async (deadlineId) => {
    if (!confirm('Are you sure you want to remove this deadline?')) return;
    try {
      const res = await fetch(`/api/deadlines/confirmed/${deadlineId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setConfirmed(prev => prev.filter(c => c.id !== deadlineId));
        onShowToast?.({
          type: 'info',
          title: 'Deadline Removed',
          message: 'Deadline removed from active list.'
        });
      }
    } catch (e) {
      alert('Failed to delete deadline: ' + e.message);
    }
  };

  const handleSyncToGoogle = async (deadline) => {
    try {
      const res = await fetch('/api/calendar/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deadline })
      });
      if (res.ok) {
        const data = await res.json();
        setConfirmed(prev =>
          prev.map(d =>
            d.id === deadline.id ? { ...d, synced_to_google: true, google_html_link: data.html_link } : d
          )
        );
        onShowToast?.({
          type: 'success',
          title: 'Synced to Google Calendar',
          message: `Added to "College Deadlines" secondary calendar.`
        });
      } else {
        const err = await res.json().catch(() => ({}));
        alert('Google Calendar Sync Error: ' + (err.detail || 'Failed'));
      }
    } catch (e) {
      alert('Sync network error: ' + e.message);
    }
  };

  const handleSendEmailReminder = async (deadline, recipient) => {
    try {
      const res = await fetch('/api/deadlines/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deadline,
          recipient_email: recipient || userEmail
        })
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.status === 'sent' && data.mode === 'live') {
        onShowToast?.({
          type: 'success',
          title: 'Email Sent',
          message: `Reminder sent to ${data.recipient}.`
        });
        return data;
      } else if (res.ok && data.mode === 'preview') {
        onShowToast?.({
          type: 'info',
          title: 'Email Simulated',
          message: `Email prepared for ${data.recipient}. (Configure SMTP in Settings for live delivery, or use 'Open in Mail App').`
        });
        return data;
      } else {
        onShowToast?.({
          type: 'error',
          title: 'Email Failed',
          message: data.message || data.error || 'SMTP delivery failed. Check credentials in Settings.'
        });
        return data;
      }
    } catch (e) {
      onShowToast?.({
        type: 'error',
        title: 'Dispatch Error',
        message: e.message
      });
      throw e;
    }
  };

  // Filtered lists
  const filteredCandidates = candidates.filter(c => {
    const matchesDoc = selectedDocId === 'all' || (c.source_doc && c.source_doc.includes(selectedDocId));
    const matchesQuery = !searchQuery || c.title.toLowerCase().includes(searchQuery.toLowerCase()) || c.due_date.includes(searchQuery);
    return matchesDoc && matchesQuery;
  });

  const filteredConfirmed = confirmed.filter(c => {
    const matchesDoc = selectedDocId === 'all' || (c.source_doc && c.source_doc.includes(selectedDocId));
    const matchesQuery = !searchQuery || c.title.toLowerCase().includes(searchQuery.toLowerCase()) || c.due_date.includes(searchQuery);
    const status = c.workflow_status || 'todo';

    if (activeTab === 'todo') return matchesDoc && matchesQuery && status === 'todo';
    if (activeTab === 'inprogress') return matchesDoc && matchesQuery && status === 'inprogress';
    if (activeTab === 'done') return matchesDoc && matchesQuery && status === 'done';
    return matchesDoc && matchesQuery;
  });

  // Count summaries
  const todoCount = confirmed.filter(d => (d.workflow_status || 'todo') === 'todo').length;
  const inProgressCount = confirmed.filter(d => d.workflow_status === 'inprogress').length;
  const doneCount = confirmed.filter(d => d.workflow_status === 'done').length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-7 animate-in fade-in duration-300">
      {/* Top Banner / Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs font-mono text-indigo-300 mb-2">
            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
            <span>EduMind AI Academic Planner</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Deadlines
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track, manage, and complete upcoming submissions, assignments, and exams.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsManualModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Deadline</span>
          </button>

          <button
            onClick={handleExtractFromDocuments}
            disabled={extracting}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-2 transition-colors active:scale-95"
            title="Scan uploaded documents to extract dates and notices"
          >
            {extracting ? (
              <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
            ) : (
              <Sparkles className="w-4 h-4 text-indigo-400" />
            )}
            <span>{extracting ? 'Scanning...' : 'Scan Documents'}</span>
          </button>
        </div>
      </div>

      {/* 4 Clean Workflow Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Total Confirmed */}
        <div
          onClick={() => setActiveTab('all')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            activeTab === 'all'
              ? 'bg-indigo-600/10 border-indigo-500/40 shadow-sm'
              : 'bg-[#0E1528] border-white/8 hover:border-white/20'
          }`}
        >
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
            Total Deadlines
          </span>
          <span className="text-2xl font-bold text-white mt-1 block">
            {confirmed.length}
          </span>
          <span className="text-[11px] text-slate-500">Active tracked items</span>
        </div>

        {/* To Do */}
        <div
          onClick={() => setActiveTab('todo')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            activeTab === 'todo'
              ? 'bg-amber-500/10 border-amber-500/40 shadow-sm'
              : 'bg-[#0E1528] border-white/8 hover:border-white/20'
          }`}
        >
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
            To Do
          </span>
          <span className="text-2xl font-bold text-amber-400 mt-1 block">
            {todoCount}
          </span>
          <span className="text-[11px] text-slate-500">Ready to start</span>
        </div>

        {/* In Progress */}
        <div
          onClick={() => setActiveTab('inprogress')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            activeTab === 'inprogress'
              ? 'bg-indigo-500/15 border-indigo-500/40 shadow-sm'
              : 'bg-[#0E1528] border-white/8 hover:border-white/20'
          }`}
        >
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
            In Progress
          </span>
          <span className="text-2xl font-bold text-indigo-400 mt-1 block">
            {inProgressCount}
          </span>
          <span className="text-[11px] text-slate-500">Currently being worked on</span>
        </div>

        {/* Done / Completed */}
        <div
          onClick={() => setActiveTab('done')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            activeTab === 'done'
              ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm'
              : 'bg-[#0E1528] border-white/8 hover:border-white/20'
          }`}
        >
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
            Completed
          </span>
          <span className="text-2xl font-bold text-emerald-400 mt-1 block">
            {doneCount}
          </span>
          <span className="text-[11px] text-slate-500">Finished assignments</span>
        </div>
      </div>

      {/* Candidate Notice Banner (if unreviewed items exist) */}
      {candidates.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h4 className="text-sm font-semibold text-white">
                {candidates.length} Scanned Deadline Candidate(s) Found
              </h4>
              <p className="text-xs text-slate-300">
                Notice dates extracted from documents. Verify and click "Add to Deadlines".
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('pending')}
            className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950 transition-colors shadow-sm"
          >
            Review Candidates ({candidates.length})
          </button>
        </div>
      )}

      {/* Filter and Tab Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-2 bg-[#090D18] border border-white/8 rounded-xl">
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
          {[
            { id: 'all', label: 'All', count: confirmed.length },
            { id: 'todo', label: 'To Do', count: todoCount },
            { id: 'inprogress', label: 'In Progress', count: inProgressCount },
            { id: 'done', label: 'Done', count: doneCount },
            { id: 'pending', label: 'Pending Review', count: candidates.length }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                activeTab === tab.id ? 'bg-indigo-800 text-white' : 'bg-white/5 text-slate-400'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Right Search and Source Filter */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {documents.length > 0 && (
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="bg-[#131B2E] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 pr-8"
            >
              <option value="all">All Documents</option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name.length > 25 ? d.name.slice(0, 25) + '...' : d.name}
                </option>
              ))}
            </select>
          )}

          {/* Search box */}
          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search deadlines..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#131B2E] border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-8">
        {/* PENDING REVIEW CANDIDATES */}
        {activeTab === 'pending' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Pending Review ({filteredCandidates.length})</span>
              </h2>
              <span className="text-xs text-slate-400">
                Extracted from notices. Review, edit, and click "Add to Deadlines".
              </span>
            </div>

            {filteredCandidates.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCandidates.map((dl) => (
                  <DeadlineConfirmationCard
                    key={dl.id}
                    deadline={dl}
                    isConfirmed={false}
                    googleConnected={googleStatus.connected}
                    onConfirm={handleConfirmDeadline}
                    onIgnore={() => handleIgnoreCandidate(dl.id)}
                    userEmail={userEmail}
                  />
                ))}
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-[#090D18] border border-white/5 space-y-3">
                <Calendar className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm text-slate-400">
                  No candidate dates pending review. Click "Scan Documents" above to analyze uploaded syllabus and notice files.
                </p>
              </div>
            )}
          </div>
        )}

        {/* CONFIRMED / ACTIVE DEADLINES */}
        {activeTab !== 'pending' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>
                  {activeTab === 'all' && `All Deadlines (${filteredConfirmed.length})`}
                  {activeTab === 'todo' && `To Do (${filteredConfirmed.length})`}
                  {activeTab === 'inprogress' && `In Progress (${filteredConfirmed.length})`}
                  {activeTab === 'done' && `Completed (${filteredConfirmed.length})`}
                </span>
              </h2>
            </div>

            {filteredConfirmed.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredConfirmed.map((dl) => (
                  <DeadlineConfirmationCard
                    key={dl.id}
                    deadline={dl}
                    isConfirmed={true}
                    googleConnected={googleStatus.connected}
                    onDelete={handleDeleteConfirmed}
                    onSyncGoogle={handleSyncToGoogle}
                    onSendEmail={handleSendEmailReminder}
                    onUpdateStatus={handleStatusUpdate}
                    userEmail={userEmail}
                  />
                ))}
              </div>
            ) : (
              <div className="p-10 text-center rounded-2xl bg-[#090D18] border border-white/5 space-y-3">
                <CheckCircle2 className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="text-sm text-slate-300 font-medium">
                  {confirmed.length === 0
                    ? 'No deadlines added yet.'
                    : `No deadlines in "${activeTab}" status.`}
                </p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Click "+ Add Deadline" to manually create a task, or "Scan Documents" to extract dates from circulars and schedules.
                </p>
                <button
                  onClick={() => setIsManualModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white inline-flex items-center gap-2 transition-colors mt-2"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Your First Deadline</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Manual Deadline Creation Modal */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-[#0E1528] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-white/8 bg-[#090D18]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Add New Deadline</h3>
                  <p className="text-xs text-slate-400">Create an assignment, exam, or submission milestone</p>
                </div>
              </div>
              <button
                onClick={() => setIsManualModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateManualDeadline} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="e.g., Computer Networks Lab Report 3"
                  className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/60 placeholder:text-slate-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/60"
                  />
                </div>

                <div>
                  <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                    Due Time (Optional)
                  </label>
                  <input
                    type="time"
                    value={manualTime}
                    onChange={(e) => setManualTime(e.target.value)}
                    className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                    Subject / Course Tag
                  </label>
                  <input
                    type="text"
                    value={manualCourse}
                    onChange={(e) => setManualCourse(e.target.value)}
                    placeholder="e.g., CS-402, TEIT Sem 5"
                    className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/60 placeholder:text-slate-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                    Initial Status
                  </label>
                  <select
                    value={manualStatus}
                    onChange={(e) => setManualStatus(e.target.value)}
                    className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/60"
                  >
                    <option value="todo">To Do</option>
                    <option value="inprogress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                  Notes & Description (Optional)
                </label>
                <textarea
                  rows={3}
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  placeholder="Submission instructions, submission portal link, or guidelines..."
                  className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/60 placeholder:text-slate-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/8">
                <button
                  type="button"
                  onClick={() => setIsManualModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors shadow-md shadow-indigo-600/25"
                >
                  Save Deadline
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
