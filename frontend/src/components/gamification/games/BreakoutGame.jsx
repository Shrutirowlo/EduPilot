import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Sparkles,
  Info,
  X,
  Heart
} from 'lucide-react';
import { soundEffects } from '../soundEffects';

const CANVAS_WIDTH = 420;
const CANVAS_HEIGHT = 440;
const PADDLE_WIDTH = 75;
const PADDLE_HEIGHT = 10;
const BALL_RADIUS = 5;

const BRICK_ROWS = 4;
const BRICK_COLS = 7;
const BRICK_HEIGHT = 16;
const BRICK_PADDING = 6;
const BRICK_OFFSET_TOP = 40;
const BRICK_OFFSET_LEFT = 15;

const ROW_COLORS = [
  { fill: '#06B6D4', stroke: '#22D3EE', points: 30 }, // Cyan
  { fill: '#6366F1', stroke: '#818CF8', points: 20 }, // Indigo
  { fill: '#8B5CF6', stroke: '#A78BFA', points: 15 }, // Purple
  { fill: '#EC4899', stroke: '#F472B6', points: 10 }  // Pink
];

function initBricks() {
  const bricks = [];
  const brickWidth = (CANVAS_WIDTH - BRICK_OFFSET_LEFT * 2 - (BRICK_COLS - 1) * BRICK_PADDING) / BRICK_COLS;

  for (let r = 0; r < BRICK_ROWS; r++) {
    bricks[r] = [];
    for (let c = 0; c < BRICK_COLS; c++) {
      const x = c * (brickWidth + BRICK_PADDING) + BRICK_OFFSET_LEFT;
      const y = r * (BRICK_HEIGHT + BRICK_PADDING) + BRICK_OFFSET_TOP;
      bricks[r][c] = {
        x,
        y,
        width: brickWidth,
        height: BRICK_HEIGHT,
        status: 1, // 1 = intact, 0 = shattered
        points: ROW_COLORS[r].points,
        fill: ROW_COLORS[r].fill,
        stroke: ROW_COLORS[r].stroke
      };
    }
  }
  return bricks;
}

export default function BreakoutGame({
  onGameOver,
  personalBest = 0,
  onTickBudget,
  isBudgetExhausted = false,
  onExit
}) {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameState, setGameState] = useState('ready'); // 'ready' | 'playing' | 'paused' | 'won' | 'over'
  const [showInstructions, setShowInstructions] = useState(false);

  // Ball & Paddle Mutable Refs for 60fps canvas loop
  const paddleXRef = useRef((CANVAS_WIDTH - PADDLE_WIDTH) / 2);
  const ballRef = useRef({
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT - 35,
    dx: 3,
    dy: -3.5
  });
  const bricksRef = useRef(initBricks());
  const keysRef = useRef({ left: false, right: false });
  const animFrameRef = useRef(null);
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

  // Pause on hidden tab
  useEffect(() => {
    const handleVis = () => {
      if (document.hidden && gameStateRef.current === 'playing') {
        setGameState('paused');
      }
    };
    document.addEventListener('visibilitychange', handleVis);
    return () => document.removeEventListener('visibilitychange', handleVis);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'a', 'A', 'd', 'D', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        if (gameStateRef.current === 'playing') setGameState('paused');
        else if (gameStateRef.current === 'paused') setGameState('playing');
      }
    };

    const handleKeyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const resetBallAndPaddle = () => {
    paddleXRef.current = (CANVAS_WIDTH - PADDLE_WIDTH) / 2;
    ballRef.current = {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 35,
      dx: (Math.random() < 0.5 ? 1 : -1) * 3,
      dy: -3.5
    };
  };

  const restartGame = () => {
    bricksRef.current = initBricks();
    setScore(0);
    setLives(3);
    resetBallAndPaddle();
    setGameState('playing');
  };

  // Canvas Mouse and Touch Drag Handler
  const handlePointerMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const relativeX = clientX - rect.left;
    const scaleX = CANVAS_WIDTH / rect.width;
    const targetPaddleX = relativeX * scaleX - PADDLE_WIDTH / 2;
    paddleXRef.current = Math.max(0, Math.min(CANVAS_WIDTH - PADDLE_WIDTH, targetPaddleX));
  };

  // Main 60fps Game Animation Loop
  useEffect(() => {
    if (gameState !== 'playing' || isBudgetExhausted) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const updatePhysicsAndRender = () => {
      // 1. Move Paddle with keyboard
      if (keysRef.current.left) {
        paddleXRef.current = Math.max(0, paddleXRef.current - 6);
      }
      if (keysRef.current.right) {
        paddleXRef.current = Math.min(CANVAS_WIDTH - PADDLE_WIDTH, paddleXRef.current + 6);
      }

      const ball = ballRef.current;
      const paddleX = paddleXRef.current;
      const bricks = bricksRef.current;

      // 2. Move Ball
      ball.x += ball.dx;
      ball.y += ball.dy;

      // Wall reflections
      if (ball.x + BALL_RADIUS > CANVAS_WIDTH) {
        ball.x = CANVAS_WIDTH - BALL_RADIUS;
        ball.dx = -Math.abs(ball.dx);
        soundEffects.playCardFlip();
      } else if (ball.x - BALL_RADIUS < 0) {
        ball.x = BALL_RADIUS;
        ball.dx = Math.abs(ball.dx);
        soundEffects.playCardFlip();
      }

      if (ball.y - BALL_RADIUS < 0) {
        ball.y = BALL_RADIUS;
        ball.dy = Math.abs(ball.dy);
        soundEffects.playCardFlip();
      }

      // Paddle deflection with kinetic reflection angle
      const paddleY = CANVAS_HEIGHT - 22;
      if (
        ball.y + BALL_RADIUS >= paddleY &&
        ball.y - BALL_RADIUS <= paddleY + PADDLE_HEIGHT &&
        ball.x >= paddleX &&
        ball.x <= paddleX + PADDLE_WIDTH &&
        ball.dy > 0
      ) {
        // Calculate hit point from -1 (left edge) to 1 (right edge)
        const hitOffset = (ball.x - (paddleX + PADDLE_WIDTH / 2)) / (PADDLE_WIDTH / 2);
        ball.dx = hitOffset * 4.5;
        ball.dy = -Math.max(3, Math.sqrt(25 - ball.dx * ball.dx));
        soundEffects.playScorePoint();
      }

      // Brick collision detection
      let remainingBricks = 0;
      for (let r = 0; r < BRICK_ROWS; r++) {
        for (let c = 0; c < BRICK_COLS; c++) {
          const b = bricks[r][c];
          if (b.status === 1) {
            remainingBricks++;
            if (
              ball.x + BALL_RADIUS > b.x &&
              ball.x - BALL_RADIUS < b.x + b.width &&
              ball.y + BALL_RADIUS > b.y &&
              ball.y - BALL_RADIUS < b.y + b.height
            ) {
              b.status = 0;
              ball.dy = -ball.dy;
              soundEffects.playScorePoint();
              setScore((s) => s + b.points);
            }
          }
        }
      }

      // Victory Condition: all bricks destroyed
      if (remainingBricks === 0) {
        setGameState('won');
        soundEffects.playCelebration();
        onGameOver?.({
          gameId: 'breakout',
          score: score + 200,
          durationSeconds: 90
        });
        return;
      }

      // Ball missed bottom edge
      if (ball.y + BALL_RADIUS > CANVAS_HEIGHT) {
        soundEffects.playGameOver();
        setLives((currentLives) => {
          const nextLives = currentLives - 1;
          if (nextLives <= 0) {
            setGameState('over');
            onGameOver?.({
              gameId: 'breakout',
              score: score,
              durationSeconds: 60
            });
          } else {
            resetBallAndPaddle();
          }
          return nextLives;
        });
      }

      // 3. Render Pass
      ctx.fillStyle = '#070D1E';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Subtle grid backdrop
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.lineWidth = 1;
      for (let x = 0; x < CANVAS_WIDTH; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
      }

      // Draw Bricks
      for (let r = 0; r < BRICK_ROWS; r++) {
        for (let c = 0; c < BRICK_COLS; c++) {
          const b = bricks[r][c];
          if (b.status === 1) {
            ctx.fillStyle = b.fill;
            ctx.shadowBlur = 6;
            ctx.shadowColor = b.stroke;
            ctx.beginPath();
            ctx.roundRect(b.x, b.y, b.width, b.height, 3);
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        }
      }

      // Draw Paddle
      ctx.save();
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#06B6D4';
      ctx.fillStyle = '#06B6D4';
      ctx.beginPath();
      ctx.roundRect(paddleX, paddleY, PADDLE_WIDTH, PADDLE_HEIGHT, 5);
      ctx.fill();
      ctx.restore();

      // Draw Quantum Ball
      ctx.save();
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#38BDF8';
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      animFrameRef.current = requestAnimationFrame(updatePhysicsAndRender);
    };

    animFrameRef.current = requestAnimationFrame(updatePhysicsAndRender);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [gameState, isBudgetExhausted, onGameOver, score]);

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
              <span>Quantum Breakout</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                Physics Arcade
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">Drag or use Arrow Keys to deflect</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Hearts / Lives */}
          <div className="flex items-center gap-1">
            {[1, 2, 3].map((heartIdx) => (
              <Heart
                key={heartIdx}
                className={`w-4 h-4 ${
                  heartIdx <= lives ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
                }`}
              />
            ))}
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div className="text-right">
            <span className="text-[10px] uppercase font-mono text-slate-400 block">Score</span>
            <span className="text-base font-black text-cyan-400 font-mono">{score}</span>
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

      {/* Main Canvas Viewport */}
      <div className="relative rounded-2xl overflow-hidden border border-cyan-500/30 shadow-2xl shadow-cyan-500/10 bg-[#070D1E] w-full aspect-[420/440] max-w-[420px]">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onMouseMove={handlePointerMove}
          onTouchMove={handlePointerMove}
          className="w-full h-full block cursor-ew-resize"
        />

        {/* Ready Overlay */}
        {gameState === 'ready' && (
          <div className="absolute inset-0 bg-[#070D1E]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in fade-in">
            <div className="w-14 h-14 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center mb-4 text-cyan-400 shadow-xl shadow-cyan-500/20">
              <Sparkles className="w-7 h-7" />
            </div>
            <h4 className="text-xl font-bold text-white mb-2">Quantum Breakout</h4>
            <p className="text-xs text-slate-300 max-w-xs mb-6 leading-relaxed">
              Deflect quantum particles to shatter encryption firewalls. Angle of impact controls trajectory.
            </p>
            <button
              onClick={restartGame}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white font-semibold text-sm shadow-lg shadow-cyan-500/25 flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Engage Deflector</span>
            </button>
          </div>
        )}

        {/* Paused Overlay */}
        {gameState === 'paused' && (
          <div className="absolute inset-0 bg-[#070D1E]/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in fade-in">
            <Pause className="w-12 h-12 text-cyan-400 mb-3" />
            <h4 className="text-lg font-bold text-white mb-4">Particle Stream Paused</h4>
            <div className="flex gap-3">
              <button
                onClick={() => setGameState('playing')}
                className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs flex items-center gap-2"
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

        {/* Victory Overlay */}
        {gameState === 'won' && (
          <div className="absolute inset-0 bg-[#070D1E]/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in zoom-in-95">
            <h4 className="text-2xl font-black text-cyan-300 mb-1">Firewall Purged!</h4>
            <p className="text-xs text-slate-400 mb-4">All encryption tiers neutralized</p>

            <div className="bg-white/5 border border-white/10 rounded-xl p-4 w-full max-w-[240px] mb-6 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Total Score:</span>
                <span className="text-lg font-bold text-cyan-400 font-mono">{score + 200}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={restartGame}
                className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-semibold text-xs flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Replay Mission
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

        {/* Game Over Overlay */}
        {gameState === 'over' && (
          <div className="absolute inset-0 bg-[#070D1E]/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in zoom-in-95">
            <h4 className="text-2xl font-black text-rose-400 mb-1">Shields Depleted</h4>
            <p className="text-xs text-slate-400 mb-4">Quantum containment compromised</p>

            <div className="bg-white/5 border border-white/10 rounded-xl p-4 w-full max-w-[240px] mb-6 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Final Score:</span>
                <span className="text-lg font-bold text-cyan-400 font-mono">{score}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Personal Best:</span>
                <span className="text-sm font-semibold text-white font-mono">
                  {Math.max(score, personalBest)}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={restartGame}
                className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-semibold text-xs flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Try Again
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
              className="p-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 border border-cyan-500/30 transition-colors"
              title="Play / Resume"
            >
              <Play className="w-4 h-4 fill-cyan-400" />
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

        <div className="text-[11px] text-slate-400 font-mono">
          Arrow Keys or Drag Paddle
        </div>
      </div>

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0E1528] border border-white/15 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-slate-200">
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <Info className="w-4 h-4 text-cyan-400" /> Quantum Breakout
              </h4>
              <button
                onClick={() => setShowInstructions(false)}
                className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="text-xs space-y-2 text-slate-300 list-disc list-inside mb-4">
              <li>Move the paddle with Arrow keys, A/D, or by dragging mouse / finger.</li>
              <li>Deflect the quantum sphere to smash multi-tier firewall blocks.</li>
              <li>Balls hit near the edges of the paddle ricochet at steeper angles.</li>
              <li>You have 3 energy shields (lives). Clear all bricks to win!</li>
            </ul>
            <button
              onClick={() => setShowInstructions(false)}
              className="w-full py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition-colors"
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
