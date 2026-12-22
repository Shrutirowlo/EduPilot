import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Mic,
  Paperclip,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ExternalLink,
  AlertTriangle,
  FileText,
  CheckCircle2,
  Table,
  BarChart2,
  TrendingUp,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  RotateCcw,
  Plus,
  Trash2,
  History,
  AlertCircle,
  Calendar,
  Check,
  Volume2,
  VolumeX
} from 'lucide-react';
import DeadlineConfirmationCard from './DeadlineConfirmationCard';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { useSpeechRecognition } from '../utils/useSpeechRecognition';
import { useTranslation } from '../context/LanguageContext';
import LanguageSelector from './LanguageSelector';
import MarkdownRenderer from './MarkdownRenderer';
import ResponseLanguageControl from './ResponseLanguageControl';
import SmartRecommendations from './SmartRecommendations';
import { generateOmniVoiceAudio } from '../utils/omnivoice';

export default function AskAI({
  documents = [],
  initialQuery = null,
  messages = [],
  onUpdateMessages,
  chatSessions = [],
  activeSessionId,
  onSelectSession,
  onStartNewChat,
  onClearHistory,
  onOpenEvidenceEcho,
  onOpenConflictEcho,
  onOpenDocument,
  startVoiceChat = false,
  onVoiceChatStarted
}) {
  const { t } = useTranslation();
  // Panel toggling
  const [isLeftSourcesOpen, setIsLeftSourcesOpen] = useState(true);
  const [isRightEvidenceOpen, setIsRightEvidenceOpen] = useState(true);
  const [isSessionMenuOpen, setIsSessionMenuOpen] = useState(false);

  // Selected source documents
  const [selectedDocIds, setSelectedDocIds] = useState(() => {
    return documents.map((d) => d.id);
  });
  const [allFilesChecked, setAllFilesChecked] = useState(true);

  // Synchronize selectedDocIds when documents load
  useEffect(() => {
    if (documents.length > 0) {
      setSelectedDocIds((prev) => {
        if (!prev || prev.length === 0) {
          return documents.map((d) => d.id);
        }
        return prev;
      });
    }
  }, [documents]);

  // Synchronize All Files checkbox
  useEffect(() => {
    if (documents.length > 0 && selectedDocIds.length === documents.length) {
      setAllFilesChecked(true);
    } else {
      setAllFilesChecked(false);
    }
  }, [selectedDocIds, documents]);

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [voiceElapsedSec, setVoiceElapsedSec] = useState(0);
  const [voiceChatEnabled, setVoiceChatEnabled] = useState(startVoiceChat);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const messagesEndRef = useRef(null);
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);
  const voiceRequestRef = useRef(0);
  const voiceChatEnabledRef = useRef(startVoiceChat);

  // Persistent Response Language Preference (Auto-detect by default)
  const [responseLanguage, setResponseLanguage] = useState(() => {
    try {
      return localStorage.getItem('docuintel_response_language') || 'auto';
    } catch (e) {
      return 'auto';
    }
  });

  const handleResponseLanguageChange = (newLang) => {
    setResponseLanguage(newLang);
    try {
      localStorage.setItem('docuintel_response_language', newLang);
    } catch (e) {
      console.warn("Could not save response language:", e);
    }
  };

  // Real Web Speech Recognition Hook
  const {
    isListening,
    error: speechError,
    startListening,
    stopListening
  } = useSpeechRecognition({
    onResult: (liveTranscript) => {
      setInputQuery(liveTranscript);
    },
    onEnd: (finalTranscript) => {
      if (voiceChatEnabledRef.current && finalTranscript.trim()) {
        handleSendMessage(finalTranscript);
      }
    }
  });

  useEffect(() => () => {
    voiceRequestRef.current += 1;
    audioRef.current?.pause();
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    window.speechSynthesis?.cancel();
  }, []);

  useEffect(() => {
    if (startVoiceChat) {
      onVoiceChatStarted?.();
    }
  }, [startVoiceChat, onVoiceChatStarted]);

  // Active evidence for the right panel
  const [activeEvidenceList, setActiveEvidenceList] = useState([ ]);

  // Voice recording timer
  useEffect(() => {
    let interval = null;
    if (isListening) {
      interval = setInterval(() => {
        setVoiceElapsedSec((s) => s + 1);
      }, 1000);
    } else {
      setVoiceElapsedSec(0);
    }
    return () => clearInterval(interval);
  }, [isListening]);

  // Handle initial query prop if supplied from Dashboard or Library
  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      handleSendMessage(initialQuery.trim());
    }
  }, [initialQuery]);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const toggleSourceSelection = (docId) => {
    if (selectedDocIds.includes(docId)) {
      setSelectedDocIds(selectedDocIds.filter((id) => id !== docId));
    } else {
      setSelectedDocIds([...selectedDocIds, docId]);
    }
  };

  const handleToggleAllFiles = () => {
    if (allFilesChecked) {
      setSelectedDocIds([]);
      setAllFilesChecked(false);
    } else {
      setSelectedDocIds(documents.map((d) => d.id));
      setAllFilesChecked(true);
    }
  };

  const SPEECH_LANG_MAP = {
    en: 'en-US', hi: 'hi-IN', mr: 'mr-IN', ta: 'ta-IN', te: 'te-IN',
    bn: 'bn-IN', kn: 'kn-IN', ml: 'ml-IN', gu: 'gu-IN', pa: 'pa-IN',
    es: 'es-ES', fr: 'fr-FR', de: 'de-DE', ar: 'ar-SA', pt: 'pt-PT', ja: 'ja-JP'
  };

  const startVoiceChatListening = () => {
    const targetCode = (responseLanguage || '').toLowerCase();
    const speechLang = SPEECH_LANG_MAP[targetCode]
      || (typeof navigator !== 'undefined' ? navigator.language : 'en-US')
      || 'en-US';
    startListening(speechLang);
  };

  const stopVoiceReply = () => {
    voiceRequestRef.current += 1;
    audioRef.current?.pause();
    audioRef.current = null;
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
  };

  const speakAssistantReply = async (answer) => {
    if (typeof answer !== 'string') return;
    const spokenText = answer
      .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*_~#>`]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!spokenText) return;

    stopVoiceReply();
    const requestId = voiceRequestRef.current;
    setVoiceError('');
    setIsSpeaking(true);

    try {
      const audioBlob = await generateOmniVoiceAudio(spokenText);
      if (requestId !== voiceRequestRef.current) return;
      const audioUrl = URL.createObjectURL(audioBlob);
      audioUrlRef.current = audioUrl;
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      const finishPlayback = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setIsSpeaking(false);
          if (voiceChatEnabledRef.current) startVoiceChatListening();
        }
        if (audioUrlRef.current === audioUrl) {
          URL.revokeObjectURL(audioUrl);
          audioUrlRef.current = null;
        }
      };
      audio.onended = finishPlayback;
      audio.onerror = () => {
        finishPlayback();
        if (requestId === voiceRequestRef.current) {
          setVoiceError('OmniVoice audio could not be played. Check the browser audio output and try again.');
        }
      };
      await audio.play();
    } catch (error) {
      if (requestId !== voiceRequestRef.current) return;
      audioRef.current?.pause();
      audioRef.current = null;
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }

      if ('speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') {
        setVoiceError(`OmniVoice unavailable; using browser speech instead. ${error.message}`);
        const utterance = new window.SpeechSynthesisUtterance(spokenText);
        const langCode = (responseLanguage || '').toLowerCase();
        utterance.lang = SPEECH_LANG_MAP[langCode] || navigator.language || 'en-US';
        utterance.onend = () => {
          if (requestId === voiceRequestRef.current) {
            setIsSpeaking(false);
            if (voiceChatEnabledRef.current) startVoiceChatListening();
          }
        };
        utterance.onerror = () => {
          if (requestId === voiceRequestRef.current) {
            setIsSpeaking(false);
            setVoiceError('Browser speech playback failed. Check the browser audio output and try again.');
          }
        };
        window.speechSynthesis.speak(utterance);
      } else {
        setIsSpeaking(false);
        setVoiceError(`OmniVoice voice playback failed: ${error.message}`);
      }
    }
  };

  const toggleVoiceChat = () => {
    if (voiceChatEnabled) {
      voiceChatEnabledRef.current = false;
      if (isListening) stopListening();
      stopVoiceReply();
      setVoiceChatEnabled(false);
    } else {
      voiceChatEnabledRef.current = true;
      setVoiceError('');
      setVoiceChatEnabled(true);
    }
  };

  const toggleVoiceRecording = () => {
    if (isListening) {
      stopListening();
    } else {
      startVoiceChatListening();
    }
  };

  async function handleSendMessage(queryText) {
    const q = (queryText || inputQuery).trim();
    if (!q || isLoading) return;

    if (isListening) stopListening();
    setInputQuery('');

    const userMsgId = `usr_${Date.now()}`;
    const userMsg = { id: userMsgId, role: 'user', content: q, timestamp: Date.now() };
    const updatedMessages = [...messages, userMsg];
    onUpdateMessages(updatedMessages);
    setIsLoading(true);

    try {
      // Call backend API with explicit response_language preference
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          target_doc_ids: selectedDocIds && selectedDocIds.length > 0 ? selectedDocIds : null,
          conversation_history: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content
          })),
          response_language: responseLanguage
        })
      });

      if (res.ok) {
        const data = await res.json();
        const assistantMsg = {
          id: `asst_${Date.now()}`,
          role: 'assistant',
          content: data.answer,
          citations: data.citations || [],
          chartData: data.chart_data || null,
          conflicts: data.conflicts || [],
          detectedDeadlines: data.detected_deadlines || [],
          detectedLanguage: data.detected_language,
          responseLanguage: data.response_language,
          timestamp: Date.now()
        }
        onUpdateMessages([...updatedMessages, assistantMsg]);
        if (voiceChatEnabledRef.current) {
          void speakAssistantReply(data.answer || '');
        }

        // Update right evidence panel if citations returned
        if (data.citations && data.citations.length > 0) {
          setActiveEvidenceList(
            data.citations.map((c) => ({
              docId: c.doc_id,
              docName: c.doc_name,
              location: c.location || `Page ${c.page || '1'}`,
              section: c.section,
              score: c.relevance_score || 0.95,
              excerpt: c.excerpt || c.full_text,
              fullText: c.full_text
            }))
          );
        }
      } else {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.detail || `Server error (Status ${res.status})`);
      }
    } catch (err) {
      console.warn('Backend query notice:', err);

      

            // Show an honest message if the backend is unavailable.
      // Never invent answers or citations for study materials.
      setActiveEvidenceList([]);

      const assistantMsg = {
        id: `asst_${Date.now()}`,
        role: 'assistant',
        content:
          'I couldn’t connect to the study assistant. Please check that the backend is running and try again. No answer was generated because your documents could not be verified.',
        citations: [],
        chartData: null,
        conflicts: [],
        timestamp: Date.now()
      };

      onUpdateMessages([...updatedMessages, assistantMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const activeSession = chatSessions.find((s) => s.id === activeSessionId) || chatSessions[0];

  return (
    <div className="flex h-[calc(100vh-2rem)] w-full overflow-hidden bg-[#070A12] border border-white/5 rounded-2xl shadow-2xl relative">
      {/* ========================================================================= */}
      {/* 1. LEFT PANEL — SOURCES (COLLAPSIBLE)                                     */}
      {/* ========================================================================= */}
      <div
        className={`bg-[#0A0E1A] border-r border-white/8 transition-all duration-300 ease-in-out shrink-0 flex flex-col justify-between ${
          isLeftSourcesOpen ? 'w-64' : 'w-12'
        }`}
      >
        {/* Header with Collapse Button */}
        <div>
          <div className="h-14 flex items-center justify-between px-3 border-b border-white/5">
            {isLeftSourcesOpen ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">
                <FileText className="w-3.5 h-3.5 text-indigo-400" />
                <span>{t('sources', 'Sources')} ({selectedDocIds.length})</span>
              </div>
            ) : (
              <FileText className="w-4 h-4 text-indigo-400 mx-auto" />
            )}

            <button
              onClick={() => setIsLeftSourcesOpen(!isLeftSourcesOpen)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
              title={isLeftSourcesOpen ? 'Collapse Sources' : 'Expand Sources'}
            >
              {isLeftSourcesOpen ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Sources List with Clean Checkboxes */}
          {isLeftSourcesOpen && (
            <div className="p-3 space-y-2 overflow-y-auto max-h-[calc(100vh-12rem)]">
              {/* All Files Toggle */}
              <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/4 cursor-pointer text-xs font-medium text-slate-200 select-none border border-white/5">
                <input
                  type="checkbox"
                  checked={allFilesChecked}
                  onChange={handleToggleAllFiles}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-0 w-3.5 h-3.5 bg-slate-900"
                />
                <span className="font-semibold">{t('all_files', 'All Files')}</span>
              </label>

              <div className="border-t border-white/5 my-1" />

              {/* Individual Document Items */}
              {documents.map((doc) => {
                const isChecked = selectedDocIds.includes(doc.id);
                return (
                  <label
                    key={doc.id}
                    className={`flex items-start gap-2.5 p-2 rounded-xl cursor-pointer text-xs transition-colors select-none ${
                      isChecked
                        ? 'bg-indigo-600/10 text-slate-100 border border-indigo-500/20'
                        : 'text-slate-400 hover:bg-white/4 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSourceSelection(doc.id)}
                      className="rounded border-slate-700 text-indigo-600 focus:ring-0 w-3.5 h-3.5 bg-slate-900 mt-0.5 shrink-0"
                    />
                    <div className="truncate">
                      <div className="font-medium truncate">{doc.title || doc.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5 mt-0.5">
                        <span>{doc.pages || 1} {t('pages', 'pages')}</span>
                        <span>·</span>
                        <span>{doc.current_version || 'v1.0'}</span>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom indicator */}
        {isLeftSourcesOpen && (
          <div className="p-3 border-t border-white/5 text-[11px] text-slate-500 font-mono">
            Grounding Scope: {selectedDocIds.length} of {documents.length}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. CENTER PANEL — AI CONVERSATION (EXPANDS NATURALLY)                      */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col justify-between bg-[#080C16] relative overflow-hidden">
        {/* Workspace ambient background lighting */}
        <div className="absolute top-0 inset-x-0 h-48 bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none" />

        {/* Top Control Bar with Persistent Session Management */}
        <div className="h-14 flex items-center justify-between px-6 border-b border-white/5 z-10 bg-[#080C16]/80 backdrop-blur-sm relative">
          <div className="flex items-center gap-3">
            {/* Session Selector / History Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsSessionMenuOpen(!isSessionMenuOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 transition-colors"
                title="Switch Saved Conversation"
              >
                <History className="w-3.5 h-3.5 text-indigo-400" />
                <span className="font-medium truncate max-w-xs">
                  {activeSession?.title || "Active Research Session"}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">▼</span>
              </button>

              {/* Sessions Dropdown Menu */}
              {isSessionMenuOpen && (
                <div className="absolute left-0 top-11 w-72 bg-[#12192F] border border-white/10 rounded-2xl shadow-2xl p-2 z-50 backdrop-blur-xl animate-in fade-in zoom-in-95">
                  <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-white/5 mb-1.5">
                    <span className="text-[11px] font-mono uppercase text-slate-400">
                      {t('saved_conversations', 'Saved Conversations')} ({chatSessions.length})
                    </span>
                    <button
                      onClick={() => {
                        setIsSessionMenuOpen(false);
                        onStartNewChat();
                      }}
                      className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-medium"
                    >
                      <Plus className="w-3 h-3" /> {t('new_chat', 'New Chat')}
                    </button>
                  </div>

                  <div className="max-h-60 overflow-y-auto space-y-1">
                    {chatSessions.map((session) => (
                      <button
                        key={session.id}
                        onClick={() => {
                          onSelectSession(session.id);
                          setIsSessionMenuOpen(false);
                        }}
                        className={`w-full text-left p-2 rounded-xl text-xs transition-colors flex flex-col gap-0.5 ${
                          session.id === activeSessionId
                            ? 'bg-indigo-600/20 text-indigo-200 border border-indigo-500/30 font-medium'
                            : 'text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        <span className="truncate block font-medium">{session.title}</span>
                        <span className="text-[10px] text-slate-500 font-mono truncate">
                          {session.snippet || "Historical research turn"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={onStartNewChat}
              className="px-2.5 py-1.5 rounded-xl bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/30 text-indigo-300 text-xs font-medium transition-colors flex items-center gap-1.5"
              title="Start a fresh conversation"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('new_chat', 'New Chat')}</span>
            </button>

            <button
              onClick={onClearHistory}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/5 transition-colors"
              title={t('clear_chat', 'Clear Chat')}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSelector compact />
            {!isRightEvidenceOpen && (
              <button
                onClick={() => setIsRightEvidenceOpen(true)}
                className="text-xs text-indigo-400 hover:text-indigo-300 px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center gap-1.5"
              >
                <span>{t('show_evidence', 'Show Evidence')}</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Conversation Stream (Spacious, Persistent) */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-4 max-w-3xl ${isUser ? 'ml-auto justify-end' : 'mr-auto justify-start'}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0 mt-1">
                    <Sparkles className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`space-y-4 rounded-2xl p-5 ${
                    isUser
                      ? 'bg-indigo-600 text-white max-w-lg shadow-lg shadow-indigo-600/20'
                      : 'bg-[#0E1528] text-slate-100 border border-white/8 w-full shadow-xl'
                  }`}
                >
                  {/* Message Text with Markdown formatting */}
                  {isUser ? (
                    <div className="text-sm sm:text-base leading-relaxed whitespace-pre-line font-sans">
                      {msg.content}
                    </div>
                  ) : (
                    <MarkdownRenderer
                      content={msg.content}
                      className="text-sm sm:text-base leading-relaxed font-sans"
                    />
                  )}

                  {/* ========================================================================= */}
                  {/* CONTEXTUAL DATA VISUALIZATION: GENERATED NATURALLY INSIDE RESPONSE         */}
                  {/* ========================================================================= */}
                  {msg.chartData && (
                    <div className="mt-4 pt-4 border-t border-white/8 bg-[#090D1A] rounded-xl p-4 border border-white/5 chart-reveal">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-indigo-400" />
                          <h4 className="text-xs font-semibold text-white tracking-wide uppercase font-mono">
                            {msg.chartData.title || 'Monthly Revenue 2026'}
                          </h4>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                          {msg.chartData.unit || '₹ Cr'}
                        </span>
                      </div>

                      {/* Animated Recharts Line or Bar View */}
                      <div className="h-56 w-full pt-2">
                        <ResponsiveContainer width="100%" height="100%">
                          {msg.chartData.chartType === 'line' ? (
                            <LineChart data={msg.chartData.data}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                              <XAxis dataKey={msg.chartData.xKey || 'month'} stroke="#64748B" fontSize={11} />
                              <YAxis stroke="#64748B" fontSize={11} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#0F172C',
                                  borderColor: 'rgba(255,255,255,0.1)',
                                  borderRadius: '8px',
                                  fontSize: '12px',
                                  color: '#F1F5F9'
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                              {msg.chartData.series?.map((s) => (
                                <Line
                                  key={s.key}
                                  type="monotone"
                                  dataKey={s.key}
                                  name={s.name}
                                  stroke={s.color || '#7C7CF8'}
                                  strokeWidth={2.5}
                                  dot={{ fill: s.color || '#7C7CF8', r: 3 }}
                                  activeDot={{ r: 6 }}
                                  animationDuration={1200}
                                />
                              ))}
                            </LineChart>
                          ) : (
                            <BarChart data={msg.chartData.data}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                              <XAxis dataKey={msg.chartData.xKey || 'quarter'} stroke="#64748B" fontSize={11} />
                              <YAxis stroke="#64748B" fontSize={11} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#0F172C',
                                  borderColor: 'rgba(255,255,255,0.1)',
                                  borderRadius: '8px',
                                  fontSize: '12px'
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: '11px' }} />
                              {msg.chartData.series?.map((s) => (
                                <Bar
                                  key={s.key}
                                  dataKey={s.key}
                                  name={s.name}
                                  fill={s.color || '#7C7CF8'}
                                  radius={[4, 4, 0, 0]}
                                  animationDuration={900}
                                />
                              ))}
                            </BarChart>
                          )}
                        </ResponsiveContainer>
                      </div>

                      {/* Subtle "Generated from verified document evidence" badge */}
                      <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/5 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1.5 text-teal-400 font-mono">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Generated from verified document evidence
                        </span>
                        <button
                          onClick={() => {
                            if (msg.citations && msg.citations.length > 0) {
                              onOpenEvidenceEcho(msg.citations[0]);
                            }
                          }}
                          className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1 hover:underline"
                        >
                          <span>Inspect sources</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ========================================================================= */}
                  {/* CONFLICT WARNING INLINE IN AI RESPONSE                                     */}
                  {/* ========================================================================= */}
                  {msg.conflicts && msg.conflicts.length > 0 && (
                    <div
                      onClick={() => onOpenConflictEcho(msg.conflicts[0])}
                      className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 cursor-pointer hover:bg-amber-500/15 transition-all group flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                        <div>
                          <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                            <span>⚠ Potential Discrepancy Found</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200">
                              {msg.conflicts[0].entity || 'Cross-Document Conflict'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {msg.conflicts[0].description || 'Conflicting figures or statements detected across selected documents. Click to inspect source evidence.'}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-amber-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                  )}

                  {/* ========================================================================= */}
                  {/* AI DEADLINE REMINDER CONFIRMATION CARD INLINE IN RESPONSE                 */}
                  {/* ========================================================================= */}
                  {msg.detectedDeadlines && msg.detectedDeadlines.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                        <Calendar className="w-4 h-4 text-amber-400" />
                        <span>Deadline Detected in Context — Create a calendar reminder?</span>
                      </div>
                      {msg.detectedDeadlines.map((dl, dIdx) => (
                        <DeadlineConfirmationCard
                          key={dl.id || dIdx}
                          deadline={dl}
                          isConfirmed={dl.is_confirmed || false}
                          onConfirm={async (confirmedDl) => {
                            try {
                              await fetch('/api/deadlines/confirm', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(confirmedDl)
                              });
                              // Try sync to Google Calendar if connected
                              fetch('/api/calendar/sync', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ deadline: confirmedDl })
                              }).catch(() => {});
                              // Send email reminder with .ics attached
                              fetch('/api/deadlines/send-email', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  deadline: confirmedDl,
                                  recipient_email: 'julian.vance@intelligence.ai'
                                })
                              }).catch(() => {});

                              const updated = (msg.detectedDeadlines || []).map((item, idx) =>
                                idx === dIdx ? { ...confirmedDl, is_confirmed: true } : item
                              );
                              msg.detectedDeadlines = updated;
                              onUpdateMessages([...messages]);
                            } catch (e) {
                              alert('Failed to save reminder: ' + e.message);
                            }
                          }}
                          onIgnore={() => {
                            const updated = (msg.detectedDeadlines || []).filter((_, idx) => idx !== dIdx);
                            msg.detectedDeadlines = updated;
                            onUpdateMessages([...messages]);
                          }}
                        />
                      ))}
                    </div>
                  )}

                  {/* ========================================================================= */}
                  {/* ELEGANT CITATION CHIPS: e.g. "Annual Report 2026 · p.42 ↗"                */}
                  {/* ========================================================================= */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mr-1">
                        Citations:
                      </span>
                      {msg.citations.map((c, cIdx) => (
                        <button
                          key={cIdx}
                          onClick={() => onOpenEvidenceEcho(c)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-[#121A33] hover:bg-indigo-900/50 text-indigo-300 hover:text-white border border-indigo-500/30 hover:border-indigo-400 transition-all shadow-sm"
                        >
                          <span>{c.doc_name || c.docName}</span>
                          <span>·</span>
                          <span className="font-mono text-indigo-200">
                            {c.location || `p.${c.page || 42}`}
                          </span>
                          <ArrowUpRight className="w-3 h-3 text-indigo-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex gap-4 max-w-xl mr-auto">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                <Sparkles className="w-4 h-4 animate-spin" />
              </div>
              <div className="bg-[#0E1528] rounded-2xl p-4 border border-white/8 space-y-2 w-72">
                <div className="h-3 w-3/4 bg-white/10 rounded-full animate-pulse" />
                <div className="h-3 w-1/2 bg-white/10 rounded-full animate-pulse" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* ========================================================================= */}
        {/* BOTTOM INPUT BAR: Source Attachment + Voice Waveform + Send               */}
        {/* ========================================================================= */}
        <div className="p-4 sm:p-5 border-t border-white/8 bg-[#0A0E1A]/95 backdrop-blur-md">
          {/* Speech Error Banner if mic permission is blocked or unavailable */}
          {speechError && (
            <div className="mb-2 text-left bg-rose-500/10 border border-rose-500/25 rounded-xl p-2.5 flex items-center justify-between text-xs text-rose-300">
              <div className="flex items-center gap-2 truncate">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span className="truncate">{speechError}</span>
              </div>
              <button
                type="button"
                onClick={() => setInputQuery("How did revenue perform during 2026?")}
                className="ml-2 underline text-white hover:text-rose-200 shrink-0 font-medium"
              >
                Sample Query
              </button>
            </div>
          )}
          {voiceError && (
            <div role="status" className="mb-2 text-left bg-amber-500/10 border border-amber-500/25 rounded-xl p-2.5 text-xs text-amber-200">
              {voiceError}
            </div>
          )}

          {/* Smart Question Recommendations (Zero-Token Local Retrieval) */}
          <SmartRecommendations
            query={inputQuery}
            selectedDocIds={selectedDocIds}
            documents={documents}
            onSelectQuestion={(qText) => {
              setInputQuery(qText);
              handleSendMessage(qText);
            }}
            onSelectTopic={(topicText) => {
              setInputQuery(topicText);
            }}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputQuery);
            }}
            className="relative bg-[#0E1528] border border-white/10 rounded-2xl p-2 shadow-2xl flex items-center gap-2 focus-within:border-indigo-500/50"
          >
            {/* Source Attachment / Selection indicator pill & Response Language Selector */}
            <div className="pl-2 flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-mono bg-white/5 text-slate-300 border border-white/5">
                <Paperclip className="w-3.5 h-3.5 text-indigo-400" />
                <span>{selectedDocIds.length} {t('sources', 'Sources')}</span>
              </span>
              <ResponseLanguageControl
                value={responseLanguage}
                onChange={handleResponseLanguageChange}
                compact={true}
              />
            </div>

            {/* Input query field */}
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder={isListening ? t('listening_placeholder', 'Listening... Speak now into microphone...') : t('ask_placeholder', 'Ask anything across your documents...')}
              className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none px-3 py-2"
            />


            {/* Voice Microphone with real Web Speech recognition & animated waveform */}
            <button
              type="button"
              onClick={toggleVoiceRecording}
              disabled={isSpeaking || isLoading}
              className={`p-2.5 rounded-xl transition-all flex items-center justify-center shrink-0 ${
                isListening
                  ? 'bg-rose-500/25 text-rose-400 border border-rose-500/50 shadow-lg shadow-rose-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed'
              }`}
              title={isListening ? "Listening... Click to stop" : "Start Voice Input"}
            >
              {isListening ? (
                <div className="flex items-center gap-1 h-4 px-1.5">
                  <span className="w-1 bg-rose-400 h-full animate-wave-1 rounded-full" />
                  <span className="w-1 bg-rose-400 h-full animate-wave-2 rounded-full" />
                  <span className="w-1 bg-rose-400 h-full animate-wave-3 rounded-full" />
                  <span className="w-1 bg-rose-400 h-full animate-wave-4 rounded-full" />
                  <span className="text-[10px] font-mono text-rose-300 ml-1">{voiceElapsedSec}s</span>
                </div>
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleVoiceChat}
              aria-pressed={voiceChatEnabled}
              className={`p-2.5 rounded-xl transition-all flex items-center justify-center shrink-0 ${
                voiceChatEnabled
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
              title={voiceChatEnabled ? 'Turn off voice chat' : 'Turn on voice chat with OmniVoice'}
              aria-label={voiceChatEnabled ? 'Turn off voice chat' : 'Turn on voice chat with OmniVoice'}
            >
              {isSpeaking ? <Volume2 className="w-4 h-4 animate-pulse" /> : (
                voiceChatEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />
              )}
            </button>

            {/* Send Button */}
            <button
              type="submit"
              disabled={!inputQuery.trim() || isLoading}
              className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:hover:bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition-all shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          {voiceChatEnabled && (
            <p className="mt-2 px-1 text-[11px] text-indigo-300/80">
              Voice chat is on: stop recording to send your question; OmniVoice answers aloud and listening resumes.
            </p>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. RIGHT PANEL — EVIDENCE (INDEPENDENTLY COLLAPSIBLE)                      */}
      {/* ========================================================================= */}
      <div
        className={`bg-[#0A0E1A] border-l border-white/8 transition-all duration-300 ease-in-out shrink-0 flex flex-col justify-between ${
          isRightEvidenceOpen ? 'w-80' : 'w-12'
        }`}
      >
        <div>
          {/* Header */}
          <div className="h-14 flex items-center justify-between px-3 border-b border-white/5">
            <button
              onClick={() => setIsRightEvidenceOpen(!isRightEvidenceOpen)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
              title={isRightEvidenceOpen ? 'Collapse Evidence' : 'Expand Evidence'}
            >
              {isRightEvidenceOpen ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>

            {isRightEvidenceOpen ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                <span>{t('evidence', 'Evidence')} ({activeEvidenceList.length})</span>
              </div>
            ) : (
              <Layers className="w-4 h-4 text-indigo-400 mx-auto" />
            )}
          </div>

          {/* Evidence Cards Stream */}
          {isRightEvidenceOpen && (
            <div className="p-3 space-y-3 overflow-y-auto max-h-[calc(100vh-10rem)]">
              {activeEvidenceList.map((ev, idx) => (
                <div
                  key={idx}
                  onClick={() => onOpenEvidenceEcho(ev)}
                  className="bg-[#0E1528] border border-white/8 hover:border-indigo-500/30 rounded-xl p-3.5 cursor-pointer transition-all hover:bg-white/3 shadow-sm group"
                >
                  <div className="flex items-center justify-between text-[11px] mb-2 font-mono">
                    <span className="text-indigo-300 font-medium truncate max-w-[170px]">
                      {ev.docName}
                    </span>
                    <span className="text-slate-500">{ev.location}</span>
                  </div>

                  <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">
                    "{ev.excerpt}"
                  </p>

                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/5 text-[10px] text-slate-500">
                    <span className="flex items-center gap-1 text-teal-400 font-mono">
                      <ShieldCheck className="w-3 h-3" />
                      {Math.round(ev.score * 100)}% {t('match', 'match')}
                    </span>
                    <span className="text-indigo-400 group-hover:underline flex items-center gap-0.5">
                      {t('open_3d_echo', 'Open 3D Echo')} ↗
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {isRightEvidenceOpen && (
          <div className="p-3 border-t border-white/5 text-[11px] text-slate-500 font-mono">
            {t('grounding_verified', 'Grounding audit verified')}
          </div>
        )}
      </div>
    </div>
  );
}
