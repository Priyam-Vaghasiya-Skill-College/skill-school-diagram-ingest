import React, { useState, useEffect } from 'react';
import {
  Users, Calendar, FileText, Settings, ShieldCheck, LogOut, Search,
  Download, Plus, Edit, Trash2, Eye, EyeOff, Check, X, AlertCircle,
  RefreshCw, TrendingUp, Filter, ExternalLink, ArrowLeft, Lock, Save,
  Rocket, Copy, CheckCircle2, Database, Sparkles, Globe, BookOpen, User
} from 'lucide-react';
import {
  adminLogin, adminLogout, adminVerifyToken, adminGetStats,
  adminGetLeads, adminDownloadCsv, adminGetFaculty, adminSaveFaculty,
  adminDeleteFaculty, adminGetSessions, adminSaveSession, adminDeleteSession,
  adminGetSiteContent, adminUpdateSiteContent, adminUpdatePassword, getAdminToken,
  adminGetSchemaSql, adminGetLanguages, adminSaveLanguage, adminDeleteLanguage,
  adminGetSettings, adminUpdateSettings, adminGetSubjects, adminCreateSubject
} from '../services/api.js';
import { Faculty, ClassSession, Lead, AdminUser, SiteContent, Language, Subject } from '../types.js';
import { getSessionStatus } from '../sessionStatus.js';

interface AdminPanelProps {
  onClose: () => void;
  onRefreshPublicData: () => void;
}

type AdminTab = 'overview' | 'leads' | 'faculty' | 'sessions' | 'subjects' | 'content' | 'languages' | 'settings' | 'deploy';

export const AdminPanel: React.FC<AdminPanelProps> = ({ onClose, onRefreshPublicData }) => {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Active view tab
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Overview Stats
  const [stats, setStats] = useState<{
    totalLeads: number;
    todayLeads: number;
    subjectStats: { subject: string; count: number }[];
    upcomingSessions: number;
    facultyCount: number;
  } | null>(null);

  // Leads tab state
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadsTotal, setLeadsTotal] = useState(0);
  const [leadsPage, setLeadsPage] = useState(1);
  const [leadsLimit] = useState(15);
  const [leadsTotalPages, setLeadsTotalPages] = useState(1);
  const [leadsSearch, setLeadsSearch] = useState('');
  const [leadsSubject, setLeadsSubject] = useState('All');
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  // Faculty tab state
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [facultyModalOpen, setFacultyModalOpen] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState<Partial<Faculty> | null>(null);
  const [facultyLoading, setFacultyLoading] = useState(false);

  // Sessions tab state
  const [sessionsList, setSessionsList] = useState<ClassSession[]>([]);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<Partial<ClassSession> | null>(null);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [subjectSaving, setSubjectSaving] = useState(false);
  const [statusNow, setStatusNow] = useState(Date.now());

  // Website Content state
  const [contentSettings, setContentSettings] = useState<Record<string, string>>({});
  const [contentSaving, setContentSaving] = useState(false);
  const [contentSaveSuccess, setContentSaveSuccess] = useState(false);
  const [contentLang, setContentLang] = useState('en');
  const [languages, setLanguages] = useState<Language[]>([]);
  const [languageSettings, setLanguageSettings] = useState<Record<string, string>>({});
  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const [editingLanguage, setEditingLanguage] = useState<Partial<Language> | null>(null);
  const [languageSaving, setLanguageSaving] = useState(false);

  // Password Change state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMessage, setPwMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Deployment & Go Live state
  const [schemaSql, setSchemaSql] = useState<string>('');
  const [loadingSchema, setLoadingSchema] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedItem, setCopiedItem] = useState<string | null>(null);
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    supabaseProject: false,
    sqlExecuted: false,
    githubPushed: false,
    netlifyConnected: false,
    envVarsSaved: false,
    siteTested: false
  });

  const handleCopyText = (text: string, identifier: string) => {
    navigator.clipboard.writeText(text);
    setCopiedItem(identifier);
    setTimeout(() => setCopiedItem(null), 2500);
  };

  const loadSubjects = async () => {
    try {
      setSubjects(await adminGetSubjects());
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newSubjectName.trim();
    if (!name) return;
    setSubjectSaving(true);
    try {
      const subject = await adminCreateSubject(name);
      setSubjects((current) => [...current, subject].sort((a, b) => a.name.localeCompare(b.name)));
      setNewSubjectName('');
    } catch (err: any) {
      alert(err.message || 'Error creating subject');
    } finally {
      setSubjectSaving(false);
    }
  };

  const handleCopySchema = async () => {
    try {
      let sql = schemaSql;
      if (!sql) {
        setLoadingSchema(true);
        sql = await adminGetSchemaSql();
        setSchemaSql(sql);
      }
      navigator.clipboard.writeText(sql);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 3000);
    } catch (err: any) {
      alert('Could not copy schema automatically: ' + err.message);
    } finally {
      setLoadingSchema(false);
    }
  };

  const toggleChecklistItem = (key: string) => {
    setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Check existing session token on mount
  useEffect(() => {
    const verify = async () => {
      const token = getAdminToken();
      if (!token) {
        setCheckingAuth(false);
        return;
      }
      try {
        const admin = await adminVerifyToken();
        setAdminUser(admin);
      } catch {
        // invalid token
        setAdminUser(null);
      } finally {
        setCheckingAuth(false);
      }
    };
    verify();
  }, []);

  // When admin authenticated, load initial data
  useEffect(() => {
    if (adminUser) {
      loadStats();
      loadLeads();
      loadFaculty();
      loadSessions();
      loadSubjects();
      loadContent();
      loadLanguages();
      loadLanguageSettings();
    }
  }, [adminUser]);

  useEffect(() => {
    const timer = window.setInterval(() => setStatusNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);

    try {
      const res = await adminLogin(username, password);
      setAdminUser(res.admin);
    } catch (err: any) {
      setLoginError(err.message || 'Invalid administrator credentials');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await adminLogout();
    setAdminUser(null);
    onClose();
  };

  // Loaders
  const loadStats = async () => {
    try {
      const res = await adminGetStats();
      setStats(res);
    } catch (e) {
      console.error(e);
    }
  };

  const loadLeads = async (page = 1, search = leadsSearch, subject = leadsSubject) => {
    setLeadsLoading(true);
    try {
      const res = await adminGetLeads({
        page,
        limit: leadsLimit,
        search,
        subject: subject === 'All' ? undefined : subject
      });
      setLeads(res.leads);
      setLeadsTotal(res.total);
      setLeadsPage(res.page);
      setLeadsTotalPages(res.totalPages);
    } catch (e) {
      console.error(e);
    } finally {
      setLeadsLoading(false);
    }
  };

  const loadFaculty = async () => {
    setFacultyLoading(true);
    try {
      const list = await adminGetFaculty();
      setFacultyList(list);
    } catch (e) {
      console.error(e);
    } finally {
      setFacultyLoading(false);
    }
  };

  const loadSessions = async () => {
    setSessionsLoading(true);
    try {
      const list = await adminGetSessions();
      setSessionsList(list);
    } catch (e) {
      console.error(e);
    } finally {
      setSessionsLoading(false);
    }
  };

  const loadContent = async (lang: string = contentLang) => {
    try {
      const data = await adminGetSiteContent(lang);
      setContentSettings(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadLanguages = async () => {
    try {
      const list = await adminGetLanguages();
      setLanguages(list);
      if (!list.some((item) => item.code === contentLang)) {
        const defaultCode = list.find((item) => item.is_default === 1)?.code || 'en';
        setContentLang(defaultCode);
        await loadContent(defaultCode);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadLanguageSettings = async () => {
    try {
      setLanguageSettings(await adminGetSettings());
    } catch (err) {
      console.error(err);
    }
  };

  // Faculty Handlers
  const handleSaveFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFaculty || !editingFaculty.name || !editingFaculty.subject) return;

    try {
      await adminSaveFaculty(editingFaculty);
      setFacultyModalOpen(false);
      setEditingFaculty(null);
      await loadFaculty();
      onRefreshPublicData();
    } catch (err: any) {
      alert(err.message || 'Error saving faculty');
    }
  };

  const handleDeleteFaculty = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete faculty member "${name}"?`)) {
      try {
        await adminDeleteFaculty(id);
        await loadFaculty();
        onRefreshPublicData();
      } catch (err: any) {
        alert(err.message || 'Error deleting faculty');
      }
    }
  };

  const handleToggleFacultyVisibility = async (faculty: Faculty) => {
    const updated = { ...faculty, is_visible: faculty.is_visible === 1 ? 0 : 1 };
    await adminSaveFaculty(updated);
    await loadFaculty();
    onRefreshPublicData();
  };

  // Session Handlers
  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSession || !editingSession.title || !editingSession.subject || !editingSession.date) return;

    try {
      await adminSaveSession(editingSession);
      setSessionModalOpen(false);
      setEditingSession(null);
      await loadSessions();
      onRefreshPublicData();
    } catch (err: any) {
      alert(err.message || 'Error saving session');
    }
  };

  const handleDeleteSession = async (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete session "${title}"?`)) {
      try {
        await adminDeleteSession(id);
        await loadSessions();
        onRefreshPublicData();
      } catch (err: any) {
        alert(err.message || 'Error deleting session');
      }
    }
  };

  const handleToggleSessionVisibility = async (session: ClassSession) => {
    const updated = { ...session, is_visible: session.is_visible === 1 ? 0 : 1 };
    await adminSaveSession(updated);
    await loadSessions();
    onRefreshPublicData();
  };

  // Content Handlers
  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setContentSaving(true);
    setContentSaveSuccess(false);

    try {
      await adminUpdateSiteContent(contentLang, contentSettings);
      setContentSaveSuccess(true);
      onRefreshPublicData();
      setTimeout(() => setContentSaveSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to update content');
    } finally {
      setContentSaving(false);
    }
  };

  const handleSaveLanguage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLanguage?.code || !editingLanguage.name?.trim() || !editingLanguage.native_name?.trim()) return;
    setLanguageSaving(true);
    try {
      await adminSaveLanguage(editingLanguage, Boolean(editingLanguage.created_at));
      setLanguageModalOpen(false);
      setEditingLanguage(null);
      await loadLanguages();
    } catch (err: any) {
      alert(err.message || 'Failed to save language');
    } finally {
      setLanguageSaving(false);
    }
  };

  const handleToggleLanguage = async (language: Language) => {
    try {
      await adminSaveLanguage({ ...language, is_active: language.is_active === 1 ? 0 : 1 }, true);
      await loadLanguages();
      onRefreshPublicData();
    } catch (err: any) {
      alert(err.message || 'Failed to update language');
    }
  };

  const handleDeleteLanguage = async (language: Language) => {
    if (language.is_default || !confirm(`Delete ${language.name} and its translations?`)) return;
    try {
      await adminDeleteLanguage(language.code);
      const remainingLanguages = languages.filter((item) => item.code !== language.code);
      setLanguages(remainingLanguages);
      if (contentLang === language.code) {
        const defaultCode = remainingLanguages.find((item) => item.is_default === 1)?.code || 'en';
        setContentLang(defaultCode);
        await loadContent(defaultCode);
      }
      onRefreshPublicData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete language');
    }
  };

  const handleLanguageSwitcherToggle = async (enabled: boolean) => {
    const nextSettings = { ...languageSettings, language_switcher_enabled: String(enabled) };
    setLanguageSettings(nextSettings);
    try {
      await adminUpdateSettings({ language_switcher_enabled: String(enabled) });
      onRefreshPublicData();
    } catch (err: any) {
      setLanguageSettings(languageSettings);
      alert(err.message || 'Failed to update language settings');
    }
  };

  // Password Handler
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);

    if (newPw !== confirmPw) {
      setPwMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    if (newPw.length < 8) {
      setPwMessage({ type: 'error', text: 'Password must be at least 8 characters.' });
      return;
    }

    try {
      await adminUpdatePassword(currentPw, newPw);
      setPwMessage({ type: 'success', text: 'Admin password changed successfully!' });
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    } catch (err: any) {
      setPwMessage({ type: 'error', text: err.message || 'Failed to update password' });
    }
  };

  if (checkingAuth) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl flex items-center gap-3">
          <RefreshCw className="w-5 h-5 animate-spin text-[#3B82F6]" />
          <span className="text-sm font-medium text-slate-700">Verifying administrator security...</span>
        </div>
      </div>
    );
  }

  // Not logged in: Show Admin Authentication Gate
  if (!adminUser) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-md w-full p-7 sm:p-8 shadow-2xl relative border border-slate-100">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#3B82F6] flex items-center justify-center mx-auto mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="font-heading text-2xl font-black text-slate-900">
              Skill School Admin
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Restricted management area for authorized staff only.
            </p>
          </div>

          {loginError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Admin Username or Email
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3B82F6]"
                placeholder="admin@skillschool.in"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3B82F6]"
                placeholder="••••••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-[#3B82F6] hover:bg-blue-600 active:scale-98 disabled:opacity-60 text-white font-bold text-sm py-3 rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loginLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <span>Log In to Admin Panel</span>
              )}
            </button>
          </form>

          <div className="mt-5 text-center">
            <button
              onClick={onClose}
              className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              ← Back to Skill School website
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Admin Dashboard Layout
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-hidden">
      <div className="bg-slate-100 rounded-3xl w-full max-w-7xl h-[95vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        
        {/* Top App Header */}
        <div className="bg-white px-6 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#3B82F6] text-white flex items-center justify-center font-bold text-base">
              S
            </div>
            <div>
              <div className="font-heading font-extrabold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                <span>Skill School Admin Console</span>
                <span className="text-[10px] bg-blue-100 text-[#3B82F6] font-bold px-2 py-0.5 rounded-full">
                  Secure
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Logged in as <strong className="text-slate-700">{adminUser.username}</strong> ({adminUser.role})
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={onClose}
              className="text-xs text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View Website</span>
            </button>

            <button
              onClick={handleLogout}
              className="text-xs text-red-600 hover:text-red-700 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* Main Content Area with Navigation Sidebar */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Sidebar Navigation */}
          <aside className="w-48 sm:w-56 bg-white border-r border-slate-200 p-3 sm:p-4 flex flex-col gap-1 shrink-0 overflow-y-auto">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-blue-50 text-[#3B82F6] font-bold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <TrendingUp className="w-4 h-4 shrink-0" />
              <span>Overview</span>
            </button>

            <button
              onClick={() => { setActiveTab('leads'); loadLeads(); }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === 'leads'
                  ? 'bg-blue-50 text-[#3B82F6] font-bold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 shrink-0" />
                <span>Student Leads</span>
              </div>
              {stats && (
                <span className="text-[10px] bg-slate-100 text-slate-700 font-mono px-1.5 py-0.5 rounded-full">
                  {stats.totalLeads}
                </span>
              )}
            </button>

            <button
              onClick={() => { setActiveTab('sessions'); loadSessions(); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === 'sessions'
                  ? 'bg-blue-50 text-[#3B82F6] font-bold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Class Schedule</span>
            </button>

            <button
              onClick={() => { setActiveTab('subjects'); loadSubjects(); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === 'subjects'
                  ? 'bg-blue-50 text-[#3B82F6] font-bold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Subjects</span>
            </button>

            <button
              onClick={() => { setActiveTab('faculty'); loadFaculty(); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === 'faculty'
                  ? 'bg-blue-50 text-[#3B82F6] font-bold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Faculty Roster</span>
            </button>

            <button
              onClick={() => { setActiveTab('content'); loadContent(); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === 'content'
                  ? 'bg-blue-50 text-[#3B82F6] font-bold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Edit className="w-4 h-4 shrink-0" />
              <span>Website Content</span>
            </button>

            <button
              onClick={() => { setActiveTab('languages'); loadLanguages(); loadLanguageSettings(); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === 'languages'
                  ? 'bg-blue-50 text-[#3B82F6] font-bold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span>Languages</span>
            </button>

            <div className="my-2 border-t border-slate-100"></div>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-blue-50 text-[#3B82F6] font-bold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Security & Password</span>
            </button>

            <div className="my-2 border-t border-slate-100"></div>

            <button
              onClick={() => setActiveTab('deploy')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === 'deploy'
                  ? 'bg-[#3B82F6] text-white font-bold shadow-md shadow-blue-500/20'
                  : 'bg-blue-50/80 text-[#3B82F6] hover:bg-blue-100/70'
              }`}
            >
              <div className="flex items-center gap-2">
                <Rocket className="w-4 h-4 shrink-0" />
                <span>Go Live (Netlify)</span>
              </div>
              <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md ${
                activeTab === 'deploy' ? 'bg-white/20 text-white' : 'bg-[#3B82F6] text-white'
              }`}>
                Guide
              </span>
            </button>
          </aside>

          {/* Main Body View */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50">
            
            {/* TAB: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-heading text-xl font-bold text-slate-900">Campaign & Lead Overview</h2>
                  <p className="text-xs text-slate-500">Real-time enrollment activity for Gujarat Board Class 12 Commerce</p>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                    <span className="text-xs text-slate-500 font-medium">Total Registered Leads</span>
                    <div className="font-heading text-3xl font-black text-[#3B82F6] mt-2">
                      {stats ? stats.totalLeads : '—'}
                    </div>
                    <span className="text-[11px] text-emerald-600 font-semibold mt-1 inline-block">Verified via WhatsApp</span>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                    <span className="text-xs text-slate-500 font-medium">Today's Registrations</span>
                    <div className="font-heading text-3xl font-black text-[#34A853] mt-2">
                      {stats ? stats.todayLeads : '—'}
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1 inline-block">Since midnight</span>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                    <span className="text-xs text-slate-500 font-medium">Scheduled Classes</span>
                    <div className="font-heading text-3xl font-black text-amber-500 mt-2">
                      {sessionsList.length}
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1 inline-block">Active timetables</span>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                    <span className="text-xs text-slate-500 font-medium">Active Teachers</span>
                    <div className="font-heading text-3xl font-black text-purple-600 mt-2">
                      {facultyList.length}
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1 inline-block">Commerce specialists</span>
                  </div>
                </div>

                {/* Subject demand breakdown */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
                  <h3 className="font-heading text-sm font-bold text-slate-900 mb-4">
                    Student Subject Demand Breakdown
                  </h3>
                  {stats && stats.subjectStats.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {stats.subjectStats.map((item) => (
                        <div key={item.subject} className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 flex justify-between items-center">
                          <span className="text-xs font-semibold text-slate-700">{item.subject}</span>
                          <span className="text-xs font-mono font-bold bg-white text-[#3B82F6] px-2 py-0.5 rounded border border-slate-200">
                            {item.count} leads
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No subject inquiries recorded yet.</p>
                  )}
                </div>

                {/* Quick actions */}
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => { setActiveTab('leads'); loadLeads(); }}
                    className="bg-[#3B82F6] text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs hover:bg-blue-600 transition-colors"
                  >
                    Manage & Export Leads
                  </button>
                  <button
                    onClick={() => { setEditingSession({}); setSessionModalOpen(true); }}
                    className="bg-white text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
                  >
                    + Schedule New Class
                  </button>
                </div>
              </div>
            )}

            {/* TAB: LEADS MANAGEMENT */}
            {activeTab === 'leads' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-slate-900">Student Leads Management</h2>
                    <p className="text-xs text-slate-500">Total: {leadsTotal} registered students</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => adminDownloadCsv(leadsSearch, leadsSubject === 'All' ? undefined : leadsSubject)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                {/* Filters & Search */}
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3 items-center">
                  <div className="relative flex-1 w-full">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      placeholder="Search by student name, phone, city, or school..."
                      value={leadsSearch}
                      onChange={(e) => {
                        setLeadsSearch(e.target.value);
                        loadLeads(1, e.target.value, leadsSubject);
                      }}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#3B82F6] focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <select
                      value={leadsSubject}
                      onChange={(e) => {
                        setLeadsSubject(e.target.value);
                        loadLeads(1, leadsSearch, e.target.value);
                      }}
                      className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-hidden"
                    >
                      <option value="All">All Subjects</option>
                      <option value="Accountancy">Accountancy</option>
                      <option value="Economics">Economics</option>
                      <option value="Statistics">Statistics</option>
                      <option value="Business Studies">Business Studies</option>
                      <option value="English">English</option>
                    </select>
                  </div>
                </div>

                {/* Leads Table */}
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                  {leadsLoading ? (
                    <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-[#3B82F6]" />
                      <span>Loading leads...</span>
                    </div>
                  ) : leads.length === 0 ? (
                    <div className="p-10 text-center text-xs text-slate-400">
                      No leads match your search criteria.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-600">
                        <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider">
                          <tr>
                            <th className="px-4 py-3">Student Name</th>
                            <th className="px-4 py-3">WhatsApp Phone</th>
                            <th className="px-4 py-3">Subject Needed</th>
                            <th className="px-4 py-3">City / School</th>
                            <th className="px-4 py-3">Consent</th>
                            <th className="px-4 py-3">Registered At</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {leads.map((l) => (
                            <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                              <td className="px-4 py-3 font-semibold text-slate-900">
                                {l.full_name}
                              </td>
                              <td className="px-4 py-3 font-mono text-slate-800">
                                +91 {l.phone}
                              </td>
                              <td className="px-4 py-3">
                                <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-[#3B82F6] font-medium border border-blue-100">
                                  {l.subject || 'All Subjects'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-500">
                                {l.city || l.school_name ? (
                                  <div>
                                    <div className="font-medium text-slate-700">{l.city || '—'}</div>
                                    <div className="text-[10px] text-slate-400">{l.school_name}</div>
                                  </div>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                {l.whatsapp_consent === 1 ? (
                                  <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-[10px] font-bold">
                                    Consented
                                  </span>
                                ) : (
                                  <span className="text-slate-400 text-[10px]">No</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-slate-500 text-[11px]">
                                {new Date(l.created_at).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  onClick={() => setSelectedLead(l)}
                                  className="text-xs text-[#3B82F6] hover:underline font-semibold"
                                >
                                  View Details
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Pagination footer */}
                  {leadsTotalPages > 1 && (
                    <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
                      <div>
                        Page {leadsPage} of {leadsTotalPages}
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          disabled={leadsPage <= 1}
                          onClick={() => loadLeads(leadsPage - 1)}
                          className="px-2.5 py-1 bg-white border border-slate-200 rounded-md disabled:opacity-40"
                        >
                          Previous
                        </button>
                        <button
                          disabled={leadsPage >= leadsTotalPages}
                          onClick={() => loadLeads(leadsPage + 1)}
                          className="px-2.5 py-1 bg-white border border-slate-200 rounded-md disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: SESSIONS SCHEDULE */}
            {activeTab === 'sessions' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-slate-900">Live Class Schedule</h2>
                    <p className="text-xs text-slate-500">Manage timetable, status, faculty, and stream links</p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingSession({
                        date: new Date(Date.now() + 330 * 60 * 1000).toISOString().split('T')[0],
                        start_time: '18:00',
                        end_time: '19:15',
                        subject: '',
                        is_visible: 1,
                        display_order: 1
                      });
                      setSessionModalOpen(true);
                    }}
                    className="bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Session</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sessionsList.map((session) => {
                    const status = getSessionStatus(session.date, session.start_time, session.end_time, statusNow);
                    return (
                    <div key={session.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-[#3B82F6]">
                            {session.subject}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            status === 'Live Now'
                              ? 'bg-red-100 text-red-700 animate-pulse'
                              : status === 'Recording Available'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            {status}
                          </span>
                        </div>

                        <h4 className="font-heading text-sm font-bold text-slate-900 mb-1">{session.title}</h4>
                        <p className="text-xs text-slate-500 mb-3 line-clamp-2">{session.topic}</p>

                        <div className="text-xs text-slate-600 space-y-1 mb-4 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          <div>📅 <strong>Date:</strong> {session.date}</div>
                          <div>⏰ <strong>Time:</strong> {session.start_time} - {session.end_time}</div>
                          <div>👨‍🏫 <strong>Faculty:</strong> {session.faculty_name}</div>
                          {session.action_url && (
                            <div className="truncate">🔗 <strong>Link:</strong> {session.action_url}</div>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <button
                          onClick={() => handleToggleSessionVisibility(session)}
                          className={`text-xs flex items-center gap-1 font-medium ${
                            session.is_visible === 1 ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        >
                          {session.is_visible === 1 ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{session.is_visible === 1 ? 'Published' : 'Hidden'}</span>
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setEditingSession(session);
                              setSessionModalOpen(true);
                            }}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg"
                            title="Edit"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteSession(session.id, session.title)}
                            className="p-1.5 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB: SUBJECT MANAGEMENT */}
            {activeTab === 'subjects' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-heading text-xl font-bold text-slate-900">Manage Subjects</h2>
                  <p className="text-xs text-slate-500">Add subjects here to make them available in the class timetable.</p>
                </div>

                <form onSubmit={handleCreateSubject} className="flex flex-col sm:flex-row gap-2 max-w-xl">
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                    placeholder="Enter a subject name"
                    aria-label="New subject name"
                  />
                  <button
                    type="submit"
                    disabled={subjectSaving || !newSubjectName.trim()}
                    className="bg-[#3B82F6] hover:bg-blue-600 disabled:opacity-50 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    {subjectSaving ? 'Saving...' : 'Add Subject'}
                  </button>
                </form>

                <div className="flex flex-wrap gap-2">
                  {subjects.map((subject) => (
                    <span key={subject.name} className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700">
                      {subject.name}
                    </span>
                  ))}
                  {subjects.length === 0 && (
                    <p className="text-xs text-slate-500">No subjects have been added yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* TAB: FACULTY MANAGEMENT */}
            {activeTab === 'faculty' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-slate-900">Faculty Profiles</h2>
                    <p className="text-xs text-slate-500">Add and manage verified Gujarat Board educators</p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingFaculty({
                        is_visible: 1,
                        display_order: facultyList.length + 1
                      });
                      setFacultyModalOpen(true);
                    }}
                    className="bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Faculty</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {facultyList.map((fac) => (
                    <div key={fac.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between">
                      <div>
                        <div className="relative aspect-video rounded-xl bg-slate-100 overflow-hidden mb-3">
                          {fac.photo_url ? (
                            <img src={fac.photo_url} alt={fac.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-heading font-black text-slate-400">
                              {fac.name.charAt(0)}
                            </div>
                          )}
                          <span className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded">
                            {fac.subject}
                          </span>
                        </div>

                        <h4 className="font-heading text-sm font-bold text-slate-900">{fac.name}</h4>
                        <div className="text-[11px] font-semibold text-blue-600 mb-2">{fac.experience}</div>
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 mb-4">{fac.intro}</p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <button
                          onClick={() => handleToggleFacultyVisibility(fac)}
                          className={`text-xs flex items-center gap-1 font-medium ${
                            fac.is_visible === 1 ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        >
                          {fac.is_visible === 1 ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{fac.is_visible === 1 ? 'Visible' : 'Hidden'}</span>
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setEditingFaculty(fac);
                              setFacultyModalOpen(true);
                            }}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg"
                            title="Edit"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteFaculty(fac.id, fac.name)}
                            className="p-1.5 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: LANGUAGE MANAGEMENT */}
            {activeTab === 'languages' && (
              <div className="max-w-4xl space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-slate-900">Languages</h2>
                    <p className="text-xs text-slate-500">Manage supported website languages and translations.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLanguage({ is_active: 1, display_order: languages.length });
                      setLanguageModalOpen(true);
                    }}
                    className="bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl inline-flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" /> Add Language
                  </button>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Enable language switcher on website</div>
                    <p className="text-xs text-slate-500 mt-1">When disabled, visitors will only see the default language.</p>
                  </div>
                  <input
                    type="checkbox"
                    aria-label="Enable language switcher on website"
                    checked={languageSettings.language_switcher_enabled !== 'false'}
                    onChange={(event) => handleLanguageSwitcherToggle(event.target.checked)}
                    className="h-5 w-5 accent-blue-600"
                  />
                </div>

                <div className="overflow-hidden bg-white rounded-2xl border border-slate-200">
                  <div className="grid grid-cols-12 gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    <span className="col-span-5">Language</span>
                    <span className="col-span-2">Code</span>
                    <span className="col-span-2">Status</span>
                    <span className="col-span-3 text-right">Actions</span>
                  </div>
                  {languages.map((languageItem) => (
                    <div key={languageItem.code} className="grid grid-cols-12 items-center gap-3 border-b last:border-0 border-slate-100 px-4 py-3">
                      <div className="col-span-5">
                        <div className="text-sm font-semibold text-slate-800">{languageItem.native_name}</div>
                        <div className="text-[11px] text-slate-500">{languageItem.name}{languageItem.is_default ? ' · Default' : ''}</div>
                      </div>
                      <span className="col-span-2 font-mono text-xs text-slate-600">{languageItem.code}</span>
                      <label className="col-span-2 inline-flex items-center gap-2 text-xs text-slate-600">
                        <input
                          type="checkbox"
                          checked={languageItem.is_active === 1}
                          disabled={languageItem.is_default === 1}
                          onChange={() => handleToggleLanguage(languageItem)}
                          aria-label={`Enable ${languageItem.name}`}
                          className="accent-blue-600"
                        />
                        {languageItem.is_active === 1 ? 'Active' : 'Inactive'}
                      </label>
                      <div className="col-span-3 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => { setEditingLanguage(languageItem); setLanguageModalOpen(true); }}
                          className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg"
                          title={`Edit ${languageItem.name}`}
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        {!languageItem.is_default && (
                          <button
                            type="button"
                            onClick={() => handleDeleteLanguage(languageItem)}
                            className="p-1.5 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg"
                            title={`Delete ${languageItem.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {languageModalOpen && editingLanguage && (
                  <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                    <form onSubmit={handleSaveLanguage} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
                      <div>
                        <h3 className="font-heading text-lg font-bold text-slate-900">
                          {editingLanguage.created_at ? 'Edit Language' : 'Add Language'}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">Language codes use 2–8 lowercase letters.</p>
                      </div>
                      <label className="block text-xs font-bold text-slate-700">
                        Language code
                        <input
                          required
                          pattern="[a-z]{2,8}"
                          maxLength={8}
                          disabled={Boolean(editingLanguage.created_at)}
                          value={editingLanguage.code || ''}
                          onChange={(event) => setEditingLanguage({ ...editingLanguage, code: event.target.value })}
                          className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
                        />
                      </label>
                      <label className="block text-xs font-bold text-slate-700">
                        Name
                        <input
                          required
                          value={editingLanguage.name || ''}
                          onChange={(event) => setEditingLanguage({ ...editingLanguage, name: event.target.value })}
                          className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        />
                      </label>
                      <label className="block text-xs font-bold text-slate-700">
                        Native name
                        <input
                          required
                          value={editingLanguage.native_name || ''}
                          onChange={(event) => setEditingLanguage({ ...editingLanguage, native_name: event.target.value })}
                          className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        />
                      </label>
                      {!editingLanguage.is_default && (
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={editingLanguage.is_active !== 0}
                            onChange={(event) => setEditingLanguage({ ...editingLanguage, is_active: event.target.checked ? 1 : 0 })}
                            className="accent-blue-600"
                          />
                          Active on website
                        </label>
                      )}
                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => { setLanguageModalOpen(false); setEditingLanguage(null); }}
                          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={languageSaving}
                          className="rounded-xl bg-[#3B82F6] px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                        >
                          {languageSaving ? 'Saving…' : 'Save Language'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* TAB: WEBSITE CONTENT MANAGEMENT */}
            {activeTab === 'content' && (
              <form onSubmit={handleSaveContent} className="max-w-4xl space-y-6 pb-12">
                <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Editing language</label>
                  <select
                    value={contentLang}
                    onChange={(event) => {
                      setContentLang(event.target.value);
                      loadContent(event.target.value);
                    }}
                    className="w-full max-w-xs rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    {languages.map((languageItem) => (
                      <option key={languageItem.code} value={languageItem.code}>
                        {languageItem.native_name} ({languageItem.name}){languageItem.is_default ? ' - Default' : ''}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-slate-500">Untranslated content automatically falls back to English on the public site.</p>
                </div>
                <div className="flex items-center justify-between sticky top-0 bg-slate-50 py-3 z-10 border-b border-slate-200">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-slate-900">Website Content & Settings</h2>
                    <p className="text-xs text-slate-500">Edit every static headline, image, badge, card, and footer detail live</p>
                  </div>
                  <button
                    type="submit"
                    disabled={contentSaving}
                    className="bg-[#3B82F6] hover:bg-blue-600 active:scale-98 text-white text-xs font-bold px-5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-500/20 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{contentSaving ? 'Saving...' : 'Save All Changes'}</span>
                  </button>
                </div>

                {contentSaveSuccess && (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>All website content updated successfully! Public landing page updated.</span>
                  </div>
                )}

                {/* 1. TOP STRIP & NAVBAR */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h3 className="font-heading text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#3B82F6]"></span>
                    <span>1. Top Notification Banner & Brand Bar</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Top Banner Strip Text</label>
                      <input
                        type="text"
                        value={contentSettings.top_strip_text || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, top_strip_text: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Top Banner Badge / Accent</label>
                      <input
                        type="text"
                        value={contentSettings.top_strip_badge || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, top_strip_badge: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Show Top Banner Strip</label>
                      <select
                        value={contentSettings.top_strip_visible !== 'false' ? 'true' : 'false'}
                        onChange={(e) => setContentSettings({ ...contentSettings, top_strip_visible: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      >
                        <option value="true">Visible</option>
                        <option value="false">Hidden</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Brand Name</label>
                      <input
                        type="text"
                        value={contentSettings.brand_name || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, brand_name: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Brand Subtext / Parent Link Text</label>
                      <input
                        type="text"
                        value={contentSettings.brand_subtext || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, brand_subtext: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Navbar CTA Button Label</label>
                      <input
                        type="text"
                        value={contentSettings.nav_cta_text || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, nav_cta_text: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                  <div className="border-t border-slate-100 pt-4">
                    <h4 className="text-xs font-bold text-slate-800 mb-3">Navbar links</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        ['nav_what_you_get', 'What You Get'],
                        ['nav_class_schedule', 'Class Schedule'],
                        ['nav_faculty', 'Faculty'],
                        ['nav_study_material', 'Study Material']
                      ].map(([key, label]) => (
                        <label key={key} className="block text-xs font-semibold text-slate-700">
                          {label}
                          <input
                            type="text"
                            value={contentSettings[key] || ''}
                            onChange={(event) => setContentSettings({ ...contentSettings, [key]: event.target.value })}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2. HERO SECTION */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h3 className="font-heading text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#EA4335]"></span>
                    <span>2. Hero Section (Text, Value Props & Classroom Mockup Image)</span>
                  </h3>
                  
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Hero Badge / Pill</label>
                    <input
                      type="text"
                      value={contentSettings.hero_badge || ''}
                      onChange={(e) => setContentSettings({ ...contentSettings, hero_badge: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Hero Headline - Black Text</label>
                    <input
                      type="text"
                      value={contentSettings.hero_headline_primary || ''}
                      onChange={(e) => setContentSettings({ ...contentSettings, hero_headline_primary: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Hero Headline - Blue Gradient Text</label>
                    <input
                      type="text"
                      value={contentSettings.hero_headline_accent || ''}
                      onChange={(e) => setContentSettings({ ...contentSettings, hero_headline_accent: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">These two fields control the black and blue parts independently for this language.</p>
                  </div>

                  <details className="rounded-xl border border-slate-200 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-slate-600">Full headline fallback</summary>
                    <input
                      type="text"
                      value={contentSettings.hero_headline || ''}
                      onChange={(e) => setContentSettings({ ...contentSettings, hero_headline: e.target.value })}
                      className="mt-2 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">Used only when both separate headline fields above are empty.</p>
                  </details>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Hero Supporting Copy</label>
                    <textarea
                      rows={2}
                      value={contentSettings.hero_supporting || ''}
                      onChange={(e) => setContentSettings({ ...contentSettings, hero_supporting: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Checklist Item 1</label>
                      <input
                        type="text"
                        value={contentSettings.hero_check_1 || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, hero_check_1: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Checklist Item 2</label>
                      <input
                        type="text"
                        value={contentSettings.hero_check_2 || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, hero_check_2: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Checklist Item 3</label>
                      <input
                        type="text"
                        value={contentSettings.hero_check_3 || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, hero_check_3: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Checklist Item 4</label>
                      <input
                        type="text"
                        value={contentSettings.hero_check_4 || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, hero_check_4: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Primary CTA Button</label>
                      <input
                        type="text"
                        value={contentSettings.hero_primary_cta || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, hero_primary_cta: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Secondary CTA Button</label>
                      <input
                        type="text"
                        value={contentSettings.hero_secondary_cta || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, hero_secondary_cta: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Trust Badge 1</label>
                      <input
                        type="text"
                        value={contentSettings.hero_trust_badge_1 || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, hero_trust_badge_1: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Trust Badge 2</label>
                      <input
                        type="text"
                        value={contentSettings.hero_trust_badge_2 || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, hero_trust_badge_2: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  {/* Classroom Visual Mockup Settings */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                    <span className="text-xs font-bold text-slate-800 block">Classroom Interactive Visual & Images</span>
                    
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Classroom Background Image URL</label>
                      <div className="flex gap-2 items-center">
                        <input
                          type="url"
                          value={contentSettings.hero_classroom_image || ''}
                          onChange={(e) => setContentSettings({ ...contentSettings, hero_classroom_image: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                          placeholder="https://images.unsplash.com/..."
                        />
                        {contentSettings.hero_classroom_image && (
                          <img src={contentSettings.hero_classroom_image} alt="Preview" className="w-10 h-7 object-cover rounded border" />
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Classroom Title</label>
                        <input
                          type="text"
                          value={contentSettings.hero_classroom_title || ''}
                          onChange={(e) => setContentSettings({ ...contentSettings, hero_classroom_title: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Live Attendees Count</label>
                        <input
                          type="text"
                          value={contentSettings.hero_classroom_attendees || ''}
                          onChange={(e) => setContentSettings({ ...contentSettings, hero_classroom_attendees: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Teacher Spotlight Name</label>
                        <input
                          type="text"
                          value={contentSettings.hero_teacher_name || ''}
                          onChange={(e) => setContentSettings({ ...contentSettings, hero_teacher_name: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Teacher Spotlight Photo URL</label>
                        <div className="flex gap-2 items-center">
                          <input
                            type="url"
                            value={contentSettings.hero_teacher_image || ''}
                            onChange={(e) => setContentSettings({ ...contentSettings, hero_teacher_image: e.target.value })}
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                          />
                          {contentSettings.hero_teacher_image && (
                            <img src={contentSettings.hero_teacher_image} alt="Teacher" className="w-7 h-7 rounded-full object-cover border" />
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Teacher Spotlight Quote</label>
                      <input
                        type="text"
                        value={contentSettings.hero_teacher_quote || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, hero_teacher_quote: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Floating Guarantee Title</label>
                        <input
                          type="text"
                          value={contentSettings.hero_zero_cost_title || ''}
                          onChange={(e) => setContentSettings({ ...contentSettings, hero_zero_cost_title: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Floating Guarantee Subtitle</label>
                        <input
                          type="text"
                          value={contentSettings.hero_zero_cost_subtitle || ''}
                          onChange={(e) => setContentSettings({ ...contentSettings, hero_zero_cost_subtitle: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. WHAT YOU GET */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h3 className="font-heading text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#34A853]"></span>
                    <span>3. What You Get (4 Feature Cards)</span>
                  </h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Section Badge</label>
                      <input
                        type="text"
                        value={contentSettings.what_badge || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, what_badge: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Section Headline</label>
                      <input
                        type="text"
                        value={contentSettings.what_headline || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, what_headline: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Section Subheadline</label>
                      <input
                        type="text"
                        value={contentSettings.what_subheadline || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, what_subheadline: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    {[1, 2, 3, 4].map((num) => (
                      <div key={num} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-2">
                        <span className="font-bold text-slate-800">Card {num}</span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Card Title</label>
                            <input
                              type="text"
                              value={contentSettings[`what_card${num}_title`] || ''}
                              onChange={(e) => setContentSettings({ ...contentSettings, [`what_card${num}_title`]: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Benefit Tag</label>
                            <input
                              type="text"
                              value={contentSettings[`what_card${num}_benefit`] || ''}
                              onChange={(e) => setContentSettings({ ...contentSettings, [`what_card${num}_benefit`]: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Card Description</label>
                            <input
                              type="text"
                              value={contentSettings[`what_card${num}_desc`] || ''}
                              onChange={(e) => setContentSettings({ ...contentSettings, [`what_card${num}_desc`]: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4. SCHEDULE & FACULTY HEADERS */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h3 className="font-heading text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#FBBC05]"></span>
                    <span>4. Schedule & Faculty Headers</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Schedule Headline</label>
                      <input
                        type="text"
                        value={contentSettings.schedule_headline || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, schedule_headline: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Schedule Subheadline</label>
                      <input
                        type="text"
                        value={contentSettings.schedule_subheadline || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, schedule_subheadline: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Faculty Headline</label>
                      <input
                        type="text"
                        value={contentSettings.faculty_headline || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, faculty_headline: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Faculty Subheadline</label>
                      <input
                        type="text"
                        value={contentSettings.faculty_subheadline || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, faculty_subheadline: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* 5. RECORDED LEARNING SECTION */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h3 className="font-heading text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#3B82F6]"></span>
                    <span>5. Recorded Learning Section</span>
                  </h3>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Headline</label>
                    <input
                      type="text"
                      value={contentSettings.recorded_headline || ''}
                      onChange={(e) => setContentSettings({ ...contentSettings, recorded_headline: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Supporting Copy</label>
                    <textarea
                      rows={2}
                      value={contentSettings.recorded_supporting || ''}
                      onChange={(e) => setContentSettings({ ...contentSettings, recorded_supporting: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {[1, 2, 3].map((step) => (
                      <div key={step} className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                        <span className="text-xs font-bold text-slate-800">Step {step}</span>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Title</label>
                          <input
                            type="text"
                            value={contentSettings[`recorded_step${step}_title`] || ''}
                            onChange={(e) => setContentSettings({ ...contentSettings, [`recorded_step${step}_title`]: e.target.value })}
                            className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Description</label>
                          <textarea
                            rows={2}
                            value={contentSettings[`recorded_step${step}_desc`] || ''}
                            onChange={(e) => setContentSettings({ ...contentSettings, [`recorded_step${step}_desc`]: e.target.value })}
                            className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Banner Title</label>
                      <input
                        type="text"
                        value={contentSettings.recorded_banner_title || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, recorded_banner_title: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Banner CTA Button</label>
                      <input
                        type="text"
                        value={contentSettings.recorded_banner_cta || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, recorded_banner_cta: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* 6. LEARNING RESOURCES SECTION */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h3 className="font-heading text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#EA4335]"></span>
                    <span>6. Learning Resources Section (4 Resource Cards)</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Section Headline</label>
                      <input
                        type="text"
                        value={contentSettings.resources_headline || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, resources_headline: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Section Subheadline</label>
                      <input
                        type="text"
                        value={contentSettings.resources_subheadline || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, resources_subheadline: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    {[1, 2, 3, 4].map((num) => (
                      <div key={num} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-2">
                        <span className="font-bold text-slate-800">Resource Card {num}</span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Title</label>
                            <input
                              type="text"
                              value={contentSettings[`res_card${num}_title`] || ''}
                              onChange={(e) => setContentSettings({ ...contentSettings, [`res_card${num}_title`]: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Tagline</label>
                            <input
                              type="text"
                              value={contentSettings[`res_card${num}_tag`] || ''}
                              onChange={(e) => setContentSettings({ ...contentSettings, [`res_card${num}_tag`]: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Badge</label>
                            <input
                              type="text"
                              value={contentSettings[`res_card${num}_badge`] || ''}
                              onChange={(e) => setContentSettings({ ...contentSettings, [`res_card${num}_badge`]: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Description</label>
                            <input
                              type="text"
                              value={contentSettings[`res_card${num}_desc`] || ''}
                              onChange={(e) => setContentSettings({ ...contentSettings, [`res_card${num}_desc`]: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 7. STUDENT INTEREST FORM */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h3 className="font-heading text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#34A853]"></span>
                    <span>7. Student Interest Form (Copy & Buttons)</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Form Badge</label>
                      <input
                        type="text"
                        value={contentSettings.form_badge || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, form_badge: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Form Headline</label>
                      <input
                        type="text"
                        value={contentSettings.form_headline || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, form_headline: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Form Supporting Text</label>
                      <input
                        type="text"
                        value={contentSettings.form_supporting || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, form_supporting: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Consent Checkbox Text</label>
                      <textarea
                        rows={2}
                        value={contentSettings.form_consent_text || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, form_consent_text: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Form Submit Button</label>
                      <input
                        type="text"
                        value={contentSettings.form_button_text || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, form_button_text: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Trust & Privacy Guarantee Line</label>
                      <input
                        type="text"
                        value={contentSettings.form_trust_text || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, form_trust_text: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* 8. ECOSYSTEM BRIDGE */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h3 className="font-heading text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#FBBC05]"></span>
                    <span>8. Skill.College Ecosystem Bridge</span>
                  </h3>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Bridge Headline</label>
                    <input
                      type="text"
                      value={contentSettings.bridge_headline || ''}
                      onChange={(e) => setContentSettings({ ...contentSettings, bridge_headline: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Bridge Copy</label>
                    <textarea
                      rows={2}
                      value={contentSettings.bridge_copy || ''}
                      onChange={(e) => setContentSettings({ ...contentSettings, bridge_copy: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Button Label</label>
                      <input
                        type="text"
                        value={contentSettings.bridge_link_text || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, bridge_link_text: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Destination URL</label>
                      <input
                        type="url"
                        value={contentSettings.bridge_link_url || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, bridge_link_url: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* 9. FINAL CTA & FOOTER */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h3 className="font-heading text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#3B82F6]"></span>
                    <span>9. Final CTA Banner & Footer Details</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Final Banner Headline</label>
                      <input
                        type="text"
                        value={contentSettings.final_cta_headline || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, final_cta_headline: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Final Banner Button Label</label>
                      <input
                        type="text"
                        value={contentSettings.final_cta_button || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, final_cta_button: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Final Banner Supporting Copy</label>
                      <input
                        type="text"
                        value={contentSettings.final_cta_supporting || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, final_cta_supporting: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Footer Brand Description</label>
                      <textarea
                        rows={2}
                        value={contentSettings.footer_brand_desc || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, footer_brand_desc: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Contact Email</label>
                      <input
                        type="email"
                        value={contentSettings.contact_email || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, contact_email: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Contact Phone</label>
                      <input
                        type="text"
                        value={contentSettings.contact_phone || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, contact_phone: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Contact Office Address</label>
                      <input
                        type="text"
                        value={contentSettings.contact_address || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, contact_address: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Group URL</label>
                      <input
                        type="url"
                        value={contentSettings.whatsapp_community_url || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, whatsapp_community_url: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Footer Copyright Text</label>
                      <input
                        type="text"
                        value={contentSettings.footer_copyright || ''}
                        onChange={(e) => setContentSettings({ ...contentSettings, footer_copyright: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    disabled={contentSaving}
                    className="bg-[#3B82F6] hover:bg-blue-600 text-white font-bold text-sm px-7 py-3 rounded-xl shadow-lg shadow-blue-500/25 flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{contentSaving ? 'Saving Changes...' : 'Save All Content'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB: SECURITY & SETTINGS */}
            {activeTab === 'settings' && (
              <div className="max-w-xl space-y-6">
                <div>
                  <h2 className="font-heading text-xl font-bold text-slate-900">Security & Credentials</h2>
                  <p className="text-xs text-slate-500">Update your administrator password and manage server security</p>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-5">
                  <h3 className="font-heading text-sm font-bold text-slate-900">Change Admin Password</h3>

                  {pwMessage && (
                    <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                      pwMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      {pwMessage.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                      <span>{pwMessage.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleChangePassword} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Current Password</label>
                      <input
                        type="password"
                        required
                        value={currentPw}
                        onChange={(e) => setCurrentPw(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#3B82F6]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">New Password (min 8 chars)</label>
                      <input
                        type="password"
                        required
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#3B82F6]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Confirm New Password</label>
                      <input
                        type="password"
                        required
                        value={confirmPw}
                        onChange={(e) => setConfirmPw(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#3B82F6]"
                      />
                    </div>

                    <button
                      type="submit"
                      className="bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
                    >
                      Update Password
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* TAB: GO LIVE & NETLIFY DEPLOYMENT */}
            {activeTab === 'deploy' && (
              <div className="max-w-4xl space-y-6">
                
                {/* Header Banner */}
                <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white p-6 rounded-3xl shadow-lg relative overflow-hidden">
                  <div className="relative z-10">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold backdrop-blur-xs mb-3">
                      <Rocket className="w-3.5 h-3.5" />
                      <span>Non-Technical Quick Launch Guide</span>
                    </div>
                    <h2 className="font-heading text-2xl font-black tracking-tight">
                      Launch Skill School Live on Netlify
                    </h2>
                    <p className="text-blue-100 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
                      Follow these 4 simple steps to connect your free Supabase database and launch your website to the world with free hosting and automatic HTTPS.
                    </p>
                  </div>
                  <div className="absolute right-4 -bottom-6 opacity-10 text-white pointer-events-none">
                    <Rocket className="w-48 h-48" />
                  </div>
                </div>

                {/* STEP 1: SUPABASE SETUP */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-sm shrink-0">
                        1
                      </div>
                      <div>
                        <h3 className="font-heading text-base font-bold text-slate-900">
                          Step 1: Set Up Your Free Supabase Database
                        </h3>
                        <p className="text-xs text-slate-500">
                          Supabase stores student lead registrations, class timetables, faculty profiles, and website text.
                        </p>
                      </div>
                    </div>

                    <a
                      href="https://supabase.com/dashboard"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-xl transition-colors shrink-0"
                    >
                      <span>Open Supabase</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-xs space-y-2.5 text-slate-700">
                    <div className="flex items-start gap-2">
                      <span className="font-bold text-slate-900 shrink-0">1.</span>
                      <span>Go to <strong>supabase.com</strong>, click <strong>"New project"</strong>, choose name <em>Skill School</em>, select region (e.g. <em>Mumbai</em> or <em>Singapore</em>), and click <strong>Create</strong>.</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="font-bold text-slate-900 shrink-0">2.</span>
                      <span>In the left sidebar, click <strong>"SQL Editor"</strong> (terminal icon <code>&gt;_</code>) &gt; click <strong>"+ New query"</strong>.</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="font-bold text-slate-900 shrink-0">3.</span>
                      <span>Click the blue button below to copy the complete database setup script, then paste it into Supabase and click <strong>"RUN"</strong> (bottom-right).</span>
                    </div>
                  </div>

                  <div className="pt-1 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleCopySchema}
                      disabled={loadingSchema}
                      className="bg-[#3B82F6] hover:bg-blue-600 active:scale-98 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer"
                    >
                      {copiedSql ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-300" />
                          <span>Copied to Clipboard! (Paste in Supabase)</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>{loadingSchema ? 'Loading SQL Script...' : 'Copy Supabase SQL Script (1-Click)'}</span>
                        </>
                      )}
                    </button>
                    <span className="text-[11px] text-slate-500">
                      Creates all 5 tables, security rules, and initial site content automatically.
                    </span>
                  </div>
                </div>

                {/* STEP 2: GITHUB SETUP */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-sm shrink-0">
                        2
                      </div>
                      <div>
                        <h3 className="font-heading text-base font-bold text-slate-900">
                          Step 2: Upload Your Code to GitHub
                        </h3>
                        <p className="text-xs text-slate-500">
                          Netlify connects to your GitHub repository to build and update your site automatically.
                        </p>
                      </div>
                    </div>

                    <a
                      href="https://github.com/new"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition-colors shrink-0"
                    >
                      <span>New GitHub Repo</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-xs space-y-2 text-slate-700">
                    <p>
                      Create a new repository named <strong>skill-school</strong> on your GitHub account. Then push this codebase to your repository using git or GitHub Desktop:
                    </p>
                    <div className="bg-slate-900 text-slate-100 p-3 rounded-xl font-mono text-[11px] space-y-0.5 overflow-x-auto">
                      <div>git add .</div>
                      <div>git commit -m "Skill School Launch"</div>
                      <div>git remote add origin https://github.com/&lt;your-username&gt;/skill-school.git</div>
                      <div>git push -u origin main</div>
                    </div>
                  </div>
                </div>

                {/* STEP 3: NETLIFY SETUP */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-blue-100 text-[#3B82F6] font-bold flex items-center justify-center text-sm shrink-0">
                        3
                      </div>
                      <div>
                        <h3 className="font-heading text-base font-bold text-slate-900">
                          Step 3: Connect to Netlify &amp; Add Environment Variables
                        </h3>
                        <p className="text-xs text-slate-500">
                          Netlify hosts the website and serverless API functions with a free HTTPS certificate.
                        </p>
                      </div>
                    </div>

                    <a
                      href="https://app.netlify.com/start"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl transition-colors shrink-0"
                    >
                      <span>Open Netlify</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="text-xs text-slate-700 space-y-2">
                    <p>
                      In Netlify, click <strong>"Add new site"</strong> &gt; <strong>"Import an existing project"</strong> &gt; select your <strong>GitHub repo</strong>.
                    </p>
                    <p className="font-semibold text-slate-800">
                      In the deployment screen, add these 4 Environment Variables:
                    </p>
                  </div>

                  {/* Environment Variables Copy Table */}
                  <div className="border border-slate-200 rounded-2xl overflow-hidden text-xs">
                    <div className="bg-slate-100 px-4 py-2.5 font-bold text-slate-700 grid grid-cols-12 gap-2">
                      <div className="col-span-4">Variable Name</div>
                      <div className="col-span-6">Where to Get It</div>
                      <div className="col-span-2 text-right">Action</div>
                    </div>

                    <div className="divide-y divide-slate-100 bg-white">
                      {/* Row 1 */}
                      <div className="px-4 py-3 grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-4 font-mono font-bold text-slate-900">
                          SUPABASE_URL
                        </div>
                        <div className="col-span-6 text-slate-600 text-[11px]">
                          Supabase &gt; Project Settings &gt; API &gt; <strong>Project URL</strong> (e.g. <code>https://xyz.supabase.co</code>)
                        </div>
                        <div className="col-span-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleCopyText('SUPABASE_URL', 'SUPABASE_URL')}
                            className="text-[11px] font-bold text-blue-600 hover:text-blue-800 px-2 py-1 rounded-md hover:bg-blue-50 inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedItem === 'SUPABASE_URL' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedItem === 'SUPABASE_URL' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Row 2 */}
                      <div className="px-4 py-3 grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-4 font-mono font-bold text-slate-900">
                          SUPABASE_ANON_KEY
                        </div>
                        <div className="col-span-6 text-slate-600 text-[11px]">
                          Supabase &gt; Project Settings &gt; API &gt; <strong>anon / public key</strong>
                        </div>
                        <div className="col-span-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleCopyText('SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY')}
                            className="text-[11px] font-bold text-blue-600 hover:text-blue-800 px-2 py-1 rounded-md hover:bg-blue-50 inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedItem === 'SUPABASE_ANON_KEY' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedItem === 'SUPABASE_ANON_KEY' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Row 3 */}
                      <div className="px-4 py-3 grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-4 font-mono font-bold text-slate-900">
                          SUPABASE_SERVICE_ROLE_KEY
                        </div>
                        <div className="col-span-6 text-slate-600 text-[11px]">
                          Supabase &gt; Project Settings &gt; API &gt; <strong>service_role secret key</strong>
                        </div>
                        <div className="col-span-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleCopyText('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SERVICE_ROLE_KEY')}
                            className="text-[11px] font-bold text-blue-600 hover:text-blue-800 px-2 py-1 rounded-md hover:bg-blue-50 inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedItem === 'SUPABASE_SERVICE_ROLE_KEY' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedItem === 'SUPABASE_SERVICE_ROLE_KEY' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Row 4 */}
                      <div className="px-4 py-3 grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-4 font-mono font-bold text-slate-900">
                          ADMIN_SESSION_SECRET
                        </div>
                        <div className="col-span-6 text-slate-600 text-[11px]">
                          Any secret 32-character string (used for securing login tokens)
                        </div>
                        <div className="col-span-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleCopyText('', 'ADMIN_SESSION_SECRET')}
                            className="text-[11px] font-bold text-blue-600 hover:text-blue-800 px-2 py-1 rounded-md hover:bg-blue-50 inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedItem === 'ADMIN_SESSION_SECRET' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedItem === 'ADMIN_SESSION_SECRET' ? 'Copied' : 'Copy Value'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    After adding the variables, click the blue <strong>"Deploy Site"</strong> button on Netlify. It will build and go live in about 60 seconds!
                  </p>
                </div>

                {/* STEP 4: VERIFICATION CHECKLIST */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-sm shrink-0">
                      4
                    </div>
                    <div>
                      <h3 className="font-heading text-base font-bold text-slate-900">
                        Step 4: Launch Verification Checklist
                      </h3>
                      <p className="text-xs text-slate-500">
                        Check off each item as you verify your live website.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    {[
                      { key: 'supabaseProject', label: 'Created free Supabase project & ran the SQL script' },
                      { key: 'githubPushed', label: 'Uploaded Skill School code to GitHub repository' },
                      { key: 'netlifyConnected', label: 'Connected GitHub repo to Netlify with the 4 environment variables' },
                      { key: 'siteTested', label: 'Opened live Netlify URL and submitted a test student registration' },
                      { key: 'adminTested', label: 'Logged into /admin with your secure administrator credentials' }
                    ].map(item => (
                      <div
                        key={item.key}
                        onClick={() => toggleChecklistItem(item.key)}
                        className={`p-3 rounded-2xl border text-xs flex items-center gap-3 cursor-pointer transition-all ${
                          checklist[item.key]
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 font-medium'
                            : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100/70'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 border ${
                          checklist[item.key]
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}>
                          {checklist[item.key] && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <span>{item.label}</span>
                      </div>
                    ))}
                  </div>

                  {/* Security Info Box */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-xs text-slate-700 flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-slate-900">Protected Server-Side Authentication</div>
                      <div className="mt-1 text-slate-600 text-[11px] leading-relaxed">
                        Authentication is verified strictly on the backend with scrypt hash and salt encryption. Passwords and credentials are never stored in client-side code or browser bundles.
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            )}

          </main>
        </div>

      </div>

      {/* LEAD DETAILS MODAL */}
      {selectedLead && (
        <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setSelectedLead(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-heading text-lg font-bold text-slate-900 mb-4">Lead Record Details</h3>
            
            <div className="space-y-3 text-xs text-slate-700">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Student Name:</span>
                <span className="font-bold text-slate-900">{selectedLead.full_name}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">WhatsApp Mobile:</span>
                <span className="font-mono font-bold text-slate-900">+91 {selectedLead.phone}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Subject Needed:</span>
                <span className="font-medium text-[#3B82F6]">{selectedLead.subject || 'All Subjects'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">City:</span>
                <span>{selectedLead.city || 'Not provided'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">School Name:</span>
                <span>{selectedLead.school_name || 'Not provided'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">WhatsApp Consent:</span>
                <span className="text-emerald-600 font-bold">{selectedLead.whatsapp_consent === 1 ? 'Yes (Confirmed)' : 'No'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">UTM Source / Campaign:</span>
                <span className="font-mono text-[11px]">{selectedLead.utm_source || 'direct'} / {selectedLead.utm_campaign || 'none'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Landing Page URL:</span>
                <span className="font-mono text-[11px] truncate max-w-xs">{selectedLead.landing_page || '/'}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Registration Timestamp:</span>
                <span className="font-mono">{new Date(selectedLead.created_at).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedLead(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-4 py-2 rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FACULTY EDIT/ADD MODAL */}
      {facultyModalOpen && editingFaculty && (
        <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              onClick={() => { setFacultyModalOpen(false); setEditingFaculty(null); }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-heading text-lg font-bold text-slate-900 mb-4">
              {editingFaculty.id ? 'Edit Faculty Member' : 'Add Faculty Member'}
            </h3>

            <form onSubmit={handleSaveFaculty} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editingFaculty.name || ''}
                  onChange={(e) => setEditingFaculty({ ...editingFaculty, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  placeholder="e.g. CA Darshan Shah"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={editingFaculty.subject || ''}
                  onChange={(e) => setEditingFaculty({ ...editingFaculty, subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  placeholder="e.g. Accountancy, Statistics"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Teaching Experience</label>
                <input
                  type="text"
                  value={editingFaculty.experience || ''}
                  onChange={(e) => setEditingFaculty({ ...editingFaculty, experience: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  placeholder="e.g. 14+ Years GSEB Teaching Experience"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Photo Image URL</label>
                <input
                  type="url"
                  value={editingFaculty.photo_url || ''}
                  onChange={(e) => setEditingFaculty({ ...editingFaculty, photo_url: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  placeholder="https://..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Short Introduction</label>
                <textarea
                  rows={3}
                  value={editingFaculty.intro || ''}
                  onChange={(e) => setEditingFaculty({ ...editingFaculty, intro: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  placeholder="Expert in..."
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="facVisible"
                  checked={editingFaculty.is_visible !== 0}
                  onChange={(e) => setEditingFaculty({ ...editingFaculty, is_visible: e.target.checked ? 1 : 0 })}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <label htmlFor="facVisible" className="text-xs font-semibold text-slate-700">
                  Visible on public website
                </label>
              </div>

              <div className="pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setFacultyModalOpen(false); setEditingFaculty(null); }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#3B82F6] text-white text-xs font-bold hover:bg-blue-600"
                >
                  Save Faculty
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SESSION EDIT/ADD MODAL */}
      {sessionModalOpen && editingSession && (
        <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => { setSessionModalOpen(false); setEditingSession(null); }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-heading text-lg font-bold text-slate-900 mb-4">
              {editingSession.id ? 'Edit Class Session' : 'Schedule New Class'}
            </h3>

            <form onSubmit={handleSaveSession} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Session Title</label>
                <input
                  type="text"
                  required
                  value={editingSession.title || ''}
                  onChange={(e) => setEditingSession({ ...editingSession, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  placeholder="e.g. Partnership Accounts — Masterclass"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Subject</label>
                  <select
                    required
                    value={editingSession.subject || ''}
                    onChange={(e) => setEditingSession({ ...editingSession, subject: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="">Select a subject</option>
                    {editingSession.subject && !subjects.some((subject) => subject.name === editingSession.subject) && (
                      <option value={editingSession.subject}>{editingSession.subject}</option>
                    )}
                    {subjects.map((subject) => (
                      <option key={subject.name} value={subject.name}>{subject.name}</option>
                    ))}
                  </select>
                </div>
                <p className="self-end pb-2 text-[11px] text-slate-500">Class status updates automatically from its date and time.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Chapter or Topic</label>
                <input
                  type="text"
                  value={editingSession.topic || ''}
                  onChange={(e) => setEditingSession({ ...editingSession, topic: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  placeholder="e.g. Chapter 2: Partnership Final Accounts"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={editingSession.date || ''}
                    onChange={(e) => setEditingSession({ ...editingSession, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Start Time</label>
                  <input
                    type="time"
                    required
                    value={editingSession.start_time || '18:00'}
                    onChange={(e) => setEditingSession({ ...editingSession, start_time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">End Time</label>
                  <input
                    type="time"
                    required
                    value={editingSession.end_time || '19:15'}
                    onChange={(e) => setEditingSession({ ...editingSession, end_time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Faculty Profile</label>
                <select
                  required
                  value={editingSession.faculty_id || ''}
                  onChange={(e) => {
                    const selectedFaculty = facultyList.find((faculty) => faculty.id === e.target.value);
                    setEditingSession({
                      ...editingSession,
                      faculty_id: selectedFaculty?.id || '',
                      faculty_name: selectedFaculty?.name || '',
                      faculty_photo: selectedFaculty?.photo_url || ''
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="">Select a faculty profile</option>
                  {facultyList.map((faculty) => (
                    <option key={faculty.id} value={faculty.id}>{faculty.name} — {faculty.subject}</option>
                  ))}
                </select>
                {editingSession.faculty_name && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                    {editingSession.faculty_photo ? (
                      <img src={editingSession.faculty_photo} alt="" className="w-7 h-7 rounded-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-slate-400" />
                    )}
                    <span>{editingSession.faculty_name}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Live Meeting / Stream / Recording URL</label>
                <input
                  type="url"
                  value={editingSession.action_url || ''}
                  onChange={(e) => setEditingSession({ ...editingSession, action_url: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  placeholder="https://meet.google.com/..."
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="sesVisible"
                  checked={editingSession.is_visible !== 0}
                  onChange={(e) => setEditingSession({ ...editingSession, is_visible: e.target.checked ? 1 : 0 })}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <label htmlFor="sesVisible" className="text-xs font-semibold text-slate-700">
                  Visible on public timetable
                </label>
              </div>

              <div className="pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setSessionModalOpen(false); setEditingSession(null); }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#3B82F6] text-white text-xs font-bold hover:bg-blue-600"
                >
                  Save Class Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
