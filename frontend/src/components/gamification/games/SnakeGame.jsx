import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Info,
  Clock,
  X
} from 'lucide-react';
import { soundEffects } from '../soundEffects';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 }
];
const INITIAL_DIRECTION = { x: 0, y: -1 };

export default function SnakeGame({
  onGameOver,
  personalBest = 0,
  onTickBudget,
  isBudgetExhausted = false,
  onExit
}) {
  const canvasRef = useRef(null);
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5, isSpecial: false });
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState('ready'); // 'ready' | 'playing' | 'paused' | 'over'
  const [speed, setSpeed] = useState(130);
  const [showInstructions, setShowInstructions] = useState(false);

  const directionRef = useRef(INITIAL_DIRECTION);
  const nextDirectionRef = useRef(INITIAL_DIRECTION);
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  // Generate random food position not on snake
  const spawnFood = useCallback((currentSnake) => {
    let newFood;
    let collision;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
        isSpecial: Math.random() < 0.25 // 25% chance of rare golden node
      };
      collision = currentSnake.some((seg) => seg.x === newFood.x && seg.y === newFood.y);
    } while (collision);
    return newFood;
  }, []);

  // Budget consumption tick interval (every 1s while actively playing and tab visible)
  useEffect(() => {
    if (gameState !== 'playing' || isBudgetExhausted) return;

    const budgetTimer = setInterval(() => {
      if (document.hidden) return; // Do not consume budget when tab is in background
      onTickBudget?.(1);
    }, 1000);

    return () => clearInterval(budgetTimer);
  }, [gameState, isBudgetExhausted, onTickBudget]);

  // Pause game automatically when user leaves tab
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && gameStateRef.current === 'playing') {
        setGameState('paused');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Keyboard navigation listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        if (gameStateRef.current === 'playing') setGameState('paused');
        else if (gameStateRef.current === 'paused') setGameState('playing');
        return;
      }

      const current = directionRef.current;
      if ((e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') && current.y === 0) {
        nextDirectionRef.current = { x: 0, y: -1 };
      } else if ((e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') && current.y === 0) {
        nextDirectionRef.current = { x: 0, y: 1 };
      } else if ((e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') && current.x === 0) {
        nextDirectionRef.current = { x: -1, y: 0 };
      } else if ((e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') && current.x === 0) {
        nextDirectionRef.current = { x: 1, y: 0 };
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const changeDirection = (newDir) => {
    const current = directionRef.current;
    if (newDir.x !== 0 && current.x === 0) {
      nextDirectionRef.current = newDir;
    } else if (newDir.y !== 0 && current.y === 0) {
      nextDirectionRef.current = newDir;
    }
  };

  // Main game loop timer
  useEffect(() => {
    if (gameState !== 'playing' || isBudgetExhausted) return;

    const gameLoop = setInterval(() => {
      setSnake((prevSnake) => {
        const curDir = nextDirectionRef.current;
        directionRef.current = curDir;
        setDirection(curDir);

        const head = prevSnake[0];
        const newHead = {
          x: head.x + curDir.x,
          y: head.y + curDir.y
        };

        // Wall collision check
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          endGame(score);
          return prevSnake;
        }

        // Self collision check
        if (prevSnake.some((seg) => seg.x === newHead.x && seg.y === newHead.y)) {
          endGame(score);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Food eaten check
        if (newHead.x === food.x && newHead.y === food.y) {
          soundEffects.playScorePoint();
          const points = food.isSpecial ? 30 : 10;
          const newScore = score + points;
          setScore(newScore);

          // Speed up slightly as snake grows
          setSpeed((prev) => Math.max(65, prev - 2));
          setFood(spawnFood(newSnake));
        } else {
          newSnake.pop(); // Remove tail segment
        }

        return newSnake;
      });
    }, speed);

    return () => clearInterval(gameLoop);
  }, [gameState, isBudgetExhausted, food, score, speed, spawnFood]);

  const endGame = (finalScore) => {
    setGameState('over');
    soundEffects.playGameOver();
    onGameOver?.({
      gameId: 'snake',
      score: finalScore,
      durationSeconds: Math.max(10, Math.floor(finalScore / 5))
    });
  };

  const restartGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    nextDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setSpeed(130);
    setFood(spawnFood(INITIAL_SNAKE));
    setGameState('playing');
  };

  // Canvas render pass
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const cellSize = width / GRID_SIZE;

    // Background matrix
    ctx.fillStyle = '#070D1E';
    ctx.fillRect(0, 0, width, height);

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(width, i * cellSize);
      ctx.stroke();
    }

    // Render Food
    const fx = food.x * cellSize + cellSize / 2;
    const fy = food.y * cellSize + cellSize / 2;
    const fRadius = (cellSize / 2) * 0.75;

    ctx.save();
    ctx.shadowBlur = food.isSpecial ? 15 : 8;
    ctx.shadowColor = food.isSpecial ? '#F59E0B' : '#10B981';
    ctx.fillStyle = food.isSpecial ? '#FBBF24' : '#34D399';
    ctx.beginPath();
    ctx.arc(fx, fy, fRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Render Snake
    snake.forEach((seg, idx) => {
      const isHead = idx === 0;
      const x = seg.x * cellSize + 1.5;
      const y = seg.y * cellSize + 1.5;
      const size = cellSize - 3;
      const radius = isHead ? 6 : 4;

      ctx.save();
      if (isHead) {
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#2DD4BF';
        ctx.fillStyle = '#2DD4BF';
      } else {
        // Gradient fade to tail
        const alpha = Math.max(0.4, 1 - (idx / snake.length) * 0.6);
        ctx.fillStyle = `rgba(16, 185, 129, ${alpha})`;
      }

      // Rounded rectangle for snake segments
      ctx.beginPath();
      ctx.roundRect(x, y, size, size, radius);
      ctx.fill();
      ctx.restore();
    });
  }, [snake, food]);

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
              <span>Neon Snake</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Speed: {Math.round(200 - speed)}
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">WASD or Arrow Keys to navigate</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[10px] uppercase font-mono text-slate-400 block">Score</span>
            <span className="text-base font-black text-emerald-400 font-mono">{score}</span>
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

      {/* Main Canvas Container */}
      <div className="relative rounded-2xl overflow-hidden border border-emerald-500/30 shadow-2xl shadow-emerald-500/10 bg-[#070D1E] w-full aspect-square max-w-[420px]">
        <canvas
          ref={canvasRef}
          width={400}
          height={400}
          className="w-full h-full block"
        />

        {/* Start / Ready Overlay */}
        {gameState === 'ready' && (
          <div className="absolute inset-0 bg-[#070D1E]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in fade-in">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mb-4 text-emerald-400 shadow-xl shadow-emerald-500/20">
              <Sparkles className="w-7 h-7" />
            </div>
            <h4 className="text-xl font-bold text-white mb-2">Neon Snake Protocol</h4>
            <p className="text-xs text-slate-300 max-w-xs mb-6 leading-relaxed">
              Steer the cybernetic serpent. Ingest quantum data nodes to expand and accelerate. Avoid boundaries and self-collision.
            </p>
            <button
              onClick={() => {
                restartGame();
              }}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-semibold text-sm shadow-lg shadow-emerald-500/25 flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Launch Matrix</span>
            </button>
          </div>
        )}

        {/* Paused Overlay */}
        {gameState === 'paused' && (
          <div className="absolute inset-0 bg-[#070D1E]/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in fade-in">
            <Pause className="w-12 h-12 text-indigo-400 mb-3" />
            <h4 className="text-lg font-bold text-white mb-4">Matrix Stream Paused</h4>
            <div className="flex gap-3">
              <button
                onClick={() => setGameState('playing')}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs flex items-center gap-2"
              >
                <Play className="w-3.5 h-3.5 fill-white" /> Resume
              </button>
              <button
                onClick={restartGame}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-medium text-xs flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restart
              </button>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameState === 'over' && (
          <div className="absolute inset-0 bg-[#070D1E]/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in zoom-in-95">
            <h4 className="text-2xl font-black text-rose-400 mb-1">Matrix Severed</h4>
            <p className="text-xs text-slate-400 mb-4">Neural link lost</p>

            <div className="bg-white/5 border border-white/10 rounded-xl p-4 w-full max-w-[240px] mb-6 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Final Score:</span>
                <span className="text-lg font-bold text-emerald-400 font-mono">{score}</span>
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
                onClick={restartGame}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-transform"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Re-engage Matrix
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

      {/* Control Buttons & Virtual D-Pad for Mobile / Touch */}
      <div className="w-full max-w-[420px] mt-4 flex items-center justify-between">
        {/* Play/Pause/Restart Action Controls */}
        <div className="flex items-center gap-2">
          {gameState === 'playing' ? (
            <button
              onClick={() => setGameState('paused')}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-colors"
              title="Pause (P or Space)"
            >
              <Pause className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                if (gameState === 'paused') setGameState('playing');
                else restartGame();
              }}
              className="p-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 transition-colors"
              title="Play / Resume"
            >
              <Play className="w-4 h-4 fill-emerald-400" />
            </button>
          )}
          <button
            onClick={restartGame}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-colors"
            title="Restart Game"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowInstructions(!showInstructions)}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition-colors"
            title="Instructions"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        {/* Touch Virtual D-Pad */}
        <div className="grid grid-cols-3 gap-1 w-28">
          <div />
          <button
            onClick={() => changeDirection({ x: 0, y: -1 })}
            className="p-2 rounded-lg bg-[#0E1528] border border-white/15 text-slate-300 active:bg-emerald-500 active:text-white flex items-center justify-center transition-colors"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <div />
          <button
            onClick={() => changeDirection({ x: -1, y: 0 })}
            className="p-2 rounded-lg bg-[#0E1528] border border-white/15 text-slate-300 active:bg-emerald-500 active:text-white flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => changeDirection({ x: 0, y: 1 })}
            className="p-2 rounded-lg bg-[#0E1528] border border-white/15 text-slate-300 active:bg-emerald-500 active:text-white flex items-center justify-center transition-colors"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            onClick={() => changeDirection({ x: 1, y: 0 })}
            className="p-2 rounded-lg bg-[#0E1528] border border-white/15 text-slate-300 active:bg-emerald-500 active:text-white flex items-center justify-center transition-colors"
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
                <Info className="w-4 h-4 text-emerald-400" /> Neon Snake Instructions
              </h4>
              <button
                onClick={() => setShowInstructions(false)}
                className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="text-xs space-y-2 text-slate-300 list-disc list-inside mb-4">
              <li>Use Arrow keys or WASD to navigate.</li>
              <li>Ingest green quantum orbs (+10 pts) and rare gold cores (+30 pts).</li>
              <li>Speed accelerates as your neural tail lengthens.</li>
              <li>Avoid colliding with edges or your own body.</li>
              <li>Earn 20 XP upon game completion + 10 XP bonus for personal records!</li>
            </ul>
            <button
              onClick={() => setShowInstructions(false)}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
