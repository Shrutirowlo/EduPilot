import React from 'react';
import {
  FileText,
  MessageSquare,
  AlertTriangle,
  ShieldCheck,
  History,
  LayoutDashboard,
  UploadCloud,
  RotateCcw,
  Shield,
  User,
  GitCompare
} from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  userRole,
  setUserRole,
  onOpenUpload,
  onOpenTeamModal,
  onResetSamples,
  stats,
  pendingProposalsCount,
  conflictsCount
}) {
  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'conflicts',
      label: 'Contradiction Matrix',
      icon: AlertTriangle,
      badge: conflictsCount,
      badgeStyle: 'bg-[#E63946] text-white font-mono'
    },
    { id: 'documents', label: 'Evidence Repository', icon: FileText, badge: stats?.total_documents },
    { id: 'chat', label: 'AI Chat', icon: MessageSquare },
    {
      id: 'admin',
      label: 'Reconciliation Queue',
      icon: ShieldCheck,
      badge: pendingProposalsCount,
      badgeStyle: 'bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/30'
    },
    { id: 'audit', label: 'Audit Log', icon: History }
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#1F2937] bg-[#0B0E14]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand & Mark */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('dashboard')}
              className="flex items-center gap-2.5 text-left focus-visible:ring-1 focus-visible:ring-[#E63946]"
            >
              <div className="w-8 h-8 rounded border border-[#1F2937] bg-[#121820] flex items-center justify-center text-[#F3F6F9]">
                <GitCompare className="w-4 h-4 text-[#E63946]" />
              </div>
              <span className="font-serif text-xl font-bold tracking-tight text-[#F3F6F9]">
                EduMind AI
              </span>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs transition-colors focus-visible:ring-1 focus-visible:ring-[#E63946] ${
                    isActive
                      ? 'bg-[#121820] text-[#F3F6F9] font-semibold border border-[#1F2937]'
                      : 'text-[#8F9CAE] hover:text-[#F3F6F9] hover:bg-[#121820]/60'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#E63946]' : 'text-[#8F9CAE]'}`} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                        item.badgeStyle || (isActive ? 'bg-[#1F2937] text-[#F3F6F9]' : 'bg-[#121820] text-[#8F9CAE]')
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Ingestion, Role Switcher, Settings */}
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenUpload}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#121820] hover:bg-[#1C2631] text-[#F3F6F9] border border-[#1F2937] text-xs font-medium transition-colors focus-visible:ring-1 focus-visible:ring-[#E63946] cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5 text-[#8F9CAE]" />
              <span className="hidden sm:inline">Ingest Files</span>
            </button>

            {/* Role Switcher */}
            <div className="flex items-center p-0.5 rounded bg-[#121820] border border-[#1F2937] text-xs">
              <button
                onClick={() => setUserRole('Admin')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded transition-colors ${
                  userRole === 'Admin'
                    ? 'bg-[#1F2937] text-[#F3F6F9] font-medium'
                    : 'text-[#8F9CAE] hover:text-[#F3F6F9]'
                }`}
                title="Admin: Authority to approve/reject document reconciliations"
              >
                <Shield className="w-3 h-3 text-[#E63946]" />
                <span className="text-[11px]">Admin</span>
              </button>
              <button
                onClick={() => setUserRole('Member')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded transition-colors ${
                  userRole === 'Member'
                    ? 'bg-[#1F2937] text-[#F3F6F9] font-medium'
                    : 'text-[#8F9CAE] hover:text-[#F3F6F9]'
                }`}
                title="Member: Read-only investigative access"
              >
                <User className="w-3 h-3 text-[#8F9CAE]" />
                <span className="text-[11px]">Member</span>
              </button>
            </div>

            {/* Team Directory, Security & API Guide */}
            <button
              onClick={onOpenTeamModal}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#121820] hover:bg-[#1C2631] text-[#8F9CAE] hover:text-[#F3F6F9] border border-[#1F2937] text-xs font-mono transition-colors focus-visible:ring-1 focus-visible:ring-[#E63946]"
              title="Team Directory, Security Architecture & APIs"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#E63946]" />
              <span className="hidden md:inline">Security & Team</span>
            </button>

            <button
              onClick={onResetSamples}
              className="p-1.5 rounded text-[#8F9CAE] hover:text-[#F3F6F9] hover:bg-[#121820] border border-transparent hover:border-[#1F2937] transition-colors focus-visible:ring-1 focus-visible:ring-[#E63946]"
              title="Reset Sample Records"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="flex lg:hidden items-center gap-1 py-2 overflow-x-auto border-t border-[#1F2937]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#121820] text-[#F3F6F9] border border-[#1F2937]'
                    : 'text-[#8F9CAE] hover:text-[#F3F6F9]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="text-[10px] px-1 rounded font-mono bg-[#1F2937] text-[#F3F6F9]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
