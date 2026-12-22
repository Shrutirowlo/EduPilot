import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Flame,
  Clock,
  Gamepad2,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Zap,
  Award,
  Calendar,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts';
import { ACHIEVEMENTS_REGISTRY, DAILY_MISSIONS } from './GameRegistry';

export default function YourJourney({
  profile,
  levelProgress,
  onClaimMission
}) {
  const [journeyData, setJourneyData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchJourney = async () => {
      try {
        const res = await fetch('/api/gamification/journey');
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setJourneyData(data);
        }
      } catch (e) {
        // Fallback
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchJourney();
    return () => {
      isMounted = false;
    };
  }, [profile.total_xp]);

  const earnedBadgeIds = profile.earned_achievements || [];
  const claimedMissions = profile.claimed_missions_today || [];

  // Weekly data fallback if not loaded from API
  const weeklyChartData = journeyData?.weekly_activity || [
    { day: 'Mon', focusMinutes: 50, gameMinutes: 15 },
    { day: 'Tue', focusMinutes: 75, gameMinutes: 20 },
    { day: 'Wed', focusMinutes: 25, gameMinutes: 10 },
    { day: 'Thu', focusMinutes: 100, gameMinutes: 20 },
    { day: 'Fri', focusMinutes: 50, gameMinutes: 15 },
    { day: 'Sat', focusMinutes: 75, gameMinutes: 20 },
    { day: 'Sun', focusMinutes: profile.focused_minutes_today || 25, gameMinutes: Math.round((profile.game_time_used_today_seconds || 240) / 60) }
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner: Level & XP Bar */}
      <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center font-mono text-xl font-black text-white shadow-lg shadow-indigo-500/25">
              L{levelProgress.level}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Smita Pandey</h2>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Level {levelProgress.level} Scholar
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {levelProgress.xpInLevel} / {levelProgress.xpNeeded} XP to Level {levelProgress.level + 1}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right">
              <span className="text-[10px] uppercase font-mono text-slate-400 block">Total Experience</span>
              <span className="text-xl font-black text-white font-mono flex items-center gap-1.5 justify-end">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                {profile.total_xp || 0} XP
              </span>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div className="text-right">
              <span className="text-[10px] uppercase font-mono text-slate-400 block">Study Streak</span>
              <span className="text-xl font-black text-amber-400 font-mono flex items-center gap-1.5 justify-end">
                <Flame className="w-4 h-4 text-amber-400" />
                {profile.current_streak_days || 1} Days
              </span>
            </div>
          </div>
        </div>

        {/* Level XP Progress Bar */}
        <div className="w-full bg-[#070A12] h-2.5 rounded-full overflow-hidden border border-white/5">
          <div
            className="bg-gradient-to-r from-indigo-500 via-teal-400 to-emerald-400 h-full rounded-full transition-all duration-500"
            style={{ width: `${levelProgress.progressPercent}%` }}
          />
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-4">
          <span className="text-[10px] uppercase font-mono text-slate-400 block mb-1 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-indigo-400" /> Focus Time
          </span>
          <span className="text-xl font-black text-white font-mono">
            {profile.focused_minutes_today || 0}m <span className="text-xs font-normal text-slate-400">today</span>
          </span>
        </div>

        <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-4">
          <span className="text-[10px] uppercase font-mono text-slate-400 block mb-1 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Focus Quests
          </span>
          <span className="text-xl font-black text-white font-mono">
            {profile.completed_focus_sessions_today || 0} / {profile.preferences?.daily_goal_sessions || 4}
          </span>
        </div>

        <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-4">
          <span className="text-[10px] uppercase font-mono text-slate-400 block mb-1 flex items-center gap-1.5">
            <Gamepad2 className="w-3.5 h-3.5 text-amber-400" /> Game Time Used
          </span>
          <span className="text-xl font-black text-white font-mono">
            {Math.round((profile.game_time_used_today_seconds || 0) / 60)}m / {profile.preferences?.daily_game_budget_minutes || 20}m
          </span>
        </div>

        <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-4">
          <span className="text-[10px] uppercase font-mono text-slate-400 block mb-1 flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-purple-400" /> Best Streak
          </span>
          <span className="text-xl font-black text-white font-mono">
            {profile.best_streak_days || 7} Days
          </span>
        </div>
      </div>

      {/* Weekly Activity Chart (Recharts) */}
      <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-400" /> Weekly Activity Analysis
            </h3>
            <p className="text-xs text-slate-400">Comparing Focus Study Time vs Game Reward Minutes</p>
          </div>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyChartData}>
              <XAxis dataKey="day" stroke="#64748B" fontSize={11} tickLine={false} />
              <YAxis stroke="#64748B" fontSize={11} tickLine={false} unit="m" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0E1528',
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  fontSize: '12px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Bar dataKey="focusMinutes" name="Study Focus (mins)" fill="#6366F1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gameMinutes" name="Arcade Game (mins)" fill="#2DD4BF" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Two Column Section: Daily Missions & Personal Bests */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Daily Missions */}
        <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-5 shadow-xl">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <Zap className="w-4 h-4 text-amber-400" /> Daily Productivity Missions
          </h3>
          <div className="space-y-2.5">
            {DAILY_MISSIONS.map((mission) => {
              const isClaimed = claimedMissions.includes(mission.id);

              return (
                <div
                  key={mission.id}
                  className="p-3 rounded-xl bg-white/4 border border-white/8 flex items-center justify-between gap-3"
                >
                  <div>
                    <h4 className="text-xs font-semibold text-white">{mission.title}</h4>
                    <p className="text-[11px] text-slate-400">{mission.description}</p>
                  </div>

                  {isClaimed ? (
                    <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Claimed
                    </span>
                  ) : (
                    <button
                      onClick={() => onClaimMission?.(mission.id)}
                      className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shrink-0 transition-colors"
                    >
                      +{mission.xp} XP
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Personal Best Records */}
        <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-5 shadow-xl">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <Trophy className="w-4 h-4 text-amber-400" /> Arcade Personal Bests
          </h3>
          <div className="space-y-2">
            {[
              { id: 'snake', name: 'Neon Snake', unit: 'pts', color: 'text-emerald-400' },
              { id: '2048', name: 'Nexus 2048', unit: 'pts', color: 'text-amber-400' },
              { id: 'memory', name: 'Neural Memory Match', unit: 'pts', color: 'text-indigo-400' },
              { id: 'breakout', name: 'Quantum Breakout', unit: 'pts', color: 'text-cyan-400' },
              { id: 'maze', name: 'Cyber Maze Quest', unit: 'pts', color: 'text-rose-400' }
            ].map((g) => {
              const pbScore = profile.personal_bests?.[g.id] || 0;
              return (
                <div
                  key={g.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-white/4 border border-white/5 text-xs"
                >
                  <span className="text-slate-300 font-medium">{g.name}</span>
                  <span className={`font-mono font-bold ${g.color}`}>
                    {pbScore} {g.unit}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Earned Badges & Achievements Grid */}
      <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-5 shadow-xl">
        <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
          <Award className="w-4 h-4 text-purple-400" /> Achievement Studio Hall
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {ACHIEVEMENTS_REGISTRY.map((ach) => {
            const isUnlocked = earnedBadgeIds.includes(ach.id);

            return (
              <div
                key={ach.id}
                className={`p-3 rounded-2xl border text-center transition-all ${
                  isUnlocked
                    ? 'bg-white/6 border-indigo-500/40 shadow-lg shadow-indigo-500/10'
                    : 'bg-white/2 border-white/5 opacity-40'
                }`}
              >
                <div
                  className={`w-10 h-10 mx-auto rounded-xl flex items-center justify-center mb-2 bg-gradient-to-tr ${
                    isUnlocked ? ach.color : 'from-slate-800 to-slate-700'
                  } text-white shadow-md`}
                >
                  <Sparkles className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-white truncate">{ach.title}</h4>
                <p className="text-[10px] text-slate-400 line-clamp-2 mt-0.5 leading-tight">
                  {ach.description}
                </p>
                <span className="text-[9px] font-mono text-indigo-400 font-semibold block mt-1.5">
                  +{ach.xpReward} XP
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
