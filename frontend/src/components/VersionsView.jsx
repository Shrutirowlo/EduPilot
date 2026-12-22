import React, { useState, useEffect } from 'react';
import {
  GitBranch,
  Clock,
  RotateCcw,
  Edit3,
  CheckCircle2,
  FileText,
  AlertTriangle,
  ArrowRight,
  Shield,
  Plus,
  Minus,
  ChevronDown,
  RefreshCw,
  UserCheck
} from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';

export default function VersionsView({
  document = null,
  documents = [],
  onSelectDocument,
  onEditCurrentVersion,
  onRestoreVersion
}) {
  const { t } = useTranslation();

  const activeDocId = document?.id || (documents[0]?.id ?? 'doc_c9e2103d');
  const activeDoc = documents.find((d) => d.id === activeDocId) || document || documents[0];

  const [versions, setVersions] = useState([]);
  const [selectedVersionStr, setSelectedVersionStr] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [restoreSuccessMsg, setRestoreSuccessMsg] = useState(null);

  // Fetch real document versions
  useEffect(() => {
    if (activeDocId) {
      loadDocumentVersions(activeDocId);
    }
  }, [activeDocId]);

  const loadDocumentVersions = async (docId) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/documents/${docId}/versions`);
      if (res.ok) {
        const data = await res.json();
        let list = data.versions || [];
        if (list.length === 0) {
          // Provide clean baseline version
          list = [
            {
              version: data.current_version || 'v1.0',
              created_at: 'Initial Upload',
              created_by: 'System Admin',
              change_summary: 'Initial document ingested into repository',
              diff: {
                added: ['Original document content ingested into semantic knowledge repository.'],
                removed: [],
                modified: []
              }
            }
          ];
        }
        setVersions(list);
        setSelectedVersionStr(list[0]?.version || '');
      }
    } catch (err) {
      console.warn("Failed to load versions from API:", err);
      // Fallback from document prop
      if (activeDoc?.versions && activeDoc.versions.length > 0) {
        setVersions(activeDoc.versions);
        setSelectedVersionStr(activeDoc.versions[0].version);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const currentVerStr = versions[0]?.version || activeDoc?.current_version || 'v1.0';
  const activeVersion =
    versions.find((v) => v.version === selectedVersionStr) || versions[0] || {};
  const isSelectedCurrent =
    activeVersion.version === currentVerStr ||
    activeVersion.version?.includes('Current');

  // Handle restore API call
  const handleConfirmRestore = async () => {
    if (!activeVersion.version) return;
    setIsRestoring(true);
    try {
      const res = await fetch(`/api/documents/${activeDocId}/restore-version`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_version: activeVersion.version,
          user_role: 'Admin'
        })
      });

      if (res.ok) {
        const data = await res.json();
        setIsRestoreModalOpen(false);
        setRestoreSuccessMsg(`Successfully restored historical milestone as ${data.version}`);
        await loadDocumentVersions(activeDocId);
        if (onRestoreVersion) onRestoreVersion();
        setTimeout(() => setRestoreSuccessMsg(null), 5000);
      }
    } catch (err) {
      console.error("Failed to restore version:", err);
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/8 pb-5">
        <div className="space-y-1">
          <div className="flex items-center flex-wrap gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white font-sans">
              {t('version_history', 'Version History')}
            </h1>

            {/* Document Selector Dropdown */}
            {documents.length > 0 ? (
              <div className="relative inline-block">
                <select
                  value={activeDocId}
                  onChange={(e) => onSelectDocument && onSelectDocument(e.target.value)}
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
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                {activeDoc?.name || "Executive_Summary_2026.docx"}
              </span>
            )}

            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-teal-500/15 text-teal-300 border border-teal-500/30 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
              Active: {currentVerStr}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-400">
            Git-inspired immutable version lineage. Inspect historical diffs or restore prior milestones with audit integrity.
          </p>
        </div>

        {/* Primary Actions: Edit Current Version & Restore This Version */}
        <div className="flex items-center gap-3">
          {!isSelectedCurrent && (
            <button
              onClick={() => setIsRestoreModalOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 transition-all flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('restore_version', 'Restore This Version')}</span>
            </button>
          )}

          <button
            onClick={() => onEditCurrentVersion && onEditCurrentVersion(activeDocId)}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 transition-all flex items-center gap-2"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{t('edit_current', 'Edit Current Version')}</span>
          </button>
        </div>
      </div>

      {restoreSuccessMsg && (
        <div className="bg-teal-500/15 border border-teal-500/30 text-teal-200 text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 font-mono animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{restoreSuccessMsg}</span>
        </div>
      )}

      {/* Main Grid: Left Timeline (4 cols) + Right Diff Visualization (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Version Timeline */}
        <div className="lg:col-span-4 bg-[#0A0E1A] border border-white/8 rounded-2xl p-4 shadow-xl space-y-3">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold px-2 pb-2 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-indigo-400" />
              <span>Version Lineage</span>
            </div>
            <span className="text-[11px] text-slate-500 font-normal">{versions.length} versions</span>
          </div>

          {isLoading ? (
            <div className="py-8 flex items-center justify-center text-slate-400 text-xs font-mono">
              <RefreshCw className="w-4 h-4 animate-spin text-indigo-400 mr-2" />
              Loading history...
            </div>
          ) : (
            <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
              {versions.map((ver, idx) => {
                const isSelected = selectedVersionStr === ver.version;
                const isCurrent = idx === 0 || ver.version === currentVerStr;

                return (
                  <div
                    key={`${ver.version}_${idx}`}
                    onClick={() => setSelectedVersionStr(ver.version)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600/15 border-indigo-500/40 text-white shadow-sm'
                        : 'bg-[#0E1528] border-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/4'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-sm text-slate-100 flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isCurrent ? 'bg-teal-400' : 'bg-slate-500'
                          }`}
                        />
                        {ver.version}
                        {isCurrent && (
                          <span className="text-[10px] font-mono font-normal text-teal-400 uppercase">
                            · Current
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {ver.created_at || 'Recent'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-300 font-sans mt-0.5 line-clamp-1">
                      {ver.change_summary || ver.summary || 'Document revision'}
                    </div>

                    <div className="text-[10px] text-slate-500 font-mono mt-2 flex items-center justify-between">
                      <span>By {ver.created_by || ver.author || 'Analyst'}</span>
                      {ver.edit_type && (
                        <span className="px-1.5 py-0.5 rounded bg-white/5 text-slate-400 text-[10px]">
                          {ver.edit_type}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Diff & Content Visualization */}
        <div className="lg:col-span-8 bg-[#0A0E1A] border border-white/8 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-white/8">
            <div>
              <h2 className="text-base font-semibold text-white tracking-tight flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-400" />
                <span>Changes in {activeVersion.version || 'Selected Version'}</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeVersion.change_summary || activeVersion.summary || 'Recorded version revision'} · {activeVersion.created_at || 'Recent'}
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-teal-400 flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> {activeVersion.diff?.added?.length || 0} {t('added', 'Added')}
              </span>
              <span className="text-rose-400 flex items-center gap-1">
                <Minus className="w-3.5 h-3.5" /> {activeVersion.diff?.removed?.length || 0} {t('removed', 'Removed')}
              </span>
            </div>
          </div>

          {/* Diffs List */}
          <div className="space-y-4">
            {/* Added Sections */}
            {(activeVersion.diff?.added || []).map((item, idx) => (
              <div
                key={`add-${idx}`}
                className="bg-[#0C1B1E] border border-teal-500/25 rounded-xl p-4 space-y-1.5"
              >
                <div className="text-[11px] font-mono uppercase tracking-wider text-teal-300 font-semibold flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ {t('added', 'Added')}</span>
                </div>
                <p className="text-xs sm:text-sm text-teal-100 leading-relaxed font-sans">
                  {item}
                </p>
              </div>
            ))}

            {/* Removed Sections */}
            {(activeVersion.diff?.removed || []).map((item, idx) => (
              <div
                key={`rem-${idx}`}
                className="bg-[#180B0F] border border-rose-500/20 rounded-xl p-4 space-y-1.5"
              >
                <div className="text-[11px] font-mono uppercase tracking-wider text-rose-300 font-semibold flex items-center gap-1.5">
                  <Minus className="w-3.5 h-3.5" />
                  <span>− {t('removed', 'Removed')}</span>
                </div>
                <p className="text-xs sm:text-sm text-rose-200/90 leading-relaxed font-sans line-through opacity-80">
                  {item}
                </p>
              </div>
            ))}

            {/* Modified Sections */}
            {(activeVersion.diff?.modified || []).map((item, idx) => (
              <div
                key={`mod-${idx}`}
                className="bg-[#0E1528] border border-indigo-500/20 rounded-xl p-4 space-y-1.5"
              >
                <div className="text-[11px] font-mono uppercase tracking-wider text-indigo-300 font-semibold flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>~ {t('modified', 'Modified')} Note</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans">
                  {item}
                </p>
              </div>
            ))}

            {/* If no diffs exist, show version content snapshot */}
            {(!activeVersion.diff ||
              (activeVersion.diff.added?.length === 0 &&
                activeVersion.diff.removed?.length === 0 &&
                activeVersion.diff.modified?.length === 0)) && (
              <div className="bg-[#0E1528] border border-white/5 rounded-xl p-4 space-y-2">
                <span className="text-xs font-mono text-slate-400">Baseline Content Snapshot:</span>
                <p className="text-xs text-slate-300 font-mono whitespace-pre-wrap max-h-60 overflow-y-auto">
                  {activeVersion.content || "Original document snapshot recorded at baseline ingestion."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Clean Restore Confirmation Dialog */}
      {isRestoreModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#0F162B] border border-amber-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Confirm Version Rollback
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Restore document to historical milestone {activeVersion.version}?
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-[#080C16] p-3 rounded-xl border border-white/5">
              Restoring this version will mint a new current draft reflecting the historical content of {activeVersion.version} ({activeVersion.created_at}). Existing version history remains immutable.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsRestoreModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRestore}
                disabled={isRestoring}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 shadow-lg shadow-amber-600/25 transition-all flex items-center gap-1.5"
              >
                {isRestoring ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5" />
                )}
                <span>Confirm Restore</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
