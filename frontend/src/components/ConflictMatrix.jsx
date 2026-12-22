import React, { useState } from 'react';
import {
  AlertTriangle,
  GitPullRequest,
  CheckCircle2,
  FileText,
  ArrowRight,
  Sparkles,
  Layers,
  ShieldAlert,
  ArrowLeftRight,
  TrendingDown
} from 'lucide-react';

export default function ConflictMatrix({
  conflicts,
  documents,
  onOpenProposal,
  userRole,
  onInspectDoc
}) {
  const [docAId, setDocAId] = useState(documents[0]?.id || '');
  const [docBId, setDocBId] = useState(documents[1]?.id || '');

  const docA = documents.find((d) => d.id === docAId);
  const docB = documents.find((d) => d.id === docBId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
            Cross-Document Conflict Matrix & Discrepancy Hub
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Automated entity contradiction detector. Never silently picks one value; flags divergences and quotes both sources.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            {conflicts?.length || 0} Contradiction{conflicts?.length !== 1 ? 's' : ''} Flagged
          </span>
        </div>
      </div>

      {/* Discrepancy Spotlight Cards */}
      <div className="space-y-4">
        {(!conflicts || conflicts.length === 0) ? (
          <div className="p-12 text-center rounded-2xl border border-slate-800 bg-slate-900/60 flex flex-col items-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mb-3" />
            <h3 className="text-sm font-semibold text-slate-200">No Data Contradictions Detected</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-md">
              All parsed numerical entities, dates, and metric baselines are consistent across your active knowledge documents.
            </p>
          </div>
        ) : (
          conflicts.map((conflict, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-rose-900/50 bg-rose-950/20 p-6 shadow-xl space-y-4"
            >
              {/* Conflict Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-rose-900/40 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">{conflict.entity}</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-rose-500/30 text-rose-200 border border-rose-500/40">
                        {conflict.severity} Severity
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                        {conflict.discrepancy_type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{conflict.description}</p>
                  </div>
                </div>

                {userRole?.toLowerCase() === 'admin' ? (
                  <button
                    onClick={() =>
                      onOpenProposal({
                        doc_id: conflict.details[0]?.doc_id,
                        title: `Reconcile ${conflict.entity}`,
                        reason: conflict.description,
                        original_content: conflict.details[0]?.reported_value,
                        proposed_content: conflict.details[1]?.reported_value
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-md shadow-rose-600/20 flex items-center gap-1.5 transition-all shrink-0 cursor-pointer"
                  >
                    <GitPullRequest className="w-4 h-4" />
                    Propose Reconciliation
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-500 italic shrink-0">
                    Admin role required to submit document reconciliation
                  </span>
                )}
              </div>

              {/* Side-by-Side Comparison of Conflicting Values */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {conflict.details.map((detail, dIdx) => (
                  <div
                    key={dIdx}
                    className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                        <span className="font-semibold text-slate-200 flex items-center gap-1.5 truncate">
                          <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                          {detail.doc_name}
                        </span>
                        <button
                          onClick={() => onInspectDoc(detail.doc_id)}
                          className="text-[11px] text-indigo-400 hover:underline shrink-0 ml-2"
                        >
                          View Source
                        </button>
                      </div>

                      <div className="my-2 p-3 rounded-lg bg-rose-950/30 border border-rose-900/30">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                          Reported Figure
                        </span>
                        <span className="text-xl font-extrabold text-rose-300 font-mono">
                          {detail.reported_value}
                        </span>
                      </div>

                      <div className="text-xs text-slate-300 font-mono text-[11px] bg-slate-900 p-2.5 rounded-lg border border-slate-800/80">
                        <span className="text-slate-500 block text-[10px] not-mono font-sans mb-1">
                          Exact Quote Excerpt:
                        </span>
                        "{detail.excerpt}"
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recommendation / Root Cause Analysis */}
              {conflict.recommendation && (
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 leading-relaxed flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-100 font-semibold block mb-0.5">
                      AI Analytical Resolution Recommendation:
                    </strong>
                    {conflict.recommendation}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Side-by-Side Document Comparator Tool */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <ArrowLeftRight className="w-5 h-5 text-indigo-400" />
          <div>
            <h3 className="text-sm font-bold text-white">Side-by-Side Document Comparator</h3>
            <p className="text-xs text-slate-400">Select two documents to contrast structures, metrics, and coverage.</p>
          </div>
        </div>

        {documents.length >= 2 ? (
          <div className="space-y-4">
            {/* Selectors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Document 1 (Baseline)</label>
                <select
                  value={docAId}
                  onChange={(e) => setDocAId(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200"
                >
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} ({d.file_type})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Document 2 (Comparison)</label>
                <select
                  value={docBId}
                  onChange={(e) => setDocBId(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200"
                >
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} ({d.file_type})</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Side by side stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="font-bold text-xs text-indigo-400 block">{docA?.name}</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Format</span>
                    <span className="font-semibold text-slate-200">{docA?.file_type}</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Version</span>
                    <span className="font-semibold text-slate-200">{docA?.current_version || 'v1.0'}</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Chunks</span>
                    <span className="font-semibold text-slate-200">{docA?.chunk_count}</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">File Size</span>
                    <span className="font-semibold text-slate-200">{(docA?.file_size ? docA.file_size / 1024 : 0).toFixed(1)} KB</span>
                  </div>
                </div>
                <button
                  onClick={() => onInspectDoc(docA?.id)}
                  className="w-full mt-2 py-2 text-center text-xs font-semibold text-indigo-400 bg-indigo-500/10 rounded-lg hover:bg-indigo-500/20"
                >
                  Inspect Full Document 1
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="font-bold text-xs text-sky-400 block">{docB?.name}</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Format</span>
                    <span className="font-semibold text-slate-200">{docB?.file_type}</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Version</span>
                    <span className="font-semibold text-slate-200">{docB?.current_version || 'v1.0'}</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Chunks</span>
                    <span className="font-semibold text-slate-200">{docB?.chunk_count}</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">File Size</span>
                    <span className="font-semibold text-slate-200">{(docB?.file_size ? docB.file_size / 1024 : 0).toFixed(1)} KB</span>
                  </div>
                </div>
                <button
                  onClick={() => onInspectDoc(docB?.id)}
                  className="w-full mt-2 py-2 text-center text-xs font-semibold text-sky-400 bg-sky-500/10 rounded-lg hover:bg-sky-500/20"
                >
                  Inspect Full Document 2
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">Upload at least two documents to perform side-by-side comparison.</p>
        )}
      </div>
    </div>
  );
}
