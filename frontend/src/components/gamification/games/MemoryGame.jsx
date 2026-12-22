import React, { useState, useEffect, useRef } from 'react';
import {
  RotateCcw,
  Trophy,
  Sparkles,
  Info,
  X,
  Cpu,
  Brain,
  Shield,
  Rocket,
  Flame,
  Database,
  Atom,
  Orbit,
  Code,
  Compass,
  Award
} from 'lucide-react';
import { soundEffects } from '../soundEffects';

const ICONS_POOL = [
  { name: 'cpu', icon: Cpu, color: 'text-cyan-400' },
  { name: 'brain', icon: Brain, color: 'text-indigo-400' },
  { name: 'shield', icon: Shield, color: 'text-emerald-400' },
  { name: 'rocket', icon: Rocket, color: 'text-rose-400' },
  { name: 'flame', icon: Flame, color: 'text-amber-400' },
  { name: 'database', icon: Database, color: 'text-purple-400' },
  { name: 'atom', icon: Atom, color: 'text-teal-400' },
  { name: 'orbit', icon: Orbit, color: 'text-blue-400' },
  { name: 'code', icon: Code, color: 'text-emerald-300' },
  { name: 'compass', icon: Compass, color: 'text-yellow-400' }
];

function generateCards(pairCount = 8) {
  const selectedIcons = ICONS_POOL.slice(0, pairCount);
  const deck = [];
  selectedIcons.forEach((item, index) => {
    deck.push({ id: `c_${index}_a`, name: item.name, icon: item.icon, color: item.color, isFlipped: false, isMatched: false });
    deck.push({ id: `c_${index}_b`, name: item.name, icon: item.icon, color: item.color, isFlipped: false, isMatched: false });
  });

  // Fisher-Yates Shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export default function MemoryGame({
  onGameOver,
  personalBest = 0,
  onTickBudget,
  isBudgetExhausted = false,
  onExit
}) {
  const [boardSize, setBoardSize] = useState(16); // 12, 16, or 20 cards
  const [cards, setCards] = useState(() => generateCards(boardSize / 2));
  const [flippedIndices, setFlippedIndices] = useState([]);
  const [moves, setMoves] = useState(0);
  const [matchesFound, setMatchesFound] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showInstructions, setShowInstructions] = useState(false);

  const isLockRef = useRef(false);
  const timerRef = useRef(null);
  const isWonRef = useRef(isWon);
  isWonRef.current = isWon;

  // Shared budget consumption tick
  useEffect(() => {
    if (isWon || isBudgetExhausted) return;

    const budgetTimer = setInterval(() => {
      if (document.hidden) return;
      onTickBudget?.(1);
    }, 1000);

    return () => clearInterval(budgetTimer);
  }, [isWon, isBudgetExhausted, onTickBudget]);

  // Elapsed time stopwatch
  useEffect(() => {
    if (isWon) return;

    timerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [isWon]);

  const restart = (newSize = boardSize) => {
    setBoardSize(newSize);
    setCards(generateCards(newSize / 2));
    setFlippedIndices([]);
    setMoves(0);
    setMatchesFound(0);
    setIsWon(false);
    setElapsedSeconds(0);
    isLockRef.current = false;
  };

  const handleCardClick = (index) => {
    if (isLockRef.current || isWon || isBudgetExhausted) return;
    if (cards[index].isFlipped || cards[index].isMatched) return;

    soundEffects.playCardFlip();

    const newCards = [...cards];
    newCards[index].isFlipped = true;
    setCards(newCards);

    const newFlipped = [...flippedIndices, index];
    setFlippedIndices(newFlipped);

    if (newFlipped.length === 2) {
      setMoves((m) => m + 1);
      isLockRef.current = true;
      const [firstIdx, secondIdx] = newFlipped;

      if (newCards[firstIdx].name === newCards[secondIdx].name) {
        // Matched
        setTimeout(() => {
          soundEffects.playScorePoint();
          newCards[firstIdx].isMatched = true;
          newCards[secondIdx].isMatched = true;
          setCards([...newCards]);
          setFlippedIndices([]);
          isLockRef.current = false;

          const newMatchCount = matchesFound + 1;
          setMatchesFound(newMatchCount);

          if (newMatchCount === boardSize / 2) {
            setIsWon(true);
            soundEffects.playCelebration();
            // Score based on efficiency: (Pairs * 50) - (Moves * 2) - ElapsedTime
            const calculatedScore = Math.max(10, (boardSize / 2) * 50 - (moves + 1) * 2 - elapsedSeconds);
            onGameOver?.({
              gameId: 'memory',
              score: calculatedScore,
              durationSeconds: elapsedSeconds
            });
          }
        }, 350);
      } else {
        // Mismatch
        setTimeout(() => {
          newCards[firstIdx].isFlipped = false;
          newCards[secondIdx].isFlipped = false;
          setCards([...newCards]);
          setFlippedIndices([]);
          isLockRef.current = false;
        }, 850);
      }
    }
  };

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
              <span>Neural Memory Match</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                Pairs: {matchesFound}/{boardSize / 2}
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">Moves: {moves} | Time: {formatTime(elapsedSeconds)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Board size selector */}
          <div className="flex bg-white/5 p-0.5 rounded-lg border border-white/10 text-[10px] font-mono">
            {[12, 16, 20].map((sz) => (
              <button
                key={sz}
                onClick={() => restart(sz)}
                className={`px-2 py-1 rounded transition-colors ${
                  boardSize === sz ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid Container */}
      <div
        className={`relative rounded-2xl p-3 bg-[#0B1021] border border-indigo-500/30 shadow-2xl shadow-indigo-500/10 w-full max-w-[420px] aspect-square grid gap-2.5 ${
          boardSize === 12 ? 'grid-cols-3 grid-rows-4' : boardSize === 16 ? 'grid-cols-4 grid-rows-4' : 'grid-cols-4 grid-rows-5'
        }`}
      >
        {cards.map((card, idx) => {
          const IconComp = card.icon;
          const isRevealed = card.isFlipped || card.isMatched;

          return (
            <button
              key={card.id}
              onClick={() => handleCardClick(idx)}
              className={`rounded-xl border transition-all duration-300 flex items-center justify-center cursor-pointer ${
                isRevealed
                  ? card.isMatched
                    ? 'bg-emerald-500/15 border-emerald-500/50 shadow-emerald-500/10 scale-95'
                    : 'bg-indigo-950/80 border-indigo-500/40 shadow-indigo-500/20 rotate-0'
                  : 'bg-[#121B35] border-white/10 hover:border-indigo-400/50 hover:bg-[#162244]'
              }`}
            >
              {isRevealed ? (
                <IconComp className={`w-6 h-6 transition-transform ${card.color} ${card.isMatched ? 'animate-bounce' : ''}`} />
              ) : (
                <Sparkles className="w-4 h-4 text-slate-600" />
              )}
            </button>
          );
        })}

        {/* Victory Overlay */}
        {isWon && (
          <div className="absolute inset-0 bg-[#070D1E]/94 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-6 text-center animate-in zoom-in-95 z-20">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center mb-3 text-indigo-400 shadow-xl shadow-indigo-500/20">
              <Award className="w-8 h-8" />
            </div>
            <h4 className="text-2xl font-black text-indigo-300 mb-1">Matrix Decrypted!</h4>
            <p className="text-xs text-slate-300 max-w-xs mb-4">
              All neural nodes successfully coupled with exceptional recall precision.
            </p>

            <div className="bg-white/5 border border-white/10 rounded-xl p-3 w-full max-w-[240px] mb-6 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Total Moves:</span>
                <span className="font-bold text-white font-mono">{moves}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Completion Time:</span>
                <span className="font-bold text-white font-mono">{formatTime(elapsedSeconds)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Calculated Efficiency:</span>
                <span className="font-bold text-emerald-400 font-mono">
                  {Math.max(10, (boardSize / 2) * 50 - moves * 2 - elapsedSeconds)} pts
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => restart(boardSize)}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-indigo-500/20 active:scale-95 transition-transform"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Replay Deck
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
            onClick={() => restart(boardSize)}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-xs flex items-center gap-2 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Deck</span>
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
          Click any card to flip
        </div>
      </div>

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0E1528] border border-white/15 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-slate-200">
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <Info className="w-4 h-4 text-indigo-400" /> Neural Match Instructions
              </h4>
              <button
                onClick={() => setShowInstructions(false)}
                className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="text-xs space-y-2 text-slate-300 list-disc list-inside mb-4">
              <li>Click or tap two cards to reveal their encrypted neural symbols.</li>
              <li>Matching pairs lock permanently in place.</li>
              <li>Mismatches flip back face-down after a brief moment.</li>
              <li>Choose 12, 16, or 20 card board sizes to scale cognitive challenge.</li>
              <li>Clear the board in minimal moves and time to earn peak XP rewards!</li>
            </ul>
            <button
              onClick={() => setShowInstructions(false)}
              className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors"
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
