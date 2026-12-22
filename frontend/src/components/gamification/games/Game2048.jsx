import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  RotateCcw,
  Trophy,
  Sparkles,
  Info,
  X,
  Play,
  Pause,
  Award
} from 'lucide-react';
import { soundEffects } from '../soundEffects';

const SIZE = 4;

function getEmptyBoard() {
  return Array(SIZE)
    .fill(null)
    .map(() => Array(SIZE).fill(0));
}

function spawnRandomTile(board) {
  const emptyCells = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 0) {
        emptyCells.push({ r, c });
      }
    }
  }
  if (emptyCells.length === 0) return board;

  const chosen = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  const newBoard = board.map((row) => [...row]);
  newBoard[chosen.r][chosen.c] = Math.random() < 0.85 ? 2 : 4;
  return newBoard;
}

function hasMovesLeft(board) {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 0) return true;
      if (c < SIZE - 1 && board[r][c] === board[r][c + 1]) return true;
      if (r < SIZE - 1 && board[r][c] === board[r + 1][c]) return true;
    }
  }
  return false;
}

export default function Game2048({
  onGameOver,
  personalBest = 0,
  onTickBudget,
  isBudgetExhausted = false,
  onExit
}) {
  const [board, setBoard] = useState(() => {
    let b = getEmptyBoard();
    b = spawnRandomTile(b);
    return spawnRandomTile(b);
  });
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState('playing'); // 'playing' | 'won' | 'over' | 'paused'
  const [hasWonBefore, setHasWonBefore] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  const touchStartRef = useRef(null);
  const boardRef = useRef(board);
  boardRef.current = board;
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  // Shared budget consumption tick
  useEffect(() => {
    if (gameState !== 'playing' || isBudgetExhausted) return;

    const timer = setInterval(() => {
      if (document.hidden) return;
      onTickBudget?.(1);
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, isBudgetExhausted, onTickBudget]);

  // Pause when tab hidden
  useEffect(() => {
    const handleVis = () => {
      if (document.hidden && gameStateRef.current === 'playing') {
        setGameState('paused');
      }
    };
    document.addEventListener('visibilitychange', handleVis);
    return () => document.removeEventListener('visibilitychange', handleVis);
  }, []);

  const slideRow = (row) => {
    const nonZero = row.filter((val) => val !== 0);
    const result = [];
    let gainedScore = 0;
    let merged = false;

    for (let i = 0; i < nonZero.length; i++) {
      if (i < nonZero.length - 1 && nonZero[i] === nonZero[i + 1]) {
        const mergedVal = nonZero[i] * 2;
        result.push(mergedVal);
        gainedScore += mergedVal;
        merged = true;
        i++; // skip next since merged
      } else {
        result.push(nonZero[i]);
      }
    }

    while (result.length < SIZE) {
      result.push(0);
    }

    return { row: result, gainedScore, merged };
  };

  const move = useCallback((direction) => {
    if (gameStateRef.current !== 'playing') return;

    const currentBoard = boardRef.current;
    let newBoard = getEmptyBoard();
    let totalScoreGain = 0;
    let changed = false;
    let hasMerged = false;

    if (direction === 'left') {
      for (let r = 0; r < SIZE; r++) {
        const { row, gainedScore, merged } = slideRow(currentBoard[r]);
        newBoard[r] = row;
        totalScoreGain += gainedScore;
        if (merged) hasMerged = true;
        if (row.some((val, idx) => val !== currentBoard[r][idx])) changed = true;
      }
    } else if (direction === 'right') {
      for (let r = 0; r < SIZE; r++) {
        const reversed = [...currentBoard[r]].reverse();
        const { row, gainedScore, merged } = slideRow(reversed);
        newBoard[r] = row.reverse();
        totalScoreGain += gainedScore;
        if (merged) hasMerged = true;
        if (newBoard[r].some((val, idx) => val !== currentBoard[r][idx])) changed = true;
      }
    } else if (direction === 'up') {
      for (let c = 0; c < SIZE; c++) {
        const col = [currentBoard[0][c], currentBoard[1][c], currentBoard[2][c], currentBoard[3][c]];
        const { row, gainedScore, merged } = slideRow(col);
        for (let r = 0; r < SIZE; r++) {
          newBoard[r][c] = row[r];
        }
        totalScoreGain += gainedScore;
        if (merged) hasMerged = true;
        if (row.some((val, idx) => val !== col[idx])) changed = true;
      }
    } else if (direction === 'down') {
      for (let c = 0; c < SIZE; c++) {
        const col = [currentBoard[3][c], currentBoard[2][c], currentBoard[1][c], currentBoard[0][c]];
        const { row, gainedScore, merged } = slideRow(col);
        const normalCol = row.reverse();
        for (let r = 0; r < SIZE; r++) {
          newBoard[r][c] = normalCol[r];
        }
        totalScoreGain += gainedScore;
        if (merged) hasMerged = true;
        if (normalCol.some((val, idx) => val !== currentBoard[idx][c])) changed = true;
      }
    }

    if (changed) {
      if (hasMerged) soundEffects.playScorePoint();
      const spawned = spawnRandomTile(newBoard);
      setBoard(spawned);
      const nextScore = score + totalScoreGain;
      setScore(nextScore);

      // Check win 2048
      const has2048 = spawned.some((row) => row.some((val) => val === 2048));
      if (has2048 && !hasWonBefore) {
        setHasWonBefore(true);
        setGameState('won');
        soundEffects.playCelebration();
        return;
      }

      // Check game over
      if (!hasMovesLeft(spawned)) {
        setGameState('over');
        soundEffects.playGameOver();
        onGameOver?.({
          gameId: '2048',
          score: nextScore,
          durationSeconds: 120
        });
      }
    }
  }, [hasWonBefore, onGameOver, score]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') move('up');
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') move('down');
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') move('left');
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') move('right');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [move]);

  // Touch Swipe Handlers for mobile & tablet
  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) < 30 && Math.abs(dy) < 30) return; // Too small

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) move('right');
      else move('left');
    } else {
      if (dy > 0) move('down');
      else move('up');
    }
  };

  const restart = () => {
    let b = getEmptyBoard();
    b = spawnRandomTile(b);
    b = spawnRandomTile(b);
    setBoard(b);
    setScore(0);
    setGameState('playing');
    setHasWonBefore(false);
  };

  // Color styles mapped to numerical values
  const getTileStyle = (val) => {
    switch (val) {
      case 2:
        return 'bg-slate-800 text-slate-200 border-white/10';
      case 4:
        return 'bg-indigo-950/70 text-indigo-200 border-indigo-500/20';
      case 8:
        return 'bg-indigo-900 text-white border-indigo-500/30 shadow-indigo-500/20';
      case 16:
        return 'bg-blue-600 text-white border-blue-400/40 shadow-blue-500/20';
      case 32:
        return 'bg-teal-600 text-white border-teal-400/40 shadow-teal-500/20';
      case 64:
        return 'bg-emerald-600 text-white border-emerald-400/40 shadow-emerald-500/20';
      case 128:
        return 'bg-amber-600 text-white font-bold border-amber-400/40 shadow-amber-500/30';
      case 256:
        return 'bg-orange-600 text-white font-black border-orange-400/50 shadow-orange-500/30';
      case 512:
        return 'bg-rose-600 text-white font-black border-rose-400/50 shadow-rose-500/30';
      case 1024:
        return 'bg-purple-600 text-white font-black border-purple-400/60 shadow-purple-500/40';
      case 2048:
        return 'bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950 font-black border-yellow-200 shadow-amber-400/50 animate-pulse';
      default:
        return val > 2048
          ? 'bg-gradient-to-tr from-fuchsia-600 to-pink-500 text-white font-black'
          : 'bg-white/3 border-white/5 text-transparent';
    }
  };

  return (
    <div className="flex flex-col items-center justify-center max-w-xl mx-auto w-full p-4 select-none">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between w-full mb-3 bg-[#0E1528] border border-white/10 rounded-2xl p-3 shadow-lg">
        <div className="flex items-center gap-3">
          <button
            onClick={onExit}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            title="Back to Game Library"
          >
            <X className="w-4 h-4" />
          </button>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Nexus 2048</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                Synthesis
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">Arrow keys or Swipe to slide</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[10px] uppercase font-mono text-slate-400 block">Score</span>
            <span className="text-base font-black text-amber-400 font-mono">{score}</span>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div className="text-right">
            <span className="text-[10px] uppercase font-mono text-slate-400 block flex items-center gap-1 justify-end">
              <Trophy className="w-3 h-3 text-amber-400" /> PB
            </span>
            <span className="text-base font-bold text-white font-mono">
              {Math.max(score, personalBest)}
            </span>
          </div>
        </div>
      </div>

      {/* Main 4x4 Grid Container */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative rounded-2xl p-3 bg-[#0B1021] border border-amber-500/30 shadow-2xl shadow-amber-500/10 w-full aspect-square max-w-[420px] grid grid-cols-4 grid-rows-4 gap-2.5"
      >
        {board.map((row, rIdx) =>
          row.map((val, cIdx) => (
            <div
              key={`${rIdx}-${cIdx}`}
              className={`rounded-xl border flex items-center justify-center transition-all duration-150 shadow-md ${getTileStyle(
                val
              )}`}
            >
              {val > 0 && (
                <span
                  className={`font-mono transition-transform ${
                    val >= 1024
                      ? 'text-lg font-black'
                      : val >= 128
                      ? 'text-xl font-bold'
                      : 'text-2xl font-bold'
                  }`}
                >
                  {val}
                </span>
              )}
            </div>
          ))
        )}

        {/* 2048 Win Modal Overlay */}
        {gameState === 'won' && (
          <div className="absolute inset-0 bg-[#070D1E]/92 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-6 text-center animate-in zoom-in-95 z-20">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center mb-3 text-amber-400 shadow-xl shadow-amber-500/20">
              <Award className="w-8 h-8" />
            </div>
            <h4 className="text-2xl font-black text-amber-300 mb-1">Nexus 2048 Synthesized!</h4>
            <p className="text-xs text-slate-300 max-w-xs mb-4">
              Master of numerical algorithms. You achieved the apex 2048 tile!
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setGameState('playing')}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
              >
                Keep Playing
              </button>
              <button
                onClick={restart}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-xs"
              >
                New Game
              </button>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameState === 'over' && (
          <div className="absolute inset-0 bg-[#070D1E]/92 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-6 text-center animate-in zoom-in-95 z-20">
            <h4 className="text-2xl font-black text-rose-400 mb-1">No Moves Remaining</h4>
            <p className="text-xs text-slate-400 mb-4">Grid capacity saturated</p>

            <div className="bg-white/5 border border-white/10 rounded-xl p-4 w-full max-w-[240px] mb-6 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Final Score:</span>
                <span className="text-lg font-bold text-amber-400 font-mono">{score}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Personal Best:</span>
                <span className="text-sm font-semibold text-white font-mono">
                  {Math.max(score, personalBest)}
                </span>
              </div>
              {score > personalBest && (
                <div className="text-[11px] font-semibold text-amber-400 flex items-center justify-center gap-1 mt-1 bg-amber-500/10 py-1 rounded">
                  <Trophy className="w-3.5 h-3.5" /> New Personal Record! (+10 XP)
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={restart}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 active:scale-95 transition-transform"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Re-synthesize
              </button>
              <button
                onClick={onExit}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 font-medium text-xs"
              >
                Exit Game
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Control Actions Bar */}
      <div className="w-full max-w-[420px] mt-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={restart}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-xs flex items-center gap-2 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
          <button
            onClick={() => setShowInstructions(!showInstructions)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-colors"
            title="Instructions"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        <div className="text-[11px] text-slate-400 font-mono">
          Slide Arrow Keys or Swipe
        </div>
      </div>

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0E1528] border border-white/15 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-slate-200">
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-400" /> Nexus 2048 Instructions
              </h4>
              <button
                onClick={() => setShowInstructions(false)}
                className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="text-xs space-y-2 text-slate-300 list-disc list-inside mb-4">
              <li>Use Arrow keys, WASD, or Touch swipe to glide all tiles.</li>
              <li>When two tiles with identical numbers collide, they fuse into their sum.</li>
              <li>A new tile (2 or 4) spawns after every valid slide.</li>
              <li>Merge tiles until you achieve the coveted 2048 block!</li>
              <li>Game ends when no empty slots or adjacent merges remain.</li>
            </ul>
            <button
              onClick={() => setShowInstructions(false)}
              className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
