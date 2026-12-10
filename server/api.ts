import express, { Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, hashPassword, verifyPassword } from './db.js';
import {
  requireAdminAuth,
  createAdminSession,
  destroySessionToken,
  rateLimiter,
  AuthenticatedRequest
} from './auth.js';
import {
  getSiteContentMap,
  getSiteContentForLanguage,
  updateSiteContentEntries,
  getLanguages,
  createLanguage,
  updateLanguage,
  deleteLanguage,
  getSettings,
  updateSettings,
  getFacultyList,
  getSubjectList,
  createSubjectRecord,
  createFacultyRecord,
  updateFacultyRecord,
  deleteFacultyRecord,
  getSessionsList,
  createSessionRecord,
  updateSessionRecord,
  deleteSessionRecord,
  insertLeadRecord,
  getLeadsPaged,
  getAllLeadsForExport,
  getDashboardStats,
  authenticateAdminUser,
  isSupabaseConfigured,
  supabase
} from './supabase.js';
import { getSessionStatus, isValidSessionSchedule } from '../src/sessionStatus.js';

export const apiRouter = express.Router();

// Helper to normalize Indian phone number
function normalizeIndianPhone(phoneInput: string): string | null {
  if (!phoneInput) return null;
  let cleaned = phoneInput.replace(/\D/g, '');

  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    cleaned = cleaned.substring(2);
  } else if (cleaned.length === 11 && cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }

  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

function hashIp(req: Request): string {
  const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
  return crypto.createHash('sha256').update(ip + '_salt_skillschool').digest('hex').substring(0, 16);
}

// ==========================================
// PUBLIC ENDPOINTS
// ==========================================

// 1. Submit Student Interest Lead
apiRouter.post('/leads', rateLimiter(20, 15 * 60 * 1000), async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      full_name,
      phone,
      city,
      school_name,
      subject,
      whatsapp_consent,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_term,
      utm_content,
      landing_page,
      bot_trap
    } = req.body;

    if (bot_trap) {
      res.status(200).json({ success: true, message: 'Registration submitted successfully.' });
      return;
    }

    const trimmedName = (full_name || '').trim();
    if (!trimmedName || trimmedName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }

    const normalizedPhone = normalizeIndianPhone(phone);
    if (!normalizedPhone) {
      res.status(400).json({
        error: 'Please enter a valid 10-digit Indian WhatsApp/mobile number (e.g. 9876543210).'
      });
      return;
    }

    const result = await insertLeadRecord({
      full_name: trimmedName,
      phone: normalizedPhone,
      city: (city || '').trim(),
      school_name: (school_name || '').trim(),
      subject: (subject || 'All Subjects').trim(),
      whatsapp_consent: whatsapp_consent !== false,
      utm_source: (utm_source || '').trim(),
      utm_medium: (utm_medium || '').trim(),
      utm_campaign: (utm_campaign || '').trim(),
      utm_term: (utm_term || '').trim(),
      utm_content: (utm_content || '').trim(),
      landing_page: (landing_page || '/').trim(),
      ip_hash: hashIp(req)
    });

    if (result.isDuplicate) {
      res.status(200).json({
        success: true,
        alreadyRegistered: true,
        message: 'Welcome back! You are already registered for Skill School. Class links and resources will be sent to your WhatsApp number.',
        lead_id: result.id
      });
      return;
    }

    res.status(201).json({
      success: true,
      message: 'Great! You are officially enrolled in Skill School. Welcome to the Class 12 Commerce batch.',
      lead_id: result.id
    });
  } catch (error: any) {
    console.error('[API] Lead submission error:', error);
    res.status(500).json({ error: 'Unable to save registration at this moment. Please try again.' });
  }
});

// 2. Public Site Content & Initial Data
apiRouter.get('/public/content', async (req: Request, res: Response): Promise<void> => {
  try {
    const [content, languages, settings, faculty, sessions] = await Promise.all([
      getSiteContentMap(typeof req.query.lang === 'string' ? req.query.lang : undefined),
      getLanguages(true),
      getSettings(),
      getFacultyList(true),
      getSessionsList(true)
    ]);

    res.json({
      content,
      languages,
      settings,
      faculty,
      sessions,
      backend: isSupabaseConfigured ? 'supabase' : 'sqlite'
    });
  } catch (error: any) {
    console.error('[API] Public content error:', error);
    res.status(500).json({ error: 'Failed to retrieve website content.' });
  }
});

// ==========================================
// ADMIN AUTHENTICATION
// ==========================================

apiRouter.post('/admin/login', rateLimiter(15, 15 * 60 * 1000), async (req: Request, res: Response): Promise<void> => {
  try {
    const userIdentifier = req.body.username || req.body.email;
    const { password } = req.body;
    if (!userIdentifier || !password) {
      res.status(400).json({ error: 'Username/email and password are required.' });
      return;
    }

    const admin = await authenticateAdminUser(userIdentifier, password);
    if (!admin) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    const adminUser = {
      id: admin.id,
      username: admin.username,
      name: admin.name,
      role: admin.role
    };

    const token = createAdminSession(adminUser);
    res.json({
      token,
      admin: adminUser
    });
  } catch (error: any) {
    console.error('[API] Admin login error:', error);
    res.status(500).json({ error: 'Login service encountered an error.' });
  }
});

apiRouter.post('/admin/logout', (req: Request, res: Response): void => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    destroySessionToken(token);
  }
  res.json({ success: true, message: 'Logged out successfully.' });
});

// ==========================================
// PROTECTED ADMIN ROUTES (Require Admin Auth)
// ==========================================

apiRouter.get('/admin/verify', requireAdminAuth, (req: AuthenticatedRequest, res: Response): void => {
  res.json({
    admin: req.admin,
    backend: isSupabaseConfigured ? 'supabase' : 'sqlite'
  });
});

// Admin Schema SQL retrieval
apiRouter.get('/admin/schema', requireAdminAuth, (_req: AuthenticatedRequest, res: Response): void => {
  try {
    const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const sql = fs.readFileSync(schemaPath, 'utf-8');
      res.json({ sql, exists: true });
      return;
    }
    res.status(404).json({ error: 'Schema file not found' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to read schema file' });
  }
});

// Admin Stats
apiRouter.get('/admin/stats', requireAdminAuth, async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const stats = await getDashboardStats();
    res.json(stats);
  } catch (error: any) {
    console.error('[API] Admin stats error:', error);
    res.status(500).json({ error: 'Failed to load statistics.' });
  }
});

// Lead Listing (Paginated, Searchable, Filterable)
apiRouter.get('/admin/leads', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const search = ((req.query.search as string) || '').trim();
    const subject = ((req.query.subject as string) || '').trim();

    const result = await getLeadsPaged({ page, limit, subject, search });

    res.json({
      leads: result.leads,
      total: result.total,
      page,
      limit,
      totalPages: result.totalPages
    });
  } catch (error: any) {
    console.error('[API] Admin leads list error:', error);
    res.status(500).json({ error: 'Failed to retrieve leads.' });
  }
});

// CSV Export
apiRouter.get('/admin/leads/export', requireAdminAuth, async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const leads = await getAllLeadsForExport();

    const headers = [
      'Lead ID',
      'Student Name',
      'WhatsApp Number',
      'City',
      'School Name',
      'Subject Needed',
      'WhatsApp Consent',
      'UTM Source',
      'UTM Medium',
      'UTM Campaign',
      'Landing Page',
      'Registration Date & Time (UTC)'
    ];

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = [headers.join(',')];
    for (const lead of leads) {
      rows.push([
        escapeCsv(lead.id),
        escapeCsv(lead.full_name),
        escapeCsv(lead.phone),
        escapeCsv(lead.city || ''),
        escapeCsv(lead.school_name || ''),
        escapeCsv(lead.subject || ''),
        escapeCsv(lead.whatsapp_consent === 1 ? 'Yes' : 'No'),
        escapeCsv(lead.utm_source || ''),
        escapeCsv(lead.utm_medium || ''),
        escapeCsv(lead.utm_campaign || ''),
        escapeCsv(lead.landing_page || ''),
        escapeCsv(lead.created_at)
      ].join(','));
    }

    const csvContent = rows.join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="skill-school-leads-${new Date().toISOString().split('T')[0]}.csv"`);
    res.send(csvContent);
  } catch (error: any) {
    console.error('[API] Leads export error:', error);
    res.status(500).json({ error: 'Failed to export leads.' });
  }
});

// Subject management
apiRouter.get('/admin/subjects', requireAdminAuth, async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    res.json(await getSubjectList());
  } catch (error: any) {
    console.error('[API] Subject list error:', error);
    res.status(500).json({ error: 'Failed to retrieve subjects.' });
  }
});

apiRouter.post('/admin/subjects', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 80) {
      res.status(400).json({ error: 'Subject name is required and must be 80 characters or fewer.' });
      return;
    }

    const subjects = await getSubjectList();
    if (subjects.some((subject) => subject.name.toLowerCase() === name.toLowerCase())) {
      res.status(409).json({ error: 'A subject with that name already exists.' });
      return;
    }

    res.status(201).json(await createSubjectRecord(name));
  } catch (error: any) {
    console.error('[API] Subject create error:', error);
    res.status(500).json({ error: 'Failed to create subject.' });
  }
});

// Faculty CRUD
apiRouter.get('/admin/faculty', requireAdminAuth, async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const list = await getFacultyList(false);
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to retrieve faculty list.' });
  }
});

apiRouter.post('/admin/faculty', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, subject, experience, intro, photo_url, is_visible, display_order } = req.body;
    if (!name || !subject) {
      res.status(400).json({ error: 'Name and subject are required.' });
      return;
    }

    const record = await createFacultyRecord({
      name: name.trim(),
      subject: subject.trim(),
      experience: (experience || '').trim(),
      intro: (intro || '').trim(),
      photo_url: (photo_url || '').trim(),
      is_visible: is_visible !== false && is_visible !== 0,
      display_order: Number(display_order) || 0
    });

    res.status(201).json({ success: true, id: record.id });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to create faculty member.' });
  }
});

apiRouter.put('/admin/faculty/:id', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, subject, experience, intro, photo_url, is_visible, display_order } = req.body;

    await updateFacultyRecord(id, {
      name: name.trim(),
      subject: subject.trim(),
      experience: (experience || '').trim(),
      intro: (intro || '').trim(),
      photo_url: (photo_url || '').trim(),
      is_visible: is_visible !== false && is_visible !== 0 ? 1 : 0,
      display_order: Number(display_order) || 0
    });

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to update faculty member.' });
  }
});

apiRouter.delete('/admin/faculty/:id', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await deleteFacultyRecord(id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to delete faculty member.' });
  }
});

// Sessions CRUD
apiRouter.get('/admin/sessions', requireAdminAuth, async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const list = await getSessionsList(false);
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to retrieve sessions.' });
  }
});

apiRouter.post('/admin/sessions', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const {
      title,
      subject,
      topic,
      faculty_id,
      faculty_name,
      faculty_photo,
      date,
      start_time,
      end_time,
      action_url,
      notes_url,
      is_visible,
      display_order
    } = req.body;

    if (!title || !subject || !date || !start_time || !end_time) {
      res.status(400).json({ error: 'Title, subject, date, start time, and end time are required.' });
      return;
    }
    if (!isValidSessionSchedule(date, start_time, end_time)) {
      res.status(400).json({ error: 'Enter a valid date and ensure the end time is after the start time.' });
      return;
    }

    const record = await createSessionRecord({
      title: title.trim(),
      subject: subject.trim(),
      topic: (topic || '').trim(),
      faculty_id: (faculty_id || '').trim(),
      faculty_name: (faculty_name || '').trim(),
      faculty_photo: (faculty_photo || '').trim(),
      date: date.trim(),
      start_time: start_time.trim(),
      end_time: end_time.trim(),
      status: getSessionStatus(date.trim(), start_time.trim(), end_time.trim()),
      action_url: (action_url || '').trim(),
      notes_url: (notes_url || '').trim(),
      is_visible: is_visible !== false && is_visible !== 0,
      display_order: Number(display_order) || 0
    });

    res.status(201).json({ success: true, id: record.id });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to create session.' });
  }
});

apiRouter.put('/admin/sessions/:id', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const {
      title,
      subject,
      topic,
      faculty_id,
      faculty_name,
      faculty_photo,
      date,
      start_time,
      end_time,
      action_url,
      notes_url,
      is_visible,
      display_order
    } = req.body;

    if (!title || !subject || !date || !start_time || !end_time || !isValidSessionSchedule(date, start_time, end_time)) {
      res.status(400).json({ error: 'Enter a valid title, subject, date, start time, and end time.' });
      return;
    }

    await updateSessionRecord(id, {
      title: title.trim(),
      subject: subject.trim(),
      topic: (topic || '').trim(),
      faculty_id: (faculty_id || '').trim(),
      faculty_name: (faculty_name || '').trim(),
      faculty_photo: (faculty_photo || '').trim(),
      date: date.trim(),
      start_time: start_time.trim(),
      end_time: end_time.trim(),
      status: getSessionStatus(date.trim(), start_time.trim(), end_time.trim()),
      action_url: (action_url || '').trim(),
      notes_url: (notes_url || '').trim(),
      is_visible: is_visible !== false && is_visible !== 0 ? 1 : 0,
      display_order: Number(display_order) || 0
    });

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to update session.' });
  }
});

apiRouter.delete('/admin/sessions/:id', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await deleteSessionRecord(id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to delete session.' });
  }
});

// Website Content Management
apiRouter.get('/admin/content', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const content = await getSiteContentForLanguage(typeof req.query.lang === 'string' ? req.query.lang : undefined);
    res.json(content);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to retrieve website content.' });
  }
});

apiRouter.put('/admin/content', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const updates = req.body;
    if (!updates || typeof updates !== 'object') {
      res.status(400).json({ error: 'Invalid payload.' });
      return;
    }

    const lang = typeof req.query.lang === 'string' ? req.query.lang : undefined;
    await updateSiteContentEntries(updates, lang);
    res.json({ success: true, message: 'Website content updated successfully.' });
  } catch (error: any) {
    res.status(error.message === 'Language not found.' ? 400 : 500).json({
      error: error.message === 'Language not found.' ? error.message : 'Failed to update website content.'
    });
  }
});

// Language and localization settings management
apiRouter.get('/admin/languages', requireAdminAuth, async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    res.json(await getLanguages(false));
  } catch (error) {
    console.error('[API] Admin languages retrieval error:', error);
    res.status(500).json({ error: 'Failed to retrieve languages.' });
  }
});

apiRouter.post('/admin/languages', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { code, name, native_name, is_active, display_order } = req.body || {};
    if (typeof code !== 'string' || !/^[a-z]{2,8}$/.test(code)) {
      res.status(400).json({ error: 'Language code must contain 2 to 8 lowercase letters.' });
      return;
    }
    if (typeof name !== 'string' || !name.trim() || typeof native_name !== 'string' || !native_name.trim()) {
      res.status(400).json({ error: 'Language name and native name are required.' });
      return;
    }
    const existingLanguages = await getLanguages(false);
    if (existingLanguages.some((language) => language.code === code)) {
      res.status(409).json({ error: 'A language with that code already exists.' });
      return;
    }
    const language = await createLanguage({
      code,
      name: name.trim(),
      native_name: native_name.trim(),
      is_active: is_active === false || is_active === 0 ? 0 : 1,
      display_order: Number(display_order) || 0
    });
    res.status(201).json(language);
  } catch (error) {
    console.error('[API] Admin language creation error:', error);
    res.status(500).json({ error: 'Failed to create language.' });
  }
});

apiRouter.put('/admin/languages/:code', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { code } = req.params;
    const { name, native_name, is_active, display_order } = req.body || {};
    if (!/^[a-z]{2,8}$/.test(code)) {
      res.status(400).json({ error: 'Language code must contain 2 to 8 lowercase letters.' });
      return;
    }
    if ((name !== undefined && (typeof name !== 'string' || !name.trim())) ||
        (native_name !== undefined && (typeof native_name !== 'string' || !native_name.trim()))) {
      res.status(400).json({ error: 'Language name and native name cannot be empty.' });
      return;
    }
    const language = await updateLanguage(code, {
      ...(name !== undefined ? { name: name.trim() } : {}),
      ...(native_name !== undefined ? { native_name: native_name.trim() } : {}),
      ...(is_active !== undefined ? { is_active: is_active === false || is_active === 0 ? 0 : 1 } : {}),
      ...(display_order !== undefined ? { display_order: Number(display_order) || 0 } : {})
    });
    if (!language) {
      res.status(404).json({ error: 'Language not found.' });
      return;
    }
    res.json(language);
  } catch (error) {
    console.error('[API] Admin language update error:', error);
    res.status(500).json({ error: 'Failed to update language.' });
  }
});

apiRouter.delete('/admin/languages/:code', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { code } = req.params;
    if (!/^[a-z]{2,8}$/.test(code)) {
      res.status(400).json({ error: 'Language code must contain 2 to 8 lowercase letters.' });
      return;
    }
    const languages = await getLanguages(false);
    const language = languages.find((item) => item.code === code);
    if (!language) {
      res.status(404).json({ error: 'Language not found.' });
      return;
    }
    if (language.is_default) {
      res.status(400).json({ error: 'The default language cannot be deleted.' });
      return;
    }
    await deleteLanguage(code);
    res.json({ success: true });
  } catch (error) {
    console.error('[API] Admin language deletion error:', error);
    res.status(500).json({ error: 'Failed to delete language.' });
  }
});

apiRouter.get('/admin/settings', requireAdminAuth, async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    res.json(await getSettings());
  } catch (error) {
    console.error('[API] Admin settings retrieval error:', error);
    res.status(500).json({ error: 'Failed to retrieve settings.' });
  }
});

apiRouter.put('/admin/settings', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { language_switcher_enabled } = req.body || {};
    if (language_switcher_enabled !== 'true' && language_switcher_enabled !== 'false' &&
        language_switcher_enabled !== true && language_switcher_enabled !== false) {
      res.status(400).json({ error: 'Invalid language switcher setting.' });
      return;
    }
    await updateSettings({ language_switcher_enabled: String(language_switcher_enabled) });
    res.json({ success: true });
  } catch (error) {
    console.error('[API] Admin settings update error:', error);
    res.status(500).json({ error: 'Failed to update settings.' });
  }
});

// Admin Password Update
apiRouter.put('/admin/password', requireAdminAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    if (isSupabaseConfigured && supabase) {
      const { data: admin } = await supabase.from('admins').select('*').eq('id', req.admin!.id).single();
      if (!admin || !verifyPassword(currentPassword, admin.password_hash, admin.salt)) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }
      const { hash, salt } = hashPassword(newPassword);
      await supabase.from('admins').update({ password_hash: hash, salt }).eq('id', req.admin!.id);
      res.json({ success: true, message: 'Password updated successfully.' });
      return;
    }

    // SQLite fallback
    const admin = db.prepare('SELECT password_hash, salt FROM admins WHERE id = ?').get(req.admin!.id) as any;
    if (!admin || !verifyPassword(currentPassword, admin.password_hash, admin.salt)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }

    const { hash, salt } = hashPassword(newPassword);
    db.prepare('UPDATE admins SET password_hash = ?, salt = ? WHERE id = ?').run(hash, salt, req.admin!.id);

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to change password.' });
  }
});
