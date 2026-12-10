import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { db, hashPassword, verifyPassword } from './db.js';
import crypto from 'node:crypto';
import { getSessionStatus } from '../src/sessionStatus.js';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false }
    })
  : null;

if (isSupabaseConfigured) {
  console.log('[Database] Supabase is configured and active:', supabaseUrl);
} else {
  console.log('[Database] Using local SQLite database (skillschool.db). Set SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY to use Supabase.');
}

// -------------------------------------------------------------
// SQLITE DIRECT HELPERS (ALWAYS AVAILABLE AS FALLBACK)
// -------------------------------------------------------------
function getSqliteContentMap(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM site_content').all() as { key: string; value: string }[];
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

type LanguageRecord = {
  code: string;
  name: string;
  native_name: string;
  is_default: number;
  is_active: number;
  display_order: number;
  created_at: string;
};

function getSqliteLanguages(activeOnly = false): LanguageRecord[] {
  const sql = activeOnly
    ? 'SELECT * FROM languages WHERE is_active = 1 ORDER BY display_order ASC, name ASC'
    : 'SELECT * FROM languages ORDER BY display_order ASC, name ASC';
  return db.prepare(sql).all() as LanguageRecord[];
}

function getSqliteSettings(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  return Object.fromEntries(rows.map(({ key, value }) => [key, value]));
}

function getSqliteLanguageContent(languageCode: string): Record<string, string> {
  const rows = db.prepare(
    'SELECT key, value FROM site_content_translations WHERE language_code = ?'
  ).all(languageCode) as { key: string; value: string }[];
  return Object.fromEntries(rows.map(({ key, value }) => [key, value]));
}

function updateSqliteLanguageContent(languageCode: string, updates: Record<string, string>): number {
  const now = new Date().toISOString();
  const upsert = db.prepare(`
    INSERT INTO site_content_translations (key, language_code, value, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(key, language_code) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `);
  let count = 0;
  for (const [key, value] of Object.entries(updates)) {
    upsert.run(key, languageCode, String(value ?? ''), now);
    count++;
  }
  return count;
}

function updateSqliteContent(updates: Record<string, string>): number {
  const now = new Date().toISOString();
  const upsertStmt = db.prepare(`
    INSERT INTO site_content (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `);
  let count = 0;
  for (const [key, value] of Object.entries(updates)) {
    upsertStmt.run(key, String(value ?? ''), now);
    count++;
  }
  return count;
}

export async function getLanguages(activeOnly = false): Promise<LanguageRecord[]> {
  if (supabase) {
    try {
      let query = supabase.from('languages').select('*').order('display_order', { ascending: true });
      if (activeOnly) query = query.eq('is_active', 1);
      const { data, error } = await query;
      if (!error && data) {
        const remoteLanguages = data as LanguageRecord[];
        const upsert = db.prepare(`
          INSERT INTO languages (code, name, native_name, is_default, is_active, display_order, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(code) DO UPDATE SET
            name = excluded.name,
            native_name = excluded.native_name,
            is_default = excluded.is_default,
            is_active = excluded.is_active,
            display_order = excluded.display_order
        `);
        for (const language of remoteLanguages) {
          upsert.run(language.code, language.name, language.native_name, language.is_default, language.is_active, language.display_order, language.created_at);
        }
        return remoteLanguages;
      }
      if (error) console.warn('[Supabase] Warning fetching languages (using local fallback):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception fetching languages (using local fallback):', err.message || err);
    }
  }
  return getSqliteLanguages(activeOnly);
}

export async function createLanguage(language: {
  code: string;
  name: string;
  native_name: string;
  is_active?: number;
  display_order?: number;
}): Promise<LanguageRecord> {
  const record: LanguageRecord = {
    code: language.code,
    name: language.name,
    native_name: language.native_name,
    is_default: 0,
    is_active: language.is_active === undefined ? 1 : Number(Boolean(language.is_active)),
    display_order: Number(language.display_order) || 0,
    created_at: new Date().toISOString()
  };
  db.prepare(`
    INSERT INTO languages (code, name, native_name, is_default, is_active, display_order, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(record.code, record.name, record.native_name, record.is_default, record.is_active, record.display_order, record.created_at);
  if (supabase) {
    try {
      const { error } = await supabase.from('languages').insert(record);
      if (error) console.warn('[Supabase] Warning creating language (saved locally):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception creating language (saved locally):', err.message || err);
    }
  }
  return record;
}

export async function updateLanguage(code: string, updates: {
  name?: string;
  native_name?: string;
  is_active?: number;
  display_order?: number;
}): Promise<LanguageRecord | null> {
  const current = (await getLanguages(false)).find((language) => language.code === code);
  if (!current) return null;
  const record = {
    name: updates.name ?? current.name,
    native_name: updates.native_name ?? current.native_name,
    is_active: current.is_default ? 1 : (updates.is_active === undefined ? current.is_active : Number(Boolean(updates.is_active))),
    display_order: updates.display_order === undefined ? current.display_order : Number(updates.display_order) || 0
  };
  db.prepare(`
    INSERT INTO languages (code, name, native_name, is_default, is_active, display_order, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(code) DO UPDATE SET name = excluded.name, native_name = excluded.native_name,
      is_active = excluded.is_active, display_order = excluded.display_order
  `).run(code, record.name, record.native_name, current.is_default, record.is_active, record.display_order, current.created_at);
  if (supabase) {
    try {
      const { error } = await supabase.from('languages').update(record).eq('code', code);
      if (error) console.warn('[Supabase] Warning updating language (saved locally):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception updating language (saved locally):', err.message || err);
    }
  }
  return { ...current, ...record };
}

export async function deleteLanguage(code: string): Promise<boolean> {
  const current = (await getLanguages(false)).find((language) => language.code === code);
  if (!current || current.is_default) return false;
  db.prepare('DELETE FROM languages WHERE code = ?').run(code);
  if (supabase) {
    try {
      const { error } = await supabase.from('languages').delete().eq('code', code);
      if (error) console.warn('[Supabase] Warning deleting language (deleted locally):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception deleting language (deleted locally):', err.message || err);
    }
  }
  return true;
}

export async function getSettings(): Promise<Record<string, string>> {
  const local = getSqliteSettings();
  if (supabase) {
    try {
      const { data, error } = await supabase.from('settings').select('key, value');
      if (!error && data) return { ...local, ...Object.fromEntries(data.map((row) => [row.key, row.value])) };
      if (error) console.warn('[Supabase] Warning fetching settings (using local fallback):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception fetching settings (using local fallback):', err.message || err);
    }
  }
  return local;
}

export async function updateSettings(updates: Record<string, string>): Promise<void> {
  const now = new Date().toISOString();
  const upsert = db.prepare(`
    INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `);
  for (const [key, value] of Object.entries(updates)) upsert.run(key, String(value ?? ''), now);
  if (supabase) {
    try {
      const records = Object.entries(updates).map(([key, value]) => ({ key, value: String(value ?? ''), updated_at: now }));
      const { error } = await supabase.from('settings').upsert(records, { onConflict: 'key' });
      if (error) console.warn('[Supabase] Warning updating settings (saved locally):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception updating settings (saved locally):', err.message || err);
    }
  }
}

function getSqliteFaculty(visibleOnly = true): any[] {
  const sql = visibleOnly
    ? 'SELECT * FROM faculty WHERE is_visible = 1 ORDER BY display_order ASC, created_at ASC'
    : 'SELECT * FROM faculty ORDER BY display_order ASC, created_at ASC';
  return db.prepare(sql).all();
}

function getSqliteSessions(visibleOnly = true): any[] {
  const sql = visibleOnly
    ? 'SELECT * FROM sessions WHERE is_visible = 1 ORDER BY date ASC, start_time ASC'
    : 'SELECT * FROM sessions ORDER BY date ASC, start_time ASC';
  return db.prepare(sql).all();
}

function getSqliteSubjects(): { name: string; created_at: string }[] {
  return db.prepare('SELECT name, created_at FROM subjects ORDER BY name COLLATE NOCASE ASC')
    .all() as { name: string; created_at: string }[];
}

export async function getSubjectList(): Promise<{ name: string; created_at: string }[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('subjects').select('name, created_at').order('name');
      if (!error && data) {
        const upsert = db.prepare(`
          INSERT INTO subjects (name, created_at) VALUES (?, ?)
          ON CONFLICT(name) DO NOTHING
        `);
        for (const subject of data) {
          upsert.run(subject.name, subject.created_at || new Date().toISOString());
        }
        return getSqliteSubjects();
      }
      if (error) console.warn('[Supabase] Warning fetching subjects (using local fallback):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception fetching subjects (using local fallback):', err.message || err);
    }
  }
  return getSqliteSubjects();
}

export async function createSubjectRecord(name: string): Promise<{ name: string; created_at: string }> {
  const record = { name: name.trim(), created_at: new Date().toISOString() };
  db.prepare('INSERT INTO subjects (name, created_at) VALUES (?, ?)').run(record.name, record.created_at);

  if (supabase) {
    try {
      const { error } = await supabase.from('subjects').insert(record);
      if (error) console.warn('[Supabase] Warning creating subject (saved locally):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception creating subject (saved locally):', err.message || err);
    }
  }
  return record;
}

// -------------------------------------------------------------
// SITE CONTENT
// -------------------------------------------------------------
async function getRemoteContent(table: 'site_content' | 'site_content_translations', languageCode?: string): Promise<Record<string, string> | null> {
  if (!supabase) return null;
  try {
    const result = table === 'site_content_translations'
      ? await supabase.from('site_content_translations').select('key, value').eq('language_code', languageCode || '')
      : await supabase.from('site_content').select('key, value');
    const { data, error } = result;
    if (error) {
      console.warn(`[Supabase] Warning fetching ${table} (using local fallback):`, error.message || error);
      return null;
    }
    return Object.fromEntries((data || []).map((row: { key: string; value: string }) => [row.key, row.value]));
  } catch (err: any) {
    console.warn(`[Supabase] Exception fetching ${table} (using local fallback):`, err.message || err);
    return null;
  }
}

async function getDefaultLanguageCode(): Promise<string> {
  const languages = await getLanguages(false);
  return languages.find((language) => language.is_default === 1)?.code || 'en';
}

async function getLanguageContent(languageCode: string): Promise<Record<string, string>> {
  const local = getSqliteLanguageContent(languageCode);
  const remote = await getRemoteContent('site_content_translations', languageCode);
  return remote === null ? local : { ...local, ...remote };
}

export async function getSiteContentForLanguage(languageCode?: string): Promise<Record<string, string>> {
  const requested = languageCode && languageCode !== 'default' ? languageCode : await getDefaultLanguageCode();
  const languages = await getLanguages(false);
  const language = languages.find((item) => item.code === requested);
  if (!language || language.is_default === 1) {
    const remote = await getRemoteContent('site_content');
    return remote === null ? getSqliteContentMap() : { ...getSqliteContentMap(), ...remote };
  }
  return getLanguageContent(requested);
}

export async function getSiteContentMap(languageCode?: string): Promise<Record<string, string>> {
  const defaultCode = await getDefaultLanguageCode();
  const requested = languageCode && languageCode !== 'default' ? languageCode : defaultCode;
  const languages = await getLanguages(true);
  const language = languages.find((item) => item.code === requested);
  const remoteDefault = await getRemoteContent('site_content');
  const defaultMap = remoteDefault === null ? getSqliteContentMap() : { ...getSqliteContentMap(), ...remoteDefault };
  if (!language || language.is_default === 1 || requested === defaultCode) return defaultMap;
  const translations = await getLanguageContent(requested);
  return { ...defaultMap, ...translations };
}

export async function updateSiteContentEntries(updates: Record<string, string>, languageCode?: string): Promise<number> {
  const defaultCode = await getDefaultLanguageCode();
  const requested = languageCode && languageCode !== 'default' ? languageCode : defaultCode;
  const languages = await getLanguages(false);
  const language = languages.find((item) => item.code === requested);
  if (!language) throw new Error('Language not found.');
  if (language.is_default === 1) {
    const now = new Date().toISOString();
    const localCount = updateSqliteContent(updates);

    if (supabase) {
      try {
        const records = Object.entries(updates).map(([key, value]) => ({
          key,
          value: String(value ?? ''),
          updated_at: now
        }));
        const { error } = await supabase.from('site_content').upsert(records, { onConflict: 'key' });
        if (error) {
          console.warn('[Supabase] Warning updating site_content (saved locally):', error.message || error);
        }
      } catch (err: any) {
        console.warn('[Supabase] Exception updating site_content (saved locally):', err.message || err);
      }
    }

    return localCount;
  }

  const now = new Date().toISOString();
  const localCount = updateSqliteLanguageContent(requested, updates);
  if (supabase) {
    try {
      const records = Object.entries(updates).map(([key, value]) => ({
        key,
        language_code: requested,
        value: String(value ?? ''),
        updated_at: now
      }));
      const { error } = await supabase.from('site_content_translations').upsert(records, { onConflict: 'key,language_code' });
      if (error) console.warn('[Supabase] Warning updating site_content_translations (saved locally):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception updating site_content_translations (saved locally):', err.message || err);
    }
  }
  return localCount;
}

// -------------------------------------------------------------
// FACULTY
// -------------------------------------------------------------
export async function getFacultyList(visibleOnly = true): Promise<any[]> {
  if (supabase) {
    try {
      let query = supabase.from('faculty').select('*').order('display_order', { ascending: true });
      if (visibleOnly) {
        query = query.eq('is_visible', 1);
      }
      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        return data;
      }
      if (error) {
        console.warn('[Supabase] Warning fetching faculty (using local fallback):', error.message || error);
      }
    } catch (err: any) {
      console.warn('[Supabase] Exception fetching faculty (using local fallback):', err.message || err);
    }
  }

  return getSqliteFaculty(visibleOnly);
}

export async function createFacultyRecord(faculty: any): Promise<any> {
  const id = faculty.id || 'fac_' + crypto.randomUUID();
  const now = new Date().toISOString();
  const record = {
    id,
    name: faculty.name,
    subject: faculty.subject,
    experience: faculty.experience || '',
    intro: faculty.intro || '',
    photo_url: faculty.photo_url || null,
    is_visible: faculty.is_visible !== undefined ? (faculty.is_visible ? 1 : 0) : 1,
    display_order: parseInt(faculty.display_order) || 0,
    created_at: now
  };

  // Write to SQLite
  try {
    db.prepare(`
      INSERT INTO faculty (id, name, subject, experience, intro, photo_url, is_visible, display_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(record.id, record.name, record.subject, record.experience, record.intro, record.photo_url, record.is_visible, record.display_order, record.created_at);
  } catch (err) {
    console.warn('[SQLite] Error inserting faculty:', err);
  }

  if (supabase) {
    try {
      const { data, error } = await supabase.from('faculty').insert(record).select().single();
      if (!error && data) return data;
      if (error) console.warn('[Supabase] Error creating faculty (saved locally):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception creating faculty (saved locally):', err.message || err);
    }
  }

  return record;
}

export async function updateFacultyRecord(id: string, updates: any): Promise<any> {
  const existing = db.prepare('SELECT * FROM faculty WHERE id = ?').get(id) as any;
  const merged = existing ? { ...existing, ...updates } : { id, ...updates };

  try {
    db.prepare(`
      UPDATE faculty
      SET name = ?, subject = ?, experience = ?, intro = ?, photo_url = ?, is_visible = ?, display_order = ?
      WHERE id = ?
    `).run(
      merged.name,
      merged.subject,
      merged.experience,
      merged.intro,
      merged.photo_url,
      merged.is_visible ? 1 : 0,
      parseInt(merged.display_order) || 0,
      id
    );
  } catch (err) {
    console.warn('[SQLite] Error updating faculty:', err);
  }

  if (supabase) {
    try {
      const { data, error } = await supabase.from('faculty').update(updates).eq('id', id).select().single();
      if (!error && data) return data;
      if (error) console.warn('[Supabase] Error updating faculty (saved locally):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception updating faculty (saved locally):', err.message || err);
    }
  }

  return merged;
}

export async function deleteFacultyRecord(id: string): Promise<boolean> {
  try {
    db.prepare('DELETE FROM faculty WHERE id = ?').run(id);
  } catch (err) {
    console.warn('[SQLite] Error deleting faculty:', err);
  }

  if (supabase) {
    try {
      const { error } = await supabase.from('faculty').delete().eq('id', id);
      if (error) console.warn('[Supabase] Error deleting faculty:', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception deleting faculty:', err.message || err);
    }
  }

  return true;
}

// -------------------------------------------------------------
// SESSIONS
// -------------------------------------------------------------
export async function getSessionsList(visibleOnly = true): Promise<any[]> {
  let sessions: any[] | undefined;
  if (supabase) {
    try {
      let query = supabase.from('sessions').select('*').order('date', { ascending: true }).order('start_time', { ascending: true });
      if (visibleOnly) {
        query = query.eq('is_visible', 1);
      }
      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        sessions = data;
      } else if (error) {
        console.warn('[Supabase] Warning fetching sessions (using local fallback):', error.message || error);
      }
    } catch (err: any) {
      console.warn('[Supabase] Exception fetching sessions (using local fallback):', err.message || err);
    }
  }

  sessions = sessions || getSqliteSessions(visibleOnly);
  const now = Date.now();
  return sessions.map((session) => ({
    ...session,
    status: getSessionStatus(session.date, session.start_time, session.end_time, now)
  }));
}

export async function createSessionRecord(session: any): Promise<any> {
  const id = session.id || 'ses_' + crypto.randomUUID();
  const now = new Date().toISOString();
  const record = {
    id,
    title: session.title,
    subject: session.subject,
    topic: session.topic || '',
    faculty_id: session.faculty_id || null,
    faculty_name: session.faculty_name,
    faculty_photo: session.faculty_photo || null,
    date: session.date,
    start_time: session.start_time,
    end_time: session.end_time || '',
    status: session.status || 'Upcoming',
    action_url: session.action_url || null,
    notes_url: session.notes_url || null,
    is_visible: session.is_visible !== undefined ? (session.is_visible ? 1 : 0) : 1,
    display_order: parseInt(session.display_order) || 0,
    created_at: now
  };

  try {
    db.prepare(`
      INSERT INTO sessions (id, title, subject, topic, faculty_id, faculty_name, faculty_photo, date, start_time, end_time, status, action_url, notes_url, is_visible, display_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id,
      record.title,
      record.subject,
      record.topic,
      record.faculty_id,
      record.faculty_name,
      record.faculty_photo,
      record.date,
      record.start_time,
      record.end_time,
      record.status,
      record.action_url,
      record.notes_url,
      record.is_visible,
      record.display_order,
      record.created_at
    );
  } catch (err) {
    console.warn('[SQLite] Error inserting session:', err);
  }

  if (supabase) {
    try {
      const { data, error } = await supabase.from('sessions').insert(record).select().single();
      if (!error && data) return data;
      if (error) console.warn('[Supabase] Error creating session (saved locally):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception creating session (saved locally):', err.message || err);
    }
  }

  return record;
}

export async function updateSessionRecord(id: string, updates: any): Promise<any> {
  const existing = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as any;
  const merged = existing ? { ...existing, ...updates } : { id, ...updates };

  try {
    db.prepare(`
      UPDATE sessions
      SET title = ?, subject = ?, topic = ?, faculty_id = ?, faculty_name = ?, faculty_photo = ?,
          date = ?, start_time = ?, end_time = ?, status = ?, action_url = ?, notes_url = ?,
          is_visible = ?, display_order = ?
      WHERE id = ?
    `).run(
      merged.title,
      merged.subject,
      merged.topic,
      merged.faculty_id,
      merged.faculty_name,
      merged.faculty_photo,
      merged.date,
      merged.start_time,
      merged.end_time,
      merged.status,
      merged.action_url,
      merged.notes_url,
      merged.is_visible ? 1 : 0,
      parseInt(merged.display_order) || 0,
      id
    );
  } catch (err) {
    console.warn('[SQLite] Error updating session:', err);
  }

  if (supabase) {
    try {
      const { data, error } = await supabase.from('sessions').update(updates).eq('id', id).select().single();
      if (!error && data) return data;
      if (error) console.warn('[Supabase] Error updating session (saved locally):', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception updating session (saved locally):', err.message || err);
    }
  }

  return merged;
}

export async function deleteSessionRecord(id: string): Promise<boolean> {
  try {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
  } catch (err) {
    console.warn('[SQLite] Error deleting session:', err);
  }

  if (supabase) {
    try {
      const { error } = await supabase.from('sessions').delete().eq('id', id);
      if (error) console.warn('[Supabase] Error deleting session:', error.message || error);
    } catch (err: any) {
      console.warn('[Supabase] Exception deleting session:', err.message || err);
    }
  }

  return true;
}

// -------------------------------------------------------------
// LEADS (STUDENT REGISTRATIONS)
// -------------------------------------------------------------
export async function insertLeadRecord(lead: any): Promise<{ id: string; isDuplicate?: boolean }> {
  const id = 'lead_' + crypto.randomUUID();
  const now = new Date().toISOString();
  const record = {
    id,
    full_name: lead.full_name,
    phone: lead.phone,
    city: lead.city || null,
    school_name: lead.school_name || null,
    subject: lead.subject || null,
    whatsapp_consent: lead.whatsapp_consent ? 1 : 0,
    utm_source: lead.utm_source || null,
    utm_medium: lead.utm_medium || null,
    utm_campaign: lead.utm_campaign || null,
    utm_term: lead.utm_term || null,
    utm_content: lead.utm_content || null,
    landing_page: lead.landing_page || null,
    ip_hash: lead.ip_hash || null,
    created_at: now
  };

  // Check duplicate in SQLite (last 24 hours)
  const existingSqlite = db.prepare(`
    SELECT id FROM leads
    WHERE phone = ? AND created_at > datetime('now', '-24 hours')
  `).get(record.phone) as { id: string } | undefined;

  if (existingSqlite) {
    return { id: existingSqlite.id, isDuplicate: true };
  }

  // Insert into SQLite
  try {
    db.prepare(`
      INSERT INTO leads (
        id, full_name, phone, city, school_name, subject, whatsapp_consent,
        utm_source, utm_medium, utm_campaign, utm_term, utm_content, landing_page, ip_hash, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id, record.full_name, record.phone, record.city, record.school_name, record.subject,
      record.whatsapp_consent, record.utm_source, record.utm_medium, record.utm_campaign,
      record.utm_term, record.utm_content, record.landing_page, record.ip_hash, record.created_at
    );
  } catch (err) {
    console.warn('[SQLite] Error inserting lead:', err);
  }

  // Attempt to replicate to Supabase if configured
  if (supabase) {
    try {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { data: existingSupabase } = await supabase
        .from('leads')
        .select('id')
        .eq('phone', record.phone)
        .gt('created_at', oneDayAgo)
        .limit(1);

      if (existingSupabase && existingSupabase.length > 0) {
        return { id: existingSupabase[0].id, isDuplicate: true };
      }

      const { error } = await supabase.from('leads').insert(record);
      if (error) {
        console.warn('[Supabase] Warning syncing lead to Supabase (saved in SQLite):', error.message || error);
      }
    } catch (err: any) {
      console.warn('[Supabase] Exception syncing lead to Supabase (saved in SQLite):', err.message || err);
    }
  }

  return { id, isDuplicate: false };
}

export async function getLeadsPaged(options: { page: number; limit: number; subject?: string; search?: string }): Promise<{ leads: any[]; total: number; totalPages: number }> {
  const { page, limit, subject, search } = options;
  const offset = (page - 1) * limit;

  if (supabase) {
    try {
      let query = supabase.from('leads').select('*', { count: 'exact' });
      if (subject && subject !== 'All') {
        query = query.eq('subject', subject);
      }
      if (search) {
        query = query.or(`full_name.ilike.%${search}%,phone.ilike.%${search}%,city.ilike.%${search}%,school_name.ilike.%${search}%`);
      }
      query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);
      const { data, count, error } = await query;
      if (!error && count !== null) {
        const total = count || 0;
        return {
          leads: data || [],
          total,
          totalPages: Math.ceil(total / limit)
        };
      }
      if (error) {
        console.warn('[Supabase] Warning fetching leads (using local SQLite):', error.message || error);
      }
    } catch (err: any) {
      console.warn('[Supabase] Exception fetching leads (using local SQLite):', err.message || err);
    }
  }

  // SQLite fallback
  let whereClauses: string[] = [];
  let params: any[] = [];
  if (subject && subject !== 'All') {
    whereClauses.push('subject = ?');
    params.push(subject);
  }
  if (search) {
    whereClauses.push('(full_name LIKE ? OR phone LIKE ? OR city LIKE ? OR school_name LIKE ?)');
    const s = `%${search}%`;
    params.push(s, s, s, s);
  }
  const whereSql = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';
  const total = (db.prepare(`SELECT COUNT(*) as count FROM leads ${whereSql}`).get(...params) as { count: number }).count;
  const leads = db.prepare(`SELECT * FROM leads ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);

  return {
    leads,
    total,
    totalPages: Math.ceil(total / limit)
  };
}

export async function getAllLeadsForExport(): Promise<any[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
      if (!error && data && data.length > 0) {
        return data;
      }
      if (error) {
        console.warn('[Supabase] Warning exporting leads (using local SQLite):', error.message || error);
      }
    } catch (err: any) {
      console.warn('[Supabase] Exception exporting leads (using local SQLite):', err.message || err);
    }
  }
  return db.prepare('SELECT * FROM leads ORDER BY created_at DESC').all();
}

// -------------------------------------------------------------
// STATS
// -------------------------------------------------------------
export async function getDashboardStats(): Promise<any> {
  if (supabase) {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const { count: totalLeads } = await supabase.from('leads').select('*', { count: 'exact', head: true });
      const { count: todayLeads } = await supabase.from('leads').select('*', { count: 'exact', head: true }).gte('created_at', `${todayStr}T00:00:00.000Z`);
      const { count: upcomingSessions } = await supabase.from('sessions').select('*', { count: 'exact', head: true }).in('status', ['Upcoming', 'Live Now']);
      const { count: facultyCount } = await supabase.from('faculty').select('*', { count: 'exact', head: true });

      const { data: allLeads } = await supabase.from('leads').select('subject');
      const counts: Record<string, number> = {};
      for (const l of allLeads || []) {
        const subj = l.subject || 'Unspecified';
        counts[subj] = (counts[subj] || 0) + 1;
      }
      const subjectStats = Object.entries(counts)
        .map(([subject, count]) => ({ subject, count }))
        .sort((a, b) => b.count - a.count);

      if (totalLeads !== null) {
        return {
          totalLeads: totalLeads || 0,
          todayLeads: todayLeads || 0,
          subjectStats,
          upcomingSessions: upcomingSessions || 0,
          facultyCount: facultyCount || 0
        };
      }
    } catch (err: any) {
      console.warn('[Supabase] Warning fetching dashboard stats (using local SQLite):', err.message || err);
    }
  }

  // SQLite fallback
  const totalLeads = (db.prepare('SELECT COUNT(*) as count FROM leads').get() as { count: number }).count;
  const todayStr = new Date().toISOString().split('T')[0];
  const todayLeads = (db.prepare('SELECT COUNT(*) as count FROM leads WHERE created_at LIKE ?').get(`${todayStr}%`) as { count: number }).count;
  const subjectStats = db.prepare(`
    SELECT COALESCE(NULLIF(subject, ''), 'Unspecified') as subject, COUNT(*) as count
    FROM leads
    GROUP BY subject
    ORDER BY count DESC
  `).all();
  const upcomingSessions = (db.prepare("SELECT COUNT(*) as count FROM sessions WHERE status IN ('Upcoming', 'Live Now')").get() as { count: number }).count;
  const facultyCount = (db.prepare('SELECT COUNT(*) as count FROM faculty').get() as { count: number }).count;

  return {
    totalLeads,
    todayLeads,
    subjectStats,
    upcomingSessions,
    facultyCount
  };
}

// -------------------------------------------------------------
// ADMIN AUTHENTICATION
// -------------------------------------------------------------
export async function authenticateAdminUser(usernameOrEmail: string, passwordAttempt: string): Promise<any | null> {
  const clean = (usernameOrEmail || '').trim().toLowerCase();

  // Try Supabase first if available
  if (supabase) {
    try {
      const { data, error } = await supabase.from('admins').select('*').ilike('username', clean).maybeSingle();
      if (!error && data) {
        const isValid = verifyPassword(passwordAttempt, data.password_hash, data.salt);
        if (isValid) return data;
      }
    } catch (err: any) {
      console.warn('[Supabase] Admin auth query error (checking local SQLite):', err.message || err);
    }
  }

  // SQLite fallback (guarantees graphic@dronafoundation.edu.in always works)
  const admin = db.prepare('SELECT id, username, password_hash, salt, name, role FROM admins WHERE LOWER(username) = ?').get(clean) as any;
  if (!admin) return null;
  const isValid = verifyPassword(passwordAttempt, admin.password_hash, admin.salt);
  if (!isValid) return null;
  return admin;
}
