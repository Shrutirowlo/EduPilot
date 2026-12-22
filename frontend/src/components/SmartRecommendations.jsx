import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  HelpCircle,
  FileText,
  Flame,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Hash,
  X,
  Zap
} from 'lucide-react';

export default function SmartRecommendations({
  query = '',
  selectedDocIds = [],
  documents = [],
  onSelectQuestion,
  onSelectTopic
}) {
  const [recommendations, setRecommendations] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const debounceTimerRef = useRef(null);
  const prevDocScopeRef = useRef('');

  // Fetch recommendations with 250ms debounce
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query && query.trim()) {
          params.set('q', query.trim());
        }
        if (selectedDocIds && selectedDocIds.length > 0) {
          params.set('doc_ids', selectedDocIds.join(','));
        }
        params.set('limit', '6');

        const res = await fetch(`/api/recommendations?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setRecommendations(data.recommendations || []);
          setTopics(data.topics || []);
          setIsDismissed(false); // Re-open on new search intent
        }
      } catch (e) {
        console.warn('[SmartRecommendations] Fetch warning:', e);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query, selectedDocIds]);

  const handleQuestionClick = async (rec) => {
    // Fire anonymous click tracking in background
    try {
      fetch('/api/recommendations/click', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_id: rec.id,
          doc_id: rec.doc_id,
          query: query || ''
        })
      }).catch(() => {});
    } catch (e) {
      // Ignore background analytics error
    }

    onSelectQuestion?.(rec.question);
  };

  // If dismissed or no recommendations to show, render nothing
  if (isDismissed || (recommendations.length === 0 && topics.length === 0 && !loading)) {
    return null;
  }

  return (
    <div className="mb-2 bg-[#0C1222]/95 border border-indigo-500/30 rounded-2xl p-3 shadow-xl backdrop-blur-md transition-all text-xs">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
            <Sparkles className="w-3 h-3" />
          </div>
          <span className="font-semibold text-white tracking-wide flex items-center gap-2">
            <span>{query.trim() ? 'Recommended Questions for Query' : 'Suggested Questions to Explore'}</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-teal-500/15 text-teal-300 border border-teal-500/30 flex items-center gap-1">
              <Zap className="w-2.5 h-2.5" /> 0 Tokens
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
            title={isCollapsed ? 'Expand suggestions' : 'Collapse suggestions'}
          >
            {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            className="p-1 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
            title="Dismiss suggestions"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="pt-2 space-y-2">
          {/* Topic Chips Row */}
          {topics.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
                <Hash className="w-3 h-3 text-indigo-400" /> Topics:
              </span>
              {topics.map((t, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectTopic?.(t)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/5 hover:bg-indigo-600/25 text-slate-300 hover:text-white border border-white/8 hover:border-indigo-500/40 whitespace-nowrap transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <span>{t}</span>
                </button>
              ))}
            </div>
          )}

          {/* Loading Skeleton */}
          {loading && recommendations.length === 0 && (
            <div className="space-y-1.5 py-1">
              <div className="h-6 bg-white/5 rounded-xl animate-pulse" />
              <div className="h-6 bg-white/5 rounded-xl animate-pulse w-3/4" />
            </div>
          )}

          {/* Clickable Recommended Questions List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 pt-1">
            {recommendations.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => handleQuestionClick(rec)}
                className="group flex items-start justify-between gap-2 p-2 rounded-xl bg-white/3 hover:bg-indigo-600/15 border border-white/5 hover:border-indigo-500/30 text-left transition-all cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-slate-200 group-hover:text-indigo-200 transition-colors line-clamp-2">
                    {rec.question}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400 font-mono">
                    <span className="inline-flex items-center gap-1 text-slate-300 truncate max-w-[130px]">
                      <FileText className="w-2.5 h-2.5 text-indigo-400 shrink-0" />
                      <span className="truncate">{rec.doc_name}</span>
                    </span>
                    <span>·</span>
                    <span className="text-indigo-300">p.{rec.page || 1}</span>
                    {rec.clicks > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-amber-400 flex items-center gap-0.5">
                          <Flame className="w-2.5 h-2.5" /> Popular
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-1 opacity-0 group-hover:opacity-100 transition-opacity text-indigo-400 shrink-0">
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
