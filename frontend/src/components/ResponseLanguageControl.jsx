import React, { useState, useRef, useEffect } from 'react';
import { Globe, Check, ChevronDown, Sparkles } from 'lucide-react';

export const COMMON_RESPONSE_LANGUAGES = [
  { code: 'auto', name: 'Auto-detect', nativeName: 'Auto (Match Query)', badge: 'AUTO' },
  { code: 'en', name: 'English', nativeName: 'English', badge: 'EN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', badge: 'हिं' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', badge: 'म' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', badge: 'த' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', badge: 'తె' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', badge: 'বা' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', badge: 'ಕ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', badge: 'മ' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', badge: 'ગુ' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', badge: 'ਪੰ' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', badge: 'ES' },
  { code: 'fr', name: 'French', nativeName: 'Français', badge: 'FR' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', badge: 'DE' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', badge: 'AR' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', badge: 'PT' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', badge: 'JA' },
];

export default function ResponseLanguageControl({
  value = 'auto',
  onChange,
  compact = false
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
        setShowCustomInput(false);
      }
    };
    if (isOpen) {
      window.addEventListener('click', handleClickOutside);
    }
    return () => window.removeEventListener('click', handleClickOutside);
  }, [isOpen]);

  const activeOption = COMMON_RESPONSE_LANGUAGES.find(
    (l) => l.code === value || l.name.toLowerCase() === (value || '').toLowerCase()
  ) || {
    code: value,
    name: value,
    nativeName: value,
    badge: (value || 'CUSTOM').slice(0, 3).toUpperCase()
  };

  const handleSelect = (langCode) => {
    if (onChange) {
      onChange(langCode);
    }
    setIsOpen(false);
    setShowCustomInput(false);
  };

  const handleApplyCustom = (e) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (trimmed && onChange) {
      onChange(trimmed);
      setCustomInput('');
      setIsOpen(false);
      setShowCustomInput(false);
    }
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        className={`flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E1528] hover:bg-white/5 text-slate-200 text-xs font-medium transition-all shadow-sm ${
          compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
        }`}
        title="Select AI Response Language"
        aria-label="Select AI Response Language"
      >
        <Globe className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
        <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">Resp:</span>
        <span className="font-semibold text-indigo-200 truncate max-w-[90px]">
          {activeOption.code === 'auto' ? 'Auto' : activeOption.name}
        </span>
        <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute left-0 bottom-full mb-2 w-56 bg-[#12192F] border border-white/10 rounded-2xl shadow-2xl p-2 z-50 backdrop-blur-xl animate-in fade-in zoom-in-95">
          <div className="flex items-center justify-between px-2 py-1 border-b border-white/5 mb-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-indigo-400" />
              Response Language
            </span>
          </div>

          <div className="space-y-0.5 max-h-52 overflow-y-auto pr-0.5">
            {COMMON_RESPONSE_LANGUAGES.map((lang) => {
              const isSelected = value === lang.code || (value === 'auto' && lang.code === 'auto');
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleSelect(lang.code)}
                  className={`w-full flex items-center justify-between px-2 py-1.5 rounded-xl text-xs transition-colors ${
                    isSelected
                      ? 'bg-indigo-600/20 text-indigo-300 font-semibold border border-indigo-500/20'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-mono text-[9px] px-1 py-0.5 rounded bg-white/5 text-slate-400 shrink-0">
                      {lang.badge}
                    </span>
                    <span className="truncate">{lang.name}</span>
                    {lang.code !== 'auto' && (
                      <span className="text-[10px] text-slate-500 truncate">({lang.nativeName})</span>
                    )}
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-teal-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Custom language input */}
          <div className="mt-1.5 pt-1.5 border-t border-white/5">
            {!showCustomInput ? (
              <button
                type="button"
                onClick={() => setShowCustomInput(true)}
                className="w-full text-left px-2 py-1 text-[11px] text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                + Specify another language...
              </button>
            ) : (
              <form onSubmit={handleApplyCustom} className="flex gap-1.5 mt-1">
                <input
                  type="text"
                  autoFocus
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="e.g. Italian, Russian"
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!customInput.trim()}
                  className="px-2 py-1 text-xs bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg font-medium"
                >
                  Set
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
