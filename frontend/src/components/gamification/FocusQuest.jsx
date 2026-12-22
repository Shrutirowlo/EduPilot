import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Flame,
  CheckCircle2,
  Clock,
  Coffee,
  Trophy,
  Sliders,
  Droplets,
  Eye,
  Wind,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { soundEffects } from './soundEffects';

const PRESETS = [15, 25, 45, 60];

const REST_ACTIVITIES = [
  { icon: Droplets, title: 'Hydrate', desc: 'Drink a glass of cold water to refresh your mind.' },
  { icon: Eye, title: '20-20-20 Rule', desc: 'Look at something 20 feet away for 20 seconds.' },
  { icon: Wind, title: 'Deep Breathing', desc: 'Inhale for 4 seconds, hold for 4, exhale for 6.' }
];

export default function FocusQuest({
  profile,
  onRecordSession,
  onUpdatePreferences,
  onNavigateToGames
}) {
  const prefs = profile.preferences || {
    focus_duration_minutes: 25,
    short_break_minutes: 5,
    long_break_minutes: 15,
    daily_goal_sessions: 4,
    long_break_interval: 4
  };

  const [sessionType, setSessionType] = useState('focus'); // 'focus' | 'short_break' | 'long_break'
  const [timerState, setTimerState] = useState('ready'); // 'ready' | 'running' | 'paused' | 'completed'
  const [durationMinutes, setDurationMinutes] = useState(prefs.focus_duration_minutes || 25);
  const [secondsRemaining, setSecondsRemaining] = useState((prefs.focus_duration_minutes || 25) * 60);
  const [taskName, setTaskName] = useState('Quantum Computing Study');
  const [showSettings, setShowSettings] = useState(false);
  const [showAbandonConfirm, setShowAbandonConfirm] = useState(false);

  // Settings form state
  const [customFocusMins, setCustomFocusMins] = useState(prefs.focus_duration_minutes || 25);
  const [customShortBreakMins, setCustomShortBreakMins] = useState(prefs.short_break_minutes || 5);
  const [customLongBreakMins, setCustomLongBreakMins] = useState(prefs.long_break_minutes || 15);
  const [customGoalSessions, setCustomGoalSessions] = useState(prefs.daily_goal_sessions || 4);
  const [customGameBudget, setCustomGameBudget] = useState(prefs.daily_game_budget_minutes || 20);

  // Monotonic timer calculation refs
  const endTimeRef = useRef(null);
  const pausedRemainingRef = useRef(secondsRemaining);

  // Synchronize when settings change in ready mode
  useEffect(() => {
    if (timerState === 'ready') {
      let targetMins = prefs.focus_duration_minutes || 25;
      if (sessionType === 'short_break') targetMins = prefs.short_break_minutes || 5;
      if (sessionType === 'long_break') targetMins = prefs.long_break_minutes || 15;
      setDurationMinutes(targetMins);
      setSecondsRemaining(targetMins * 60);
    }
  }, [prefs, sessionType, timerState]);

  // Main countdown timer interval using timestamp math
  useEffect(() => {
    if (timerState !== 'running') return;

    endTimeRef.current = Date.now() + secondsRemaining * 1000;

    const interval = setInterval(() => {
      const now = Date.now();
      const left = Math.max(0, Math.round((endTimeRef.current - now) / 1000));
      setSecondsRemaining(left);

      if (left <= 0) {
        clearInterval(interval);
        handleSessionFinished();
      }
    }, 500);

    return () => clearInterval(interval);
  }, [timerState]);

  const startTimer = () => {
    if (timerState === 'ready') {
      soundEffects.playFocusStart();
    }
    setTimerState('running');
  };

  const pauseTimer = () => {
    pausedRemainingRef.current = secondsRemaining;
    setTimerState('paused');
  };

  const resumeTimer = () => {
    setTimerState('running');
  };

  const handleSessionFinished = async () => {
    setTimerState('completed');

    if (sessionType === 'focus') {
      await onRecordSession?.({
        durationMinutes,
        taskName: taskName.trim() || 'Deep Work'
      });
    } else {
      soundEffects.playBreakBell();
    }
  };

  const switchSessionMode = (type) => {
    setSessionType(type);
    let mins = prefs.focus_duration_minutes || 25;
    if (type === 'short_break') mins = prefs.short_break_minutes || 5;
    if (type === 'long_break') mins = prefs.long_break_minutes || 15;
    setDurationMinutes(mins);
    setSecondsRemaining(mins * 60);
    setTimerState('ready');
  };

  const resetTimer = () => {
    setSecondsRemaining(durationMinutes * 60);
    setTimerState('ready');
    setShowAbandonConfirm(false);
  };

  const saveCustomSettings = (e) => {
    e.preventDefault();
    onUpdatePreferences?.({
      focus_duration_minutes: Number(customFocusMins),
      short_break_minutes: Number(customShortBreakMins),
      long_break_minutes: Number(customLongBreakMins),
      daily_goal_sessions: Number(customGoalSessions),
      daily_game_budget_minutes: Number(customGameBudget)
    });
    setShowSettings(false);
  };

  // Radial Ring Calculation
  const totalSeconds = durationMinutes * 60;
  const progressPercent = totalSeconds > 0 ? (totalSeconds - secondsRemaining) / totalSeconds : 0;
  const radius = 110;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progressPercent * circumference;

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const formattedTime = `${minutes < 10 ? '0' : ''}${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  const completedToday = profile.completed_focus_sessions_today || 0;
  const targetSessions = prefs.daily_goal_sessions || 4;
  const isGoalReached = completedToday >= targetSessions || profile.daily_goal_achieved_today;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Daily Focus Goal Bar */}
      <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-5 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Flame className="w-5 h-5 text-amber-400" />
              <h2 className="text-base font-bold text-white">Daily Focus Quest Target</h2>
              {isGoalReached && (
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Goal Achieved! Games Unlocked
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Complete {targetSessions} focus sessions to claim +20 XP bonus and unlock the Arcade Game Library for today.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {Array.from({ length: targetSessions }).map((_, idx) => (
                <div
                  key={idx}
                  className={`w-7 h-7 rounded-xl flex items-center justify-center font-mono text-xs font-bold border transition-all ${
                    idx < completedToday
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 shadow-sm shadow-emerald-500/20'
                      : 'bg-white/5 border-white/10 text-slate-500'
                  }`}
                >
                  {idx < completedToday ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 transition-colors"
              title="Focus & Goal Settings"
            >
              <Sliders className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Settings Modal Drawer */}
      {showSettings && (
        <div className="bg-[#12192F] border border-indigo-500/30 rounded-2xl p-6 shadow-2xl animate-in slide-in-from-top-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" /> Focus Quest & Reward Settings
            </h3>
            <button
              onClick={() => setShowSettings(false)}
              className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>

          <form onSubmit={saveCustomSettings} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Focus Session Duration (mins)</label>
              <input
                type="number"
                min="1"
                max="120"
                value={customFocusMins}
                onChange={(e) => setCustomFocusMins(e.target.value)}
                className="w-full bg-[#070A12] border border-white/10 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Short Break Duration (mins)</label>
              <input
                type="number"
                min="1"
                max="30"
                value={customShortBreakMins}
                onChange={(e) => setCustomShortBreakMins(e.target.value)}
                className="w-full bg-[#070A12] border border-white/10 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Long Break Duration (mins)</label>
              <input
                type="number"
                min="5"
                max="60"
                value={customLongBreakMins}
                onChange={(e) => setCustomLongBreakMins(e.target.value)}
                className="w-full bg-[#070A12] border border-white/10 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Daily Focus Goal (sessions)</label>
              <input
                type="number"
                min="1"
                max="12"
                value={customGoalSessions}
                onChange={(e) => setCustomGoalSessions(e.target.value)}
                className="w-full bg-[#070A12] border border-white/10 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Daily Game Time Budget (mins)</label>
              <select
                value={customGameBudget}
                onChange={(e) => setCustomGameBudget(e.target.value)}
                className="w-full bg-[#070A12] border border-white/10 rounded-xl px-3 py-2 text-white font-mono"
              >
                {[0, 10, 15, 20, 25, 30].map((b) => (
                  <option key={b} value={b}>
                    {b === 0 ? '0 mins (Study only)' : `${b} minutes`}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-500/20"
              >
                Save Preferences
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Main Focus Quest Timer Interface */}
      <div className="bg-[#0E1424] border border-white/10 rounded-3xl p-8 shadow-2xl relative flex flex-col items-center text-center">
        {/* Mode Selector Tabs */}
        <div className="flex bg-[#070A12] p-1.5 rounded-2xl border border-white/10 mb-8 max-w-sm w-full">
          <button
            onClick={() => switchSessionMode('focus')}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${
              sessionType === 'focus'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Deep Focus
          </button>
          <button
            onClick={() => switchSessionMode('short_break')}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${
              sessionType === 'short_break'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Short Break
          </button>
          <button
            onClick={() => switchSessionMode('long_break')}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${
              sessionType === 'long_break'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Long Break
          </button>
        </div>

        {/* Task Name Input */}
        {sessionType === 'focus' && (
          <div className="mb-6 w-full max-w-xs">
            <input
              type="text"
              placeholder="What are you mastering today?"
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
              disabled={timerState === 'running'}
              className="w-full bg-[#070A12] border border-white/10 rounded-xl px-4 py-2 text-center text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
            />
          </div>
        )}

        {/* Radial Progress Ring & Countdown Display */}
        <div className="relative w-64 h-64 flex items-center justify-center my-2">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 240 240">
            {/* Background Track */}
            <circle
              cx="120"
              cy="120"
              r={radius}
              stroke="rgba(255, 255, 255, 0.05)"
              strokeWidth="10"
              fill="transparent"
            />
            {/* Progress Stroke */}
            <circle
              cx="120"
              cy="120"
              r={radius}
              stroke={
                sessionType === 'focus'
                  ? '#6366F1'
                  : sessionType === 'short_break'
                  ? '#14B8A6'
                  : '#A855F7'
              }
              strokeWidth="10"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-500 ease-linear"
            />
          </svg>

          {/* Center Digital Clock */}
          <div className="absolute flex flex-col items-center">
            <span className="text-4xl md:text-5xl font-black text-white font-mono tracking-tight">
              {formattedTime}
            </span>
            <span className="text-[11px] font-mono uppercase text-slate-400 mt-1 flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  timerState === 'running'
                    ? 'bg-emerald-400 animate-ping'
                    : timerState === 'paused'
                    ? 'bg-amber-400'
                    : 'bg-slate-500'
                }`}
              />
              {timerState === 'running'
                ? 'Active Quest'
                : timerState === 'paused'
                ? 'Paused'
                : timerState === 'completed'
                ? 'Finished'
                : 'Ready'}
            </span>
          </div>
        </div>

        {/* Presets Bar (when ready) */}
        {timerState === 'ready' && sessionType === 'focus' && (
          <div className="flex gap-2 my-4">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => {
                  setDurationMinutes(p);
                  setSecondsRemaining(p * 60);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                  durationMinutes === p
                    ? 'bg-indigo-600 text-white border-indigo-500/50'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {p}m
              </button>
            ))}
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center gap-4 mt-6">
          {timerState === 'ready' && (
            <button
              onClick={startTimer}
              className="px-8 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold text-sm shadow-xl shadow-indigo-600/30 flex items-center gap-2.5 transition-all hover:scale-105 active:scale-95"
            >
              <Play className="w-5 h-5 fill-white" />
              <span>Begin Session</span>
            </button>
          )}

          {timerState === 'running' && (
            <>
              <button
                onClick={pauseTimer}
                className="px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-xs flex items-center gap-2 transition-colors"
              >
                <Pause className="w-4 h-4" /> Pause
              </button>
              <button
                onClick={() => setShowAbandonConfirm(true)}
                className="px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-medium text-xs border border-rose-500/30 transition-colors"
              >
                Abandon
              </button>
            </>
          )}

          {timerState === 'paused' && (
            <>
              <button
                onClick={resumeTimer}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs flex items-center gap-2 shadow-lg shadow-indigo-500/20"
              >
                <Play className="w-4 h-4 fill-white" /> Resume
              </button>
              <button
                onClick={resetTimer}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 font-medium text-xs flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" /> Reset
              </button>
            </>
          )}

          {timerState === 'completed' && (
            <div className="flex flex-col items-center gap-3">
              <div className="text-emerald-400 font-bold text-sm flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" /> Session Successfully Logged! (+10 XP)
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => switchSessionMode('short_break')}
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs flex items-center gap-2"
                >
                  <Coffee className="w-4 h-4" /> Take Short Break
                </button>
                <button
                  onClick={() => switchSessionMode('focus')}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" /> Next Focus Quest
                </button>
                {isGoalReached && (
                  <button
                    onClick={onNavigateToGames}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/25"
                  >
                    <Trophy className="w-4 h-4" /> Play Unlocked Games
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Abandon confirmation modal */}
        {showAbandonConfirm && (
          <div className="absolute inset-0 bg-[#070D1E]/95 backdrop-blur-md rounded-3xl flex flex-col items-center justify-center p-6 text-center z-30 animate-in fade-in">
            <AlertCircle className="w-12 h-12 text-rose-400 mb-3" />
            <h4 className="text-base font-bold text-white mb-1">Abandon Active Focus Quest?</h4>
            <p className="text-xs text-slate-400 max-w-xs mb-6">
              Incomplete sessions do not grant XP. You can take a break and resume without penalty.
            </p>
            <div className="flex gap-3">
              <button
                onClick={resetTimer}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs"
              >
                Yes, Discard Session
              </button>
              <button
                onClick={() => setShowAbandonConfirm(false)}
                className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-xs"
              >
                Keep Focusing
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Break Activities Suggestions Bar */}
      {sessionType !== 'focus' && (
        <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-5 shadow-xl">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <Coffee className="w-4 h-4 text-teal-400" /> Recommended Break Activities
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {REST_ACTIVITIES.map((act, i) => {
              const Icon = act.icon;
              return (
                <div key={i} className="p-3 rounded-xl bg-white/4 border border-white/8 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-white">{act.title}</h5>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{act.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
