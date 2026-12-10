import { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { db } from './db.js';
import { supabase, isSupabaseConfigured } from './supabase.js';

export interface AdminUser {
  id: string;
  username: string;
  name: string;
  role: string;
}

export interface AuthenticatedRequest extends Request {
  admin?: AdminUser;
}

// In-memory rate limiting map
interface RateLimitEntry {
  count: number;
  resetAt: number;
}
const rateLimitMap = new Map<string, RateLimitEntry>();

export function rateLimiter(limit: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = rateLimitMap.get(ip);

    if (!entry || now > entry.resetAt) {
      rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (entry.count >= limit) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.'
      });
      return;
    }

    entry.count += 1;
    next();
  };
}

const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || 'skillschool_session_secret_gseb2026';

// Sign an admin session payload
export function createAdminSession(admin: AdminUser): string {
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  const payload = JSON.stringify({
    id: admin.id,
    username: admin.username,
    name: admin.name,
    role: admin.role,
    exp: expiresAt
  });

  const payloadB64 = Buffer.from(payload).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
  const token = `${payloadB64}.${signature}`;

  // Optionally persist token to database for audit/revocation
  try {
    if (!isSupabaseConfigured) {
      db.prepare(`
        INSERT OR REPLACE INTO admin_sessions (token, admin_id, created_at, expires_at)
        VALUES (?, ?, ?, ?)
      `).run(token, admin.id, Date.now(), expiresAt);
    } else if (supabase) {
      Promise.resolve(
        supabase.from('admin_sessions').upsert({
          token,
          admin_id: admin.id,
          created_at: Date.now(),
          expires_at: expiresAt
        })
      ).catch(() => {});
    }
  } catch (e) {
    // Non-fatal
  }

  return token;
}

export function validateSessionToken(token: string): AdminUser | null {
  if (!token || !token.includes('.')) return null;

  try {
    const [payloadB64, signature] = token.split('.');
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');

    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) {
      return null;
    }

    return {
      id: payload.id,
      username: payload.username,
      name: payload.name,
      role: payload.role
    };
  } catch {
    return null;
  }
}

export function destroySessionToken(token: string): void {
  if (!token) return;
  try {
    if (!isSupabaseConfigured) {
      db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
    } else if (supabase) {
      Promise.resolve(supabase.from('admin_sessions').delete().eq('token', token)).catch(() => {});
    }
  } catch {
    // Non-fatal
  }
}

export function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Unauthorized: Admin authentication token required',
      code: 'AUTH_REQUIRED'
    });
    return;
  }

  const token = authHeader.split(' ')[1];
  const admin = validateSessionToken(token);

  if (!admin) {
    res.status(401).json({
      error: 'Session expired or invalid. Please log in again.',
      code: 'AUTH_INVALID'
    });
    return;
  }

  req.admin = admin;
  next();
}
