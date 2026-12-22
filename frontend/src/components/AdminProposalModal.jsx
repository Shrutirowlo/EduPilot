import React, { useState } from 'react';
import { X, GitPullRequest, Sparkles, Check, AlertCircle, Loader2 } from 'lucide-react';

export default function AdminProposalModal({ isOpen, onClose, documents, initialData, onCreated, userRole }) {
  const [docId, setDocId] = useState(initialData?.doc_id || documents[0]?.id || '');
  const [title, setTitle] = useState(initialData?.title || '');
  const [reason, setReason] = useState(initialData?.reason || '');
  const [originalContent, setOriginalContent] = useState(initialData?.original_content || '');
  const [proposedContent, setProposedContent] = useState(initialData?.proposed_content || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (userRole?.toLowerCase() !== 'admin') {
      setError("Permission Denied: Only Admins can propose document modifications.");
      return;
    }

    if (!docId || !title.trim() || !originalContent.trim() || !proposedContent.trim()) {
      setError("Please fill out all fields including original and proposed text.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doc_id: docId,
          title: title.trim(),
          reason: reason.trim(),
          original_content: originalContent.trim(),
          proposed_content: proposedContent.trim(),
          user_role: 'Admin'
        })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.detail || "Failed to submit proposal");
      }

      const data = await res.json();
      if (onCreated) onCreated(data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <GitPullRequest className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100">Propose Document Modification</h3>
              <p className="text-xs text-slate-400">All modifications require explicit Admin confirmation before applying</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Target Document</label>
            <select
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.current_version || 'v1.0'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Change Title / Summary</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Update employee headcount to reflect Q3 census"
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Justification & Context</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Cross-document conflict detected: Strategy deck reported 450 while verified HR audit census proved 520."
              rows={2}
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>

          {/* Side-by-side or stacked diff fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-rose-400 mb-1.5 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                Original Text (To be replaced)
              </label>
              <textarea
                value={originalContent}
                onChange={(e) => setOriginalContent(e.target.value)}
                placeholder="Exact text or paragraph in document to replace..."
                rows={5}
                className="w-full p-3 rounded-xl bg-slate-950 border border-rose-900/40 text-xs text-slate-200 focus:outline-none focus:border-rose-500 font-mono resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-400 mb-1.5 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Proposed Text (New amendment)
              </label>
              <textarea
                value={proposedContent}
                onChange={(e) => setProposedContent(e.target.value)}
                placeholder="New verified text to insert..."
                rows={5}
                className="w-full p-3 rounded-xl bg-slate-950 border border-emerald-900/40 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono resize-none"
              />
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || userRole?.toLowerCase() !== 'admin'}
            className="px-5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition-all"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Submit to Admin Queue
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
