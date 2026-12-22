import React, { useState } from 'react';
import {
  Gamepad2,
  Clock,
  Trophy,
  Award,
  Sparkles,
  Flame,
  Zap,
  Layers
} from 'lucide-react';
import { useGamification } from './useGamification';
import FocusQuest from './FocusQuest';
import GameLibrary from './GameLibrary';
import YourJourney from './YourJourney';
import AchievementStudio from './AchievementStudio';

export default function PlayAndProgressView({ onShowToast }) {
  const [activeSubTab, setActiveSubTab] = useState('focus-quest'); // 'games' | 'journey' | 'focus-quest' | 'achievement-studio'

  const {
    profile,
    levelProgress,
    totalBudgetMinutes,
    usedSeconds,
    remainingSeconds,
    remainingMinutes,
    isGameBudgetExhausted,
    isGamesUnlocked,
    updatePreferences,
    recordFocusSession,
    recordGameSession,
    tickGameBudget,
    claimMission
  } = useGamification();

  const subTabs = [
    { id: 'focus-quest', label: 'Focus Quest', icon: Clock, badge: `${profile.completed_focus_sessions_today || 0}/${profile.preferences?.daily_goal_sessions || 4}` },
    { id: 'games', label: 'Game Library', icon: Gamepad2, badge: isGamesUnlocked ? `${remainingMinutes}m` : 'Locked' },
    { id: 'journey', label: 'Your Journey', icon: Trophy, badge: `Lvl ${levelProgress.level}` },
    { id: 'achievement-studio', label: 'Achievement Studio', icon: Award }
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner Navigation & Summary Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/8">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-teal-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <span>Play & Progress</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                  Focus-First Gamification
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Pomodoro deep focus, productivity breaks, and arcade cognitive training.
              </p>
            </div>
          </div>
        </div>

        {/* Global XP & Level Pill */}
        <div className="flex items-center gap-4 bg-[#0E1424] border border-white/10 rounded-2xl px-4 py-2.5 shadow-md">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center font-mono text-xs font-bold text-white">
              L{levelProgress.level}
            </div>
            <div>
              <span className="text-[10px] uppercase font-mono text-slate-400 block">Level</span>
              <span className="text-xs font-bold text-white font-mono">{profile.total_xp || 0} XP</span>
            </div>
          </div>

          <div className="h-6 w-px bg-white/10" />

          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-400" />
            <div>
              <span className="text-[10px] uppercase font-mono text-slate-400 block">Streak</span>
              <span className="text-xs font-bold text-amber-400 font-mono">{profile.current_streak_days || 1} Days</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Section Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar border-b border-white/5">
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-indigo-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/4 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                    isActive ? 'bg-indigo-500/30 text-indigo-200' : 'bg-white/5 text-slate-400'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Tab Viewport */}
      <div className="animate-in fade-in duration-200">
        {activeSubTab === 'focus-quest' && (
          <FocusQuest
            profile={profile}
            onRecordSession={recordFocusSession}
            onUpdatePreferences={updatePreferences}
            onNavigateToGames={() => setActiveSubTab('games')}
          />
        )}

        {activeSubTab === 'games' && (
          <GameLibrary
            profile={profile}
            isGamesUnlocked={isGamesUnlocked}
            totalBudgetMinutes={totalBudgetMinutes}
            usedSeconds={usedSeconds}
            remainingSeconds={remainingSeconds}
            remainingMinutes={remainingMinutes}
            isGameBudgetExhausted={isGameBudgetExhausted}
            onRecordGameSession={recordGameSession}
            onTickGameBudget={tickGameBudget}
            onNavigateToFocus={() => setActiveSubTab('focus-quest')}
          />
        )}

        {activeSubTab === 'journey' && (
          <YourJourney
            profile={profile}
            levelProgress={levelProgress}
            onClaimMission={claimMission}
          />
        )}

        {activeSubTab === 'achievement-studio' && (
          <AchievementStudio
            profile={profile}
            levelProgress={levelProgress}
            onShowToast={onShowToast}
          />
        )}
      </div>
    </div>
  );
}
