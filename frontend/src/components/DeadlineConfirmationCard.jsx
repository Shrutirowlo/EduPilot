import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  FileText,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Edit3,
  Trash2,
  Mail,
  Send,
  Check,
  X,
  Sparkles,
  RefreshCw,
  Globe,
  Circle,
  PlayCircle
} from 'lucide-react';

export default function DeadlineConfirmationCard({
  deadline,
  isConfirmed = false,
  googleConnected = false,
  onConfirm,
  onIgnore,
  onDelete,
  onSyncGoogle,
  onSendEmail,
  onUpdateStatus,
  userEmail = 'student@EduMind AI.app'
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(deadline.title);
  const [editDate, setEditDate] = useState(deadline.due_date);
  const [editTime, setEditTime] = useState(deadline.due_time || '');
  const [isSyncingGoogle, setIsSyncingGoogle] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailStatusMsg, setEmailStatusMsg] = useState(null); // { type: 'success' | 'error', text: string }
  const [customEmail, setCustomEmail] = useState(userEmail);
  const [showEmailPrompt, setShowEmailPrompt] = useState(false);

  const workflowStatus = deadline.workflow_status || 'todo';

  const confidenceBadge = {
    high: { bg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400', label: 'High Confidence' },
    medium: { bg: 'bg-amber-500/15 border-amber-500/30 text-amber-400', label: 'Medium Confidence' },
    low: { bg: 'bg-rose-500/15 border-rose-500/30 text-rose-400', label: 'Low Confidence - Verify' }
  }[deadline.confidence || 'medium'];

  const statusBadgeConfig = {
    todo: {
      bg: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
      label: 'To Do',
      icon: Circle
    },
    inprogress: {
      bg: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
      label: 'In Progress',
      icon: Clock
    },
    done: {
      bg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
      label: 'Done',
      icon: CheckCircle2
    }
  }[workflowStatus] || {
    bg: 'bg-slate-500/10 text-slate-300 border-slate-500/30',
    label: 'To Do',
    icon: Circle
  };

  const handleSaveEdit = () => {
    setIsEditing(false);
    onConfirm?.({
      ...deadline,
      title: editTitle,
      due_date: editDate,
      due_time: editTime || null
    });
  };

  const handleConfirmDirect = () => {
    onConfirm?.({
      ...deadline,
      title: editTitle,
      due_date: editDate,
      due_time: editTime || null
    });
  };

  const handleSyncToGoogleCalendar = async () => {
    if (!onSyncGoogle) return;
    setIsSyncingGoogle(true);
    try {
      await onSyncGoogle(deadline);
    } finally {
      setIsSyncingGoogle(false);
    }
  };

  const handleTriggerEmail = async () => {
    if (!onSendEmail) return;
    setIsSendingEmail(true);
    setEmailStatusMsg(null);
    try {
      const res = await onSendEmail(deadline, customEmail);
      if (res?.status === 'sent' && res?.mode === 'live') {
        setEmailStatusMsg({ type: 'success', text: `Email delivered to ${res.recipient}!` });
        setTimeout(() => setShowEmailPrompt(false), 3000);
      } else if (res?.status === 'failed') {
        setEmailStatusMsg({ type: 'error', text: res.message || 'SMTP delivery failed. Check credentials.' });
      } else {
        // Preview mode or fallback
        setEmailStatusMsg({
          type: 'info',
          text: res?.message || `Simulated for ${customEmail}. Configure SMTP or click "Open Mail App".`
        });
      }
    } catch (err) {
      setEmailStatusMsg({ type: 'error', text: err.message || 'Failed to dispatch email' });
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Build mailto fallback url
  const buildMailtoUrl = () => {
    const subject = encodeURIComponent(`[EduMind AI Reminder] ${deadline.title} (Due: ${deadline.due_date})`);
    const timeStr = deadline.due_time ? ` at ${deadline.due_time}` : '';
    const body = encodeURIComponent(
      `Hello,\n\nThis is a reminder for your deadline:\n\n` +
      `Title: ${deadline.title}\n` +
      `Due Date: ${deadline.due_date}${timeStr}\n` +
      `Source: ${deadline.source_doc} (Page ${deadline.source_page || 1})\n` +
      `Status: ${workflowStatus.toUpperCase()}\n` +
      `Details: ${deadline.description || deadline.raw_snippet || ''}\n\n` +
      `Managed via EduMind AI.`
    );
    return `mailto:${customEmail || userEmail}?subject=${subject}&body=${body}`;
  };

  // Generate web template URLs for direct browser addition (No ICS needed!)
  const buildGoogleWebUrl = () => {
    const text = encodeURIComponent(deadline.title);
    const details = encodeURIComponent(
      `${deadline.title}\n\nSource: ${deadline.source_doc} (Page ${deadline.source_page || 1})\nStatus: ${workflowStatus}\n\n${deadline.description || ''}`
    );
    const loc = encodeURIComponent(`Source: ${deadline.source_doc} (Page ${deadline.source_page || 1})`);
    const d = deadline.due_date.replace(/-/g, '');
    const dates = deadline.due_time
      ? `${d}T${deadline.due_time.replace(':', '')}00/${d}T${(parseInt(deadline.due_time.split(':')[0]) + 1).toString().padStart(2, '0')}${deadline.due_time.split(':')[1] || '00'}00`
      : `${d}/${d}`;
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${dates}&details=${details}&location=${loc}&ctz=Asia/Kolkata`;
  };

  const buildOutlookWebUrl = () => {
    const subject = encodeURIComponent(deadline.title);
    const body = encodeURIComponent(
      `${deadline.title}\n\nSource: ${deadline.source_doc} (Page ${deadline.source_page || 1})\nStatus: ${workflowStatus}\n\n${deadline.description || ''}`
    );
    const loc = encodeURIComponent(`Source: ${deadline.source_doc} (Page ${deadline.source_page || 1})`);
    return `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${subject}&body=${body}&location=${loc}&startdt=${deadline.due_date}&allday=${!deadline.due_time}`;
  };

  const StatusIcon = statusBadgeConfig.icon;

  return (
    <div className={`relative rounded-2xl border transition-all duration-200 overflow-hidden ${
      isConfirmed
        ? workflowStatus === 'done'
          ? 'bg-[#0A1220] border-emerald-500/30 shadow-md shadow-emerald-950/20'
          : workflowStatus === 'inprogress'
          ? 'bg-[#0E1528] border-indigo-500/40 shadow-lg shadow-indigo-950/25 ring-1 ring-indigo-500/20'
          : 'bg-[#0E1528] border-white/10 shadow-lg shadow-black/20'
        : 'bg-[#0A0F1D] border-amber-500/20 hover:border-amber-500/40'
    }`}>
      {/* Top Banner & Badges */}
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${confidenceBadge.bg}`}>
              {deadline.confidence === 'low' && <AlertTriangle className="w-3 h-3 text-rose-400" />}
              {confidenceBadge.label}
            </span>

            {isConfirmed ? (
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusBadgeConfig.bg}`}>
                <StatusIcon className="w-3 h-3" />
                <span>{statusBadgeConfig.label}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 border border-amber-500/30 text-amber-300">
                Pending Review
              </span>
            )}

            {deadline.synced_to_google && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
                <Globe className="w-3 h-3" /> In Google Calendar
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <FileText className="w-3.5 h-3.5 text-indigo-400" />
            <span className="font-medium text-slate-300 truncate max-w-[180px]" title={deadline.source_doc}>
              {deadline.source_doc}
            </span>
            {deadline.source_page && (
              <span className="px-1.5 py-0.2 bg-white/5 rounded text-[10px] text-slate-400 font-mono">
                P.{deadline.source_page}
              </span>
            )}
          </div>
        </div>

        {/* Low Confidence Warning Callout */}
        {deadline.confidence === 'low' && deadline.warning && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-2.5 text-xs text-rose-300">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-semibold block text-rose-200">Attention Required:</span>
              <span>{deadline.warning} Please verify and edit the date below.</span>
            </div>
          </div>
        )}

        {/* Content: Edit Mode vs Display Mode */}
        {isEditing ? (
          <div className="space-y-3 py-1">
            <div>
              <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono block mb-1">
                Deadline Title
              </label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-[#131B2E] border border-indigo-500/40 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono block mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full bg-[#131B2E] border border-indigo-500/40 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono block mb-1">
                  Time (Optional)
                </label>
                <input
                  type="time"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="w-full bg-[#131B2E] border border-indigo-500/40 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-sm"
              >
                Save Changes
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-start justify-between gap-3">
              <h3 className={`text-base font-semibold leading-snug ${
                workflowStatus === 'done' ? 'line-through text-slate-400' : 'text-white'
              }`}>
                {deadline.title}
              </h3>
              <button
                onClick={() => setIsEditing(true)}
                className="text-slate-400 hover:text-indigo-300 p-1 rounded hover:bg-white/5 transition-colors shrink-0"
                title="Edit title or date"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Date & Time Highlights */}
            <div className="flex flex-wrap items-center gap-4 mt-2.5 text-xs">
              <div className="flex items-center gap-1.5 text-indigo-300 font-medium bg-indigo-600/10 px-2.5 py-1 rounded-lg border border-indigo-500/20">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                <span>{deadline.due_date}</span>
              </div>
              {deadline.due_time ? (
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{deadline.due_time} ({deadline.timezone || 'Asia/Kolkata'})</span>
                </div>
              ) : (
                <span className="text-slate-500 italic text-[11px]">All Day</span>
              )}
            </div>

            {/* Excerpt / Raw Snippet */}
            {(deadline.raw_snippet || deadline.description) && (
              <div className="mt-3 p-2.5 rounded-xl bg-black/30 border border-white/5 text-xs text-slate-300 font-sans leading-relaxed">
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500 block mb-1">
                  Excerpt / Notes:
                </span>
                <p className="italic text-slate-300 line-clamp-2">
                  "{deadline.raw_snippet || deadline.description}"
                </p>
              </div>
            )}
          </div>
        )}

        {/* Workflow Status Selector (To Do | In Progress | Done) */}
        {isConfirmed && !isEditing && (
          <div className="mt-4 pt-3 border-t border-white/8 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Status:
              </span>
            </div>

            <div className="inline-flex rounded-lg bg-[#080C16] p-0.5 border border-white/10 text-xs">
              <button
                onClick={() => onUpdateStatus?.(deadline.id, 'todo')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                  workflowStatus === 'todo'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Mark as To Do"
              >
                <Circle className="w-2.5 h-2.5" />
                <span>To Do</span>
              </button>
              <button
                onClick={() => onUpdateStatus?.(deadline.id, 'inprogress')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                  workflowStatus === 'inprogress'
                    ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Mark as In Progress"
              >
                <Clock className="w-2.5 h-2.5" />
                <span>In Progress</span>
              </button>
              <button
                onClick={() => onUpdateStatus?.(deadline.id, 'done')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                  workflowStatus === 'done'
                    ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Mark as Completed"
              >
                <Check className="w-2.5 h-2.5" />
                <span>Done</span>
              </button>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        {!isEditing && (
          <div className="mt-4 pt-3 border-t border-white/8 flex flex-wrap items-center justify-between gap-2">
            {!isConfirmed ? (
              // Candidate Actions: Edit, Ignore, Confirm
              <div className="flex items-center justify-between w-full">
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-3 py-1.5 rounded-lg hover:bg-white/5 text-xs font-medium text-slate-300 flex items-center gap-1.5 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={onIgnore}
                    className="px-3 py-1.5 rounded-lg hover:bg-rose-500/10 text-xs font-medium text-slate-400 hover:text-rose-300 transition-colors"
                  >
                    Ignore
                  </button>
                  <button
                    onClick={handleConfirmDirect}
                    className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all active:scale-95"
                  >
                    <Check className="w-3.5 h-3.5" /> Add to Deadlines
                  </button>
                </div>
              </div>
            ) : (
              // Confirmed Actions: Calendar Links, Email, Sync, Delete
              <div className="flex flex-wrap items-center justify-between w-full gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Google Calendar Web Link */}
                  <a
                    href={buildGoogleWebUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
                    title="Open in Google Calendar"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
                    <span>Google Calendar</span>
                  </a>

                  {/* Outlook Web Link */}
                  <a
                    href={buildOutlookWebUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
                    title="Open in Outlook Calendar"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                    <span>Outlook</span>
                  </a>

                  {/* Email Reminder Button */}
                  <button
                    onClick={() => {
                      setShowEmailPrompt(!showEmailPrompt);
                      setEmailStatusMsg(null);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
                    title="Send email reminder"
                  >
                    <Mail className="w-3.5 h-3.5 text-purple-400" />
                    <span>Send Email</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {/* Sync to College Deadlines secondary calendar */}
                  {googleConnected && (
                    <button
                      onClick={handleSyncToGoogleCalendar}
                      disabled={isSyncingGoogle}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all shadow-sm ${
                        deadline.synced_to_google
                          ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                      }`}
                      title="Sync to Google Calendar"
                    >
                      {isSyncingGoogle ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : deadline.synced_to_google ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Globe className="w-3.5 h-3.5" />
                      )}
                      <span>{deadline.synced_to_google ? 'Synced' : 'Sync to Google'}</span>
                    </button>
                  )}

                  {/* Delete / Remove */}
                  {onDelete && (
                    <button
                      onClick={() => onDelete(deadline.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Delete deadline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Email Dispatch Drawer */}
        {showEmailPrompt && (
          <div className="w-full mt-3 p-3.5 rounded-xl bg-[#131B2E] border border-white/10 space-y-2.5 animate-in fade-in duration-150">
            <div className="flex flex-wrap items-center gap-2">
              <Mail className="w-4 h-4 text-purple-400 shrink-0" />
              <span className="text-xs text-slate-300 font-medium">Recipient:</span>
              <input
                type="email"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                placeholder="your.email@example.com"
                className="flex-1 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:ring-1 focus:ring-purple-400 min-w-[180px]"
              />
              <button
                onClick={handleTriggerEmail}
                disabled={isSendingEmail}
                className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-medium text-white flex items-center gap-1.5 transition-colors shadow-sm"
                title="Send reminder via server SMTP"
              >
                {isSendingEmail ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Send via SMTP</span>
              </button>

              <a
                href={buildMailtoUrl()}
                className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors border border-white/10"
                title="Launch default mail app (works immediately without server SMTP)"
              >
                <ExternalLink className="w-3.5 h-3.5 text-purple-300" />
                <span>Open in Mail App</span>
              </a>

              <button
                onClick={() => setShowEmailPrompt(false)}
                className="p-1 text-slate-400 hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {emailStatusMsg && (
              <div className={`p-2 rounded-lg text-xs flex items-center gap-2 ${
                emailStatusMsg.type === 'success'
                  ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                  : emailStatusMsg.type === 'error'
                  ? 'bg-rose-500/15 border border-rose-500/30 text-rose-300'
                  : 'bg-indigo-500/15 border border-indigo-500/30 text-indigo-300'
              }`}>
                {emailStatusMsg.type === 'success' && <Check className="w-3.5 h-3.5 shrink-0" />}
                {emailStatusMsg.type === 'error' && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                <span>{emailStatusMsg.text}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
