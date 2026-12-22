import { useState, useEffect, useCallback, useRef } from 'react';
import { soundEffects } from './soundEffects';

const LOCAL_STORAGE_KEY = 'EduMind AI_gamification_state_v1';

const DEFAULT_PROFILE = {
  user_email: 'student@EduMind AI.app',
  display_name: 'Smita Pandey',
  total_xp: 140,
  level: 2,
  current_streak_days: 3,
  best_streak_days: 7,
  last_active_date: new Date().toISOString().split('T')[0],
  today_date: new Date().toISOString().split('T')[0],
  completed_focus_sessions_today: 1,
  focused_minutes_today: 25,
  game_time_used_today_seconds: 240,
  daily_goal_achieved_today: false,
  preferences: {
    focus_duration_minutes: 25,
    short_break_minutes: 5,
    long_break_minutes: 15,
    daily_goal_sessions: 4,
    long_break_interval: 4,
    daily_game_budget_minutes: 20,
    sound_enabled: true,
    notifications_enabled: true
  },
  personal_bests: {
    snake: 180,
    '2048': 1024,
    memory: 22,
    breakout: 420,
    maze: 18
  },
  earned_achievements: ['first_step', 'first_focus', 'first_game'],
  claimed_missions_today: []
};

// Level XP thresholds
// Lvl 1: 0, Lvl 2: 100, Lvl 3: 250, Lvl 4: 450, Lvl 5: 700, Lvl 6: 1000, Lvl 7: 1400, etc.
const XP_LEVEL_THRESHOLDS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000];

export function calculateLevelProgress(xp) {
  let level = 1;
  let currentBase = 0;
  let nextThreshold = XP_LEVEL_THRESHOLDS[1];

  for (let i = 0; i < XP_LEVEL_THRESHOLDS.length; i++) {
    if (xp >= XP_LEVEL_THRESHOLDS[i]) {
      level = i + 1;
      currentBase = XP_LEVEL_THRESHOLDS[i];
      nextThreshold = XP_LEVEL_THRESHOLDS[i + 1] || currentBase + 1000;
    } else {
      break;
    }
  }

  const xpInLevel = Math.max(0, xp - currentBase);
  const xpNeeded = Math.max(1, nextThreshold - currentBase);
  const progressPercent = Math.min(100, Math.round((xpInLevel / xpNeeded) * 100));

  return {
    level,
    currentBase,
    nextThreshold,
    xpInLevel,
    xpNeeded,
    progressPercent
  };
}

export function useGamification() {
  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const todayStr = new Date().toISOString().split('T')[0];
        if (parsed.today_date !== todayStr) {
          // New day rollover
          parsed.today_date = todayStr;
          parsed.completed_focus_sessions_today = 0;
          parsed.focused_minutes_today = 0;
          parsed.game_time_used_today_seconds = 0;
          parsed.daily_goal_achieved_today = false;
          parsed.claimed_missions_today = [];
        }
        return parsed;
      }
    } catch (e) {
      console.warn('Gamification state load warning:', e);
    }
    return DEFAULT_PROFILE;
  });

  const [loading, setLoading] = useState(false);
  const processedEventsRef = useRef(new Set());

  // Save state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(profile));
    } catch (e) {
      console.warn('Gamification state save warning:', e);
    }
    soundEffects.setEnabled(profile.preferences?.sound_enabled ?? true);
  }, [profile]);

  // Sync with backend on mount
  useEffect(() => {
    let isMounted = true;
    const fetchRemoteProfile = async () => {
      try {
        const res = await fetch('/api/gamification/profile');
        if (res.ok) {
          const remote = await res.json();
          if (isMounted && remote && remote.user_email) {
            setProfile((prev) => ({
              ...prev,
              ...remote,
              preferences: {
                ...prev.preferences,
                ...(remote.preferences || {})
              },
              personal_bests: {
                ...prev.personal_bests,
                ...(remote.personal_bests || {})
              }
            }));
          }
        }
      } catch (e) {
        // Fallback gracefully to offline localStorage
      }
    };
    fetchRemoteProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  // Update preferences
  const updatePreferences = useCallback(async (newPreferences) => {
    setProfile((prev) => {
      const updated = {
        ...prev,
        preferences: {
          ...prev.preferences,
          ...newPreferences
        }
      };
      return updated;
    });

    try {
      await fetch('/api/gamification/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPreferences)
      });
    } catch (e) {
      // Local copy saved
    }
  }, []);

  // Log completed focus session
  const recordFocusSession = useCallback(async ({ durationMinutes, taskName = 'Deep Work' }) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const sessionId = `fs_${Date.now()}`;
    const xpEarned = 10;

    let unlockedGoalNow = false;

    setProfile((prev) => {
      const newCompleted = (prev.completed_focus_sessions_today || 0) + 1;
      const targetGoal = prev.preferences?.daily_goal_sessions || 4;
      const willUnlockGoal = newCompleted >= targetGoal;
      unlockedGoalNow = willUnlockGoal && !prev.daily_goal_achieved_today;

      let additionalXP = xpEarned;
      const newAchievements = [...(prev.earned_achievements || [])];

      if (!newAchievements.includes('first_focus')) {
        newAchievements.push('first_focus');
        additionalXP += 25;
      }

      if (unlockedGoalNow) {
        additionalXP += 20; // Daily goal bonus
        if (!newAchievements.includes('goal_master')) {
          newAchievements.push('goal_master');
          additionalXP += 30;
        }
      }

      const newTotalXP = (prev.total_xp || 0) + additionalXP;
      const { level: newLevel } = calculateLevelProgress(newTotalXP);

      return {
        ...prev,
        total_xp: newTotalXP,
        level: newLevel,
        completed_focus_sessions_today: newCompleted,
        focused_minutes_today: (prev.focused_minutes_today || 0) + durationMinutes,
        daily_goal_achieved_today: prev.daily_goal_achieved_today || willUnlockGoal,
        earned_achievements: newAchievements
      };
    });

    if (unlockedGoalNow) {
      soundEffects.playCelebration();
    } else {
      soundEffects.playFocusComplete();
    }

    try {
      await fetch('/api/gamification/focus/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: sessionId,
          duration_minutes: durationMinutes,
          session_type: 'focus',
          task_name: taskName,
          started_at: new Date(Date.now() - durationMinutes * 60000).toISOString(),
          completed_at: new Date().toISOString(),
          status: 'completed',
          xp_earned: xpEarned,
          user_email: profile.user_email
        })
      });
    } catch (e) {
      // Local copy saved
    }

    return { sessionId, unlockedGoalNow };
  }, [profile.user_email]);

  // Log completed game session
  const recordGameSession = useCallback(async ({ gameId, score, durationSeconds }) => {
    const eventId = `game_${gameId}_${Date.now()}_${score}`;
    if (processedEventsRef.current.has(eventId)) return { isPersonalBest: false };
    processedEventsRef.current.add(eventId);

    const prevPB = profile.personal_bests?.[gameId] || 0;
    const isPB = score > prevPB;
    const baseXP = 20;
    const bonusXP = isPB ? 10 : 0;
    const earnedXP = baseXP + bonusXP;

    setProfile((prev) => {
      const pbs = { ...(prev.personal_bests || {}) };
      if (isPB) {
        pbs[gameId] = score;
      }
      const newAchievements = [...(prev.earned_achievements || [])];
      if (!newAchievements.includes('first_game')) {
        newAchievements.push('first_game');
      }
      if (isPB && !newAchievements.includes('personal_best')) {
        newAchievements.push('personal_best');
      }

      const newTotalXP = (prev.total_xp || 0) + earnedXP;
      const { level: newLevel } = calculateLevelProgress(newTotalXP);

      return {
        ...prev,
        total_xp: newTotalXP,
        level: newLevel,
        personal_bests: pbs,
        earned_achievements: newAchievements
      };
    });

    if (isPB) {
      soundEffects.playCelebration();
    } else {
      soundEffects.playScorePoint();
    }

    try {
      await fetch('/api/gamification/game/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game_id: gameId,
          score,
          duration_seconds: durationSeconds,
          is_personal_best: isPB,
          xp_earned: earnedXP,
          user_email: profile.user_email
        })
      });
    } catch (e) {
      // Local copy saved
    }

    return { isPersonalBest: isPB, earnedXP };
  }, [profile.personal_bests, profile.user_email]);

  // Tick active gameplay seconds against budget
  const tickGameBudget = useCallback(async (seconds = 1) => {
    let budgetSecs = (profile.preferences?.daily_game_budget_minutes ?? 20) * 60;
    let isExhausted = false;

    setProfile((prev) => {
      const totalSecs = (prev.preferences?.daily_game_budget_minutes ?? 20) * 60;
      const currentUsed = prev.game_time_used_today_seconds || 0;
      const nextUsed = Math.min(totalSecs, currentUsed + seconds);
      if (nextUsed >= totalSecs) {
        isExhausted = true;
      }
      return {
        ...prev,
        game_time_used_today_seconds: nextUsed
      };
    });

    try {
      fetch('/api/gamification/game/budget-tick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game_id: 'active_game',
          seconds_played: seconds,
          user_email: profile.user_email
        })
      }).catch(() => {});
    } catch (e) {
      // Local tick
    }

    return { isExhausted };
  }, [profile.preferences?.daily_game_budget_minutes, profile.user_email]);

  // Claim daily mission
  const claimMission = useCallback(async (missionId) => {
    if (profile.claimed_missions_today?.includes(missionId)) {
      return false;
    }

    const missionXP = 25;
    setProfile((prev) => {
      const newClaimed = [...(prev.claimed_missions_today || []), missionId];
      const newTotalXP = (prev.total_xp || 0) + missionXP;
      const { level: newLevel } = calculateLevelProgress(newTotalXP);
      return {
        ...prev,
        total_xp: newTotalXP,
        level: newLevel,
        claimed_missions_today: newClaimed
      };
    });

    soundEffects.playCelebration();

    try {
      await fetch('/api/gamification/missions/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mission_id: missionId,
          user_email: profile.user_email
        })
      });
    } catch (e) {
      // Local claim
    }

    return true;
  }, [profile.claimed_missions_today, profile.user_email]);

  // Shared budget computations
  const totalBudgetMinutes = profile.preferences?.daily_game_budget_minutes ?? 20;
  const totalBudgetSeconds = totalBudgetMinutes * 60;
  const usedSeconds = profile.game_time_used_today_seconds || 0;
  const remainingSeconds = Math.max(0, totalBudgetSeconds - usedSeconds);
  const remainingMinutes = Math.floor(remainingSeconds / 60);
  const isGameBudgetExhausted = remainingSeconds <= 0;
  const isGamesUnlocked = Boolean(profile.daily_goal_achieved_today);

  const levelProgress = calculateLevelProgress(profile.total_xp || 0);

  return {
    profile,
    levelProgress,
    totalBudgetMinutes,
    totalBudgetSeconds,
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
  };
}
