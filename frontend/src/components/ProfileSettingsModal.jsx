import React, { useState } from 'react';
import {
  X,
  User,
  KeyRound,
  AlertOctagon,
  LogOut,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  Calendar
} from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import LanguageSelector from './LanguageSelector';
import CalendarSettingsSection from './CalendarSettingsSection';

export default function ProfileSettingsModal({
  isOpen,
  onClose,
  onLogout
}) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('account');
  const [name, setName] = useState('Smita Pandey');
  const [email, setEmail] = useState('smita.pandey@intelligence.ai');

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Destructive delete confirmation
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [accountStatus, setAccountStatus] = useState('active'); // 'active' | 'deactivated'

  if (!isOpen) return null;

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (!newPassword || newPassword !== confirmPassword) {
      alert("New password and confirmation must match.");
      return;
    }
    setPasswordSuccess(true);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setTimeout(() => setPasswordSuccess(false), 3000);
  };

  const handleDeactivate = () => {
    if (confirm("Are you sure you want to deactivate your workspace access? You can reactivate by contacting an administrator.")) {
      setAccountStatus('deactivated');
      alert("Account has been deactivated.");
    }
  };

  const handleDeleteAccount = () => {
    if (deleteConfirmationText !== 'DELETE') {
      alert("Please type 'DELETE' to confirm.");
      return;
    }
    setIsDeleteModalOpen(false);
    onClose();
    onLogout();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="bg-[#0E1528] border border-white/10 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Profile & Settings
              </h2>
              <p className="text-xs text-slate-400">
                Manage your credentials and security controls
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation: Account | Calendar | Security | Account Management */}
        <div className="flex items-center px-5 border-b border-white/8 bg-[#090D18] overflow-x-auto">
          {[
            { id: 'account', label: 'Account' },
            { id: 'deadlines', label: 'Deadlines' },
            { id: 'security', label: 'Security' },
            { id: 'management', label: 'Account Management' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 px-4 text-xs font-medium border-b-2 transition-all ${
                activeTab === tab.id
                  ? 'border-indigo-500 text-indigo-300 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="p-6 space-y-5">
          {/* TAB 1: ACCOUNT */}
          {activeTab === 'account' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                  {t('language', 'Language')}
                </label>
                <div className="flex items-center gap-3">
                  <LanguageSelector />
                  <span className="text-xs text-slate-400">
                    Switch UI language across all intelligence modules
                  </span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-mono">
                  Role: Principal Intelligence Analyst
                </span>
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors shadow-md"
                >
                  Save Profile
                </button>
              </div>
            </div>
          )}

          {/* TAB: DEADLINES & CALENDAR */}
          {activeTab === 'deadlines' && (
            <CalendarSettingsSection
              userEmail={email}
              onUpdateEmail={setEmail}
            />
          )}

          {/* TAB 2: SECURITY */}
          {activeTab === 'security' && (
            <form onSubmit={handleChangePassword} className="space-y-4">
              {passwordSuccess && (
                <div className="p-3 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Password updated successfully.</span>
                </div>
              )}

              <div>
                <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full bg-[#080C16] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors shadow-md"
                >
                  Change Password
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: ACCOUNT MANAGEMENT (DESTRUCTIVE ACTIONS) */}
          {activeTab === 'management' && (
            <div className="space-y-5">
              {/* Deactivate Account */}
              <div className="p-4 rounded-xl bg-white/4 border border-white/8 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-slate-200">
                    Deactivate Account
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Temporarily disable your workspace session and search credentials.
                  </p>
                </div>
                <button
                  onClick={handleDeactivate}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-colors"
                >
                  Deactivate
                </button>
              </div>

              {/* Delete Account (Destructive red action) */}
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-rose-300 flex items-center gap-1.5">
                    <AlertOctagon className="w-4 h-4 text-rose-400" />
                    Delete Account
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Permanently delete your profile and private research sessions.
                  </p>
                </div>
                <button
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-rose-200 bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors shadow-sm"
                >
                  Delete Account
                </button>
              </div>

              {/* Logout inside settings as well */}
              <div className="pt-2 border-t border-white/5 flex justify-end">
                <button
                  onClick={() => {
                    onClose();
                    onLogout();
                  }}
                  className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-rose-300 flex items-center gap-1.5 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout from Session</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Dialog for Delete Account */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="bg-[#140A0F] border border-rose-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">
                  Permanently Delete Account
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  This action is irreversible.
                </p>
              </div>
            </div>

            <p className="text-xs text-rose-200/80 leading-relaxed">
              All stored research histories, annotations, and customized preferences will be expunged. To proceed, please type <span className="font-mono font-bold text-white">DELETE</span> below:
            </p>

            <input
              type="text"
              value={deleteConfirmationText}
              onChange={(e) => setDeleteConfirmationText(e.target.value)}
              placeholder="Type DELETE"
              className="w-full bg-[#080509] border border-rose-500/30 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-rose-500"
            />

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirmationText !== 'DELETE'}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-40 transition-colors shadow-md"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
