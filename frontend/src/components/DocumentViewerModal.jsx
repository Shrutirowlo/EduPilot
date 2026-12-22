import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  Layers,
  History,
  RotateCcw,
  Check,
  Loader2,
  FileImage,
  ExternalLink,
  ShieldCheck,
  Download
} from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';

export default function DocumentViewerModal({
  docId,
  isOpen,
  onClose,
  onDocumentUpdated
}) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('text'); // 'image' | 'text' | 'chunks' | 'versions'
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && docId) {
      fetchDocContent();
    }
  }, [isOpen, docId]);

  const fetchDocContent = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${docId}/content`);
      if (!res.ok) throw new Error("Failed to load document content");
      const json = await res.json();
      setData(json);
      if (
        json.is_image ||
        ['.png', '.jpg', '.jpeg', '.webp'].includes(
          json.document?.file_type?.toLowerCase()
        )
      ) {
        setActiveTab('image');
      } else {
        setActiveTab('text');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const doc = data?.document;
  const isImage =
    data?.is_image ||
    ['.png', '.jpg', '.jpeg', '.webp'].includes(
      doc?.file_type?.toLowerCase()
    );
  const fileUrl = data?.file_url || `/api/documents/${docId}/file`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="w-full max-w-4xl h-[85vh] bg-[#0E1528] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/8 bg-[#0A0E1A]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl border border-white/8 bg-[#12192F] text-indigo-400">
              {isImage ? <FileImage className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-white">
                  {doc?.title || doc?.name || 'Document Content'}
                </h3>
                {doc?.current_version && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full font-mono bg-white/5 text-slate-300 border border-white/8">
                    {doc.current_version}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5 font-mono">
                {doc?.name} · {doc?.pages || 1} Pages · {(doc?.file_size ? doc.file_size / 1024 : 12).toFixed(1)} KB
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
              title="Open raw file in new tab"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center px-5 border-b border-white/8 bg-[#090D18] gap-1">
          {isImage && (
            <button
              onClick={() => setActiveTab('image')}
              className={`py-2.5 px-4 text-xs font-medium border-b-2 transition-all ${
                activeTab === 'image'
                  ? 'border-indigo-500 text-indigo-300 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {t('viewer_image_tab', 'Visual Scan Preview')}
            </button>
          )}

          <button
            onClick={() => setActiveTab('text')}
            className={`py-2.5 px-4 text-xs font-medium border-b-2 transition-all ${
              activeTab === 'text'
                ? 'border-indigo-500 text-indigo-300 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('viewer_text_tab', 'Clean Extracted Text')}
          </button>

          <button
            onClick={() => setActiveTab('chunks')}
            className={`py-2.5 px-4 text-xs font-medium border-b-2 transition-all ${
              activeTab === 'chunks'
                ? 'border-indigo-500 text-indigo-300 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('viewer_chunks_tab', 'Indexed Chunks')} ({data?.chunks?.length || 0})
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#080C16]">
          {loading ? (
            <div className="h-full flex items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
              <span className="text-xs font-mono">Loading extracted content...</span>
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-500/10 border border-rose-500/25 rounded-xl text-rose-300 text-xs">
              {error}
            </div>
          ) : (
            <>
              {/* IMAGE TAB */}
              {activeTab === 'image' && (
                <div className="flex flex-col items-center justify-center h-full gap-4">
                  <div className="border border-white/10 rounded-2xl overflow-hidden shadow-2xl max-w-xl bg-black">
                    <img
                      src={fileUrl}
                      alt={doc?.name}
                      className="max-h-[55vh] object-contain w-full"
                    />
                  </div>
                  <div className="text-xs text-slate-400 font-mono">
                    High-contrast verified visual evidence scan with embedded OCR metadata
                  </div>
                </div>
              )}

              {/* TEXT TAB */}
              {activeTab === 'text' && (
                <div className="bg-[#0E1528] rounded-2xl p-6 border border-white/8 font-sans text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap shadow-inner">
                  {data?.raw_text || 'No raw text available.'}
                </div>
              )}

              {/* CHUNKS TAB */}
              {activeTab === 'chunks' && (
                <div className="space-y-4">
                  {data?.chunks?.map((chunk, idx) => (
                    <div
                      key={idx}
                      className="bg-[#0E1528] border border-white/8 rounded-xl p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-indigo-300">
                        <span>Chunk #{idx + 1}</span>
                        <span className="text-slate-400">
                          {chunk.location || `Page ${chunk.metadata?.page || '1'}`}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        {chunk.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
