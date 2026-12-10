import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/Navbar.js';
import { HeroSection } from './components/HeroSection.js';
import { WhatYouGet } from './components/WhatYouGet.js';
import { ScheduleSection } from './components/ScheduleSection.js';
import { FacultySection } from './components/FacultySection.js';
import { RecordedLearningSection } from './components/RecordedLearningSection.js';
import { LearningResourcesSection } from './components/LearningResourcesSection.js';
import { StudentInterestForm } from './components/StudentInterestForm.js';
import { EcosystemBridge } from './components/EcosystemBridge.js';
import { Footer } from './components/Footer.js';
import { AdminPanel } from './components/AdminPanel.js';
import { ClassModal } from './components/ClassModal.js';
import { fetchPublicData, getAdminToken } from './services/api.js';
import { SiteContent, Faculty, ClassSession, Language } from './types.js';
import { ArrowRight } from 'lucide-react';

export default function App() {
  const [content, setContent] = useState<SiteContent>({});
  const [language, setLanguage] = useState(() => localStorage.getItem('skillschool_language') || 'en');
  const [languages, setLanguages] = useState<Language[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [loading, setLoading] = useState(true);
  const dataLoadRequest = useRef(0);

  // Admin panel visibility
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);

  // Interactive Class Modal
  const [activeSessionModal, setActiveSessionModal] = useState<{
    session: ClassSession;
    mode: 'join' | 'recording';
  } | null>(null);

  // Form prefill values
  const [prefilledSubject, setPrefilledSubject] = useState<string>('All');
  const [prefilledTopic, setPrefilledTopic] = useState<string | undefined>(undefined);

  // Check URL pathname for /admin on mount & popstate
  useEffect(() => {
    const checkPath = () => {
      if (window.location.pathname.startsWith('/admin')) {
        setIsAdminOpen(true);
      }
    };
    checkPath();
    window.addEventListener('popstate', checkPath);
    return () => window.removeEventListener('popstate', checkPath);
  }, []);

  // Check if admin is currently logged in
  useEffect(() => {
    const token = getAdminToken();
    setIsAdminLoggedIn(!!token);
  }, [isAdminOpen]);

  // Load public data on mount
  const loadData = async (lang: string = language) => {
    const requestId = ++dataLoadRequest.current;
    try {
      const data = await fetchPublicData(lang);
      if (requestId !== dataLoadRequest.current) return;
      setContent(data.content || {});
      setFaculty(data.faculty || []);
      setSessions(data.sessions || []);
      setLanguages(data.languages || []);
      setSettings(data.settings || {});
      const defaultLanguage = data.languages?.find((item) => item.is_default === 1)?.code || 'en';
      if (!data.languages?.some((item) => item.code === lang && item.is_active !== 0)) {
        setLanguage(defaultLanguage);
      }
    } catch (err) {
      if (requestId === dataLoadRequest.current) {
        console.error('Failed to load initial data:', err);
      }
    } finally {
      if (requestId === dataLoadRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    localStorage.setItem('skillschool_language', language);
    document.documentElement.lang = language;
    loadData(language);
  }, [language]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleRemindMe = (subject: string, title: string) => {
    setPrefilledSubject(subject);
    setPrefilledTopic(title);
    scrollToSection('enroll');
  };

  const handleResourceClick = (resourceName: string) => {
    setPrefilledTopic(`Resource Access: ${resourceName}`);
    scrollToSection('enroll');
  };

  const handleOpenAdmin = () => {
    window.history.pushState(null, '', '/admin');
    setIsAdminOpen(true);
  };

  const handleCloseAdmin = () => {
    window.history.pushState(null, '', '/');
    setIsAdminOpen(false);
    const token = getAdminToken();
    setIsAdminLoggedIn(!!token);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans flex flex-col pb-20 lg:pb-0 selection:bg-blue-500 selection:text-white">
      {/* Navigation */}
      <Navbar
        content={content}
        language={language}
        languages={languages}
        settings={settings}
        onLanguageChange={setLanguage}
        onNavigateToForm={() => scrollToSection('enroll')}
        onNavigateToSchedule={() => scrollToSection('schedule')}
      />

      {/* Main Page Sections in exact requested order */}
      <main className="flex-1">
        {/* A. Hero */}
        <HeroSection
          content={content}
          language={language}
          onJoinClick={() => scrollToSection('enroll')}
          onScheduleClick={() => scrollToSection('schedule')}
        />

        {/* B. What You Get */}
        <WhatYouGet
          content={content}
          onViewScheduleClick={() => scrollToSection('schedule')}
        />

        {/* C. Live Class Schedule */}
        <ScheduleSection
          sessions={sessions}
          content={content}
          onRemindMe={handleRemindMe}
          onJoinLiveClass={(session) => setActiveSessionModal({ session, mode: 'join' })}
          onWatchRecording={(session) => setActiveSessionModal({ session, mode: 'recording' })}
        />

        {/* D. Faculty */}
        <FacultySection
          facultyList={faculty}
          content={content}
        />

        {/* E. Recorded Learning */}
        <RecordedLearningSection
          content={content}
          onJoinClick={() => scrollToSection('enroll')}
        />

        {/* F. Learning Resources */}
        <LearningResourcesSection
          content={content}
          onRegisterToDownload={handleResourceClick}
        />

        {/* G. Student Interest Form */}
        <StudentInterestForm
          content={content}
          prefilledSubject={prefilledSubject}
          prefilledTopic={prefilledTopic}
        />

        {/* H. Skill.College Ecosystem Bridge */}
        <EcosystemBridge
          content={content}
        />
      </main>

      {/* I. Final CTA & Footer */}
      <Footer
        content={content}
        onJoinClick={() => scrollToSection('enroll')}
        onOpenAdmin={handleOpenAdmin}
      />

      {!isAdminOpen && !activeSessionModal && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 pt-3 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-md pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
          <button
            type="button"
            onClick={() => scrollToSection('enroll')}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-500/25 transition-colors hover:bg-blue-600 active:scale-[0.99]"
          >
            <span>{content.nav_cta_text || 'Join Free'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Class Modal for Live & Recorded Classes */}
      {activeSessionModal && (
        <ClassModal
          session={activeSessionModal.session}
          mode={activeSessionModal.mode}
          onClose={() => setActiveSessionModal(null)}
          onEnroll={() => {
            setPrefilledSubject(activeSessionModal.session.subject);
            setPrefilledTopic(activeSessionModal.session.title);
            scrollToSection('enroll');
          }}
        />
      )}

      {/* Admin Panel (Full screen overlay with authentication & management) */}
      {isAdminOpen && (
        <AdminPanel
          onClose={handleCloseAdmin}
          onRefreshPublicData={() => loadData(language)}
        />
      )}
    </div>
  );
}
