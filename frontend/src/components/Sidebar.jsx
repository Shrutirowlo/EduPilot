import React, { useState } from 'react';
import {
  LayoutDashboard,
  FolderArchive,
  Sparkles,
  GitBranch,
  ChevronLeft,
  ChevronRight,
  User,
  Settings,
  LogOut,
  SlidersHorizontal,
  Bot,
  Globe,
  Calendar,
  Gamepad2
} from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import LanguageSelector from './LanguageSelector';

export default function Sidebar({
  activeTab,
  setActiveTab,
  isCollapsed,
  setIsCollapsed,
  onOpenProfileSettings,
  onLogout
}) {
  const { t } = useTranslation();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: t('nav_dashboard', 'Dashboard'), icon: LayoutDashboard },
    { id: 'library', label: t('nav_library', 'Library'), icon: FolderArchive },
    { id: 'deadlines', label: t('nav_deadlines', 'Deadlines'), icon: Calendar },
    { id: 'play-progress', label: t('nav_play_progress', 'Play & Progress'), icon: Gamepad2 },
    { id: 'ask-ai', label: t('nav_ask_ai', 'Ask AI'), icon: Sparkles },
    { id: 'versions', label: t('nav_versions', 'Versions'), icon: GitBranch },
  ];

  return (
    <aside
      className={`relative z-20 flex flex-col justify-between bg-[#0A0E1A] border-r border-white/8 transition-all duration-300 ease-in-out shrink-0 select-none ${
        isCollapsed ? 'w-[72px]' : 'w-[230px]'
      }`}
    >
      {/* Top Branding Section */}
      <div>
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/5">
          {!isCollapsed ? (
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="leading-tight truncate">
                <span className="text-sm font-semibold tracking-wide text-white block">
                  EduMind AI
                </span>
                <span className="text-[10px] uppercase tracking-wider text-indigo-400 font-mono block">
                  Smart Document & Study AI
                </span>
              </div>
            </div>
          ) : (
            <div className="w-8 h-8 mx-auto rounded-lg bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
          )}

          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-white/5 transition-colors"
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1.5 mt-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsProfileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative ${
                  isActive
                    ? 'bg-indigo-600/15 text-white border border-indigo-500/30 shadow-sm shadow-indigo-500/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/4 border border-transparent'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon
                  className={`w-4 h-4 transition-colors shrink-0 ${
                    isActive ? 'text-indigo-400' : 'text-slate-400 group-hover:text-slate-300'
                  }`}
                />
                {!isCollapsed && (
                  <span className="truncate">{item.label}</span>
                )}
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-indigo-500 rounded-r-full" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile / Avatar Section & Language Selector */}
      <div className="p-3 border-t border-white/5 space-y-2 relative">
        {/* Language selector in sidebar */}
        {!isCollapsed && (
          <div className="px-1 py-1 flex items-center justify-between">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              {t('language', 'Language')}
            </span>
            <LanguageSelector compact />
          </div>
        )}

        {isProfileMenuOpen && (
          <div
            className={`absolute bottom-full mb-2 bg-[#12192F] border border-white/10 rounded-2xl shadow-2xl p-1.5 z-50 backdrop-blur-xl ${
              isCollapsed ? 'left-3 w-56' : 'left-3 right-3'
            }`}
          >
            <div className="px-3 py-2 border-b border-white/5 mb-1">
              <div className="text-xs font-semibold text-white">Smita Pandey</div>
              <div className="text-[11px] text-slate-400 truncate">julian.vance@ai-powered-learning.com</div>
            </div>

            {isCollapsed && (
              <div className="p-2 border-b border-white/5 mb-1">
                <LanguageSelector />
              </div>
            )}

            <button
              onClick={() => {
                setIsProfileMenuOpen(false);
                onOpenProfileSettings();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-indigo-400" />
              {t('profile_settings', 'Profile & Settings')}
            </button>

            <button
              onClick={() => {
                setIsProfileMenuOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t('logout', 'Logout')}
            </button>
          </div>
        )}

        {/* User Avatar Button */}
        <button
          onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
          className={`w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-all text-left ${
            isCollapsed ? 'justify-center p-1.5' : ''
          }`}
          title="Smita Pandey (Profile & Settings)"
        >
          <div className="relative shrink-0">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-700 to-indigo-900 border border-white/10 flex items-center justify-center text-xs font-semibold text-indigo-200">
              JV
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-teal-400 border-2 border-[#0A0E1A]" />
          </div>

          {!isCollapsed && (
            <div className="truncate flex-1">
              <div className="text-xs font-medium text-slate-200 truncate">
                Smita Pandey
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                Student
              </div>
            </div>
          )}
        </button>
      </div>
    </aside>
  );
}
