export interface Faculty {
  id: string;
  name: string;
  subject: string;
  experience: string;
  intro: string;
  photo_url?: string;
  is_visible?: number;
  display_order?: number;
  created_at?: string;
}

export interface Subject {
  name: string;
  created_at?: string;
}

export type SessionStatus = 'Upcoming' | 'Live Now' | 'Recording Available';

export interface ClassSession {
  id: string;
  title: string;
  subject: string;
  topic: string;
  faculty_id?: string;
  faculty_name: string;
  faculty_photo?: string;
  date: string;
  start_time: string;
  end_time: string;
  status: SessionStatus;
  action_url?: string;
  notes_url?: string;
  is_visible?: number;
  display_order?: number;
  created_at?: string;
}

export interface Lead {
  id: string;
  full_name: string;
  phone: string;
  city?: string;
  school_name?: string;
  subject?: string;
  whatsapp_consent: number;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  landing_page?: string;
  created_at: string;
}

export interface SiteContent {
  hero_headline?: string;
  hero_supporting?: string;
  hero_badge?: string;
  hero_primary_cta?: string;
  hero_secondary_cta?: string;
  hero_image_url?: string;
  hero_stat_students?: string;
  hero_stat_classes?: string;
  hero_stat_board?: string;
  recorded_headline?: string;
  recorded_supporting?: string;
  bridge_headline?: string;
  bridge_copy?: string;
  bridge_link_url?: string;
  bridge_link_text?: string;
  contact_email?: string;
  contact_phone?: string;
  contact_address?: string;
  whatsapp_community_url?: string;
  [key: string]: string | undefined;
}

export interface Language {
  code: string;
  name: string;
  native_name: string;
  is_default?: number;
  is_active?: number;
  display_order?: number;
  created_at?: string;
}

export interface AdminUser {
  id: string;
  username: string;
  name: string;
  role: string;
}
