import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';

const { DatabaseSync } = createRequire(path.join(process.cwd(), 'package.json'))('node:sqlite') as typeof import('node:sqlite');
const isServerless = Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NETLIFY);
const DATA_DIR = isServerless
  ? path.join(os.tmpdir(), 'skillschool')
  : path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'skillschool.db');
export const db = new DatabaseSync(DB_PATH);

// Enable WAL mode for high concurrency
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    token TEXT PRIMARY KEY,
    admin_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    city TEXT,
    school_name TEXT,
    subject TEXT,
    whatsapp_consent INTEGER NOT NULL DEFAULT 1,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    utm_term TEXT,
    utm_content TEXT,
    landing_page TEXT,
    ip_hash TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone);
  CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);

  CREATE TABLE IF NOT EXISTS faculty (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    experience TEXT NOT NULL,
    intro TEXT NOT NULL,
    photo_url TEXT,
    is_visible INTEGER NOT NULL DEFAULT 1,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    topic TEXT NOT NULL,
    faculty_id TEXT,
    faculty_name TEXT NOT NULL,
    faculty_photo TEXT,
    date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    status TEXT NOT NULL,
    action_url TEXT,
    notes_url TEXT,
    is_visible INTEGER NOT NULL DEFAULT 1,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS subjects (
    name TEXT PRIMARY KEY COLLATE NOCASE,
    created_at TEXT NOT NULL
  );

  INSERT OR IGNORE INTO subjects (name, created_at) VALUES
    ('Accountancy', CURRENT_TIMESTAMP),
    ('Economics', CURRENT_TIMESTAMP),
    ('Statistics', CURRENT_TIMESTAMP),
    ('Business Studies', CURRENT_TIMESTAMP),
    ('English', CURRENT_TIMESTAMP);

  INSERT OR IGNORE INTO subjects (name, created_at)
    SELECT DISTINCT TRIM(subject), CURRENT_TIMESTAMP
    FROM sessions
    WHERE TRIM(subject) <> '';

  CREATE TABLE IF NOT EXISTS site_content (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS languages (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    native_name TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS site_content_translations (
    key TEXT NOT NULL,
    language_code TEXT NOT NULL,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (key, language_code),
    FOREIGN KEY (language_code) REFERENCES languages(code) ON DELETE CASCADE
  );
`);

// Password hashing helper
export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const chosenSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, chosenSalt, 64).toString('hex');
  return { hash, salt: chosenSalt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const computed = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(computed, 'utf-8'), Buffer.from(hash, 'utf-8'));
}

// Seed initial administrator
export function seedInitialAdmin(): void {
  const targetEmail = 'graphic@dronafoundation.edu.in';
  const targetPass = 'Priyam@Skill.College1622112';
  const { hash, salt } = hashPassword(targetPass);

  const existing = db.prepare('SELECT id FROM admins WHERE LOWER(username) = ?').get(targetEmail.toLowerCase()) as { id: string } | undefined;
  if (!existing) {
    const adminId = 'admin_' + crypto.randomUUID();
    db.prepare(`
      INSERT INTO admins (id, username, password_hash, salt, name, role, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      adminId,
      targetEmail.toLowerCase(),
      hash,
      salt,
      'Skill School Admin',
      'superadmin',
      new Date().toISOString()
    );
    console.log(`[DB] Administrator created: ${targetEmail}`);
  } else {
    db.prepare(`
      UPDATE admins SET password_hash = ?, salt = ? WHERE id = ?
    `).run(hash, salt, existing.id);
    console.log(`[DB] Administrator password synchronized for: ${targetEmail}`);
  }
}

// Seed authentic initial content
export function seedInitialData(): void {
  // Check faculty
  const facultyCount = (db.prepare('SELECT COUNT(*) as count FROM faculty').get() as { count: number }).count;
  if (facultyCount === 0) {
    const defaultFaculty = [
      {
        id: 'fac_1',
        name: 'CA Darshan Shah',
        subject: 'Accountancy',
        experience: '14+ Years Teaching Experience',
        intro: 'Chartered Accountant & veteran GSEB Commerce educator. Trained 12,000+ students with 150+ scoring 100/100 in Board Accounts.',
        photo_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
        display_order: 1
      },
      {
        id: 'fac_2',
        name: 'Prof. Snehal Mehta',
        subject: 'Statistics',
        experience: '12+ Years Teaching Experience',
        intro: 'M.Sc. Statistics, author of GSEB quick-revision formula guides. Known for demystifying Index Numbers, Linear Correlation, and Probability.',
        photo_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400',
        display_order: 2
      },
      {
        id: 'fac_3',
        name: 'Dr. Kruti Patel',
        subject: 'Economics',
        experience: '11+ Years Teaching Experience',
        intro: 'Ph.D. in Macroeconomics. Simplifies complex GSEB theory into real-life Gujarati and English board examples with high scoring diagrams.',
        photo_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400',
        display_order: 3
      },
      {
        id: 'fac_4',
        name: 'Prof. Hitesh Rawal',
        subject: 'Business Studies (B.A.)',
        experience: '15+ Years Teaching Experience',
        intro: 'Former GSEB Paper Evaluator and Board moderation panelist. Expert in keyword-based presentation to secure 95+ in Commerce Organisation.',
        photo_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400',
        display_order: 4
      }
    ];

    const insertFac = db.prepare(`
      INSERT INTO faculty (id, name, subject, experience, intro, photo_url, is_visible, display_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);

    for (const f of defaultFaculty) {
      insertFac.run(f.id, f.name, f.subject, f.experience, f.intro, f.photo_url, f.display_order, new Date().toISOString());
    }
  }

  // Check sessions
  const sessionsCount = (db.prepare('SELECT COUNT(*) as count FROM sessions').get() as { count: number }).count;
  if (sessionsCount === 0) {
    const today = new Date();
    const formatDate = (d: Date) => d.toISOString().split('T')[0];
    
    const d0 = new Date(today);
    const d1 = new Date(today);
    d1.setDate(today.getDate() + 1);
    const d2 = new Date(today);
    d2.setDate(today.getDate() + 2);
    const d3 = new Date(today);
    d3.setDate(today.getDate() + 3);

    const defaultSessions = [
      {
        id: 'ses_1',
        title: 'Partnership Final Accounts — Board Masterclass & 8-Mark Adjustments',
        subject: 'Accountancy',
        topic: 'Chapter 2: Final Accounts of Partnership Firm',
        faculty_id: 'fac_1',
        faculty_name: 'CA Darshan Shah',
        faculty_photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
        date: formatDate(d0),
        start_time: '18:00',
        end_time: '19:15',
        status: 'Live Now',
        action_url: 'https://meet.google.com/skill-school-live',
        notes_url: '#resources',
        display_order: 1
      },
      {
        id: 'ses_2',
        title: 'Index Numbers Guaranteed 5-Mark Formulas & Weightage Methods',
        subject: 'Statistics',
        topic: 'Part 1, Chapter 1: Index Numbers (Laspeyres, Paasche & Fisher)',
        faculty_id: 'fac_2',
        faculty_name: 'Prof. Snehal Mehta',
        faculty_photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
        date: formatDate(d0),
        start_time: '19:30',
        end_time: '20:30',
        status: 'Upcoming',
        action_url: 'https://meet.google.com/skill-school-live',
        notes_url: '#resources',
        display_order: 2
      },
      {
        id: 'ses_3',
        title: 'Money & Banking — High-Yield 3 & 5 Mark Questions',
        subject: 'Economics',
        topic: 'Chapter 4: Banking and Monetary Policy (RBI Quantitative Tools)',
        faculty_id: 'fac_3',
        faculty_name: 'Dr. Kruti Patel',
        faculty_photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
        date: formatDate(d1),
        start_time: '18:00',
        end_time: '19:15',
        status: 'Upcoming',
        action_url: 'https://meet.google.com/skill-school-live',
        notes_url: '#resources',
        display_order: 3
      },
      {
        id: 'ses_4',
        title: 'Nature & Significance of Management — Distinction Case Studies',
        subject: 'Business Studies',
        topic: 'Chapter 1: Management as Art, Science and Profession',
        faculty_id: 'fac_4',
        faculty_name: 'Prof. Hitesh Rawal',
        faculty_photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
        date: formatDate(d2),
        start_time: '18:00',
        end_time: '19:15',
        status: 'Upcoming',
        action_url: 'https://meet.google.com/skill-school-live',
        notes_url: '#resources',
        display_order: 4
      },
      {
        id: 'ses_5',
        title: 'Accounting for Share Capital — Issue, Forfeiture & Re-issue',
        subject: 'Accountancy',
        topic: 'Part 2, Chapter 1: Accounting for Share Capital',
        faculty_id: 'fac_1',
        faculty_name: 'CA Darshan Shah',
        faculty_photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
        date: formatDate(d3),
        start_time: '18:00',
        end_time: '19:30',
        status: 'Upcoming',
        action_url: 'https://meet.google.com/skill-school-live',
        notes_url: '#resources',
        display_order: 5
      }
    ];

    const insertSes = db.prepare(`
      INSERT INTO sessions (id, title, subject, topic, faculty_id, faculty_name, faculty_photo, date, start_time, end_time, status, action_url, notes_url, is_visible, display_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);

    for (const s of defaultSessions) {
      insertSes.run(
        s.id,
        s.title,
        s.subject,
        s.topic,
        s.faculty_id,
        s.faculty_name,
        s.faculty_photo,
        s.date,
        s.start_time,
        s.end_time,
        s.status,
        s.action_url,
        s.notes_url,
        s.display_order,
        new Date().toISOString()
      );
    }
  }

  // Seed comprehensive default site content for every section from top strip to bottom footer
  const defaultContent: Record<string, string> = {
    // Top Strip
    top_strip_text: 'Gujarat Board (GSEB) Class 12 Commerce — Complete Syllabus Batch 2026',
    top_strip_badge: '100% Free Initiative',
    top_strip_visible: 'true',

    // Navbar
    brand_name: 'SkillSchool',
    brand_subtext: 'An initiative by Skill.College',
    nav_cta_text: 'Join Free',
    nav_what_you_get: 'What You Get',
    nav_class_schedule: 'Class Schedule',
    nav_faculty: 'Faculty',
    nav_study_material: 'Study Material',

    // Hero
    hero_badge: 'Gujarat Board Class 12 Commerce • Batch 2026',
    hero_headline: 'Your Class 12. Now with great teachers.',
    hero_headline_primary: 'Your Class 12.',
    hero_headline_accent: 'Now with great teachers.',
    hero_supporting: 'Learn from experienced faculty through free live classes, recorded lectures, study material and exam resources.',
    hero_check_1: '100% Free — No hidden tuition fees',
    hero_check_2: 'GSEB Commerce Board curriculum',
    hero_check_3: 'Daily live sessions + permanent replays',
    hero_check_4: 'Solved papers, formulas & chapter notes',
    hero_primary_cta: 'Join Skill School Free',
    hero_secondary_cta: 'Explore Class Schedule',
    hero_trust_badge_1: 'Verified Faculty',
    hero_trust_badge_2: 'Accountancy • Stats • Eco • B.A.',
    hero_classroom_title: 'GSEB Accounts: Partnership Final Accounts',
    hero_classroom_attendees: '1,420 Watching',
    hero_classroom_image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&q=80&w=800',
    hero_teacher_name: 'CA Darshan Shah',
    hero_teacher_tag: 'Faculty',
    hero_teacher_image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    hero_teacher_quote: 'Remember, unrecorded credit purchases affect both Purchases and Creditors...',
    hero_chat_user1: 'Bhavik (Surat)',
    hero_chat_comment1: 'Sir this hidden adjustment logic is so clear now! Thank you.',
    hero_chat_user2: 'Priya (Ahmedabad)',
    hero_chat_comment2: 'Are these notes available in Gujarati & English medium?',
    hero_chat_reply: 'Yes Priya, download complete PDF notes immediately after class!',
    hero_zero_cost_title: 'Zero Cost To You',
    hero_zero_cost_subtitle: 'Sponsored by Skill.College ecosystem',

    // What You Get
    what_badge: 'Everything you need to excel in Class 12 Commerce',
    what_headline: 'What you get with Skill School',
    what_subheadline: 'A comprehensive, structured academic support system for Gujarat Board Class 12 Commerce — completely free.',
    what_card1_title: 'Live Classes',
    what_card1_desc: 'Learn directly from experienced faculty in scheduled, interactive sessions designed around the Gujarat Board blueprint.',
    what_card1_benefit: 'Ask doubts directly during class',
    what_card2_title: 'Recorded Lectures',
    what_card2_desc: 'Revisit completed classes anytime through the app. Permanent video replays with speed controls and chapter marks.',
    what_card2_benefit: 'Never miss a concept due to school hours',
    what_card3_title: 'Study Material',
    what_card3_desc: 'Access curated chapter notes, formula cheat sheets, and board-oriented revision guides written by experienced teachers.',
    what_card3_benefit: 'Concise revision before exams',
    what_card4_title: 'Exam Papers',
    what_card4_desc: 'Practice with available exam papers, previous years board solutions, and model question banks with step marking schemes.',
    what_card4_benefit: 'Master exact GSEB marking schemes',

    // Schedule Section
    schedule_badge: 'Live Class Schedule',
    schedule_headline: 'Weekly Class Timetable',
    schedule_subheadline: 'Interactive live lectures held daily. Replays automatically saved.',

    // Faculty Section
    faculty_badge: 'Experienced Gujarat Board Educators',
    faculty_headline: "Learn from Gujarat's finest teachers",
    faculty_subheadline: 'Educators with over a decade of experience preparing students for GSEB Class 12 Commerce board examinations.',

    // Recorded Learning Section
    recorded_badge: 'Permanent Recorded Archive',
    recorded_headline: "Missed the class? You didn't miss the learning.",
    recorded_supporting: 'Every single live lecture is recorded and archived inside the Skill School app. Whether you had school, tuition, or missed a class, your lessons are permanently available at 1x, 1.25x or 1.5x speed with chapter markers.',
    recorded_step1_title: 'Live Class',
    recorded_step1_desc: 'Attend the daily live session with Gujarat Board faculty. Interact and resolve doubts on the spot.',
    recorded_step2_title: 'Auto Recording',
    recorded_step2_desc: 'Class automatically processes in high definition with chapter timestamps and board notes attached.',
    recorded_step3_title: 'Revise Anytime',
    recorded_step3_desc: 'Watch at your own pace before preliminary or board exams at 1.25x or 1.5x speed. Access never expires.',
    recorded_banner_title: 'Ready to access the complete Class 12 Commerce video library?',
    recorded_banner_desc: 'Accountancy, Statistics, Economics, and B.A. — all organized by GSEB chapters.',
    recorded_banner_cta: 'Get Free Access',

    // Learning Resources
    resources_badge: 'Curated Academic Vault',
    resources_headline: 'Class 12 Commerce Learning Resources',
    resources_subheadline: 'Hand-crafted notes, formula sheets, and solved Gujarat Board papers available to all enrolled students at zero cost.',
    res_card1_title: 'Board Study Notes',
    res_card1_tag: 'Handwritten & Typed',
    res_card1_desc: 'Chapter-by-chapter summaries covering key definitions, distinguishing features, and important illustrations for Accounts, Economics, and B.A.',
    res_card1_badge: 'GSEB 2026 Aligned',
    res_card2_title: 'Formulas & Study Material',
    res_card2_tag: 'Quick Revision Cheatsheets',
    res_card2_desc: 'Comprehensive formula banks for Statistics (Index numbers, correlation, regression) and Accountancy adjustment checklists.',
    res_card2_badge: '5-Minute Revision',
    res_card3_title: 'Previous Board Exam Papers',
    res_card3_tag: '5 Years Solved Papers',
    res_card3_desc: 'Official Gujarat Board March & July examination papers with official model answer keys and step-by-step mark distribution.',
    res_card3_badge: 'Model Solutions Included',
    res_card4_title: 'Complete Lecture Library',
    res_card4_tag: 'Organized by Subject',
    res_card4_desc: 'Permanent archive of all live classes categorized chapter-wise with timestamps, practice sum assignments, and classroom slides.',
    res_card4_badge: 'Permanent Access',

    // Student Interest Form
    form_badge: 'Zero Tuition Fees • Gujarat Board Class 12',
    form_headline: "Start learning. It's free.",
    form_supporting: 'Join Skill School to receive class updates, schedules and learning resources.',
    form_consent_text: 'I agree to receive daily Gujarat Board Class 12 Commerce class links, timetables, and free study notes on WhatsApp or phone.',
    form_button_text: 'Join Skill School Free',
    form_trust_text: 'Your number is strictly used for class updates. No spam, ever.',

    // Ecosystem Bridge
    bridge_badge: 'The Bigger Picture',
    bridge_headline: "Learning doesn't stop at Class 12.",
    bridge_copy: "Skill School helps you prepare for today. Skill.College helps you prepare for what's next through skills, experience and industry-connected higher education.",
    bridge_link_text: 'Explore Skill.College Ecosystem',
    bridge_link_url: 'https://skill.college',

    // Final CTA & Footer
    final_cta_badge: 'Free GSEB Class 12 Commerce Learning',
    final_cta_headline: 'Your learning journey starts here.',
    final_cta_supporting: 'Get instant access to live lectures, board-scoring notes, and expert guidance — zero fee, zero barriers.',
    final_cta_button: 'Join Skill School Free',
    footer_brand_desc: 'A non-profit learning initiative by Skill.College dedicated to providing free, high-caliber live education and board exam resources to every Gujarat Board Class 12 Commerce student.',
    footer_tagline: 'Great education. Free for every student.',
    contact_email: 'support@skillschool.in',
    contact_phone: '+91 79 4912 3400',
    contact_address: 'Ahmedabad, Gujarat, India',
    whatsapp_community_url: 'https://chat.whatsapp.com/skill-school-commerce-12',
    footer_copyright: '© 2026 Skill School. Part of the Skill.College network.'
  };

  const insertContent = db.prepare(`
    INSERT OR IGNORE INTO site_content (key, value, updated_at)
    VALUES (?, ?, ?)
  `);

  for (const [k, v] of Object.entries(defaultContent)) {
    insertContent.run(k, v, new Date().toISOString());
  }
}

export function seedLanguagesAndSettings(): void {
  const now = new Date().toISOString();
  const insertLanguage = db.prepare(`
    INSERT OR IGNORE INTO languages (code, name, native_name, is_default, is_active, display_order, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertLanguage.run('en', 'English', 'English', 1, 1, 0, now);
  insertLanguage.run('gu', 'Gujarati', 'ગુજરાતી', 0, 1, 1, now);
  insertLanguage.run('hi', 'Hindi', 'हिन्दी', 0, 1, 2, now);
  db.prepare(`
    INSERT OR IGNORE INTO settings (key, value, updated_at)
    VALUES (?, ?, ?)
  `).run('language_switcher_enabled', 'true', now);
}

// Run initial seed on load
seedInitialAdmin();
seedInitialData();
seedLanguagesAndSettings();
