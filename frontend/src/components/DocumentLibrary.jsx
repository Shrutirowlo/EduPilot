import React, { useState } from 'react';
import {
  Search,
  Plus,
  MoreVertical,
  FileText,
  FileSpreadsheet,
  FileImage,
  CheckCircle2,
  Clock,
  AlertCircle,
  GitBranch,
  Shield,
  Trash2,
  Sparkles,
  ExternalLink,
  Edit3,
  Calendar
} from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import LanguageSelector from './LanguageSelector';

export default function DocumentLibrary({
  documents = [],
  onOpenUpload,
  onSelectDoc,
  onNavigateToAskAI,
  onNavigateToVersions,
  onNavigateToEditor,
  onExtractDeadlines,
  onDeleteDoc,
  onUpdatePermission
}) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [activeMenuDocId, setActiveMenuDocId] = useState(null);
  const [selectedDocIds, setSelectedDocIds] = useState([]);

  // Close dropdown on outside click
  React.useEffect(() => {
    const closeMenu = () => setActiveMenuDocId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const getFileIcon = (fileType) => {
    const ft = (fileType || '').toLowerCase();
    if (ft.includes('xls') || ft.includes('csv')) {
      return <FileSpreadsheet className="w-4 h-4 text-emerald-400" />;
    }
    if (ft.includes('png') || ft.includes('jpg') || ft.includes('jpeg')) {
      return <FileImage className="w-4 h-4 text-purple-400" />;
    }
    return <FileText className="w-4 h-4 text-indigo-400" />;
  };

  const getCleanType = (fileType) => {
    const ft = (fileType || '').toLowerCase();
    if (ft.includes('pdf')) return 'PDF';
    if (ft.includes('xls') || ft.includes('csv')) return 'Spreadsheet';
    if (ft.includes('doc')) return 'Document';
    if (ft.includes('png') || ft.includes('jpg')) return 'Scanned OCR';
    return 'Text';
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch =
      (doc.title || doc.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.file_type || '').toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (filterType === 'ALL') return true;
    if (filterType === 'PDF') return (doc.file_type || '').toLowerCase().includes('pdf');
    if (filterType === 'SPREADSHEET') return (doc.file_type || '').toLowerCase().includes('xls') || (doc.file_type || '').toLowerCase().includes('csv');
    if (filterType === 'DOCS') return (doc.file_type || '').toLowerCase().includes('doc') || (doc.file_type || '').toLowerCase().includes('txt');
    if (filterType === 'SCANS') return (doc.file_type || '').toLowerCase().includes('png') || (doc.file_type || '').toLowerCase().includes('jpg');
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* ========================================================================= */}
      {/* 1. HEADER & PRIMARY ACTION                                                */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white font-sans">
            {t('doc_library', 'Document Library')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {t('doc_library_sub', 'Search, manage statutory permissions, version lineages, and ingest new multi-format files.')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <LanguageSelector compact />
          <button
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-indigo-600/25 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{t('upload_docs_btn', '+ Upload Documents')}</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. SEARCH & MINIMAL FILTERS                                               */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#0A0E1A] p-2.5 rounded-2xl border border-white/8">
        {/* Search Input */}
        <div className="relative w-full sm:w-80 flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('search_docs', 'Search documents or types...')}
            className="w-full bg-[#0E1528] border border-white/8 rounded-xl pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
          />
        </div>

        {/* Minimal Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL', label: t('all_files', 'All Files') },
            { id: 'PDF', label: 'PDF' },
            { id: 'SPREADSHEET', label: t('spreadsheets', 'Spreadsheets') },
            { id: 'DOCS', label: t('reports', 'Reports') },
            { id: 'SCANS', label: t('scans', 'Scans (OCR)') },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterType(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 ${
                filterType === f.id
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. BATCH ACTIONS & DOCUMENT CARDS                                         */}
      {/* ========================================================================= */}
      {selectedDocIds.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 px-4 rounded-2xl bg-indigo-950/70 border border-indigo-500/30 text-xs sm:text-sm shadow-xl shadow-indigo-950/40 animate-in fade-in">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-indigo-200">
              {selectedDocIds.length} document{selectedDocIds.length > 1 ? 's' : ''} selected
            </span>
            <span className="text-slate-600">·</span>
            <button
              type="button"
              onClick={() => {
                if (selectedDocIds.length === filteredDocs.length) {
                  setSelectedDocIds([]);
                } else {
                  setSelectedDocIds(filteredDocs.map((d) => d.id));
                }
              }}
              className="text-xs text-indigo-300 hover:text-white underline underline-offset-2 transition-colors"
            >
              {selectedDocIds.length === filteredDocs.length ? 'Deselect all' : 'Select all'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDocIds([])}
              className="px-3 py-1.5 rounded-xl text-slate-400 hover:text-white text-xs hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                if (window.confirm(`Are you sure you want to delete ${selectedDocIds.length} document(s)? This action cannot be undone.`)) {
                  for (const id of selectedDocIds) {
                    if (onDeleteDoc) await onDeleteDoc(id);
                  }
                  setSelectedDocIds([]);
                }
              }}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs shadow-md shadow-rose-600/20 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Selected ({selectedDocIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. DOCUMENT CARDS */}
      <div className="grid grid-cols-1 gap-4">
        {filteredDocs.length > 0 ? (
          filteredDocs.map((doc) => {
            const isMenuOpen = activeMenuDocId === doc.id;
            const isSelected = selectedDocIds.includes(doc.id);

            return (
              <div
                key={doc.id}
                onClick={() => onSelectDoc && onSelectDoc(doc.id)}
                className={`group rounded-2xl border p-5 sm:p-6 transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500/60 bg-indigo-950/20 shadow-lg shadow-indigo-900/10'
                    : 'border-white/[0.08] bg-[#0A0E1A] hover:border-indigo-500/30 hover:bg-[#0D1221]'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="pt-1" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        e.stopPropagation();
                        if (isSelected) {
                          setSelectedDocIds(selectedDocIds.filter((id) => id !== doc.id));
                        } else {
                          setSelectedDocIds([...selectedDocIds, doc.id]);
                        }
                      }}
                      className="w-4 h-4 rounded border-white/20 bg-[#0E1528] text-indigo-600 focus:ring-indigo-500 focus:ring-offset-0 cursor-pointer accent-indigo-600"
                      title={isSelected ? 'Deselect document' : 'Select document'}
                    />
                  </div>

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-indigo-400/15 bg-indigo-500/10">
                    {getFileIcon(doc.file_type || doc.name)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold text-slate-100 transition-colors group-hover:text-indigo-300">
                          {doc.title || doc.name}
                        </h3>

                        <p className="mt-1 text-xs text-slate-400">
                          {getCleanType(doc.file_type)}
                          <span className="mx-2 text-slate-600">·</span>
                          {doc.pages || 1} pages
                          {doc.current_version && (
                            <>
                              <span className="mx-2 text-slate-600">·</span>
                              {doc.current_version}
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                            doc.status === 'failed'
                              ? 'border-rose-500/20 bg-rose-500/10 text-rose-400'
                              : doc.status === 'processing'
                              ? 'border-amber-500/20 bg-amber-500/10 text-amber-400'
                              : 'border-teal-500/20 bg-teal-500/10 text-teal-300'
                          }`}
                        >
                          {doc.status === 'failed' ? (
                            <AlertCircle className="h-3 w-3" />
                          ) : doc.status === 'processing' ? (
                            <Clock className="h-3 w-3" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3" />
                          )}

                          {doc.status === 'failed'
                            ? t('failed', 'Failed')
                            : doc.status === 'processing'
                            ? t('processing', 'Processing')
                            : t('ready', 'Ready')}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuDocId(
                              isMenuOpen ? null : doc.id
                            );
                          }}
                          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
                          aria-label="Document options"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-4 break-words text-sm leading-6 text-slate-400">
                      {doc.description || doc.summary || doc.name}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                      <span className="text-xs text-slate-500">
                        Uploaded{' '}
                        {doc.uploaded_at
                          ? new Date(doc.uploaded_at).toLocaleDateString(
                              'en-US',
                              {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              }
                            )
                          : 'Date unavailable'}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onExtractDeadlines) onExtractDeadlines(doc.id);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-xs font-medium text-amber-300 transition-colors"
                          title="Extract and verify deadlines from this notice"
                        >
                          <Calendar className="h-3.5 w-3.5 text-amber-400" />
                          <span>Extract Deadlines</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onSelectDoc) onSelectDoc(doc.id);
                          }}
                          className="inline-flex items-center gap-2 text-sm font-medium text-indigo-300 transition-colors hover:text-indigo-200"
                        >
                          Open document
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isMenuOpen && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mt-4 rounded-xl border border-white/10 bg-[#12192F] p-2"
                      >
                        <div className="px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                          Permissions
                        </div>

                        <div className="flex flex-wrap gap-2 px-2 pb-3">
                          {['Read', 'Write', 'Read & Write'].map((perm) => (
                            <button
                              key={perm}
                              type="button"
                              onClick={() => {
                                if (onUpdatePermission) {
                                  onUpdatePermission(doc.id, perm);
                                }
                                setActiveMenuDocId(null);
                              }}
                              className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                                (doc.permission || 'Read & Write') === perm
                                  ? 'border-indigo-500/40 bg-indigo-500/20 text-indigo-200'
                                  : 'border-white/10 text-slate-400 hover:text-white'
                              }`}
                            >
                              {perm}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuDocId(null);
                            if (onNavigateToVersions) {
                              onNavigateToVersions(doc.id);
                            }
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
                        >
                          <GitBranch className="h-4 w-4 text-indigo-400" />
                          Version History
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuDocId(null);
                            if (onNavigateToAskAI) {
                              onNavigateToAskAI(
                                `Analyze ${doc.title || doc.name}`
                              );
                            }
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
                        >
                          <Sparkles className="h-4 w-4 text-indigo-400" />
                          Ask AI about this
                        </button>

                        {onNavigateToEditor && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuDocId(null);
                              onNavigateToEditor(doc.id);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
                          >
                            <Edit3 className="h-4 w-4 text-indigo-400" />
                            Edit Document
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuDocId(null);
                            if (onDeleteDoc) onDeleteDoc(doc.id);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete Document
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0A0E1A] px-5 py-14 text-center">
            <FileText className="mx-auto h-8 w-8 text-slate-600" />

            <p className="mt-3 text-sm font-medium text-slate-300">
              {searchQuery
                ? `No documents matching "${searchQuery}".`
                : 'No documents uploaded yet.'}
            </p>

            {!searchQuery && (
              <p className="mt-1 text-xs text-slate-500">
                Upload a document to see it appear here.
              </p>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
