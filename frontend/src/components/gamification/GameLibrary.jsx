import React, { useEffect, useState } from 'react';
import {
  Gamepad2,
  Lock,
  Play,
  Trophy,
  Clock,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  X,
  Timer
} from 'lucide-react';
import { GAME_REGISTRY } from './GameRegistry';
import SnakeGame from './games/SnakeGame';
import Game2048 from './games/Game2048';
import MemoryGame from './games/MemoryGame';
import BreakoutGame from './games/BreakoutGame';
import MazeGame from './games/MazeGame';

export default function GameLibrary({
  profile,
  isGamesUnlocked,
  totalBudgetMinutes,
  usedSeconds,
  remainingSeconds,
  remainingMinutes,
  isGameBudgetExhausted,
  onRecordGameSession,
  onTickGameBudget,
  onNavigateToFocus
}) {
  const [activeGameId, setActiveGameId] = useState(null);
  const [timerMinutes, setTimerMinutes] = useState(5);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [gameSecondsLeft, setGameSecondsLeft] = useState(null);
  const [isSessionTimerRunning, setIsSessionTimerRunning] = useState(false);
  const [timerExpired, setTimerExpired] = useState(false);
  const [launchError, setLaunchError] = useState('');

  const completedToday = profile.completed_focus_sessions_today || 0;
  const targetSessions = profile.preferences?.daily_goal_sessions || 4;
  const personalBests = profile.personal_bests || {};

  const handleLaunchGame = (gameId) => {
    setLaunchError('');
    if (!isGamesUnlocked || isGameBudgetExhausted) return;
    const requestedSeconds = timerMinutes * 60 + timerSeconds;
    const availableSeconds = Math.floor(Number(remainingSeconds) || 0);
    if (requestedSeconds < 1) {
      setLaunchError('Set a timer of at least 1 second to launch a game.');
      return;
    }
    if (availableSeconds < 1) {
      setLaunchError('Your daily game-time budget is used up. Adjust it in Focus Quest settings or try again tomorrow.');
      return;
    }
    setTimerExpired(false);
    setGameSecondsLeft(Math.min(requestedSeconds, availableSeconds));
    setIsSessionTimerRunning(true);
    setActiveGameId(gameId);
  };

  const handleGameOver = async (gameData) => {
    setIsSessionTimerRunning(false);
    setGameSecondsLeft(null);
    await onRecordGameSession?.(gameData);
  };

  useEffect(() => {
    if (!activeGameId || !isSessionTimerRunning) return undefined;

    const intervalId = setInterval(() => {
      if (document.hidden) return;
      setGameSecondsLeft((secondsLeft) => {
        if (secondsLeft === null) return null;
        return Math.max(0, secondsLeft - 1);
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [activeGameId, isSessionTimerRunning]);

  useEffect(() => {
    if (!activeGameId || !isSessionTimerRunning || gameSecondsLeft !== 0) return;
    setActiveGameId(null);
    setIsSessionTimerRunning(false);
    setGameSecondsLeft(null);
    setTimerExpired(true);
  }, [activeGameId, isSessionTimerRunning, gameSecondsLeft]);

  const formatTimer = (totalSeconds) => {
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  };

  const closeGame = () => {
    setActiveGameId(null);
    setIsSessionTimerRunning(false);
    setGameSecondsLeft(null);
  };

  return (
    <div className="space-y-6">
      {/* Shared Daily Game Budget Status Bar */}
      <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Gamepad2 className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Arcade Game Library</h2>
            {isGamesUnlocked ? (
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Unlocked for Today
              </span>
            ) : (
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                Locked: Study Goal Pending
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">
            {isGamesUnlocked
              ? `Daily reward active: ${remainingMinutes}m game time remaining from your ${totalBudgetMinutes}m budget.`
              : `Complete ${targetSessions - completedToday} more focus session${
                  targetSessions - completedToday === 1 ? '' : 's'
                } today to unlock the game library.`}
          </p>
        </div>

        {/* Budget Meter */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-[10px] uppercase font-mono text-slate-400 block">Game Time Remaining</span>
            <span
              className={`text-lg font-black font-mono ${
                isGameBudgetExhausted ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {remainingMinutes}m / {totalBudgetMinutes}m
            </span>
          </div>

          {!isGamesUnlocked && (
            <button
              onClick={onNavigateToFocus}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-500/20 flex items-center gap-2 transition-all hover:scale-105"
            >
              <Clock className="w-3.5 h-3.5" /> Start Focus Quest
            </button>
          )}
        </div>
      </div>

      {timerExpired && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          <Timer className="h-4 w-4 shrink-0 text-amber-300" />
          Your game timer finished. Choose a timer and launch another game when you’re ready.
        </div>
      )}
      {launchError && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
          {launchError}
        </div>
      )}

      {/* Lock Notice Banner if Daily Goal Not Reached */}
      {!isGamesUnlocked && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-start gap-3 text-amber-200 text-xs">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold text-white block">Focus-First Productivity Rule:</span>
            Games are strictly locked until you complete your daily target of {targetSessions} study focus sessions.
            Currently completed: <strong className="text-amber-300">{completedToday} / {targetSessions}</strong>.
            You can preview game instructions below or start a session in the Focus Quest tab.
          </div>
        </div>
      )}

      {/* Budget Exhausted Banner */}
      {isGamesUnlocked && isGameBudgetExhausted && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-start gap-3 text-rose-200 text-xs">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-white block">Daily Game Budget Exhausted:</span>
            You have used all {totalBudgetMinutes} minutes of your allotted game budget for today. Great work!
            Your budget will reset at midnight.
          </div>
        </div>
      )}

      {/* Custom game-session timer */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0E1424] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
            <Timer className="h-4 w-4" />
          </div>
          <div>
            <label htmlFor="game-timer-minutes" className="block text-sm font-semibold text-white">
              Set your game timer
            </label>
            <p className="text-xs text-slate-400">The game will stop when the countdown ends.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            id="game-timer-minutes"
            aria-label="Game timer minutes"
            type="number"
            min="0"
            max="60"
            value={timerMinutes}
            onChange={(event) => setTimerMinutes(Math.min(60, Math.max(0, Number(event.target.value) || 0)))}
            className="w-20 rounded-lg border border-white/10 bg-[#080C16] px-3 py-2 text-center font-mono text-sm text-white outline-none focus:border-indigo-400"
          />
          <span className="text-xs text-slate-400">min</span>
          <input
            aria-label="Game timer seconds"
            type="number"
            min="0"
            max="59"
            value={timerSeconds}
            onChange={(event) => setTimerSeconds(Math.min(59, Math.max(0, Number(event.target.value) || 0)))}
            className="w-20 rounded-lg border border-white/10 bg-[#080C16] px-3 py-2 text-center font-mono text-sm text-white outline-none focus:border-indigo-400"
          />
          <span className="text-xs text-slate-400">sec</span>
          <span className="hidden text-xs text-slate-500 sm:inline">Max available: {formatTimer(Math.floor(remainingSeconds || 0))}</span>
        </div>
      </div>

      {/* Games Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {GAME_REGISTRY.map((game) => {
          const pb = personalBests[game.id] || 0;

          return (
            <div
              key={game.id}
              className="bg-[#0E1424] border border-white/10 hover:border-indigo-500/30 rounded-2xl p-5 shadow-xl transition-all duration-300 flex flex-col justify-between group relative overflow-hidden"
            >
              {/* Background Ambient Gradient */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${game.thumbnailGradient} opacity-30 group-hover:opacity-50 transition-opacity pointer-events-none`}
              />

              <div className="relative z-10">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] uppercase font-mono font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-slate-300">
                    {game.category}
                  </span>
                  <div className="flex items-center gap-1 text-xs font-mono font-semibold text-amber-400">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>PB: {pb}</span>
                  </div>
                </div>

                <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors">
                  {game.title}
                </h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5 mb-2">{game.tagline}</p>
                <p className="text-xs text-slate-300/80 leading-relaxed line-clamp-3 mb-4">
                  {game.description}
                </p>

                <div className="text-[11px] text-slate-400 font-mono space-y-1 bg-white/3 p-2.5 rounded-xl border border-white/5">
                  <div>🎮 Controls: {game.controls}</div>
                  <div>⚡ Reward: +{game.baseRewardXP} XP (+{game.pbBonusXP} XP on PB)</div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-white/5 relative z-10 flex items-center justify-between">
                {isGamesUnlocked && !isGameBudgetExhausted ? (
                  <button
                    onClick={() => handleLaunchGame(game.id)}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold text-xs shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 transition-transform hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Launch Game</span>
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full py-2.5 rounded-xl bg-white/5 text-slate-500 font-medium text-xs flex items-center justify-center gap-2 cursor-not-allowed border border-white/5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{!isGamesUnlocked ? 'Locked (Complete Goal)' : 'Budget Exhausted'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Game Modal Viewer */}
      {activeGameId && (
        <div className="fixed inset-0 z-50 bg-[#070A12]/95 backdrop-blur-xl flex items-center justify-center p-2 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-2xl bg-[#0E1424] border border-indigo-500/30 rounded-3xl p-4 shadow-2xl relative max-h-[95vh] overflow-y-auto">
            {gameSecondsLeft !== null && (
              <div className="mb-3 flex items-center justify-between rounded-xl border border-indigo-400/20 bg-indigo-500/10 px-3 py-2">
                <span className="flex items-center gap-2 text-xs font-semibold text-indigo-200">
                  <Timer className="h-4 w-4" /> Game timer
                </span>
                <span
                  role="timer"
                  aria-live="off"
                  className={`font-mono text-lg font-bold ${
                    gameSecondsLeft <= 10 ? 'text-rose-300' : 'text-white'
                  }`}
                >
                  {formatTimer(gameSecondsLeft)}
                </span>
              </div>
            )}
            {activeGameId === 'snake' && (
              <SnakeGame
                personalBest={personalBests['snake'] || 0}
                onGameOver={handleGameOver}
                onTickBudget={onTickGameBudget}
                isBudgetExhausted={isGameBudgetExhausted}
                onExit={closeGame}
              />
            )}
            {activeGameId === '2048' && (
              <Game2048
                personalBest={personalBests['2048'] || 0}
                onGameOver={handleGameOver}
                onTickBudget={onTickGameBudget}
                isBudgetExhausted={isGameBudgetExhausted}
                onExit={closeGame}
              />
            )}
            {activeGameId === 'memory' && (
              <MemoryGame
                personalBest={personalBests['memory'] || 0}
                onGameOver={handleGameOver}
                onTickBudget={onTickGameBudget}
                isBudgetExhausted={isGameBudgetExhausted}
                onExit={closeGame}
              />
            )}
            {activeGameId === 'breakout' && (
              <BreakoutGame
                personalBest={personalBests['breakout'] || 0}
                onGameOver={handleGameOver}
                onTickBudget={onTickGameBudget}
                isBudgetExhausted={isGameBudgetExhausted}
                onExit={closeGame}
              />
            )}
            {activeGameId === 'maze' && (
              <MazeGame
                personalBest={personalBests['maze'] || 0}
                onGameOver={handleGameOver}
                onTickBudget={onTickGameBudget}
                isBudgetExhausted={isGameBudgetExhausted}
                onExit={closeGame}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
