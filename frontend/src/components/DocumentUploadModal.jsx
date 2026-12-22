import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  File,
  FileImage,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Sparkles,
  Layers,
  Trash2
} from 'lucide-react';

const ALLOWED_EXTENSIONS = [
  '.pdf',
  '.docx',
  '.doc',
  '.xlsx',
  '.xls',
  '.csv',
  '.txt',
  '.md',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp'
];
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export default function DocumentUploadModal({
  isOpen,
  onClose,
  onUploadSuccess,
  userRole = 'Admin'
}) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState('Uploading');
  const [errorMessage, setErrorMessage] = useState(null);
  const inputRef = useRef(null);

  if (!isOpen) return null;

  const validateFiles = (files) => {
    const valid = [];
    const errors = [];

    for (const file of files) {
      const ext = '.' + file.name.split('.').pop().toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        errors.push(
          `'${file.name}' is unsupported. Supported: PDF, Word, Excel, CSV, Images (OCR), and Text.`
        );
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        errors.push(
          `'${file.name}' exceeds the 20MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB).`
        );
        continue;
      }
      valid.push(file);
    }

    if (errors.length > 0) {
      setErrorMessage(errors.join(' '));
    } else {
      setErrorMessage(null);
    }
    return valid;
  };

  const addFiles = (newFiles) => {
    const validated = validateFiles(newFiles);
    if (validated.length > 0) {
      setSelectedFiles((prev) => {
        const existingKeys = new Set(prev.map((f) => `${f.name}__${f.size}`));
        const fresh = validated.filter((f) => !existingKeys.has(`${f.name}__${f.size}`));
        return [...prev, ...fresh];
      });
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      addFiles(files);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      addFiles(files);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const removeFile = (indexToRemove) => {
    if (uploading) return;
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    if (selectedFiles.length <= 1) {
      setErrorMessage(null);
    }
  };

  const clearAllFiles = () => {
    if (uploading) return;
    setSelectedFiles([]);
    setErrorMessage(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;
    setUploading(true);
    setUploadProgress(15);
    setUploadStage(
      `Processing ${selectedFiles.length} document${selectedFiles.length > 1 ? 's' : ''} in parallel...`
    );
    setErrorMessage(null);

    try {
      let completedCount = 0;
      const total = selectedFiles.length;

      const uploadSingleFile = async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('user_role', userRole || 'Admin');

        let response;
        try {
          response = await fetch('/api/documents/upload', {
            method: 'POST',
            body: formData
          });
        } catch (netErr) {
          throw new Error(
            `Unable to connect to backend server for '${file.name}'. Verify backend is running on http://127.0.0.1:8005. Error: ${netErr.message}`
          );
        }

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.detail || `Upload failed for ${file.name} (Status ${response.status})`);
        }

        completedCount += 1;
        const progressPct = Math.min(95, Math.round(15 + (completedCount / total) * 80));
        setUploadProgress(progressPct);
        setUploadStage(`Indexed ${completedCount} of ${total} documents (${file.name} ready)...`);
        return await response.json().catch(() => ({}));
      };

      // Execute uploads concurrently for high throughput
      await Promise.all(selectedFiles.map((file) => uploadSingleFile(file)));

      setUploadProgress(100);
      setUploadStage('Indexing complete · All documents ready');

      setTimeout(() => {
        setUploading(false);
        setSelectedFiles([]);
        if (onUploadSuccess) onUploadSuccess();
        onClose();
      }, 700);
    } catch (err) {
      setErrorMessage(err.message || 'Extraction and indexing failed');
      setUploading(false);
    }
  };

  const getFilePreviewIcon = (fileName) => {
    const ext = '.' + fileName.split('.').pop().toLowerCase();
    if (['.xlsx', '.xls', '.csv'].includes(ext)) {
      return <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />;
    }
    if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
      return <FileImage className="w-4 h-4 text-purple-400 shrink-0" />;
    }
    return <File className="w-4 h-4 text-indigo-400 shrink-0" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="bg-[#0E1528] border border-white/10 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Upload Documents
              </h2>
              <p className="text-xs text-slate-400">
                Securely ingest into the intelligence knowledge repository
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={uploading}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Dropzone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
              dragActive
                ? 'border-indigo-500 bg-indigo-500/10'
                : 'border-white/15 hover:border-indigo-500/40 bg-[#080C16]/60 hover:bg-[#080C16]'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={ALLOWED_EXTENSIONS.join(',')}
              onChange={handleChange}
              className="hidden"
            />

            <div className="w-12 h-12 rounded-2xl bg-indigo-600/15 border border-indigo-500/25 flex items-center justify-center text-indigo-400 mx-auto mb-3 shadow-inner">
              <UploadCloud className="w-6 h-6" />
            </div>

            <div className="text-sm font-medium text-slate-200">
              Drag & drop your files here, or{' '}
              <span className="text-indigo-400 hover:underline">browse files</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3 text-[11px] font-mono text-slate-400">
              <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5">PDF</span>
              <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5">Scanned Documents</span>
              <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5">Images (OCR)</span>
              <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5">Tables/Spreadsheets</span>
              <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5">Text (.docx, .txt)</span>
            </div>
          </div>

          {/* Error Notice */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Selected Files Preview List with Delete Options */}
          {selectedFiles.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span className="uppercase tracking-wider">
                  Selected Documents ({selectedFiles.length})
                </span>
                {selectedFiles.length > 1 && (
                  <button
                    type="button"
                    onClick={clearAllFiles}
                    disabled={uploading}
                    className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 hover:underline transition-colors disabled:opacity-40"
                    title="Remove all selected files"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear all</span>
                  </button>
                )}
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {selectedFiles.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="group flex items-center justify-between p-2.5 rounded-xl bg-[#080C16] border border-white/8 hover:border-white/15 text-xs text-slate-200 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 truncate flex-1 min-w-0 mr-3">
                      {getFilePreviewIcon(file.name)}
                      <span className="truncate" title={file.name}>{file.name}</span>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-[11px] font-mono text-slate-500">
                        {file.size > 1024 * 1024
                          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
                          : `${(file.size / 1024).toFixed(0)} KB`}
                      </span>

                      {/* Option to delete / remove selected document */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFile(idx);
                        }}
                        disabled={uploading}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-40"
                        title={`Delete ${file.name} from selection`}
                        aria-label={`Remove ${file.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Staged Upload Progress Animation */}
          {uploading && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-indigo-300 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {uploadStage}
                </span>
                <span className="text-slate-400">{uploadProgress}%</span>
              </div>
              <div className="w-full bg-[#080C16] rounded-full h-2 overflow-hidden border border-white/5">
                <div
                  className="bg-gradient-to-r from-indigo-500 to-teal-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={onClose}
              disabled={uploading}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              onClick={handleUpload}
              disabled={selectedFiles.length === 0 || uploading}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 transition-all shadow-lg shadow-indigo-600/25 flex items-center gap-1.5"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>Upload & Index</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
