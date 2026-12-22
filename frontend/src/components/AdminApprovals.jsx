import React, { useState } from 'react';
import {
  ShieldCheck,
  Check,
  X,
  AlertCircle,
  FileText,
  Clock,
  User,
  GitPullRequest,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Sparkles,
  ShieldAlert,
  Loader2
} from 'lucide-react';

export default function AdminApprovals({
  proposals,
  onReviewProposal,
  userRole,
  onInspectDoc
}) {
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'reviewed'
  const [reviewingId, setReviewingId] = useState(null);
  const [rejectionModalId, setRejectionModalId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const isAdmin = userRole?.toLowerCase() === 'admin';

  const pendingList = proposals.filter((p) => p.status === 'pending');
  const reviewedList = proposals.filter((p) => p.status !== 'pending');

  const handleApprove = async (proposalId) => {
    if (!isAdmin) {
      alert("Permission Denied: Only Admins can approve modifications.");
      return;
    }
    setReviewingId(proposalId);
    try {
      await onReviewProposal(proposalId, true, 'Admin');
    } finally {
      setReviewingId(null);
    }
  };

  const handleRejectSubmit = async () => {
    if (!rejectionModalId) return;
    setReviewingId(rejectionModalId);
    try {
      await onReviewProposal(rejectionModalId, false, 'Admin', rejectionReason.trim() || 'Declined by Admin review');
      setRejectionModalId(null);
      setRejectionReason('');
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
            Admin Approval & Document Governance Hub
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Strict change-management workflow. AI-generated proposals require explicit admin confirmation before modifying knowledge records.
          </p>
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-2">
          {isAdmin ? (
            <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Authority Active
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              Member (Read-Only Mode)
            </span>
          )}
        </div>
      </div>

      {/* RBAC Member Notice if not admin */}
      {!isAdmin && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-amber-200 block mb-0.5">
              Role-Based Access Control Enforced
            </span>
            You are logged in as a **Standard Member**. You have full read-only permissions to query documents, view analytics, and inspect proposed changes. However, document modification approvals and rollbacks are restricted to **Authorized Admins**.
            <div className="mt-1.5 font-medium text-amber-200">
              👉 Tip: Switch your role to <strong>Admin</strong> in the top-right header to test approving modifications.
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'pending'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <GitPullRequest className="w-4 h-4" />
          Pending Admin Review ({pendingList.length})
        </button>
        <button
          onClick={() => setActiveTab('reviewed')}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'reviewed'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Clock className="w-4 h-4" />
          Historical Decisions ({reviewedList.length})
        </button>
      </div>

      {/* Pending Proposals Feed */}
      {activeTab === 'pending' ? (
        <div className="space-y-4">
          {pendingList.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-col items-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mb-3" />
              <h3 className="text-sm font-semibold text-slate-200">Approval Queue is Clean</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md">
                There are no pending document modification requests. When conflicts are reconciled or edits proposed, they appear here.
              </p>
            </div>
          ) : (
            pendingList.map((prop) => (
              <div
                key={prop.proposal_id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl space-y-4"
              >
                {/* Proposal Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      <GitPullRequest className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">{prop.title}</h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Pending Approval
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                        <span>Target: <strong className="text-slate-200">{prop.doc_name}</strong></span>
                        <span>•</span>
                        <span>Proposed by: {prop.created_by}</span>
                        <span>•</span>
                        <span>{new Date(prop.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setRejectionModalId(prop.proposal_id)}
                      disabled={!isAdmin || reviewingId === prop.proposal_id}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/40 text-rose-300 border border-slate-700 hover:border-rose-800/60 text-xs font-semibold transition-all disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                    <button
                      onClick={() => handleApprove(prop.proposal_id)}
                      disabled={!isAdmin || reviewingId === prop.proposal_id}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
                    >
                      {reviewingId === prop.proposal_id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      Approve & Mint Version
                    </button>
                  </div>
                </div>

                {/* Justification Context */}
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 text-xs text-slate-300">
                  <strong className="text-slate-100 font-semibold block mb-0.5">Rationale:</strong>
                  {prop.reason}
                </div>

                {/* Visual Side-by-Side Diff Viewer */}
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                    Visual Change Diff (Red: Original baseline | Green: Proposed replacement)
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                    {/* Before / Original */}
                    <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-900/40 text-rose-200 space-y-1">
                      <div className="text-[10px] uppercase font-bold text-rose-400 mb-1 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        Original Baseline Content (To be replaced)
                      </div>
                      <div className="p-3 rounded-lg bg-slate-950/80 border border-rose-900/30 whitespace-pre-wrap leading-relaxed">
                        {prop.original_content}
                      </div>
                    </div>

                    {/* After / Proposed */}
                    <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/40 text-emerald-200 space-y-1">
                      <div className="text-[10px] uppercase font-bold text-emerald-400 mb-1 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Proposed Content (New Increment)
                      </div>
                      <div className="p-3 rounded-lg bg-slate-950/80 border border-emerald-900/30 whitespace-pre-wrap leading-relaxed">
                        {prop.proposed_content}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer note */}
                <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1">
                  <span>Upon approval, a new version (e.g. v1.1) is automatically minted and knowledge chunks are re-indexed.</span>
                  <button
                    onClick={() => onInspectDoc(prop.doc_id)}
                    className="text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    View Document <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Reviewed Decisions Feed */
        <div className="space-y-3">
          {reviewedList.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-col items-center">
              <Clock className="w-12 h-12 text-slate-500 mb-3" />
              <p className="text-xs text-slate-400">No decisions have been logged yet.</p>
            </div>
          ) : (
            reviewedList.map((prop) => (
              <div
                key={prop.proposal_id}
                className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-100">{prop.title}</span>
                    {prop.status === 'approved' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3" /> Approved
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        <XCircle className="w-3 h-3" /> Rejected
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Document: {prop.doc_name} • Reviewed by: {prop.reviewed_by} on {new Date(prop.reviewed_at).toLocaleString()}
                  </p>
                  {prop.rejection_reason && (
                    <p className="text-[11px] text-rose-300 mt-1 italic">
                      Reason: {prop.rejection_reason}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => onInspectDoc(prop.doc_id)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 shrink-0 flex items-center gap-1 font-medium"
                >
                  Document Versions <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectionModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-400" />
              Reject Modification Proposal
            </h3>
            <p className="text-xs text-slate-400">
              Provide feedback or context for why this change was declined by the Admin.
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g., Figures do not match approved Board of Directors guidelines..."
              rows={3}
              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-rose-500 resize-none font-sans"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectionModalId(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectSubmit}
                disabled={reviewingId !== null}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-600/20"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
