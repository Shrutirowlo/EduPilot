import React, { useState } from 'react';
import {
  X,
  Shield,
  ShieldCheck,
  User,
  Users,
  Lock,
  Key,
  CheckCircle2,
  AlertTriangle,
  Server,
  FileCode,
  Layers,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

export default function TeamAccessModal({ isOpen, onClose, currentRole, onSwitchRole }) {
  const [activeTab, setActiveTab] = useState('team'); // 'team' | 'security' | 'apis'

  // Pre-configured team roster demonstrating multi-tenant / enterprise role distribution
  const [teamMembers, setTeamMembers] = useState([
    { id: 'usr_1', name: 'Dr. Sarah Chen', email: 's.chen@acme-corp.internal', role: 'Admin', status: 'Active', lastActive: '2 mins ago', permissions: 'Full Governance & Approvals' },
    { id: 'usr_2', name: 'Marcus Vance', email: 'm.vance@acme-corp.internal', role: 'Admin', status: 'Active', lastActive: '1 hour ago', permissions: 'Full Governance & Approvals' },
    { id: 'usr_3', name: 'Elena Rostova', email: 'e.rostova@acme-corp.internal', role: 'Member', status: 'Active', lastActive: '3 hours ago', permissions: 'Read-Only Document Analysis' },
    { id: 'usr_4', name: 'Devon Miller', email: 'd.miller@acme-corp.internal', role: 'Member', status: 'Active', lastActive: 'Yesterday', permissions: 'Read-Only Document Analysis' }
  ]);

  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('Member');
  const [inviteSuccess, setInviteSuccess] = useState(null);

  if (!isOpen) return null;

  const handleInvite = (e) => {
    e.preventDefault();
    if (!newMemberEmail.trim()) return;

    const newMember = {
      id: `usr_${Date.now()}`,
      name: newMemberEmail.split('@')[0].replace('.', ' '),
      email: newMemberEmail.trim(),
      role: newMemberRole,
      status: 'Invited (Pending Confirmation)',
      lastActive: 'Just now',
      permissions: newMemberRole === 'Admin' ? 'Full Governance & Approvals' : 'Read-Only Document Analysis'
    };

    setTeamMembers([...teamMembers, newMember]);
    setInviteSuccess(`Invitation sent to ${newMemberEmail} with role: ${newMemberRole}`);
    setNewMemberEmail('');
    setTimeout(() => setInviteSuccess(null), 3500);
  };

  const adminCount = teamMembers.filter((m) => m.role === 'Admin').length;
  const memberCount = teamMembers.filter((m) => m.role === 'Member').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0E14]/85 backdrop-blur-md">
      <div className="w-full max-w-3xl bg-[#121820] border border-[#1F2937] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#1F2937] bg-[#0B0E14]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded border border-[#1F2937] bg-[#121820] text-[#F3F6F9]">
              <Shield className="w-5 h-5 text-[#E63946]" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-bold text-[#F3F6F9]">
                Access Control, Security & API Architecture
              </h3>
              <p className="text-xs text-[#8F9CAE] mt-0.5 font-mono">
                Role-Based Access Control (RBAC) · Security Safeguards · System API Catalog
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded text-[#8F9CAE] hover:text-[#F3F6F9] hover:bg-[#1F2937] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-6 border-b border-[#1F2937] bg-[#0B0E14]/60 text-xs font-mono">
          <button
            onClick={() => setActiveTab('team')}
            className={`px-4 py-3 flex items-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'team'
                ? 'border-[#E63946] text-[#F3F6F9] font-medium'
                : 'border-transparent text-[#8F9CAE] hover:text-[#F3F6F9]'
            }`}
          >
            <Users className="w-4 h-4 text-[#8F9CAE]" />
            Team Directory & Roles ({teamMembers.length})
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`px-4 py-3 flex items-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'security'
                ? 'border-[#E63946] text-[#F3F6F9] font-medium'
                : 'border-transparent text-[#8F9CAE] hover:text-[#F3F6F9]'
            }`}
          >
            <Lock className="w-4 h-4 text-[#8F9CAE]" />
            Security & Auth Design
          </button>

          <button
            onClick={() => setActiveTab('apis')}
            className={`px-4 py-3 flex items-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'apis'
                ? 'border-[#E63946] text-[#F3F6F9] font-medium'
                : 'border-transparent text-[#8F9CAE] hover:text-[#F3F6F9]'
            }`}
          >
            <Server className="w-4 h-4 text-[#8F9CAE]" />
            API Catalog (14 Endpoints)
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 min-h-0 bg-[#0B0E14] space-y-6">
          {/* TAB 1: TEAM DIRECTORY */}
          {activeTab === 'team' && (
            <div className="space-y-5">
              {/* Roster Summary Banner */}
              <div className="p-4 rounded border border-[#1F2937] bg-[#121820] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-mono text-[#8F9CAE] block mb-1">Total Organization Members</span>
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-serif font-bold text-[#F3F6F9]">{teamMembers.length} Members</span>
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#1F2937] text-[#8F9CAE]">
                      {adminCount} Admins · {memberCount} Members
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-[#8F9CAE]">Current Active Persona:</span>
                  <div className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#0B0E14] border border-[#1F2937] text-xs font-mono text-[#F3F6F9]">
                    {currentRole === 'Admin' ? <Shield className="w-3.5 h-3.5 text-[#E63946]" /> : <User className="w-3.5 h-3.5 text-[#8F9CAE]" />}
                    <span>{currentRole}</span>
                  </div>
                </div>
              </div>

              {/* Team Members List */}
              <div className="rounded border border-[#1F2937] bg-[#121820] overflow-hidden">
                <div className="px-4 py-2.5 bg-[#0B0E14] border-b border-[#1F2937] text-[11px] font-mono text-[#8F9CAE] flex items-center justify-between">
                  <span>Authorized Personnel Roster</span>
                  <span>Role & Privilege Matrix</span>
                </div>
                <div className="divide-y divide-[#1F2937]">
                  {teamMembers.map((member) => (
                    <div key={member.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full border border-[#1F2937] bg-[#0B0E14] flex items-center justify-center font-mono font-bold text-xs text-[#F3F6F9]">
                          {member.name.split(' ').map((n) => n[0]).join('')}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-[#F3F6F9]">{member.name}</span>
                            <span className="text-[10px] font-mono text-[#8F9CAE]">({member.email})</span>
                          </div>
                          <span className="text-[11px] font-mono text-[#8F9CAE] block mt-0.5">
                            Status: <strong className="text-emerald-400 font-normal">{member.status}</strong> · Last seen: {member.lastActive}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
                          member.role === 'Admin'
                            ? 'bg-[#E63946]/10 text-[#E63946] border border-[#E63946]/30'
                            : 'bg-[#1F2937] text-[#8F9CAE] border border-[#374151]'
                        }`}>
                          {member.role}
                        </span>
                        <span className="text-[11px] font-mono text-[#8F9CAE] hidden md:inline">
                          {member.permissions}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin Invite Member Form */}
              <div className="p-4 rounded border border-[#1F2937] bg-[#121820] space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif text-sm font-bold text-[#F3F6F9]">
                    Invite New Organization Member (Admin Only)
                  </h4>
                  <span className="text-[11px] font-mono text-[#8F9CAE]">Simulated Access Provisioning</span>
                </div>

                {inviteSuccess && (
                  <div className="p-2.5 rounded bg-emerald-950/20 border border-emerald-800/40 text-xs text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{inviteSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleInvite} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    placeholder="colleague@acme-corp.internal"
                    className="flex-1 p-2 rounded bg-[#0B0E14] border border-[#1F2937] text-xs text-[#F3F6F9] placeholder-[#8F9CAE] focus:outline-none focus:border-[#E63946]"
                  />
                  <select
                    value={newMemberRole}
                    onChange={(e) => setNewMemberRole(e.target.value)}
                    className="p-2 rounded bg-[#0B0E14] border border-[#1F2937] text-xs text-[#F3F6F9] focus:outline-none font-mono"
                  >
                    <option value="Member">Member (Read-Only)</option>
                    <option value="Admin">Admin (Full Control)</option>
                  </select>
                  <button
                    type="submit"
                    disabled={currentRole !== 'Admin'}
                    className="px-4 py-2 rounded bg-[#E63946] hover:bg-[#D93440] disabled:opacity-40 text-white text-xs font-semibold transition-colors shrink-0 cursor-pointer"
                  >
                    Add Member
                  </button>
                </form>
                {currentRole !== 'Admin' && (
                  <p className="text-[11px] text-[#E63946] font-mono">
                    Note: Switch to Admin role in the top header to invite or configure members.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SECURITY & AUTH EXPLANATION */}
          {activeTab === 'security' && (
            <div className="space-y-5 text-xs text-[#8F9CAE] leading-relaxed">
              {/* Question 1 Explanation: Demo Switcher vs Production Auth */}
              <div className="p-4 rounded border border-[#1F2937] bg-[#121820] space-y-2">
                <div className="flex items-center gap-2 text-[#F3F6F9] font-medium text-sm font-serif">
                  <Key className="w-4 h-4 text-[#E63946]" />
                  Why is there a password-free role switch right now?
                </div>
                <p>
                  During hackathons and live evaluations, requiring judges to register separate email accounts, verify passwords, and repeatedly log out/in creates unnecessary friction.
                </p>
                <p>
                  Therefore, a <strong className="text-[#F3F6F9]">Role Simulation Switcher</strong> was implemented in the frontend navigation to allow evaluators to immediately experience both personas:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded bg-[#0B0E14] border border-[#1F2937]">
                    <span className="font-mono text-[#F3F6F9] font-bold block mb-1">👑 Admin Persona</span>
                    Can upload/delete documents, propose document modifications, approve/reject changes, and rollback document versions.
                  </div>
                  <div className="p-3 rounded bg-[#0B0E14] border border-[#1F2937]">
                    <span className="font-mono text-[#8F9CAE] font-bold block mb-1">👤 Member Persona</span>
                    Can ask questions, analyze documents, view citations, and inspect proposals. Rejections/approvals return <code className="text-[#E63946]">HTTP 403 Forbidden</code>.
                  </div>
                </div>
              </div>

              {/* Question 2 Explanation: Production Security Architecture */}
              <div className="p-4 rounded border border-[#1F2937] bg-[#121820] space-y-3">
                <div className="flex items-center gap-2 text-[#F3F6F9] font-medium text-sm font-serif">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Security Measures Implemented in EduMind AI
                </div>

                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#1F2937] text-[#F3F6F9] flex items-center justify-center font-mono text-[10px] shrink-0 mt-0.5">1</span>
                    <div>
                      <strong className="text-[#F3F6F9] block">Backend RBAC Enforcement (Role-Based Access Control)</strong>
                      Frontend buttons are not the only barrier. Critical backend routes (<code className="font-mono text-[11px] text-[#F3F6F9]">/api/admin/proposals/{'{id}'}/review</code>, <code className="font-mono text-[11px] text-[#F3F6F9]">/api/documents/{'{id}'} DELETE</code>, and <code className="font-mono text-[11px] text-[#F3F6F9]">/api/admin/documents/{'{id}'}/rollback</code>) enforce role verification and raise <code className="font-mono text-[11px] text-[#E63946]">HTTP 403 Forbidden</code> if a non-admin attempts to execute them.
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#1F2937] text-[#F3F6F9] flex items-center justify-center font-mono text-[10px] shrink-0 mt-0.5">2</span>
                    <div>
                      <strong className="text-[#F3F6F9] block">Strict File Ingestion Whitelisting & Size Limits</strong>
                      Only allowed document and image MIME types (<code className="font-mono text-[11px] text-[#F3F6F9]">.pdf, .docx, .xlsx, .csv, .png, .jpg, .jpeg, .webp, .txt, .md</code>) are accepted. Executables (<code className="font-mono text-[11px] text-[#E63946]">.exe, .bat, .sh, .py, .js</code>) are rejected immediately. A strict 20MB file size limit prevents Denial of Service (DoS) memory exhaustion.
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#1F2937] text-[#F3F6F9] flex items-center justify-center font-mono text-[10px] shrink-0 mt-0.5">3</span>
                    <div>
                      <strong className="text-[#F3F6F9] block">Path Traversal & Injection Prevention</strong>
                      Uploaded files are assigned random UUID tokens on disk and isolated into a dedicated storage directory. Original filenames are never used directly as raw filesystem paths.
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#1F2937] text-[#F3F6F9] flex items-center justify-center font-mono text-[10px] shrink-0 mt-0.5">4</span>
                    <div>
                      <strong className="text-[#F3F6F9] block">Immutable Audit Log & Non-Repudiation</strong>
                      Every ingestion, modification proposal, approval, rejection, and rollback is recorded in an immutable event audit trail with actor name, role, timestamp, and details.
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#1F2937] text-[#F3F6F9] flex items-center justify-center font-mono text-[10px] shrink-0 mt-0.5">5</span>
                    <div>
                      <strong className="text-[#F3F6F9] block">Zero-Cloud Local OCR & API Key Confidentiality</strong>
                      Optical character recognition runs 100% locally on Windows using native Windows Media OCR without sending sensitive scanned documents to external cloud servers. Any user-supplied Gemini API keys are kept in client-side storage only.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: COMPLETE API CATALOG */}
          {activeTab === 'apis' && (
            <div className="space-y-4">
              <div className="p-3 bg-[#121820] border border-[#1F2937] rounded text-xs text-[#8F9CAE]">
                <strong className="text-[#F3F6F9]">EduMind AI API Infrastructure</strong>: 14 modular FastAPI REST endpoints, plus 2 native device/browser APIs, and 1 optional generative AI cloud endpoint.
              </div>

              <div className="space-y-2 text-xs font-mono">
                {[
                  { method: 'POST', path: '/api/documents/upload', desc: 'Multipart document/image upload with OCR extraction, validation, and chunking' },
                  { method: 'GET', path: '/api/documents', desc: 'Lists all active indexed documents with file types, chunk counts, and versions' },
                  { method: 'GET', path: '/api/documents/{doc_id}/content', desc: 'Retrieves full extracted text, vector chunks, and metadata for a document' },
                  { method: 'GET', path: '/api/documents/{doc_id}/file', desc: 'Streams original file (PDF, DOCX, XLSX, PNG) for direct visual preview' },
                  { method: 'DELETE', path: '/api/documents/{doc_id}', desc: 'Deletes document (RBAC: Admin permission strictly required)' },
                  { method: 'POST', path: '/api/chat', desc: 'RAG question-answering with citation grounding, dynamic chart detection, and conversation memory' },
                  { method: 'GET', path: '/api/conflicts', desc: 'Scans all chunks for cross-document numerical/statement contradictions' },
                  { method: 'GET', path: '/api/admin/proposals', desc: 'Lists pending and reviewed document modification proposals' },
                  { method: 'POST', path: '/api/admin/proposals', desc: 'Submits a change proposal with visual diff (RBAC: Admin only)' },
                  { method: 'POST', path: '/api/admin/proposals/{id}/review', desc: 'Approve or reject proposal; approves mint a new version (RBAC: Admin only)' },
                  { method: 'POST', path: '/api/admin/documents/{id}/rollback', desc: 'Rolls back a document to any prior version baseline (RBAC: Admin only)' },
                  { method: 'GET', path: '/api/admin/audit-logs', desc: 'Retrieves complete immutable system governance log' },
                  { method: 'GET', path: '/api/stats', desc: 'Retrieves dashboard metrics, conflict tallies, and file-type breakdowns' },
                  { method: 'POST', path: '/api/reset-samples', desc: 'Re-seeds sample demonstration documents including image OCR scans' }
                ].map((ep, idx) => (
                  <div key={idx} className="p-2.5 rounded bg-[#121820] border border-[#1F2937] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        ep.method === 'GET' ? 'bg-sky-950/40 text-sky-400 border border-sky-800/40' :
                        ep.method === 'POST' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/40' :
                        'bg-[#E63946]/20 text-[#E63946] border border-[#E63946]/40'
                      }`}>
                        {ep.method}
                      </span>
                      <span className="text-[#F3F6F9]">{ep.path}</span>
                    </div>
                    <span className="text-[11px] text-[#8F9CAE] font-sans sm:text-right">{ep.desc}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-[#1F2937] text-xs space-y-2">
                <span className="font-mono text-[#F3F6F9] block">Native Hardware & Browser APIs Integrated:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded bg-[#121820] border border-[#1F2937]">
                    <strong className="text-[#F3F6F9] block font-mono text-[11px]">Web Speech API</strong>
                    <span className="text-[#8F9CAE]">Browser-native speech recognition for voice queries with editable preview.</span>
                  </div>
                  <div className="p-2.5 rounded bg-[#121820] border border-[#1F2937]">
                    <strong className="text-[#F3F6F9] block font-mono text-[11px]">Windows Media OCR (winocr)</strong>
                    <span className="text-[#8F9CAE]">Windows Runtime computer vision engine for offline, on-device OCR on uploaded images.</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-[#1F2937] bg-[#0B0E14] flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded text-xs font-medium text-[#8F9CAE] hover:text-[#F3F6F9] hover:bg-[#121820] transition-colors"
          >
            Close Overview
          </button>
        </div>
      </div>
    </div>
  );
}
