import React, { useState } from 'react';
import {
  Search,
  Mic,
  MicOff,
  Send,
  Upload,
  FileText,
  MessageSquare,
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Sparkles,
  FileSpreadsheet,
  FileImage,
  Layers,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useSpeechRecognition } from '../utils/useSpeechRecognition';
import { useTranslation } from '../context/LanguageContext';
import LanguageSelector from './LanguageSelector';

export default function Dashboard({
  documents = [],
  conflicts = [],
  recentConversations = [],
  onNavigateToAskAI,
  onOpenUpload,
  onInspectDoc,
  onOpenConflictEcho,
  onSelectConversation
}) {
  const { t } = useTranslation();
  const [queryInput, setQueryInput] = useState('');

  // Real Web Speech Recognition Hook
  const {
    isListening,
    error: speechError,
    startListening,
    stopListening
  } = useSpeechRecognition({
    onResult: (liveTranscript) => {
      setQueryInput(liveTranscript);
    }
  });

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    if (isListening) stopListening();
    if (!queryInput.trim()) return;
    onNavigateToAskAI(queryInput.trim());
  };

  const handleSuggestionClick = (suggestion) => {
    if (isListening) stopListening();
    onNavigateToAskAI(suggestion);
  };

  const toggleVoiceRecording = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // Helper icon for file types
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

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      {/* ========================================================================= */}
      {/* 1. HERO FOCAL POINT & LARGE AI QUERY BOX                                   */}
      {/* ========================================================================= */}
      <div className="text-center space-y-6 pt-4">
        <div className="flex items-center justify-between max-w-2xl mx-auto px-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs font-mono text-indigo-300">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>{t('cross_doc_workspace', 'Cross-Document Knowledge Workspace')}</span>
          </div>
          <LanguageSelector compact />
        </div>

        <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-slate-100 font-sans">
          {t('what_to_explore', 'What would you like to explore?')}
        </h1>

        {/* Large Premium AI Query Box */}
        <div className="max-w-2xl mx-auto relative group">
          {/* Subtle Ambient Glow */}
          <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500/20 via-periwinkle-500/10 to-teal-500/20 rounded-2xl blur-lg opacity-40 group-hover:opacity-75 transition duration-500 pointer-events-none" />

          <form
            onSubmit={handleSearchSubmit}
            className="relative bg-[#0E1528] border border-white/10 rounded-2xl p-2 sm:p-2.5 shadow-2xl flex items-center gap-2 transition-all focus-within:border-indigo-500/50 focus-within:ring-2 focus-within:ring-indigo-500/20"
          >
            <div className="pl-3 text-slate-400">
              <Search className="w-5 h-5 text-indigo-400/80" />
            </div>

            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={isListening ? t('listening_placeholder', 'Listening... Speak now...') : t('ask_placeholder', 'Ask anything across your documents...')}
              className="w-full bg-transparent text-sm sm:text-base text-slate-100 placeholder-slate-500 focus:outline-none py-2"
            />

            {/* Voice Microphone with real Web Speech recognition & animated waveform */}
            <button
              type="button"
              onClick={toggleVoiceRecording}
              className={`p-2.5 rounded-xl transition-all flex items-center justify-center shrink-0 ${
                isListening
                  ? 'bg-rose-500/25 text-rose-400 border border-rose-500/50 shadow-lg shadow-rose-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
              title={isListening ? t('listening_stop', 'Listening... Click to stop') : t('start_voice', 'Start Voice Input')}
            >
              {isListening ? (
                <div className="flex items-center gap-1 h-4 px-1">
                  <span className="w-1 bg-rose-400 h-full animate-wave-1 rounded-full" />
                  <span className="w-1 bg-rose-400 h-full animate-wave-2 rounded-full" />
                  <span className="w-1 bg-rose-400 h-full animate-wave-3 rounded-full" />
                  <span className="w-1 bg-rose-400 h-full animate-wave-4 rounded-full" />
                  <span className="text-[10px] font-mono text-rose-300 ml-1">Live</span>
                </div>
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            {/* Send Button */}
            <button
              type="submit"
              disabled={!queryInput.trim()}
              className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:hover:bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition-all shrink-0"
              title={t('submit_query', 'Submit Query')}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Voice Error Notice if Permission Denied or Unsupported */}
          {speechError && (
            <div className="mt-2 text-left bg-rose-500/10 border border-rose-500/25 rounded-xl p-2.5 flex items-center justify-between text-xs text-rose-300">
              <div className="flex items-center gap-2 truncate">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span className="truncate">{speechError}</span>
              </div>
              <button
                type="button"
                onClick={() => setQueryInput(t('prompt_1', 'How did revenue perform during 2026?'))}
                className="ml-2 underline text-white hover:text-rose-200 shrink-0 font-medium"
              >
                {t('sample_query', 'Sample Query')}
              </button>
            </div>
          )}

          {/* Quick Action Nearby: Upload Document */}
          <div className="flex items-center justify-center gap-4 mt-3">
            <button
              onClick={onOpenUpload}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-indigo-300 transition-colors py-1 px-2.5 rounded-lg hover:bg-white/5 border border-transparent hover:border-white/5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>+ {t('upload_document', 'Upload Document')}</span>
            </button>
            <span className="text-slate-600">·</span>
            <span className="text-xs text-slate-500 font-mono">
              {documents.length} {t('indexed_sources', 'Indexed Sources')}
            </span>
          </div>
        </div>

        {/* Recommended Exploration Prompts */}
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-3xl mx-auto pt-2">
          {[
            { key: 'prompt_1', default: "How did revenue perform during 2026?" },
            { key: 'prompt_2', default: "Show monthly revenue for 2026" },
            { key: 'prompt_3', default: "Audit Report vs Annual Report revenue variance" },
            { key: 'prompt_4', default: "Harmonize executive summary with audited figures" }
          ].map((item, idx) => (
            <button
              key={idx}
              onClick={() => handleSuggestionClick(t(item.key, item.default))}
              className="text-xs text-slate-300 hover:text-white bg-[#0E1528]/80 hover:bg-indigo-950/40 border border-white/8 hover:border-indigo-500/30 rounded-full px-3.5 py-1.5 transition-all flex items-center gap-1.5"
            >
              <span>{t(item.key, item.default)}</span>
              <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-indigo-400" />
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. OPTIONAL: CONFLICTS REQUIRING REVIEW                                   */}
      {/* ========================================================================= */}
      {conflicts && conflicts.length > 0 && (
        <div className="bg-[#12192F]/80 border border-amber-500/25 rounded-2xl p-5 shadow-2xl relative overflow-hidden backdrop-blur-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    {t('conflicts_requiring_review', 'Conflict Requiring Review')}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    {conflicts[0].entity || "FY2026 Consolidated Revenue"}
                  </span>
                </div>
                <p className="text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
                  {conflicts[0].description && (conflicts[0].description.includes("₹82 Cr") || conflicts[0].description.includes("Annual Report"))
                    ? t('conflict_desc', conflicts[0].description)
                    : (conflicts[0].description || t('conflict_desc'))}
                </p>
              </div>
            </div>

            <button
              onClick={() => onOpenConflictEcho && onOpenConflictEcho(conflicts[0])}
              className="px-4 py-2 text-xs font-medium text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded-xl transition-all flex items-center gap-2 shrink-0 self-end sm:self-center"
            >
              <span>{t('inspect_echo', 'Inspect in 3D Echo')}</span>
              <Layers className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. RECENT DOCUMENTS & RECENT CONVERSATIONS (PERSISTENT & REAL-TIME)       */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Left Column: Recent Documents */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-200 tracking-tight flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              {t('recent_documents', 'Recent Documents')}
            </h2>
            <button
              onClick={() => onNavigateToAskAI(null)}
              className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              {t('view_in_library', 'View in Library →')}
            </button>
          </div>

          <div className="bg-[#0A0E1A] border border-white/8 rounded-2xl divide-y divide-white/5 overflow-hidden">
            {documents && documents.length > 0 ? (
              documents.slice(0, 5).map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => onInspectDoc && onInspectDoc(doc.id)}
                  className="p-3.5 hover:bg-white/4 transition-colors flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-3 truncate">
                    <div className="p-2 rounded-lg bg-white/4 border border-white/5 shrink-0">
                      {getFileIcon(doc.file_type || doc.name)}
                    </div>
                    <div className="truncate">
                      <div className="text-sm font-medium text-slate-200 group-hover:text-indigo-300 transition-colors truncate">
                        {doc.title || doc.name}
                      </div>
                      <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5 font-mono">
                        <span>{doc.pages || 1} {t('pages', 'pages')}</span>
                        <span>·</span>
                        <span>{doc.current_version || 'v1.0'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-teal-500/10 text-teal-400 border border-teal-500/20">
                      <CheckCircle2 className="w-3 h-3" />
                      {t('ready', 'Ready')}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigateToAskAI(`Tell me about ${doc.title || doc.name}`);
                      }}
                      className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Ask AI about this document"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-slate-400 text-sm">
                {t('no_recent_docs', 'No documents uploaded yet.')}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Recent Conversations (Real Persistent History) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-200 tracking-tight flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              {t('recent_conversations', 'Recent Conversations')}
            </h2>
            <span className="text-xs text-slate-400 font-mono">{t('persistent_history', 'Persistent History')}</span>
          </div>

          <div className="bg-[#0A0E1A] border border-white/8 rounded-2xl divide-y divide-white/5 overflow-hidden">
            {recentConversations && recentConversations.length > 0 ? (
              recentConversations.slice(0, 5).map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => onSelectConversation ? onSelectConversation(conv.id) : onNavigateToAskAI(conv.query || conv.title)}
                  className="p-3.5 hover:bg-white/4 transition-colors flex items-center justify-between cursor-pointer group"
                >
                  <div className="truncate pr-4">
                    <div className="text-sm font-medium text-slate-200 group-hover:text-indigo-300 transition-colors truncate">
                      {conv.title}
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">
                      {conv.snippet || (conv.messages && conv.messages[conv.messages.length - 1]?.content) || "Research session history..."}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono shrink-0">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{conv.time || "Recent"}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-slate-500 text-sm">
                {t('no_recent_convs', 'No recent conversations recorded.')}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
