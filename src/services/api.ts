import { Faculty, ClassSession, Lead, SiteContent, AdminUser, Language, Subject } from '../types.js';

const TOKEN_KEY = 'skillschool_admin_token';

export function getAdminToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAdminToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

function authHeaders(): Record<string, string> {
  const token = getAdminToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Public API
export async function fetchPublicData(lang?: string): Promise<{
  content: SiteContent;
  languages: Language[];
  settings: Record<string, string>;
  faculty: Faculty[];
  sessions: ClassSession[];
}> {
  const query = lang ? `?lang=${encodeURIComponent(lang)}` : '';
  const res = await fetch(`/api/public/content${query}`);
  if (!res.ok) {
    throw new Error('Failed to load website content');
  }
  return res.json();
}

export interface LeadSubmissionPayload {
  full_name: string;
  phone: string;
  city?: string;
  school_name?: string;
  subject?: string;
  whatsapp_consent: boolean;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  landing_page?: string;
  bot_trap?: string;
}

export async function submitLead(payload: LeadSubmissionPayload): Promise<{
  success: boolean;
  message: string;
  lead_id?: string;
  alreadyRegistered?: boolean;
}> {
  const res = await fetch('/api/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to submit registration');
  }
  return data;
}

// Admin API
export async function adminLogin(username: string, password: string): Promise<{ token: string; admin: AdminUser }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Invalid credentials');
  }
  setAdminToken(data.token);
  return data;
}

export async function adminLogout(): Promise<void> {
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { ...authHeaders() }
    });
  } finally {
    clearAdminToken();
  }
}

export async function adminVerifyToken(): Promise<AdminUser> {
  const res = await fetch('/api/admin/verify', {
    headers: { ...authHeaders() }
  });
  if (!res.ok) {
    throw new Error('Unauthorized');
  }
  const data = await res.json();
  return data.admin;
}

export async function adminGetStats(): Promise<{
  totalLeads: number;
  todayLeads: number;
  subjectStats: { subject: string; count: number }[];
  upcomingSessions: number;
  facultyCount: number;
}> {
  const res = await fetch('/api/admin/stats', {
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Failed to fetch admin stats');
  return res.json();
}

export async function adminGetLeads(params: {
  page?: number;
  limit?: number;
  search?: string;
  subject?: string;
  startDate?: string;
  endDate?: string;
}): Promise<{
  leads: Lead[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const query = new URLSearchParams();
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  if (params.search) query.set('search', params.search);
  if (params.subject) query.set('subject', params.subject);
  if (params.startDate) query.set('startDate', params.startDate);
  if (params.endDate) query.set('endDate', params.endDate);

  const res = await fetch(`/api/admin/leads?${query.toString()}`, {
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Failed to fetch leads');
  return res.json();
}

export async function adminDownloadCsv(search?: string, subject?: string): Promise<void> {
  const query = new URLSearchParams();
  if (search) query.set('search', search);
  if (subject) query.set('subject', subject);

  const res = await fetch(`/api/admin/leads/export?${query.toString()}`, {
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Failed to export CSV');
  
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `skill-school-leads-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

// Faculty Admin
export async function adminGetSubjects(): Promise<Subject[]> {
  const res = await fetch('/api/admin/subjects', { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Failed to fetch subjects');
  return res.json();
}

export async function adminCreateSubject(name: string): Promise<Subject> {
  const res = await fetch('/api/admin/subjects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ name })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create subject');
  return data;
}

export async function adminGetFaculty(): Promise<Faculty[]> {
  const res = await fetch('/api/admin/faculty', {
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Failed to fetch faculty');
  return res.json();
}

export async function adminSaveFaculty(faculty: Partial<Faculty>): Promise<{ success: boolean; id?: string }> {
  const isEdit = !!faculty.id;
  const url = isEdit ? `/api/admin/faculty/${faculty.id}` : '/api/admin/faculty';
  const method = isEdit ? 'PUT' : 'POST';

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(faculty)
  });
  if (!res.ok) throw new Error('Failed to save faculty member');
  return res.json();
}

export async function adminDeleteFaculty(id: string): Promise<void> {
  const res = await fetch(`/api/admin/faculty/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Failed to delete faculty member');
}

// Sessions Admin
export async function adminGetSessions(): Promise<ClassSession[]> {
  const res = await fetch('/api/admin/sessions', {
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Failed to fetch sessions');
  return res.json();
}

export async function adminSaveSession(session: Partial<ClassSession>): Promise<{ success: boolean; id?: string }> {
  const isEdit = !!session.id;
  const url = isEdit ? `/api/admin/sessions/${session.id}` : '/api/admin/sessions';
  const method = isEdit ? 'PUT' : 'POST';

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(session)
  });
  if (!res.ok) throw new Error('Failed to save session');
  return res.json();
}

export async function adminDeleteSession(id: string): Promise<void> {
  const res = await fetch(`/api/admin/sessions/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Failed to delete session');
}

// Site Content Admin
export async function adminGetSiteContent(lang?: string): Promise<Record<string, string>> {
  const query = lang ? `?lang=${encodeURIComponent(lang)}` : '';
  const res = await fetch(`/api/admin/content${query}`, {
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Failed to fetch website content');
  return res.json();
}

export async function adminUpdateSiteContent(lang: string, updates: Record<string, string>): Promise<void> {
  const res = await fetch(`/api/admin/content?lang=${encodeURIComponent(lang)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error('Failed to update website content');
}

export async function adminGetLanguages(): Promise<Language[]> {
  const res = await fetch('/api/admin/languages', { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Failed to fetch languages');
  return res.json();
}

export async function adminSaveLanguage(language: Partial<Language> & Pick<Language, 'code'>, isEdit = false): Promise<Language> {
  const url = isEdit ? `/api/admin/languages/${encodeURIComponent(language.code)}` : '/api/admin/languages';
  const res = await fetch(url, {
    method: isEdit ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(language)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to save language');
  return data;
}

export async function adminDeleteLanguage(code: string): Promise<void> {
  const res = await fetch(`/api/admin/languages/${encodeURIComponent(code)}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Failed to delete language');
}

export async function adminGetSettings(): Promise<Record<string, string>> {
  const res = await fetch('/api/admin/settings', { headers: { ...authHeaders() } });
  if (!res.ok) throw new Error('Failed to fetch settings');
  return res.json();
}

export async function adminUpdateSettings(settings: Record<string, string>): Promise<void> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(settings)
  });
  if (!res.ok) throw new Error('Failed to update settings');
}

export async function adminUpdatePassword(currentPassword: string, newPassword: string): Promise<void> {
  const res = await fetch('/api/admin/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ currentPassword, newPassword })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update password');
}

export async function adminGetSchemaSql(): Promise<string> {
  const res = await fetch('/api/admin/schema', {
    headers: { ...authHeaders() }
  });
  if (!res.ok) throw new Error('Failed to fetch database schema');
  const data = await res.json();
  return data.sql || '';
}
