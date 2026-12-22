import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Check,
  X,
  Edit2,
  FileText,
  GitBranch,
  ShieldCheck,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Save,
  PenTool,
  ChevronDown,
  Layers,
  ArrowRight,
  RefreshCw,
  SlidersHorizontal,
  Info
} from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';

export default function DocumentEditor({
  document = null,
  documents = [],
  initialInstruction = "Make the executive summary concise and include the 2026 revenue findings",
  onSelectDocument,
  onApprovedChange,
  onNavigateToVersions
}) {
  const { t } = useTranslation();

  // Active document state
  const activeDocId = document?.id || (documents[0]?.id ?? 'doc_c9e2103d');
  const activeDoc = documents.find((d) => d.id === activeDocId) || document || documents[0];

  // Editor mode: 'ai' | 'manual'
  const [editorMode, setEditorMode] = useState('ai');

  // Text contents
  const [isLoadingText, setIsLoadingText] = useState(false);
  const [workingText, setWorkingText] = useState('');
  const [manualText, setManualText] = useState('');
  const [currentVersion, setCurrentVersion] = useState(activeDoc?.current_version || 'v1.0');

  // AI Proposal state
  const [instruction, setInstruction] = useState(initialInstruction || '');
  const [isGenerating, setIsGenerating] = useState(false);
  const [proposal, setProposal] = useState(null);
  const [isEditingProposal, setIsEditingProposal] = useState(false);
  const [editableProposedAfter, setEditableProposedAfter] = useState('');
  const [isModifyingInstruction, setIsModifyingInstruction] = useState(false);
  const [modificationInput, setModificationInput] = useState('');

  // Manual save state
  const [isSavingManual, setIsSavingManual] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [changeSummaryInput, setChangeSummaryInput] = useState('');

  // Unsaved changes confirmation modal
  const [pendingDocSwitchId, setPendingDocSwitchId] = useState(null);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);

  // Success toast
  const [toastMessage, setToastMessage] = useState(null);

  // Load document text whenever activeDocId changes
  useEffect(() => {
    if (activeDocId) {
      loadDocumentWorkingText(activeDocId);
    }
  }, [activeDocId]);

  const loadDocumentWorkingText = async (docId) => {
    setIsLoadingText(true);
    try {
      const res = await fetch(`/api/documents/${docId}/working-text`);
      if (res.ok) {
        const data = await res.json();
        setWorkingText(data.text || '');
        setManualText(data.text || '');
        setCurrentVersion(data.current_version || 'v1.0');
      } else {
        // Fallback
        const fallbackText = "Document content initialized. Ready for editing.";
        setWorkingText(fallbackText);
        setManualText(fallbackText);
      }
    } catch (err) {
      console.warn("Failed to load working text:", err);
    } finally {
      setIsLoadingText(false);
      setProposal(null);
      setIsEditingProposal(false);
    }
  };

  const hasUnsavedManualChanges = manualText.trim() !== workingText.trim();

  // Document switcher guard
  const handleRequestSwitchDoc = (newDocId) => {
    if (newDocId === activeDocId) return;
    if (hasUnsavedManualChanges) {
      setPendingDocSwitchId(newDocId);
      setShowUnsavedModal(true);
    } else {
      if (onSelectDocument) onSelectDocument(newDocId);
    }
  };

  const handleConfirmDocSwitch = () => {
    setShowUnsavedModal(false);
    if (pendingDocSwitchId && onSelectDocument) {
      onSelectDocument(pendingDocSwitchId);
    }
    setPendingDocSwitchId(null);
  };

  // Quick prompt presets
  const promptPresets = [
    "Make executive summary concise and align revenue",
    "Convert key requirements into numbered list",
    "Harmonize post-merger employee headcount"
  ];

  // AI Proposal generation
  const handleGenerateProposal = async (customMod = null) => {
    if (!instruction.trim() && !customMod) return;
    setIsGenerating(true);
    try {
      const res = await fetch(`/api/documents/${activeDocId}/propose-edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: instruction,
          modification_instruction: customMod || modificationInput || null,
          working_content: manualText
        })
      });

      if (res.ok) {
        const data = await res.json();
        setProposal({
          id: data.proposal_id,
          title: data.title,
          status: 'proposed',
          beforeText: data.before_text,
          afterText: data.after_text,
          proposedFullContent: data.proposed_full_content,
          grounding: data.grounding,
          isRefined: false
        });
        setEditableProposedAfter(data.after_text);
        setIsEditingProposal(false);
        setIsModifyingInstruction(false);
      }
    } catch (err) {
      console.error("AI proposal failed:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  // AI Approve
  const handleApproveProposal = async () => {
    if (!proposal) return;
    setIsGenerating(true);
    try {
      const finalAfter = isEditingProposal ? editableProposedAfter : proposal.afterText;
      let finalFull = proposal.proposedFullContent;

      // If user tweaked the after text, replace it in the full content
      if (isEditingProposal && finalAfter !== proposal.afterText) {
        finalFull = proposal.proposedFullContent.replace(proposal.afterText, finalAfter);
      }

      const editType = isEditingProposal || proposal.isRefined ? 'AI + Manual Refinement' : 'AI';

      const res = await fetch(`/api/documents/${activeDocId}/approve-edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proposed_content: finalFull,
          instruction: proposal.title,
          edit_type: editType,
          reviewer: 'Admin'
        })
      });

      if (res.ok) {
        const result = await res.json();
        setWorkingText(result.content);
        setManualText(result.content);
        setCurrentVersion(result.version);
        setProposal((prev) => ({ ...prev, status: 'approved' }));
        setToastMessage(`Saved as ${result.version} (${editType})`);
        if (onApprovedChange) onApprovedChange(result);
      }
    } catch (err) {
      console.error("Approve failed:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRejectProposal = () => {
    setProposal((prev) => ({ ...prev, status: 'rejected' }));
  };

  // Save manual edit
  const handleSaveManualEdit = async () => {
    if (!hasUnsavedManualChanges) return;
    setIsSavingManual(true);
    try {
      const res = await fetch(`/api/documents/${activeDocId}/save-manual`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: manualText,
          change_summary: changeSummaryInput.trim() || 'Manual document edits',
          user_role: 'Admin'
        })
      });

      if (res.ok) {
        const result = await res.json();
        setWorkingText(result.content);
        setManualText(result.content);
        setCurrentVersion(result.version);
        setIsSaveModalOpen(false);
        setChangeSummaryInput('');
        setToastMessage(`Saved as ${result.version}`);
        if (onApprovedChange) onApprovedChange(result);
      }
    } catch (err) {
      console.error("Manual save failed:", err);
    } finally {
      setIsSavingManual(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Header: Title, Document Switcher, Version Badge, Mode Toggle */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/8 pb-5">
        <div className="space-y-1">
          <div className="flex items-center flex-wrap gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white font-sans">
              {t('editor_title', 'AI Document Editor')}
            </h1>

            {/* Document Selector Dropdown */}
            {documents.length > 0 ? (
              <div className="relative inline-block">
                <select
                  value={activeDocId}
                  onChange={(e) => handleRequestSwitchDoc(e.target.value)}
                  className="appearance-none bg-[#0E1528] text-indigo-300 font-mono text-xs font-semibold px-3 py-1.5 pr-7 rounded-xl border border-indigo-500/30 hover:border-indigo-400 focus:outline-none cursor-pointer shadow-sm"
                >
                  {documents.map((d) => (
                    <option key={d.id} value={d.id} className="bg-[#0A0E1A] text-slate-200">
                      {d.name} ({d.current_version || 'v1.0'})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-indigo-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-xs font-mono font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                {activeDoc?.name || "Executive_Summary_2026.docx"}
              </span>
            )}

            {/* Version Badge */}
            <span className="px-2.5 py-1 rounded-full text-xs font-mono font-medium bg-teal-500/15 text-teal-300 border border-teal-500/30 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
              {currentVersion}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-400">
            {t('editor_sub', 'Focus document editor with Git-inspired Before | After change proposals. Edits are never applied without explicit human review.')}
          </p>
        </div>

        {/* Right Header: Mode Switcher & Toast */}
        <div className="flex items-center gap-3">
          {toastMessage && (
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-mono animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-teal-400" />
              <span className="font-semibold">{toastMessage}</span>
              <button
                onClick={() => onNavigateToVersions && onNavigateToVersions(activeDocId)}
                className="ml-2 underline text-white hover:text-teal-200"
              >
                {t('view_in_versions', 'View in Versions →')}
              </button>
            </div>
          )}

          {/* Mode Switcher Buttons */}
          <div className="inline-flex rounded-xl bg-[#0E1528] p-1 border border-white/10">
            <button
              onClick={() => setEditorMode('ai')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                editorMode === 'ai'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Proposal</span>
            </button>
            <button
              onClick={() => setEditorMode('manual')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                editorMode === 'manual'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Manual Direct Edit</span>
              {hasUnsavedManualChanges && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace Layout */}
      {editorMode === 'ai' ? (
        /* AI ASSISTANT MODE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (5 Cols): Current Working Draft Viewport */}
          <div className="lg:col-span-5 bg-[#0A0E1A] border border-white/8 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/5">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
                <FileText className="w-4 h-4 text-indigo-400" />
                <span>{t('current_working_draft', 'Current Working Draft')}</span>
              </div>
              <span className="text-[11px] font-mono text-teal-400">{currentVersion} (Active)</span>
            </div>

            {isLoadingText ? (
              <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-indigo-400" />
                <span className="text-xs font-mono">Loading document content...</span>
              </div>
            ) : (
              <div className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans bg-[#0E1528] p-4 rounded-xl border border-white/5 max-h-[560px] overflow-y-auto whitespace-pre-wrap font-mono">
                {workingText}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[11px] text-slate-400 font-mono">
              <span>Lines: {workingText.split('\n').length}</span>
              <span>Words: {workingText.split(/\s+/).filter(Boolean).length}</span>
              <button
                onClick={() => setEditorMode('manual')}
                className="text-indigo-400 hover:text-indigo-300 underline flex items-center gap-1"
              >
                <Edit2 className="w-3 h-3" />
                <span>Switch to manual text edit</span>
              </button>
            </div>
          </div>

          {/* Right Column (7 Cols): Natural-Language Instruction & Git-Inspired Proposed Changes */}
          <div className="lg:col-span-7 space-y-6">
            {/* AI Natural Language Instruction Bar */}
            <div className="bg-[#0E1528] border border-white/10 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300 tracking-wide uppercase font-mono flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  {t('ai_instruction_label', 'AI Natural-Language Editing Instruction')}
                </label>
                <span className="text-[11px] font-mono text-slate-400">Target: {activeDoc?.name}</span>
              </div>

              {/* Preset Instruction Chips */}
              <div className="flex flex-wrap gap-2">
                {promptPresets.map((preset, idx) => (
                  <button
                    key={idx}
                    onClick={() => setInstruction(preset)}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-indigo-500/15 border border-white/5 hover:border-indigo-500/30 text-slate-300 hover:text-indigo-200 transition-colors"
                  >
                    + {preset}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  placeholder="e.g. Make the executive summary concise and include the 2026 revenue findings"
                  className="w-full bg-[#080C16] border border-white/10 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleGenerateProposal();
                  }}
                />
                <button
                  onClick={() => handleGenerateProposal()}
                  disabled={isGenerating || !instruction.trim()}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold shadow-lg shadow-indigo-600/25 transition-all shrink-0 flex items-center gap-1.5"
                >
                  {isGenerating ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Generate Diff</span>
                </button>
              </div>
            </div>

            {/* Proposed Changes Container */}
            {proposal && proposal.status !== 'none' && (
              <div className="bg-[#0A0E1A] border border-indigo-500/20 rounded-2xl p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-white/8">
                  <div>
                    <h3 className="text-sm font-semibold text-white tracking-wide uppercase font-mono flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-indigo-400" />
                      Proposed Changes
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">{proposal.title}</p>
                  </div>

                  {proposal.status === 'approved' ? (
                    <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-teal-500/15 text-teal-300 border border-teal-500/30 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-teal-400" />
                      Approved & Saved
                    </span>
                  ) : proposal.status === 'rejected' ? (
                    <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30 flex items-center gap-1.5">
                      <X className="w-3.5 h-3.5" />
                      Proposal Rejected
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-xs font-mono font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      Awaiting Review
                    </span>
                  )}
                </div>

                {/* Git-Inspired BEFORE | AFTER Comparison */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* BEFORE (Red Surface, Removed) */}
                  <div className="bg-[#180B0F] border border-rose-500/20 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-rose-300 font-semibold border-b border-rose-500/20 pb-2">
                      <span>{t('before_label', 'BEFORE (Original)')}</span>
                      <span>- Removed</span>
                    </div>
                    <p className="text-xs sm:text-sm text-rose-200/90 leading-relaxed font-sans line-through opacity-85">
                      {proposal.beforeText}
                    </p>
                  </div>

                  {/* AFTER (Emerald Surface, Added / Refined) */}
                  <div className="bg-[#0C1B1E] border border-teal-500/25 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-teal-300 font-semibold border-b border-teal-500/20 pb-2">
                      <div className="flex items-center gap-2">
                        <span>{t('after_label', 'AFTER (AI Proposed)')}</span>
                        {isEditingProposal && (
                          <span className="text-[10px] text-amber-400 font-mono font-normal">
                            (Manual Refinement)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setIsEditingProposal(!isEditingProposal)}
                          className="text-[11px] text-indigo-400 hover:text-indigo-300 underline font-mono font-normal flex items-center gap-1"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>{isEditingProposal ? 'Done Editing' : 'Edit Manually'}</span>
                        </button>
                        <span>+ Added</span>
                      </div>
                    </div>

                    {isEditingProposal ? (
                      <textarea
                        value={editableProposedAfter}
                        onChange={(e) => {
                          setEditableProposedAfter(e.target.value);
                          setProposal((p) => ({ ...p, isRefined: true }));
                        }}
                        rows={5}
                        className="w-full bg-[#080C16] border border-teal-500/40 rounded-lg p-2.5 text-xs sm:text-sm text-teal-100 font-sans focus:outline-none focus:border-teal-400"
                        placeholder="Refine the AI's proposed wording directly..."
                      />
                    ) : (
                      <p className="text-xs sm:text-sm text-teal-100 leading-relaxed font-sans font-medium">
                        {editableProposedAfter || proposal.afterText}
                      </p>
                    )}
                  </div>
                </div>

                {/* Grounding footnote */}
                {proposal.grounding && (
                  <div className="text-xs font-mono text-slate-400 flex items-start gap-2 pt-1 bg-white/[0.02] p-2.5 rounded-lg border border-white/5">
                    <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span>Grounding evidence: {proposal.grounding}</span>
                  </div>
                )}

                {/* Inline Modify Request Prompt */}
                {isModifyingInstruction && (
                  <div className="p-3.5 rounded-xl bg-[#0E1528] border border-indigo-500/30 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-indigo-300">
                      <span>Specify Additional Adjustment Instructions:</span>
                      <button
                        onClick={() => setIsModifyingInstruction(false)}
                        className="text-slate-400 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={modificationInput}
                        onChange={(e) => setModificationInput(e.target.value)}
                        placeholder="e.g. Also keep the operational initiatives paragraph"
                        className="w-full bg-[#080C16] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50"
                      />
                      <button
                        onClick={() => handleGenerateProposal(modificationInput)}
                        disabled={isGenerating || !modificationInput.trim()}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shrink-0"
                      >
                        Regenerate
                      </button>
                    </div>
                  </div>
                )}

                {/* Bottom Actions: Reject | Modify Request | Approve Change */}
                {proposal.status === 'proposed' && (
                  <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-white/5">
                    <button
                      onClick={handleRejectProposal}
                      className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex items-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{t('reject_btn', 'Reject')}</span>
                    </button>

                    <button
                      onClick={() => setIsModifyingInstruction(!isModifyingInstruction)}
                      className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex items-center gap-1.5"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>{t('modify_btn', 'Modify Request')}</span>
                    </button>

                    <button
                      onClick={handleApproveProposal}
                      disabled={isGenerating}
                      className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-teal-600 hover:bg-teal-500 shadow-lg shadow-teal-600/25 transition-all flex items-center gap-1.5"
                    >
                      {isGenerating ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isEditingProposal || proposal.isRefined
                          ? 'Approve Refined Change'
                          : t('approve_btn', 'Approve Change')}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* MANUAL DIRECT EDIT MODE */
        <div className="bg-[#0A0E1A] border border-white/8 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-white/5">
            <div>
              <div className="flex items-center gap-2">
                <PenTool className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-semibold text-white uppercase font-mono tracking-wider">
                  Direct Text & Markdown Editor
                </h2>
                {hasUnsavedManualChanges && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    Unsaved edits
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Edit the document directly. Saving creates a new immutable version and immediately updates semantic search indexes.
              </p>
            </div>

            {/* Manual Edit Action Bar */}
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setManualText(workingText)}
                disabled={!hasUnsavedManualChanges}
                className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-40 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Discard Changes</span>
              </button>

              <button
                onClick={() => setIsSaveModalOpen(true)}
                disabled={!hasUnsavedManualChanges || isSavingManual}
                className="px-4 py-1.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 shadow-lg shadow-indigo-600/25 transition-all flex items-center gap-1.5"
              >
                {isSavingManual ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Save New Version</span>
              </button>
            </div>
          </div>

          {/* Text Area */}
          <div className="relative">
            <textarea
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              rows={22}
              className="w-full bg-[#0E1528] border border-white/10 rounded-xl p-4 text-xs sm:text-sm font-mono text-slate-200 leading-relaxed focus:outline-none focus:border-indigo-500/60 shadow-inner"
              placeholder="Edit document content..."
            />
          </div>

          {/* Editor Status Bar */}
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 pt-2 border-t border-white/5">
            <div className="flex items-center gap-4">
              <span>Lines: {manualText.split('\n').length}</span>
              <span>Words: {manualText.split(/\s+/).filter(Boolean).length}</span>
              <span>Chars: {manualText.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-teal-400">Current: {currentVersion}</span>
            </div>
          </div>
        </div>
      )}

      {/* Save Manual Edit Modal */}
      {isSaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#0F162B] border border-indigo-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-400">
                <Save className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Save Manual Document Revision</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Creates next version for {activeDoc?.name}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono text-slate-300">
                Change Summary / Revision Note (Optional):
              </label>
              <input
                type="text"
                value={changeSummaryInput}
                onChange={(e) => setChangeSummaryInput(e.target.value)}
                placeholder="e.g. Updated Q4 revenue figures and reconciled audit"
                className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <p className="text-xs text-slate-400 leading-relaxed bg-[#080C16] p-3 rounded-xl border border-white/5">
              This will update the document's active draft, mint a new immutable historical version, and re-index chunk vectors for Ask AI semantic search.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsSaveModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveManualEdit}
                disabled={isSavingManual}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 transition-all flex items-center gap-1.5"
              >
                {isSavingManual ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>Confirm & Save</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unsaved Changes Confirmation Modal */}
      {showUnsavedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#0F162B] border border-amber-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Unsaved Changes</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  You have unsaved manual edits in the current document.
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-[#080C16] p-3 rounded-xl border border-white/5">
              If you switch documents now, your unsaved edits will be discarded. Do you wish to proceed?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => {
                  setShowUnsavedModal(false);
                  setPendingDocSwitchId(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
              >
                Keep Editing
              </button>
              <button
                onClick={handleConfirmDocSwitch}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 shadow-lg shadow-amber-600/25 transition-all"
              >
                Discard & Switch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
