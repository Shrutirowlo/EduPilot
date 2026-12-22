import React from 'react';
import { X, ExternalLink, Bookmark, CheckCircle2, FileText } from 'lucide-react';

export default function SourceInspector({ citation, onClose, onOpenDocument }) {
  if (!citation) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-slate-900 border-l border-slate-800 shadow-2xl p-6 flex flex-col backdrop-blur-md transform transition-transform duration-300 ease-in-out">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Bookmark className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Source Citation {citation.source_id}
            </span>
            <h3 className="text-sm font-bold text-slate-100 truncate max-w-[260px]">
              {citation.doc_name}
            </h3>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Metadata Badges */}
      <div className="py-4 space-y-3">
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
            <span className="text-slate-400 block mb-0.5">Location / Reference</span>
            <span className="font-semibold text-slate-200">{citation.location || 'General'}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
            <span className="text-slate-400 block mb-0.5">Semantic Match Score</span>
            <span className="font-semibold text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {citation.relevance_score ? `${Math.round(citation.relevance_score * 100)}%` : 'High'}
            </span>
          </div>
        </div>
      </div>

      {/* Exact Extracted Text */}
      <div className="flex-1 flex flex-col min-h-0">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
          Extracted Ground-Truth Passage
        </span>
        <div className="flex-1 overflow-y-auto p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 leading-relaxed font-mono whitespace-pre-wrap select-text">
          {citation.full_text || citation.excerpt}
        </div>
      </div>

      {/* Footer */}
      <div className="pt-4 mt-4 border-t border-slate-800 flex items-center justify-between">
        <button
          onClick={() => {
            if (onOpenDocument) onOpenDocument(citation.doc_id);
            onClose();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md transition-all"
        >
          <FileText className="w-4 h-4" />
          View Entire Document
        </button>
      </div>
    </div>
  );
}
