import React, { useState, useEffect } from 'react';
import { X, ExternalLink, ShieldCheck, AlertTriangle, FileText, CheckCircle2, ArrowRight, Layers, Sparkles } from 'lucide-react';

export default function EvidenceEchoModal({
  isOpen,
  onClose,
  evidenceData,
  isConflictMode = false,
  onOpenDocument,
  onOpenEditor
}) {
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Subtle interactive parallax tilt on mouse move
  const handleMouseMove = (e) => {
    const { innerWidth, innerHeight } = window;
    const x = (e.clientX - innerWidth / 2) / (innerWidth / 2);
    const y = (e.clientY - innerHeight / 2) / (innerHeight / 2);
    setMouseOffset({ x: x * 6, y: y * 6 });
  };

  if (!isOpen || !evidenceData) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-[#05070E]/80 backdrop-blur-md transition-all duration-300"
      onMouseMove={handleMouseMove}
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-4xl perspective-1200 preserve-3d my-auto"
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: `rotateY(${mouseOffset.x * 0.5}deg) rotateX(${-mouseOffset.y * 0.5}deg)`
        }}
      >
        {isConflictMode ? (
          /* ========================================================================= */
          /* CONFLICT VISUALIZATION MODE: DUAL 3D STACKED CARDS                         */
          /* ========================================================================= */
          <div className="flex flex-col gap-6">
            {/* Header Banner */}
            <div className="flex items-center justify-between bg-[#12192F]/90 border border-amber-500/30 rounded-xl px-5 py-3.5 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center gap-3">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-amber-200 tracking-wide uppercase flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    Conflicting Evidence Disclosed
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    The AI detected opposing statutory figures between independent sources rather than silently picking one.
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dual 3D Stacked Cards Side-by-Side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch pt-2">
              {/* Card 1: Annual Report (Reported Value) */}
              <div className="relative preserve-3d group">
                {/* 3D Stacked Document Echo Layers Behind */}
                <div className="absolute inset-0 bg-[#0E1528] rounded-2xl border border-white/5 echo-layer-3 pointer-events-none" />
                <div className="absolute inset-0 bg-[#121A33] rounded-2xl border border-white/5 echo-layer-2 pointer-events-none" />
                <div className="absolute inset-0 bg-[#152040] rounded-2xl border border-indigo-500/10 echo-layer-1 pointer-events-none" />

                {/* Primary Card */}
                <div className="relative bg-[#0F162B] border border-indigo-500/25 rounded-2xl p-6 shadow-2xl echo-primary-card flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                        <FileText className="w-3.5 h-3.5" />
                        {evidenceData.conflictCardA?.docName || "Annual Report 2026"}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {evidenceData.conflictCardA?.pageLocation || "Page 42"}
                      </span>
                    </div>

                    <div className="mb-4">
                      <div className="text-xs uppercase tracking-wider text-slate-400 mb-1">
                        Reported Figure
                      </div>
                      <div className="text-3xl font-bold tracking-tight text-white flex items-baseline gap-2">
                        {evidenceData.conflictCardA?.reportedValue || "₹82 Cr"}
                        <span className="text-xs font-normal text-slate-400 font-mono">Consolidated Billings</span>
                      </div>
                    </div>

                    <div className="bg-[#090D1A] rounded-xl p-4 border border-white/5 mb-4">
                      <p className="text-xs font-mono text-indigo-400/80 mb-1.5 uppercase tracking-wider">
                        Original Document Excerpt:
                      </p>
                      <p className="text-sm leading-relaxed text-slate-200">
                        "{evidenceData.conflictCardA?.excerpt || 
                          "Total consolidated statutory revenue for fiscal year 2026 achieved ₹82 Cr across enterprise software subscriptions, cloud platforms, and expansion accounts, representing a 28% year-over-year expansion."}"
                      </p>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={() => onOpenDocument && onOpenDocument(evidenceData.conflictCardA?.docId || "doc_annual_report_2026")}
                      className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-white/5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Inspect Original Document
                    </button>
                  </div>
                </div>
              </div>

              {/* Card 2: Audit Report (Reconciled Value) */}
              <div className="relative preserve-3d group">
                {/* 3D Stacked Document Echo Layers Behind */}
                <div className="absolute inset-0 bg-[#0E1528] rounded-2xl border border-white/5 echo-layer-3 pointer-events-none" />
                <div className="absolute inset-0 bg-[#121A33] rounded-2xl border border-white/5 echo-layer-2 pointer-events-none" />
                <div className="absolute inset-0 bg-[#152040] rounded-2xl border border-teal-500/10 echo-layer-1 pointer-events-none" />

                {/* Primary Card */}
                <div className="relative bg-[#0F162B] border border-teal-500/25 rounded-2xl p-6 shadow-2xl echo-primary-card flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-teal-500/15 text-teal-300 border border-teal-500/30">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {evidenceData.conflictCardB?.docName || "Audit Report 2026"}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {evidenceData.conflictCardB?.pageLocation || "Page 17"}
                      </span>
                    </div>

                    <div className="mb-4">
                      <div className="text-xs uppercase tracking-wider text-slate-400 mb-1">
                        Audited Statutory Baseline
                      </div>
                      <div className="text-3xl font-bold tracking-tight text-teal-300 flex items-baseline gap-2">
                        {evidenceData.conflictCardB?.reportedValue || "₹76 Cr"}
                        <span className="text-xs font-normal text-teal-400/70 font-mono">-₹6 Cr Variance</span>
                      </div>
                    </div>

                    <div className="bg-[#090D1A] rounded-xl p-4 border border-white/5 mb-4">
                      <p className="text-xs font-mono text-teal-400/80 mb-1.5 uppercase tracking-wider">
                        Audited Statutory Excerpt:
                      </p>
                      <p className="text-sm leading-relaxed text-slate-200">
                        "{evidenceData.conflictCardB?.excerpt || 
                          "Following an independent statutory audit of deferred subscription contracts and revenue realization adjustments, net verified revenue for fiscal year 2026 is reconciled to ₹76 Cr."}"
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <button
                      onClick={() => onOpenDocument && onOpenDocument(evidenceData.conflictCardB?.docId || "doc_audit_report_2026")}
                      className="flex-1 flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-white/5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Inspect Audit Proof
                    </button>
                    {onOpenEditor && (
                      <button
                        onClick={() => {
                          onClose();
                          onOpenEditor("Make the executive summary concise and include the 2026 revenue findings");
                        }}
                        className="flex-1 flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-lg shadow-indigo-600/25 transition-all"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Reconcile in Editor
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* SIGNATURE 3D EVIDENCE ECHO: SINGLE DOCUMENT GROUNDING WITH 3D DEPTH       */
          /* ========================================================================= */
          <div className="relative preserve-3d">
            {/* Layer 3 (deepest echo sheet) */}
            <div className="absolute inset-0 bg-[#0A0F1E] rounded-3xl border border-white/5 echo-layer-3 pointer-events-none p-8 flex flex-col justify-between">
              <div className="h-4 w-32 bg-white/5 rounded-full mb-3"></div>
              <div className="space-y-2 opacity-30">
                <div className="h-2.5 w-full bg-white/5 rounded-full"></div>
                <div className="h-2.5 w-4/5 bg-white/5 rounded-full"></div>
                <div className="h-2.5 w-3/4 bg-white/5 rounded-full"></div>
              </div>
              <div className="h-8 w-28 bg-white/5 rounded-lg"></div>
            </div>

            {/* Layer 2 (middle echo sheet) */}
            <div className="absolute inset-0 bg-[#0E1528] rounded-3xl border border-white/5 echo-layer-2 pointer-events-none p-8 flex flex-col justify-between">
              <div className="h-4 w-40 bg-white/10 rounded-full mb-3"></div>
              <div className="space-y-2 opacity-50">
                <div className="h-2.5 w-full bg-white/10 rounded-full"></div>
                <div className="h-2.5 w-5/6 bg-white/10 rounded-full"></div>
                <div className="h-2.5 w-2/3 bg-white/10 rounded-full"></div>
              </div>
              <div className="h-8 w-28 bg-white/10 rounded-lg"></div>
            </div>

            {/* Layer 1 (closest echo sheet) */}
            <div className="absolute inset-0 bg-[#121B33] rounded-3xl border border-indigo-500/15 echo-layer-1 pointer-events-none p-8 flex flex-col justify-between">
              <div className="flex justify-between items-center">
                <div className="h-4 w-48 bg-indigo-400/20 rounded-full"></div>
                <div className="h-3 w-16 bg-white/10 rounded-full"></div>
              </div>
              <div className="space-y-2 opacity-70">
                <div className="h-2.5 w-full bg-white/15 rounded-full"></div>
                <div className="h-2.5 w-11/12 bg-white/15 rounded-full"></div>
                <div className="h-2.5 w-4/5 bg-white/15 rounded-full"></div>
              </div>
              <div className="h-8 w-32 bg-indigo-500/20 rounded-lg"></div>
            </div>

            {/* PRIMARY FOREGROUND CARD (Moves forward in 3D) */}
            <div className="relative bg-[#0F172C] border border-indigo-500/30 rounded-3xl p-8 shadow-2xl echo-primary-card">
              {/* Header Badge & Close Button */}
              <div className="flex items-center justify-between pb-5 mb-6 border-b border-white/8">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase bg-teal-500/15 text-teal-300 border border-teal-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse"></span>
                    EVIDENCE ECHO
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/20">
                    <Layers className="w-3.5 h-3.5" />
                    3D Grounding Stack
                  </span>
                </div>
                <button
                  onClick={onClose}
                  className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Document Metadata Bar */}
              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-white tracking-tight">
                    {evidenceData.docName || "Annual Report 2026"}
                  </h2>
                  <div className="flex items-center gap-3 text-sm text-slate-400 mt-1">
                    <span className="text-indigo-300 font-medium">
                      {evidenceData.location || "Page 42"}
                    </span>
                    <span>·</span>
                    <span>{evidenceData.section || "Revenue Performance & Operational Highlights"}</span>
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#080C17] border border-white/10 text-xs font-mono text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  <span>Grounding Confidence: {Math.round((evidenceData.score || 0.984) * 100)}%</span>
                </div>
              </div>

              {/* Exact Highlighted Passage Container */}
              <div className="relative bg-[#080D19] rounded-2xl p-6 border border-indigo-500/20 shadow-inner mb-6">
                <div className="flex items-center justify-between mb-3 text-xs font-mono uppercase tracking-wider text-indigo-300/80">
                  <span>Exact Source Passage Extracted</span>
                  <span>Verified Semantic Match</span>
                </div>
                <p className="text-base sm:text-lg leading-relaxed text-slate-100 font-sans">
                  {evidenceData.fullText || evidenceData.excerpt || 
                    "Total consolidated statutory revenue for fiscal year 2026 achieved ₹82 Cr across enterprise software subscriptions, cloud platforms, and expansion accounts, representing a 28% year-over-year expansion. Gross profit margins expanded to 74.2%, driven by infrastructure efficiencies in our AI inference cluster."}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="text-xs text-slate-400">
                  Document hash verified across statutory repositories.
                </div>
                <div className="flex items-center gap-3">
                  {onOpenEditor && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenEditor();
                      }}
                      className="px-4 py-2.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex items-center gap-2"
                    >
                      <Sparkles className="w-4 h-4 text-indigo-400" />
                      Cross-examine in Editor
                    </button>
                  )}
                  <button
                    onClick={() => {
                      onClose();
                      if (onOpenDocument) onOpenDocument(evidenceData.docId);
                    }}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 transition-all flex items-center gap-2"
                  >
                    Open Document
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
