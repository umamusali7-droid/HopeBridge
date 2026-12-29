import { useApp } from '../context/AppContext';
import type { LanguageCode } from '../types';

const LANG_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'hi', label: 'हिन्दी' },
];

export function LanguageSwitch({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useApp();

  return (
    <div
      className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#EAF3EE] border border-[#D9E6DF]"
      role="group"
      aria-label="Language selection"
    >
      {LANG_OPTIONS.map((opt) => (
        <button
          key={opt.code}
          type="button"
          onClick={() => setLanguage(opt.code)}
          className={`${
            compact ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-xs'
          } font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            language === opt.code
              ? 'bg-white text-[#18352D] shadow-xs'
              : 'text-[#526B62] hover:text-[#18352D]'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
