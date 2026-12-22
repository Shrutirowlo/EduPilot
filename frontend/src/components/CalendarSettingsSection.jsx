import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Shield,
  Lock,
  Globe,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  LogOut,
  Trash2,
  ExternalLink,
  Mail,
  Info,
  Key,
  Check
} from 'lucide-react';

export default function CalendarSettingsSection({
  onShowToast,
  userEmail = 'student@EduMind AI.app',
  onUpdateEmail
}) {
  const [calendarMode, setCalendarMode] = useState('direct_links'); // 'direct_links' | 'google_oauth'
  const [googleStatus, setGoogleStatus] = useState({
    connected: false,
    calendar_id: null,
    calendar_name: 'College Deadlines',
    email: null,
    scope: 'https://www.googleapis.com/auth/calendar.app.created'
  });
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // SMTP Settings state
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPassword, setSmtpPassword] = useState('');
  const [hasPassword, setHasPassword] = useState(false);
  const [smtpSaving, setSmtpSaving] = useState(false);
  const [smtpSavedSuccess, setSmtpSavedSuccess] = useState(false);

  useEffect(() => {
    fetchStatus();
    fetchSmtpSettings();
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/calendar/status');
      if (res.ok) {
        const data = await res.json();
        setGoogleStatus(data);
        if (data.connected) {
          setCalendarMode('google_oauth');
        }
      }
    } catch (e) {
      console.warn('Failed to fetch calendar status:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchSmtpSettings = async () => {
    try {
      const res = await fetch('/api/settings/smtp');
      if (res.ok) {
        const data = await res.json();
        if (data.smtp_host) setSmtpHost(data.smtp_host);
        if (data.smtp_port) setSmtpPort(data.smtp_port);
        if (data.smtp_user) setSmtpUser(data.smtp_user);
        if (data.has_password) setHasPassword(true);
      }
    } catch (e) {
      console.warn('Failed to fetch SMTP settings:', e);
    }
  };

  const handleSaveSmtp = async (e) => {
    e.preventDefault();
    setSmtpSaving(true);
    try {
      const res = await fetch('/api/settings/smtp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          smtp_host: smtpHost,
          smtp_port: parseInt(smtpPort),
          smtp_user: smtpUser,
          smtp_password: smtpPassword || undefined,
          from_email: smtpUser || userEmail,
          enabled: true
        })
      });

      if (res.ok) {
        setSmtpSavedSuccess(true);
        if (smtpPassword) setHasPassword(true);
        setSmtpPassword('');
        setTimeout(() => setSmtpSavedSuccess(false), 3500);
        onShowToast?.({
          type: 'success',
          title: 'Email Settings Saved',
          message: 'SMTP credentials configured for functional email delivery.'
        });
      } else {
        alert('Failed to save SMTP settings');
      }
    } catch (err) {
      alert('Error saving SMTP settings: ' + err.message);
    } finally {
      setSmtpSaving(false);
    }
  };

  const handleStartGoogleAuth = async () => {
    setConnecting(true);
    try {
      const res = await fetch('/api/auth/google/start');
      if (res.ok) {
        const data = await res.json();
        window.location.href = data.auth_url;
      } else {
        alert('Failed to initiate Google OAuth flow.');
      }
    } catch (e) {
      alert('OAuth initialization error: ' + e.message);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async (deleteAll = false) => {
    setDisconnecting(true);
    try {
      const res = await fetch(`/api/calendar/disconnect?delete_all_data=${deleteAll}`, {
        method: 'POST'
      });
      if (res.ok) {
        await fetchStatus();
        setCalendarMode('direct_links');
        setIsDeleteModalOpen(false);
        onShowToast?.({
          type: 'info',
          title: 'Google Calendar Disconnected',
          message: deleteAll
            ? 'Access revoked and secondary calendar deleted.'
            : 'Access revoked and stored tokens cleared.'
        });
      }
    } catch (e) {
      alert('Failed to disconnect: ' + e.message);
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="border-b border-white/8 pb-4">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Calendar className="w-4 h-4 text-indigo-400" />
          Deadlines & Email Configuration
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          Configure how deadlines are synced to calendars and dispatched via email.
        </p>
      </div>

      {/* Mode Selection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Option 1: Direct Web Calendar Links (Zero Setup) */}
        <div
          onClick={() => setCalendarMode('direct_links')}
          className={`cursor-pointer rounded-xl p-4 border transition-all ${
            calendarMode === 'direct_links'
              ? 'bg-indigo-600/10 border-indigo-500/50 shadow-md shadow-indigo-500/10'
              : 'bg-[#0A0F1D] border-white/8 hover:border-white/20'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Calendar className="w-4 h-4" />
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              Default (Zero Setup)
            </span>
          </div>

          <h4 className="text-sm font-medium text-white mt-3">
            1-Click Direct Calendar Links
          </h4>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            Instantly add deadlines to Google Calendar or Microsoft Outlook Web with pre-filled dates, titles, and notice citations.
          </p>

          <div className="mt-4 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[11px] text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Zero account permissions or stored credentials required</span>
          </div>
        </div>

        {/* Option 2: App-Created Google Calendar */}
        <div
          onClick={() => setCalendarMode('google_oauth')}
          className={`cursor-pointer rounded-xl p-4 border transition-all ${
            calendarMode === 'google_oauth'
              ? 'bg-indigo-600/10 border-indigo-500/50 shadow-md shadow-indigo-500/10'
              : 'bg-[#0A0F1D] border-white/8 hover:border-white/20'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Globe className="w-4 h-4" />
            </div>
            {googleStatus.connected ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Connected
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/5 text-slate-400 border border-white/10">
                Optional
              </span>
            )}
          </div>

          <h4 className="text-sm font-medium text-white mt-3">
            Auto Google Calendar Sync
          </h4>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            Automatically sync deadlines into a dedicated secondary "College Deadlines" calendar created by EduMind AI.
          </p>

          <div className="mt-4 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[11px] text-indigo-300">
            <Shield className="w-3.5 h-3.5" />
            <span>Isolated secondary calendar only</span>
          </div>
        </div>
      </div>

      {/* Google Calendar Connection Status Panel */}
      {calendarMode === 'google_oauth' && (
        <div className="p-4 rounded-xl bg-[#090D18] border border-white/8 space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-white block">
                Google Calendar Connection
              </span>
              <span className="text-[11px] text-slate-400">
                {googleStatus.connected
                  ? `Connected as ${googleStatus.email || 'Authorized User'}`
                  : 'Connect your Google account to enable 1-click automatic background sync.'}
              </span>
            </div>

            {googleStatus.connected ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDisconnect(false)}
                  disabled={disconnecting}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300 transition-colors"
                >
                  Disconnect
                </button>
                <button
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-medium transition-colors"
                >
                  Revoke & Delete
                </button>
              </div>
            ) : (
              <button
                onClick={handleStartGoogleAuth}
                disabled={connecting}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors shadow-md shadow-indigo-600/20"
              >
                {connecting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>Connect Google Calendar</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Email / SMTP Configuration Panel */}
      <div className="p-4 rounded-xl bg-[#0A0F1D] border border-white/8 space-y-4">
        <div className="flex items-center justify-between border-b border-white/8 pb-3">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-semibold text-white">Email Reminders & SMTP Setup</span>
          </div>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${
            hasPassword
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
          }`}>
            {hasPassword ? 'SMTP Active' : 'Simulated / Preview Mode'}
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          When clicking "Send Email" on a deadline, EduMind AI dispatches a clean deadline reminder to your inbox.
          Configure your SMTP server or Gmail App Password below for real email delivery, or use the "Open in Mail App" button on each deadline.
        </p>

        <form onSubmit={handleSaveSmtp} className="space-y-3 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-mono uppercase text-slate-400 block mb-1">
                SMTP Host
              </label>
              <input
                type="text"
                value={smtpHost}
                onChange={(e) => setSmtpHost(e.target.value)}
                placeholder="smtp.gmail.com"
                className="w-full bg-[#131B2E] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono uppercase text-slate-400 block mb-1">
                SMTP Port
              </label>
              <input
                type="number"
                value={smtpPort}
                onChange={(e) => setSmtpPort(e.target.value)}
                placeholder="587"
                className="w-full bg-[#131B2E] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-mono uppercase text-slate-400 block mb-1">
                SMTP Username / Email
              </label>
              <input
                type="email"
                value={smtpUser}
                onChange={(e) => {
                  setSmtpUser(e.target.value);
                  onUpdateEmail?.(e.target.value);
                }}
                placeholder="your.email@gmail.com"
                className="w-full bg-[#131B2E] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono uppercase text-slate-400 block mb-1">
                SMTP Password / App Password
              </label>
              <input
                type="password"
                value={smtpPassword}
                onChange={(e) => setSmtpPassword(e.target.value)}
                placeholder={hasPassword ? '•••••••••••• (Configured)' : '16-character App Password'}
                className="w-full bg-[#131B2E] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px] text-slate-500">
              {hasPassword
                ? 'Credentials stored securely for sending reminders.'
                : 'Leave blank to use dev/preview mode with instant mail client launch.'}
            </span>

            <button
              type="submit"
              disabled={smtpSaving}
              className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors shadow-sm"
            >
              {smtpSaving ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : smtpSavedSuccess ? (
                <Check className="w-3.5 h-3.5 text-emerald-300" />
              ) : null}
              <span>{smtpSavedSuccess ? 'Saved!' : 'Save Email Settings'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Destructive Disconnect Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="bg-[#0E1528] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <Trash2 className="w-5 h-5" />
            </div>

            <h3 className="text-base font-semibold text-white">
              Delete All Calendar Data & Revoke Access?
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              This will permanently delete the secondary "College Deadlines" calendar from your Google account and revoke OAuth permissions.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDisconnect(true)}
                disabled={disconnecting}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors shadow-md shadow-rose-900/30"
              >
                {disconnecting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>Delete Everything</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
