-- ====================================================================
-- SKILL SCHOOL — SUPABASE POSTGRESQL SCHEMA & SEED DATA
-- Run this complete script in the Supabase Dashboard -> SQL Editor
-- ====================================================================

-- 1. Enable pgcrypto for UUIDs and hashing
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Create tables
CREATE TABLE IF NOT EXISTS public.admins (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_sessions (
    token TEXT PRIMARY KEY,
    admin_id TEXT NOT NULL REFERENCES public.admins(id) ON DELETE CASCADE,
    created_at BIGINT NOT NULL,
    expires_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.leads (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    city TEXT,
    school_name TEXT,
    subject TEXT,
    whatsapp_consent INT NOT NULL DEFAULT 1,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    utm_term TEXT,
    utm_content TEXT,
    landing_page TEXT,
    ip_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_phone ON public.leads(phone);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at);

CREATE TABLE IF NOT EXISTS public.faculty (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    experience TEXT NOT NULL,
    intro TEXT NOT NULL,
    photo_url TEXT,
    is_visible INT NOT NULL DEFAULT 1,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sessions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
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
    is_visible INT NOT NULL DEFAULT 1,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subjects (
    name TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.site_content (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.languages (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    native_name TEXT NOT NULL,
    is_default INT NOT NULL DEFAULT 0,
    is_active INT NOT NULL DEFAULT 1,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.site_content_translations (
    key TEXT NOT NULL,
    language_code TEXT NOT NULL REFERENCES public.languages(code) ON DELETE CASCADE,
    value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (key, language_code)
);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content_translations ENABLE ROW LEVEL SECURITY;

-- Public can read site_content, faculty, and visible sessions
DROP POLICY IF EXISTS "Allow public read site_content" ON public.site_content;
CREATE POLICY "Allow public read site_content" ON public.site_content FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public read languages" ON public.languages;
CREATE POLICY "Allow public read languages" ON public.languages FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public read settings" ON public.settings;
CREATE POLICY "Allow public read settings" ON public.settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public read site_content_translations" ON public.site_content_translations;
CREATE POLICY "Allow public read site_content_translations" ON public.site_content_translations FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public read faculty" ON public.faculty;
CREATE POLICY "Allow public read faculty" ON public.faculty FOR SELECT USING (is_visible = 1);
DROP POLICY IF EXISTS "Allow public read sessions" ON public.sessions;
CREATE POLICY "Allow public read sessions" ON public.sessions FOR SELECT USING (is_visible = 1);

-- Public can insert leads (registration form)
DROP POLICY IF EXISTS "Allow public insert leads" ON public.leads;
CREATE POLICY "Allow public insert leads" ON public.leads FOR INSERT WITH CHECK (true);

-- Service role has full unrestricted access to everything
DROP POLICY IF EXISTS "Allow service role full access to admins" ON public.admins;
CREATE POLICY "Allow service role full access to admins" ON public.admins FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Allow service role full access to admin_sessions" ON public.admin_sessions;
CREATE POLICY "Allow service role full access to admin_sessions" ON public.admin_sessions FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Allow service role full access to leads" ON public.leads;
CREATE POLICY "Allow service role full access to leads" ON public.leads FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Allow service role full access to faculty" ON public.faculty;
CREATE POLICY "Allow service role full access to faculty" ON public.faculty FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Allow service role full access to sessions" ON public.sessions;
CREATE POLICY "Allow service role full access to sessions" ON public.sessions FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Allow service role full access to site_content" ON public.site_content;
CREATE POLICY "Allow service role full access to site_content" ON public.site_content FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Allow service role full access to languages" ON public.languages;
CREATE POLICY "Allow service role full access to languages" ON public.languages FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Allow service role full access to settings" ON public.settings;
CREATE POLICY "Allow service role full access to settings" ON public.settings FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Allow service role full access to site_content_translations" ON public.site_content_translations;
CREATE POLICY "Allow service role full access to site_content_translations" ON public.site_content_translations FOR ALL USING (true) WITH CHECK (true);

INSERT INTO public.languages (code, name, native_name, is_default, is_active, display_order)
VALUES
('en', 'English', 'English', 1, 1, 0),
('gu', 'Gujarati', 'ગુજરાતી', 0, 1, 1),
('hi', 'Hindi', 'हिन्दी', 0, 1, 2)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.settings (key, value)
VALUES ('language_switcher_enabled', 'true')
ON CONFLICT (key) DO NOTHING;

-- ====================================================================
-- SEED INITIAL ADMINISTRATOR
-- Username: graphic@dronafoundation.edu.in
-- Password: Priyam@Skill.College1622112
-- ====================================================================
INSERT INTO public.admins (id, username, password_hash, salt, name, role, created_at)
VALUES (
    'admin_root',
    'graphic@dronafoundation.edu.in',
    '4494ad18556e284697898082394791e8710beb041d623e38b933c9fc74764e4c3cc1a404f27eafc056e575298bf444ff01ad0e9324756b7e8f0dc77b2a2b108d',
    '23d463b361bb53a5c711a141bdf0d9ce',
    'Skill School Admin',
    'superadmin',
    NOW()
)
ON CONFLICT (username) DO UPDATE
SET password_hash = EXCLUDED.password_hash,
    salt = EXCLUDED.salt;

-- ====================================================================
-- SEED INITIAL FACULTY
-- ====================================================================
INSERT INTO public.faculty (id, name, subject, experience, intro, photo_url, is_visible, display_order)
VALUES
('fac_1', 'CA Darshan Shah', 'Accountancy', '14+ Years Teaching Experience', 'Chartered Accountant & veteran GSEB Commerce educator. Trained 12,000+ students with 150+ scoring 100/100 in Board Accounts.', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400', 1, 1),
('fac_2', 'Prof. Snehal Mehta', 'Statistics', '12+ Years Teaching Experience', 'M.Sc. Statistics, author of GSEB quick-revision formula guides. Known for demystifying Index Numbers, Linear Correlation, and Probability.', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400', 1, 2),
('fac_3', 'Dr. Kruti Patel', 'Economics', '11+ Years Teaching Experience', 'Ph.D. in Macroeconomics. Simplifies complex GSEB theory into real-life Gujarati and English board examples with high scoring diagrams.', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400', 1, 3),
('fac_4', 'Prof. Hitesh Rawal', 'Business Studies (B.A.)', '15+ Years Teaching Experience', 'Former GSEB Paper Evaluator and Board moderation panelist. Expert in keyword-based presentation to secure 95+ in Commerce Organisation.', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400', 1, 4)
ON CONFLICT (id) DO NOTHING;

-- ====================================================================
-- SEED INITIAL SESSIONS
-- ====================================================================
INSERT INTO public.sessions (id, title, subject, topic, faculty_id, faculty_name, faculty_photo, date, start_time, end_time, status, action_url, notes_url, is_visible, display_order)
VALUES
('ses_1', 'Partnership Final Accounts — Board Masterclass & 8-Mark Adjustments', 'Accountancy', 'Chapter 2: Final Accounts of Partnership Firm', 'fac_1', 'CA Darshan Shah', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200', CURRENT_DATE::text, '18:00', '19:15', 'Live Now', 'https://meet.google.com/skill-school-live', '#resources', 1, 1),
('ses_2', 'Index Numbers Guaranteed 5-Mark Formulas & Weightage Methods', 'Statistics', 'Part 1, Chapter 1: Index Numbers (Laspeyres, Paasche & Fisher)', 'fac_2', 'Prof. Snehal Mehta', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200', CURRENT_DATE::text, '19:30', '20:30', 'Upcoming', 'https://meet.google.com/skill-school-live', '#resources', 1, 2),
('ses_3', 'Money & Banking — High-Yield 3 & 5 Mark Questions', 'Economics', 'Chapter 4: Banking and Monetary Policy (RBI Quantitative Tools)', 'fac_3', 'Dr. Kruti Patel', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200', (CURRENT_DATE + INTERVAL '1 day')::date::text, '18:00', '19:15', 'Upcoming', 'https://meet.google.com/skill-school-live', '#resources', 1, 3),
('ses_4', 'Nature & Significance of Management — Distinction Case Studies', 'Business Studies', 'Chapter 1: Management as Art, Science and Profession', 'fac_4', 'Prof. Hitesh Rawal', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200', (CURRENT_DATE + INTERVAL '2 days')::date::text, '18:00', '19:15', 'Upcoming', 'https://meet.google.com/skill-school-live', '#resources', 1, 4),
('ses_5', 'Accounting for Share Capital — Issue, Forfeiture & Re-issue', 'Accountancy', 'Part 2, Chapter 1: Accounting for Share Capital', 'fac_1', 'CA Darshan Shah', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200', (CURRENT_DATE + INTERVAL '3 days')::date::text, '18:00', '19:30', 'Upcoming', 'https://meet.google.com/skill-school-live', '#resources', 1, 5)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.subjects (name)
VALUES ('Accountancy'), ('Economics'), ('Statistics'), ('Business Studies'), ('English')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.subjects (name)
SELECT DISTINCT BTRIM(subject)
FROM public.sessions
WHERE BTRIM(subject) <> ''
ON CONFLICT (name) DO NOTHING;

-- ====================================================================
-- SEED INITIAL SITE CONTENT
-- ====================================================================
INSERT INTO public.site_content (key, value, updated_at)
VALUES
('top_strip_text', 'Gujarat Board (GSEB) Class 12 Commerce — Complete Syllabus Batch 2026', NOW()),
('top_strip_badge', '100% Free Initiative', NOW()),
('top_strip_visible', 'true', NOW()),
('brand_name', 'SkillSchool', NOW()),
('brand_subtext', 'An initiative by Skill.College', NOW()),
('nav_cta_text', 'Join Free', NOW()),
('nav_what_you_get', 'What You Get', NOW()),
('nav_class_schedule', 'Class Schedule', NOW()),
('nav_faculty', 'Faculty', NOW()),
('nav_study_material', 'Study Material', NOW()),
('hero_badge', 'Gujarat Board Class 12 Commerce • Batch 2026', NOW()),
('hero_headline', 'Your Class 12. Now with great teachers.', NOW()),
('hero_headline_primary', 'Your Class 12.', NOW()),
('hero_headline_accent', 'Now with great teachers.', NOW()),
('hero_supporting', 'Learn from experienced faculty through free live classes, recorded lectures, study material and exam resources.', NOW()),
('hero_check_1', '100% Free — No hidden tuition fees', NOW()),
('hero_check_2', 'GSEB Commerce Board curriculum', NOW()),
('hero_check_3', 'Daily live sessions + permanent replays', NOW()),
('hero_check_4', 'Solved papers, formulas & chapter notes', NOW()),
('hero_primary_cta', 'Join Skill School Free', NOW()),
('hero_secondary_cta', 'Explore Class Schedule', NOW()),
('hero_trust_badge_1', 'Verified Faculty', NOW()),
('hero_trust_badge_2', 'Accountancy • Stats • Eco • B.A.', NOW()),
('hero_classroom_title', 'GSEB Accounts: Partnership Final Accounts', NOW()),
('hero_classroom_attendees', '1,420 Watching', NOW()),
('hero_classroom_image', 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&q=80&w=800', NOW()),
('hero_teacher_name', 'CA Darshan Shah', NOW()),
('hero_teacher_tag', 'Faculty', NOW()),
('hero_teacher_image', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200', NOW()),
('hero_teacher_quote', 'Remember, unrecorded credit purchases affect both Purchases and Creditors...', NOW()),
('hero_chat_user1', 'Bhavik (Surat)', NOW()),
('hero_chat_comment1', 'Sir this hidden adjustment logic is so clear now! Thank you.', NOW()),
('hero_chat_user2', 'Priya (Ahmedabad)', NOW()),
('hero_chat_comment2', 'Are these notes available in Gujarati & English medium?', NOW()),
('hero_chat_reply', 'Yes Priya, download complete PDF notes immediately after class!', NOW()),
('hero_zero_cost_title', 'Zero Cost To You', NOW()),
('hero_zero_cost_subtitle', 'Sponsored by Skill.College ecosystem', NOW()),
('what_badge', 'Everything you need to excel in Class 12 Commerce', NOW()),
('what_headline', 'What you get with Skill School', NOW()),
('what_subheadline', 'A comprehensive, structured academic support system for Gujarat Board Class 12 Commerce — completely free.', NOW()),
('what_card1_title', 'Live Classes', NOW()),
('what_card1_desc', 'Learn directly from experienced faculty in scheduled, interactive sessions designed around the Gujarat Board blueprint.', NOW()),
('what_card1_tag', 'Interactive & Daily', NOW()),
('what_card1_b1', 'Direct doubt clearance with mentors', NOW()),
('what_card1_b2', 'Board blueprint question breakdown', NOW()),
('what_card1_b3', 'Structured evening batch timings', NOW()),
('what_card2_title', 'Recorded Lectures', NOW()),
('what_card2_desc', 'Never fall behind. Missed lectures are archived in high definition with permanent access throughout your academic year.', NOW()),
('what_card2_tag', 'Permanent Replay Library', NOW()),
('what_card2_b1', 'Unlimited 24/7 repeat access', NOW()),
('what_card2_b2', 'Searchable topic & chapter index', NOW()),
('what_card2_b3', 'Available on web and mobile app', NOW()),
('what_card3_title', 'Study Material', NOW()),
('what_card3_desc', 'Download structured chapter summaries, mind-maps, and concise formula booklets curated by leading educators.', NOW()),
('what_card3_tag', 'Curated PDF Notes', NOW()),
('what_card3_b1', 'GSEB textbook chapter summaries', NOW()),
('what_card3_b2', 'Accountancy & Statistics formula sheets', NOW()),
('what_card3_b3', 'Bilingual notes (Gujarati & English)', NOW()),
('what_card4_title', 'Exam Papers', NOW()),
('what_card4_desc', 'Practice with past 5-year GSEB board question papers, model test sets, and board examiner marking schemes.', NOW()),
('what_card4_tag', 'Solved Board Papers', NOW()),
('what_card4_b1', 'Previous 5 years GSEB solved papers', NOW()),
('what_card4_b2', 'Chapter-wise expected question banks', NOW()),
('what_card4_b3', 'Board moderation marking breakdown', NOW()),
('schedule_badge', 'Live & Interactive Schedule', NOW()),
('schedule_headline', 'Class 12 Commerce Schedule', NOW()),
('schedule_subheadline', 'Join daily live evening sessions. Times are displayed in Indian Standard Time (IST).', NOW()),
('faculty_badge', 'Subject Specialists', NOW()),
('faculty_headline', 'Learn from experienced teachers', NOW()),
('faculty_subheadline', 'Our faculty members bring decades of dedicated Gujarat Board Commerce coaching experience and proven student success.', NOW()),
('recorded_badge', 'Anytime Replay Access', NOW()),
('recorded_headline', 'Missed the class? You did not miss the learning.', NOW()),
('recorded_subheadline', 'Every live session is automatically recorded and archived with permanent access in the Skill School app.', NOW()),
('recorded_step1_title', '1. Attend Live Session', NOW()),
('recorded_step1_desc', 'Participate in live interactive evening classes, ask questions in real time, and solve board problems with faculty.', NOW()),
('recorded_step2_title', '2. Automatic Cloud Recording', NOW()),
('recorded_step2_desc', 'Within minutes of class conclusion, the high-definition recording and whiteboard annotations are saved to your library.', NOW()),
('recorded_step3_title', '3. Revise Anytime, Anywhere', NOW()),
('recorded_step3_desc', 'Review difficult concepts at 1.5x speed before school unit tests, prelims, or final Gujarat Board examinations.', NOW()),
('recorded_banner_headline', 'Permanent Access. Zero Expiration.', NOW()),
('recorded_banner_subheadline', 'Your lectures remain accessible right until your final GSEB Board examinations in March.', NOW()),
('recorded_banner_cta', 'Join To Get Access', NOW()),
('resources_badge', 'Free Academic Downloads', NOW()),
('resources_headline', 'Download Study Material & Past Papers', NOW()),
('resources_subheadline', 'Essential GSEB commerce study resources prepared and reviewed by subject specialists.', NOW()),
('resources_card1_badge', 'Instant Download', NOW()),
('resources_card1_title', 'Chapter Notes & Summaries', NOW()),
('resources_card1_desc', 'Concise chapter notes with highlighted key points, board definitions, and illustrations for fast revision.', NOW()),
('resources_card1_link', '#form', NOW()),
('resources_card2_badge', 'Quick Revision', NOW()),
('resources_card2_title', 'Formula Sheets & Adjustments', NOW()),
('resources_card2_desc', 'Ready-reckoner formula charts for Statistics index numbers, correlation, regression, and Accounts adjustments.', NOW()),
('resources_card2_link', '#form', NOW()),
('resources_card3_badge', 'Practice Sets', NOW()),
('resources_card3_title', 'GSEB Solved Exam Papers', NOW()),
('resources_card3_desc', 'Last 5 years Gujarat Board final question papers with official step-by-step marking schemes.', NOW()),
('resources_card3_link', '#form', NOW()),
('resources_card4_badge', 'Online Portal', NOW()),
('resources_card4_title', 'Recorded Lecture Library', NOW()),
('resources_card4_desc', 'Browse the complete archive of past live stream recordings categorized by subject and chapter.', NOW()),
('resources_card4_link', '#schedule', NOW()),
('form_badge', 'Free Enrollment', NOW()),
('form_headline', 'Start learning. It is free.', NOW()),
('form_subheadline', 'Join Skill School today to receive live class links, daily schedules, and download free study resources.', NOW()),
('form_consent_text', 'I consent to receiving educational updates, class schedules, and revision materials on WhatsApp or SMS.', NOW()),
('form_cta', 'Join Skill School Free', NOW()),
('form_guarantee', '100% free initiative. No tuition fees or credit card required.', NOW()),
('ecosystem_badge', 'Next Steps in Higher Education', NOW()),
('ecosystem_headline', 'Learning does not stop at Class 12.', NOW()),
('ecosystem_body', 'Skill School helps you prepare for today with exceptional board preparation. Skill.College helps you prepare for what is next through modern job skills, real-world industry experience, and future-ready higher education.', NOW()),
('ecosystem_cta_text', 'Learn More About Skill.College', NOW()),
('ecosystem_url', 'https://skill.college', NOW()),
('footer_final_badge', 'Batch 2026 Free Access', NOW()),
('footer_final_headline', 'Your Class 12 journey starts today.', NOW()),
('footer_final_subheadline', 'Join hundreds of Gujarat Board Commerce students attending daily expert sessions.', NOW()),
('footer_final_cta', 'Join Skill School Free', NOW()),
('footer_brand_desc', 'A dedicated academic support initiative providing free quality education to Gujarat Board Class 12 Commerce students.', NOW()),
('footer_tagline', 'Empowering every student with great teachers and zero financial barrier.', NOW()),
('footer_contact_email', 'contact@skill.college', NOW()),
('footer_contact_phone', '+91 98765 43210', NOW()),
('footer_contact_address', 'Gujarat, India', NOW()),
('footer_whatsapp_link', 'https://chat.whatsapp.com/skillschool-class12', NOW()),
('footer_copyright', 'Skill School. An educational initiative by Skill.College. All rights reserved.', NOW())
ON CONFLICT (key) DO NOTHING;
