import React, { useState } from 'react';
import { Calendar, Users, FileText, ArrowRight, Sparkles, Globe, ChevronDown } from 'lucide-react';
import { SiteContent, Language } from '../types.js';

interface NavbarProps {
  content?: SiteContent;
  language: string;
  languages: Language[];
  settings: Record<string, string>;
  onLanguageChange: (language: string) => void;
  onNavigateToForm: () => void;
  onNavigateToSchedule: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  content,
  language,
  languages,
  settings,
  onLanguageChange,
  onNavigateToForm,
  onNavigateToSchedule
}) => {
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const topStripVisible = content?.top_strip_visible !== 'false';
  const topStripText = content?.top_strip_text || 'Gujarat Board (GSEB) Class 12 Commerce — Complete Syllabus Batch 2026';
  const topStripBadge = content?.top_strip_badge || '100% Free Initiative';
  const brandName = content?.brand_name || 'SkillSchool';
  const navCtaText = content?.nav_cta_text || 'Join Free';
  const activeLanguages = languages.filter((item) => item.is_active !== 0);
  const showLanguageSwitcher = settings.language_switcher_enabled !== 'false' && activeLanguages.length >= 2;
  const selectedLanguage = activeLanguages.find((item) => item.code === language);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 transition-all">
      {/* Top micro banner */}
      {topStripVisible && (
        <div className="bg-[#3B82F6] text-white text-xs font-medium py-2 px-4 text-center flex items-center justify-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-[#FBBC05] animate-pulse"></span>
          <span>{topStripText}</span>
          <span className="hidden md:inline text-blue-100">• {topStripBadge}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo Lockup */}
        <div className="flex items-center gap-3">
          <a href="#" aria-label={brandName} className="shrink-0 hover:opacity-90 transition-opacity">
            <img
              src="/images/skillschool-logo.svg"
              alt={brandName}
              className="w-36 sm:w-40 h-auto max-h-12 object-contain"
            />
          </a>
        </div>

        {/* Desktop Nav items */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
          <a href="#what-you-get" className="hover:text-[#3B82F6] transition-colors flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            {content?.nav_what_you_get || 'What You Get'}
          </a>
          <button 
            onClick={onNavigateToSchedule}
            className="hover:text-[#3B82F6] transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-[#3B82F6]" />
            {content?.nav_class_schedule || 'Class Schedule'}
          </button>
          <a href="#faculty" className="hover:text-[#3B82F6] transition-colors flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#34A853]" />
            {content?.nav_faculty || 'Faculty'}
          </a>
          <a href="#resources" className="hover:text-[#3B82F6] transition-colors flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#EA4335]" />
            {content?.nav_study_material || 'Study Material'}
          </a>
        </nav>

        {/* Primary CTA Button (Admin button removed as requested) */}
        <div className="flex items-center gap-3">
          {showLanguageSwitcher && (
            <div className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={languageMenuOpen}
                onClick={() => setLanguageMenuOpen((open) => !open)}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Globe className="h-4 w-4 text-[#3B82F6]" />
                <span>{selectedLanguage?.native_name || selectedLanguage?.name || language}</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {languageMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Choose language"
                  className="absolute right-0 top-full z-50 mt-2 min-w-36 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
                >
                  {activeLanguages.map((item) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={item.code === language}
                      key={item.code}
                      onClick={() => {
                        onLanguageChange(item.code);
                        setLanguageMenuOpen(false);
                      }}
                      className={`block w-full px-3 py-2 text-left text-xs hover:bg-blue-50 ${
                        item.code === language ? 'font-bold text-[#3B82F6]' : 'text-slate-700'
                      }`}
                    >
                      {item.native_name}
                      {item.name !== item.native_name && <span className="ml-1.5 text-slate-400">({item.name})</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <button
            onClick={onNavigateToForm}
            className="hidden lg:flex bg-[#3B82F6] hover:bg-blue-600 active:scale-95 text-white font-semibold text-xs sm:text-sm px-4 sm:px-5 py-2.5 rounded-xl shadow-sm shadow-blue-500/25 transition-all items-center gap-2 group cursor-pointer"
          >
            <span>{navCtaText}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </header>
  );
};
