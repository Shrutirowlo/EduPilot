import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Download,
  Share2,
  Trophy,
  Flame,
  Clock,
  CheckCircle2,
  Award,
  Layers,
  Bot
} from 'lucide-react';
import { ACHIEVEMENTS_REGISTRY } from './GameRegistry';

const CARD_TEMPLATES = [
  { id: 'level_up', title: 'Level Advancement', icon: Sparkles, defaultTagline: 'Unlocking new cognitive horizons through focused daily study.' },
  { id: 'total_xp', title: 'XP Master', icon: Trophy, defaultTagline: 'Dedication compounded into knowledge mastery.' },
  { id: 'focus_milestone', title: 'Deep Work Milestone', icon: Clock, defaultTagline: 'Disciplined focus sessions forging deep comprehension.' },
  { id: 'streak', title: 'Titan Consistency Streak', icon: Flame, defaultTagline: 'Seven days of unbroken academic momentum.' },
  { id: 'personal_best', title: 'Arcade Record Breaker', icon: Award, defaultTagline: 'Sharpening mental agility through gamified training.' }
];

export default function AchievementStudio({ profile, levelProgress, onShowToast }) {
  const [selectedTemplate, setSelectedTemplate] = useState('level_up');
  const [displayName, setDisplayName] = useState(profile.display_name || 'Smita Pandey');
  const [tagline, setTagline] = useState(CARD_TEMPLATES[0].defaultTagline);
  const [selectedGamePB, setSelectedGamePB] = useState('snake');
  const [isExporting, setIsExporting] = useState(false);

  const canvasRef = useRef(null);

  const currentTemplate = CARD_TEMPLATES.find((t) => t.id === selectedTemplate) || CARD_TEMPLATES[0];

  // Render high-DPI 1200x630 shareable card onto HTML5 canvas
  const drawCardToCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    const width = 1200;
    const height = 630;
    canvas.width = width;
    canvas.height = height;

    // Background Dark Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#070A12');
    bgGrad.addColorStop(0.5, '#0E1424');
    bgGrad.addColorStop(1, '#111827');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Glowing Ambient Orbs
    const orb1 = ctx.createRadialGradient(250, 150, 10, 250, 150, 350);
    orb1.addColorStop(0, 'rgba(99, 102, 241, 0.25)');
    orb1.addColorStop(1, 'transparent');
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, width, height);

    const orb2 = ctx.createRadialGradient(950, 480, 10, 950, 480, 350);
    orb2.addColorStop(0, 'rgba(45, 212, 191, 0.20)');
    orb2.addColorStop(1, 'transparent');
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, width, height);

    // Glass Card Frame
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(40, 40, width - 80, height - 80, 24);
    ctx.stroke();

    // EduMindAI Top Branding
    ctx.fillStyle = '#6366F1';
    ctx.beginPath();
    ctx.roundRect(80, 80, 48, 48, 12);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('EduMind AI', 145, 114);

    ctx.fillStyle = '#2DD4BF';
    ctx.font = '600 14px monospace';
    ctx.fillText('PLAY & PROGRESS ACADEMIC CREDENTIAL', 145, 134);

    // Card Category Pill
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.roundRect(width - 290, 85, 210, 36, 18);
    ctx.fill();

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(currentTemplate.title.toUpperCase(), width - 275, 108);

    // Main Trophy/Emblem Visual
    const emblemGrad = ctx.createLinearGradient(80, 200, 260, 380);
    emblemGrad.addColorStop(0, '#6366F1');
    emblemGrad.addColorStop(1, '#2DD4BF');
    ctx.fillStyle = emblemGrad;
    ctx.beginPath();
    ctx.roundRect(80, 200, 160, 160, 28);
    ctx.fill();

    // Emblem Center Symbol
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 64px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(selectedTemplate === 'level_up' ? `L${levelProgress.level}` : '★', 160, 302);
    ctx.textAlign = 'left';

    // Achievement Title & User Name
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(currentTemplate.title, 275, 245);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '22px sans-serif';
    ctx.fillText(`Awarded to: ${displayName}`, 275, 285);

    // Motivational Tagline
    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'italic 18px sans-serif';
    ctx.fillText(`"${tagline}"`, 275, 335);

    // Metric Badges Lower Row
    const metrics = [
      { label: 'TOTAL XP', val: `${profile.total_xp || 0} XP` },
      { label: 'CURRENT LEVEL', val: `Level ${levelProgress.level}` },
      { label: 'ACTIVE STREAK', val: `${profile.current_streak_days || 1} Days` },
      { label: 'FOCUS SESSIONS', val: `${profile.completed_focus_sessions_today || 1} Today` }
    ];

    metrics.forEach((m, idx) => {
      const boxX = 80 + idx * 265;
      const boxY = 440;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, 240, 95, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.stroke();

      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(m.label, boxX + 20, boxY + 35);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(m.val, boxX + 20, boxY + 72);
    });

    return canvas.toDataURL('image/png');
  };

  const handleDownloadPNG = () => {
    setIsExporting(true);
    try {
      const dataUrl = drawCardToCanvas();
      if (!dataUrl) return;

      const link = document.createElement('a');
      link.download = `EduMind AI_achievement_${selectedTemplate}.png`;
      link.href = dataUrl;
      link.click();

      onShowToast?.({
        type: 'success',
        title: 'Achievement Card Exported',
        message: 'Your high-resolution PNG credential has been saved to downloads.'
      });
    } catch (e) {
      console.warn('Export card failed:', e);
    } finally {
      setIsExporting(false);
    }
  };

  const handleNativeShare = async () => {
    try {
      const dataUrl = drawCardToCanvas();
      if (!dataUrl) return;

      if (navigator.share) {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], `EduMind AI_achievement_${selectedTemplate}.png`, { type: 'image/png' });

        await navigator.share({
          title: `EduMindAI Achievement: ${currentTemplate.title}`,
          text: `${displayName} achieved "${currentTemplate.title}" on EduMindAI! ${tagline}`,
          files: [file]
        });
      } else {
        handleDownloadPNG();
      }
    } catch (e) {
      handleDownloadPNG();
    }
  };

  return (
    <div className="space-y-6">
      {/* Hidden high-res canvas for rendering */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Header Info */}
      <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Award className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Achievement Card Studio</h2>
          </div>
          <p className="text-xs text-slate-400">
            Generate, customize, and export verified high-resolution achievement credentials and weekly progress cards.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadPNG}
            disabled={isExporting}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-500/20 flex items-center gap-2 transition-all hover:scale-105"
          >
            <Download className="w-4 h-4" />
            <span>Download High-DPI PNG</span>
          </button>
          <button
            onClick={handleNativeShare}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-semibold text-xs flex items-center gap-2 transition-colors"
          >
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Customization Controls */}
        <div className="bg-[#0E1424] border border-white/10 rounded-2xl p-5 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white mb-2">Card Parameters</h3>

          <div>
            <label className="text-xs text-slate-400 block mb-1">Achievement Milestone</label>
            <select
              value={selectedTemplate}
              onChange={(e) => {
                setSelectedTemplate(e.target.value);
                const tmpl = CARD_TEMPLATES.find((t) => t.id === e.target.value);
                if (tmpl) setTagline(tmpl.defaultTagline);
              }}
              className="w-full bg-[#070A12] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            >
              {CARD_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400 block mb-1">Display Scholar Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-[#070A12] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="text-xs text-slate-400 block mb-1">Motivational Tagline</label>
            <textarea
              rows={3}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full bg-[#070A12] border border-white/10 rounded-xl px-3 py-2 text-xs text-white resize-none"
            />
          </div>
        </div>

        {/* Right Column: Live Card Preview */}
        <div className="lg:col-span-2 flex flex-col items-center justify-center">
          <div className="w-full max-w-xl aspect-[1200/630] rounded-3xl p-6 bg-gradient-to-br from-[#070A12] via-[#0E1424] to-[#12192F] border border-indigo-500/30 shadow-2xl relative overflow-hidden flex flex-col justify-between">
            {/* Ambient Background Glows */}
            <div className="absolute top-0 left-10 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-10 w-48 h-48 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />

            {/* Top Branding */}
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-md">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-sm font-bold text-white tracking-wide block">EduMind AI</span>
                  <span className="text-[9px] uppercase font-mono text-teal-400 block">
                    Play & Progress Credential
                  </span>
                </div>
              </div>

              <span className="text-[10px] uppercase font-mono px-2.5 py-1 rounded-full bg-white/8 text-slate-300 border border-white/10">
                {currentTemplate.title}
              </span>
            </div>

            {/* Center Body */}
            <div className="relative z-10 flex items-center gap-5 my-3">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-500 to-teal-400 flex items-center justify-center text-white font-mono font-black text-2xl shadow-xl shadow-indigo-500/25 shrink-0">
                {selectedTemplate === 'level_up' ? `L${levelProgress.level}` : '★'}
              </div>
              <div className="min-w-0">
                <h4 className="text-xl font-bold text-white truncate">{currentTemplate.title}</h4>
                <p className="text-xs text-slate-300 font-medium">Presented to {displayName}</p>
                <p className="text-[11px] text-slate-400 italic mt-1 leading-snug line-clamp-2">
                  "{tagline}"
                </p>
              </div>
            </div>

            {/* Bottom Metrics Row */}
            <div className="relative z-10 grid grid-cols-4 gap-2 pt-3 border-t border-white/10">
              <div className="p-2 rounded-xl bg-white/4 border border-white/5">
                <span className="text-[9px] uppercase font-mono text-slate-400 block">Total XP</span>
                <span className="text-xs font-bold text-white font-mono">{profile.total_xp || 0} XP</span>
              </div>
              <div className="p-2 rounded-xl bg-white/4 border border-white/5">
                <span className="text-[9px] uppercase font-mono text-slate-400 block">Rank</span>
                <span className="text-xs font-bold text-indigo-300 font-mono">Lvl {levelProgress.level}</span>
              </div>
              <div className="p-2 rounded-xl bg-white/4 border border-white/5">
                <span className="text-[9px] uppercase font-mono text-slate-400 block">Streak</span>
                <span className="text-xs font-bold text-amber-400 font-mono">{profile.current_streak_days || 1}d</span>
              </div>
              <div className="p-2 rounded-xl bg-white/4 border border-white/5">
                <span className="text-[9px] uppercase font-mono text-slate-400 block">Daily Goal</span>
                <span className="text-xs font-bold text-emerald-400 font-mono">
                  {profile.completed_focus_sessions_today || 1}/{profile.preferences?.daily_goal_sessions || 4}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
