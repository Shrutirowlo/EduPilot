import React, { useState, useEffect, useRef } from 'react';
import {
  RotateCcw,
  Trophy,
  Sparkles,
  Info,
  X,
  Award,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';
import { soundEffects } from '../soundEffects';

// Procedural Recursive Backtracking Maze Generator
function generateMaze(size) {
  // size must be odd for proper walls/paths
  const grid = Array(size)
    .fill(null)
    .map(() => Array(size).fill(1)); // 1 = wall, 0 = path

  function carve(r, c) {
    grid[r][c] = 0;
    const dirs = [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2]
    ];
    // Shuffle directions
    for (let i = dirs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr > 0 && nr < size - 1 && nc > 0 && nc < size - 1 && grid[nr][nc] === 1) {
        grid[r + dr / 2][c + dc / 2] = 0; // Carve wall between
        carve(nr, nc);
      }
    }
  }

  carve(1, 1);
  grid[1][1] = 0; // Start
  grid[size - 2][size - 2] = 0; // Exit

  return grid;
}

export default function MazeGame({
  onGameOver,
  personalBest = 0,
  onTickBudget,
  isBudgetExhausted = false,
  onExit
}) {
  const [gridSize, setGridSize] = useState(13); // 9, 13, 17
  const [maze, setMaze] = useState(() => generateMaze(gridSize));
  const [player, setPlayer] = useState({ r: 1, c: 1 });
  const [moves, setMoves] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  const goal = { r: gridSize - 2, c: gridSize - 2 };
  const playerRef = useRef(player);
  playerRef.current = player;
  const mazeRef = useRef(maze);
  mazeRef.current = maze;
  const isWonRef = useRef(isWon);
  isWonRef.current = isWon;

  // Shared budget consumption tick
  useEffect(() => {
    if (isWon || isBudgetExhausted) return;

    const timer = setInterval(() => {
      if (document.hidden) return;
      onTickBudget?.(1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isWon, isBudgetExhausted, onTickBudget]);

  // Elapsed time stopwatch
  useEffect(() => {
    if (isWon) return;

    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isWon]);

  const restart = (newSize = gridSize) => {
    const freshMaze = generateMaze(newSize);
    setGridSize(newSize);
    setMaze(freshMaze);
    setPlayer({ r: 1, c: 1 });
    setMoves(0);
    setElapsedSeconds(0);
    setIsWon(false);
  };

  const movePlayer = (dr, dc) => {
    if (isWonRef.current || isBudgetExhausted) return;

    const cur = playerRef.current;
    const nr = cur.r + dr;
    const nc = cur.c + dc;

    // Check bounds and wall
    if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) return;
    if (mazeRef.current[nr][nc] === 1) return; // Wall

    soundEffects.playCardFlip();
    const newPos = { r: nr, c: nc };
    setPlayer(newPos);
    setMoves((m) => m + 1);

    // Reached Exit Portal
    if (nr === gridSize - 2 && nc === gridSize - 2) {
      setIsWon(true);
      soundEffects.playCelebration();
      const calculatedScore = Math.max(10, gridSize * 25 - (moves + 1) * 2 - elapsedSeconds);
      onGameOver?.({
        gameId: 'maze',
        score: calculatedScore,
        durationSeconds: elapsedSeconds
      });
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') movePlayer(-1, 0);
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') movePlayer(1, 0);
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') movePlayer(0, -1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') movePlayer(0, 1);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gridSize]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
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
              <span>Cyber Maze Quest</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
                Labyrinth
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">Moves: {moves} | Time: {formatTime(elapsedSeconds)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Difficulty / Size Selector */}
          <div className="flex bg-white/5 p-0.5 rounded-lg border border-white/10 text-[10px] font-mono">
            {[9, 13, 17].map((sz) => (
              <button
                key={sz}
                onClick={() => restart(sz)}
                className={`px-2 py-1 rounded transition-colors ${
                  gridSize === sz ? 'bg-rose-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sz}x{sz}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Maze Board */}
      <div className="relative rounded-2xl p-2 bg-[#070D1E] border border-rose-500/30 shadow-2xl shadow-rose-500/10 w-full max-w-[420px] aspect-square flex items-center justify-center">
        <div
          className="grid gap-[2px] w-full h-full p-1"
          style={{
            gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`
          }}
        >
          {maze.map((row, r) =>
            row.map((cell, c) => {
              const isPlayer = player.r === r && player.c === c;
              const isExit = goal.r === r && goal.c === c;

              let cellStyle = 'bg-[#0B1021]'; // Open path
              if (cell === 1) cellStyle = 'bg-slate-900/90 border border-white/5'; // Wall

              return (
                <div
                  key={`${r}-${c}`}
                  className={`rounded-sm flex items-center justify-center relative transition-all ${cellStyle}`}
                >
                  {isPlayer && (
                    <div className="w-3/4 h-3/4 rounded-full bg-rose-500 shadow-lg shadow-rose-500/60 ring-2 ring-rose-300 animate-pulse" />
                  )}
                  {isExit && !isPlayer && (
                    <div className="w-3/4 h-3/4 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/80 ring-2 ring-emerald-200 animate-ping" />
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Victory Overlay */}
        {isWon && (
          <div className="absolute inset-0 bg-[#070D1E]/94 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-6 text-center animate-in zoom-in-95 z-20">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center mb-3 text-rose-400 shadow-xl shadow-rose-500/20">
              <Award className="w-8 h-8" />
            </div>
            <h4 className="text-2xl font-black text-rose-300 mb-1">Extraction Complete!</h4>
            <p className="text-xs text-slate-300 max-w-xs mb-4">
              Labyrinth successfully traversed and neural portal reached!
            </p>

            <div className="bg-white/5 border border-white/10 rounded-xl p-3 w-full max-w-[240px] mb-6 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Total Steps:</span>
                <span className="font-bold text-white font-mono">{moves}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Escape Time:</span>
                <span className="font-bold text-white font-mono">{formatTime(elapsedSeconds)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Efficiency Score:</span>
                <span className="font-bold text-emerald-400 font-mono">
                  {Math.max(10, gridSize * 25 - moves * 2 - elapsedSeconds)} pts
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => restart(gridSize)}
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-rose-500/20 active:scale-95 transition-transform"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Next Maze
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

      {/* Control Actions & Virtual D-Pad */}
      <div className="w-full max-w-[420px] mt-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => restart(gridSize)}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-xs flex items-center gap-2 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Generate New</span>
          </button>
          <button
            onClick={() => setShowInstructions(!showInstructions)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-colors"
            title="Instructions"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        {/* Virtual D-Pad for Mobile/Touch */}
        <div className="grid grid-cols-3 gap-1 w-28">
          <div />
          <button
            onClick={() => movePlayer(-1, 0)}
            className="p-2 rounded-lg bg-[#0E1528] border border-white/15 text-slate-300 active:bg-rose-500 active:text-white flex items-center justify-center"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <div />
          <button
            onClick={() => movePlayer(0, -1)}
            className="p-2 rounded-lg bg-[#0E1528] border border-white/15 text-slate-300 active:bg-rose-500 active:text-white flex items-center justify-center"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => movePlayer(1, 0)}
            className="p-2 rounded-lg bg-[#0E1528] border border-white/15 text-slate-300 active:bg-rose-500 active:text-white flex items-center justify-center"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            onClick={() => movePlayer(0, 1)}
            className="p-2 rounded-lg bg-[#0E1528] border border-white/15 text-slate-300 active:bg-rose-500 active:text-white flex items-center justify-center"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0E1528] border border-white/15 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-slate-200">
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <Info className="w-4 h-4 text-rose-400" /> Cyber Maze Instructions
              </h4>
              <button
                onClick={() => setShowInstructions(false)}
                className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="text-xs space-y-2 text-slate-300 list-disc list-inside mb-4">
              <li>Use Arrow keys, WASD, or the on-screen D-pad to steer your node.</li>
              <li>Navigate through the procedural corridors to reach the glowing green portal.</li>
              <li>Every replay builds a completely unique procedural maze layout.</li>
              <li>Complete in fewer moves and seconds to maximize XP gains!</li>
            </ul>
            <button
              onClick={() => setShowInstructions(false)}
              className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors"
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
