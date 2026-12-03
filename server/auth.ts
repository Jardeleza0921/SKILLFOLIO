import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { ResourceName } from '../src/services/resources';
import { db, findOne, insertRow, listAll, updateRow } from './store';

/** Password hashing with scrypt and per-account salt. Never stores plaintext. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const digest = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${digest}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const [scheme, salt, digest] = stored.split(':');
  if (scheme !== 'scrypt' || !salt || !digest) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(digest, 'hex');
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export function validatePassword(password: string): string | null {
  if (!password || password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  return null;
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export interface AuthenticatedActor {
  id: string;
  email: string;
  name: string;
  role: 'student' | 'admin';
  status: 'active' | 'suspended';
  studentId: string | null;
}

export function actorFromUser(user: Record<string, unknown>): AuthenticatedActor {
  const profile =
    user.role === 'student' ? findOne('studentProfiles', { userId: String(user.id) }) : null;
  return {
    id: String(user.id),
    email: String(user.email),
    name: String(user.name),
    role: user.role === 'admin' ? 'admin' : 'student',
    status: user.status === 'suspended' ? 'suspended' : 'active',
    studentId: profile ? String(profile.id) : null,
  };
}

export function createSession(userId: string): { token: string; expiresAt: string } {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
  db.prepare(`DELETE FROM "sessions" WHERE "userId" = ?`).run(userId);
  insertRow('sessions', {
    id: `ses_${randomBytes(8).toString('hex')}`,
    userId,
    token,
    createdAt: new Date().toISOString(),
    expiresAt,
  });
  updateRow('users', userId, { lastLoginAt: new Date().toISOString() });
  return { token, expiresAt };
}

export function authenticate(token: string | undefined): AuthenticatedActor | null {
  if (!token) return null;
  const session = findOne('sessions', { token });
  if (!session) return null;
  if (new Date(String(session.expiresAt)).getTime() < Date.now()) {
    db.prepare(`DELETE FROM "sessions" WHERE "id" = ?`).run(String(session.id));
    return null;
  }
  const row = db.prepare(`SELECT * FROM "users" WHERE "id" = ?`).get(String(session.userId)) as Record<string, unknown> | undefined;
  if (!row || row.status !== 'active') return null;
  return actorFromUser(row);
}

export function destroySession(token: string | undefined): void {
  if (!token) return;
  db.prepare(`DELETE FROM "sessions" WHERE "token" = ?`).run(token);
}

export function countUsers(): number {
  const row = db.prepare(`SELECT COUNT(*) AS count FROM "users"`).get() as { count: number };
  return Number(row.count);
}

export function provisionAdministrator(input: {
  email: string;
  name: string;
  password: string;
}): { id: string; email: string } {
  const existing = findOne('users', { email: input.email.toLowerCase() });
  if (existing) throw new Error('An account with this email already exists.');
  const id = `usr_${randomBytes(8).toString('hex')}`;
  insertRow('users', {
    id,
    email: input.email.toLowerCase(),
    password_hash: hashPassword(input.password),
    role: 'admin',
    name: input.name,
    status: 'active',
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  });
  return { id, email: input.email.toLowerCase() };
}

export function logActivity(
  actor: { id: string; role: 'student' | 'admin' },
  action: string,
  entity: ResourceName,
  entityId: string | null,
  details: string,
): void {
  insertRow('activityLogs', {
    id: `log_${randomBytes(8).toString('hex')}`,
    actorId: actor.id,
    actorRole: actor.role,
    action,
    entity,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  });
}

export function seedCounts(): Record<string, number> {
  const resources: ResourceName[] = ['users', 'studentProfiles', 'grades', 'careerRoles', 'assessmentAttempts'];
  return Object.fromEntries(resources.map((resource) => [resource, listAll(resource).length]));
}
