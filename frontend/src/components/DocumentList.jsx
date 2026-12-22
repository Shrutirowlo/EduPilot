import React, { useState } from 'react';
import {
  FileText,
  FileSpreadsheet,
  FileCode,
  FileImage,
  Trash2,
  Eye,
  History,
  Search,
  UploadCloud,
  CheckCircle2,
  Layers
} from 'lucide-react';

export default function DocumentList({
  documents,
  onOpenUpload,
  onSelectDoc,
  onDeleteDoc,
  userRole
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.title && doc.title.toLowerCase().includes(searchQuery.toLowerCase()));
    
    if (typeFilter === 'ALL') return matchesSearch;
    if (typeFilter === 'IMAGE') return matchesSearch && ['.png', '.jpg', '.jpeg', '.webp'].includes(doc.file_type);
    if (typeFilter === 'SPREADSHEET') return matchesSearch && ['.xlsx', '.xls', '.csv'].includes(doc.file_type);
    if (typeFilter === 'WORD') return matchesSearch && ['.docx', '.doc'].includes(doc.file_type);
    if (typeFilter === 'PDF') return matchesSearch && doc.file_type === '.pdf';
    if (typeFilter === 'TEXT') return matchesSearch && ['.txt', '.md'].includes(doc.file_type);
    return matchesSearch;
  });

  const getFileBadge = (type) => {
    switch (type) {
      case '.png':
      case '.jpg':
      case '.jpeg':
      case '.webp':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-[#1F2937] text-[#F3F6F9] border border-[#374151]">
            <FileImage className="w-3 h-3 text-[#E63946]" /> Image / OCR
          </span>
        );
      case '.xlsx':
      case '.xls':
      case '.csv':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-[#1F2937] text-[#8F9CAE] border border-[#374151]">
            <FileSpreadsheet className="w-3 h-3" /> Excel/CSV
          </span>
        );
      case '.docx':
      case '.doc':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-[#1F2937] text-[#8F9CAE] border border-[#374151]">
            <FileText className="w-3 h-3" /> Word Doc
          </span>
        );
      case '.pdf':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-[#1F2937] text-[#8F9CAE] border border-[#374151]">
            <FileText className="w-3 h-3" /> PDF
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-[#1F2937] text-[#8F9CAE] border border-[#374151]">
            <FileCode className="w-3 h-3" /> Text/MD
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#F3F6F9] tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#8F9CAE]" />
            Evidence Repository & Vector Store
          </h2>
          <p className="text-xs text-[#8F9CAE] mt-0.5">
            Ingested records, OCR visual scans, audited reports, and spreadsheets indexed for cross-examination.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenUpload}
            className="flex items-center gap-2 px-3.5 py-2 rounded bg-[#121820] hover:bg-[#1C2631] text-[#F3F6F9] border border-[#1F2937] text-xs font-medium transition-colors cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 text-[#8F9CAE]" />
            Upload Evidence / Image
          </button>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="p-4 rounded-lg border border-[#1F2937] bg-[#121820] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#8F9CAE]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents by filename, title, or keywords..."
            className="w-full pl-9 pr-4 py-2 rounded bg-[#0B0E14] border border-[#1F2937] text-xs text-[#F3F6F9] placeholder-[#8F9CAE] focus:outline-none focus:border-[#E63946]"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          {[
            { id: 'ALL', label: 'All Records' },
            { id: 'IMAGE', label: 'Images (OCR)' },
            { id: 'WORD', label: 'Word (.docx)' },
            { id: 'SPREADSHEET', label: 'Excel & CSV' },
            { id: 'PDF', label: 'PDF Documents' },
            { id: 'TEXT', label: 'Text & Markdown' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 rounded whitespace-nowrap transition-colors ${
                typeFilter === tab.id
                  ? 'bg-[#1F2937] text-[#F3F6F9] font-medium border border-[#374151]'
                  : 'text-[#8F9CAE] hover:text-[#F3F6F9] hover:bg-[#0B0E14]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Documents Table */}
      <div className="rounded-lg border border-[#1F2937] bg-[#121820] overflow-hidden shadow-lg">
        {filteredDocs.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded border border-[#1F2937] bg-[#0B0E14] flex items-center justify-center text-[#8F9CAE] mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-[#F3F6F9]">No documents found matching filters</p>
            <p className="text-xs text-[#8F9CAE] mt-1">Try adjusting your search query or upload new files.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#8F9CAE]">
              <thead className="bg-[#0B0E14] text-[#8F9CAE] font-mono border-b border-[#1F2937] text-[11px]">
                <tr>
                  <th className="px-5 py-3 font-medium">Record Identifier</th>
                  <th className="px-4 py-3 font-medium">Ingestion Format</th>
                  <th className="px-4 py-3 font-medium">Vector Chunks</th>
                  <th className="px-4 py-3 font-medium">File Size</th>
                  <th className="px-4 py-3 font-medium">Version Lineage</th>
                  <th className="px-4 py-3 font-medium">Ingested Date</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2937]/70">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[#1C2631]/40 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded bg-[#0B0E14] border border-[#1F2937] shrink-0 mt-0.5">
                          {getFileBadge(doc.file_type)}
                        </div>
                        <div>
                          <div className="font-medium text-[#F3F6F9] flex items-center gap-2">
                            {doc.name}
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400">
                              <CheckCircle2 className="w-3 h-3" /> Indexed
                            </span>
                          </div>
                          <p className="text-[11px] text-[#8F9CAE] mt-0.5 line-clamp-1">
                            {doc.title || doc.name}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      {getFileBadge(doc.file_type)}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-[#F3F6F9] font-mono text-[11px]">
                        <Layers className="w-3.5 h-3.5 text-[#8F9CAE]" />
                        {doc.chunk_count} chunks
                      </span>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-[#8F9CAE] font-mono text-[11px]">
                      {(doc.file_size / 1024).toFixed(1)} KB
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-[#0B0E14] text-[#F3F6F9] border border-[#1F2937]">
                        {doc.current_version || 'v1.0'}
                      </span>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-[#8F9CAE] font-mono text-[11px]">
                      {doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : 'N/A'}
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onSelectDoc(doc.id)}
                          className="p-1.5 rounded text-[#8F9CAE] hover:text-[#F3F6F9] hover:bg-[#1F2937] transition-colors"
                          title="Inspect Document Content & OCR"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onSelectDoc(doc.id)}
                          className="p-1.5 rounded text-[#8F9CAE] hover:text-[#F3F6F9] hover:bg-[#1F2937] transition-colors"
                          title="Version History & Rollbacks"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteDoc(doc.id)}
                          className="p-1.5 rounded text-[#8F9CAE] hover:text-[#E63946] hover:bg-[#E63946]/10 transition-colors"
                          title={userRole?.toLowerCase() === 'admin' ? "Delete Record" : "Admin role required to delete records"}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
