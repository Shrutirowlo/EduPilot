import React, { useState } from 'react';
import { History, Search, ShieldCheck, FileText, ArrowRight, UserCheck, AlertTriangle, RotateCcw } from 'lucide-react';

export default function AuditTrail({ auditLogs }) {
  const [search, setSearch] = useState('');
  const [filterAction, setFilterAction] = useState('ALL');

  const filteredLogs = auditLogs.filter((log) => {
    const matchesSearch =
      log.details.toLowerCase().includes(search.toLowerCase()) ||
      log.doc_name.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase());

    if (filterAction === 'ALL') return matchesSearch;
    return matchesSearch && log.action.includes(filterAction);
  });

  const getActionBadge = (action) => {
    if (action.includes('APPROVE')) {
      return (
        <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-emerald-950/30 text-emerald-400 border border-emerald-800/40">
          APPROVED
        </span>
      );
    }
    if (action.includes('REJECT')) {
      return (
        <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-[#E63946]/10 text-[#E63946] border border-[#E63946]/30">
          REJECTED
        </span>
      );
    }
    if (action.includes('ROLLBACK')) {
      return (
        <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-[#F59E0B]/10 text-[#F59E0B] border border-[#F59E0B]/30">
          ROLLBACK
        </span>
      );
    }
    if (action.includes('UPLOAD') || action.includes('INGEST')) {
      return (
        <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-[#1F2937] text-[#F3F6F9] border border-[#374151]">
          INGESTION
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-[#1F2937] text-[#8F9CAE] border border-[#374151]">
        {action}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#F3F6F9] tracking-tight flex items-center gap-2">
            <History className="w-5 h-5 text-[#8F9CAE]" />
            Audit Trail & Event Governance Log
          </h2>
          <p className="text-xs text-[#8F9CAE] mt-0.5">
            Immutable system record of document ingestions, proposed changes, admin approvals, and version rollbacks.
          </p>
        </div>

        <span className="text-xs font-mono text-[#8F9CAE] px-3 py-1.5 rounded bg-[#121820] border border-[#1F2937]">
          Total Events: <strong className="text-[#F3F6F9]">{auditLogs.length}</strong>
        </span>
      </div>

      {/* Search and Filters */}
      <div className="p-4 rounded-lg border border-[#1F2937] bg-[#121820] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#8F9CAE]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit trail by document, keyword, or actor..."
            className="w-full pl-9 pr-4 py-2 rounded bg-[#0B0E14] border border-[#1F2937] text-xs text-[#F3F6F9] placeholder-[#8F9CAE] focus:outline-none focus:border-[#E63946]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-mono">
          {[
            { id: 'ALL', label: 'All Events' },
            { id: 'APPROVE', label: 'Approvals' },
            { id: 'REJECT', label: 'Rejections' },
            { id: 'ROLLBACK', label: 'Rollbacks' },
            { id: 'UPLOAD', label: 'Uploads' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setFilterAction(item.id)}
              className={`px-3 py-1.5 rounded transition-colors ${
                filterAction === item.id
                  ? 'bg-[#1F2937] text-[#F3F6F9] font-medium border border-[#374151]'
                  : 'text-[#8F9CAE] hover:text-[#F3F6F9] hover:bg-[#0B0E14]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-lg border border-[#1F2937] bg-[#121820] shadow-lg overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-[#8F9CAE] text-xs font-mono">
            No audit records match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#8F9CAE]">
              <thead className="bg-[#0B0E14] text-[#8F9CAE] font-mono border-b border-[#1F2937] text-[11px]">
                <tr>
                  <th className="px-5 py-3 font-medium">Timestamp</th>
                  <th className="px-4 py-3 font-medium">Action Type</th>
                  <th className="px-4 py-3 font-medium">Document</th>
                  <th className="px-4 py-3 font-medium">Actor & Role</th>
                  <th className="px-5 py-3 font-medium">Event Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2937]/70">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#1C2631]/40 transition-colors">
                    <td className="px-5 py-3.5 whitespace-nowrap text-[#8F9CAE] font-mono text-[11px]">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {getActionBadge(log.action)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-medium text-[#F3F6F9]">
                      {log.doc_name}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-[#8F9CAE]">
                      <span className="font-mono text-[#F3F6F9]">{log.user_role}</span>
                    </td>
                    <td className="px-5 py-3.5 text-[#8F9CAE] leading-relaxed">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
