/**
 * Server-mode integration checks.
 *
 * Run with `tsx tests/server.integration.ts` (part of `npm test`). These use the
 * real SQLite store and the real password/session code, against a temporary
 * database file, so no development data is touched.
 */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { rmSync } from 'node:fs';

process.env.DATABASE_PATH = join(tmpdir(), `profumes-server-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);

const store = await import('../server/store');
const auth = await import('../server/auth');

store.initialiseSchema();

const firstHash = auth.hashPassword('Student123!');
const secondHash = auth.hashPassword('Student123!');
assert.notEqual(firstHash, secondHash, 'password hashes must use a unique salt');
assert.match(firstHash, /^scrypt:/);
assert.equal(auth.verifyPassword('Student123!', firstHash), true);
assert.equal(auth.verifyPassword('WrongPassword1', firstHash), false);
assert.equal(auth.verifyPassword('Student123!', null), false);

assert.match(auth.validatePassword('short') ?? '', /8 characters/);
assert.match(auth.validatePassword('alllowercase') ?? '', /letter and one number/);
assert.equal(auth.validatePassword('Student123!'), null);
assert.equal(auth.validateEmail('student@example.edu'), true);
assert.equal(auth.validateEmail('student@'), false);
assert.equal(auth.validateEmail('a b@example.edu'), false);

const now = new Date().toISOString();
store.insertRow('users', {
  id: 'usr_it',
  email: `it-${Date.now()}@example.edu`,
  role: 'student',
  name: 'Integration Student',
  status: 'active',
  password_hash: auth.hashPassword('Student123!'),
  createdAt: now,
});
store.insertRow('studentProfiles', {
  id: 'stu_it',
  userId: 'usr_it',
  firstName: 'Integration',
  lastName: 'Student',
  contactEmail: 'it@example.edu',
  institution: 'Northbridge Institute of Technology',
  course: 'BS Information Technology',
  yearLevel: 2,
  careerInterests: [],
  technicalSkills: [],
  softSkills: [],
  updatedAt: now,
});

const session = auth.createSession('usr_it');
const actor = auth.authenticate(session.token);
assert.equal(actor?.id, 'usr_it');
assert.equal(actor?.role, 'student');
assert.equal(actor?.studentId, 'stu_it');
auth.destroySession(session.token);
assert.equal(auth.authenticate(session.token), null, 'revoked sessions must not authenticate');

store.insertRow('projects', {
  id: 'prj_it',
  studentId: 'stu_it',
  title: 'Integration project',
  description: 'Created by the server integration test',
  objectives: 'Verify persistence',
  category: 'personal',
  technologies: ['TypeScript'],
  skills: [],
  domainIds: [],
  contribution: 'Sole author',
  status: 'completed',
  screenshots: [],
  createdAt: now,
});
const projects = store.selectRows('projects', { where: { studentId: 'stu_it' } });
assert.equal(projects.length, 1);
const decoded = store.decodeRow('projects', projects[0]);
assert.deepEqual(decoded.technologies, ['TypeScript']);

store.updateRow('projects', 'prj_it', { status: 'archived' });
assert.equal(store.rowById('projects', 'prj_it')?.status, 'archived');

let duplicateBlocked = false;
try {
  store.insertRow('users', {
    id: 'usr_it',
    email: 'duplicate@example.edu',
    role: 'student',
    name: 'Duplicate',
    status: 'active',
    createdAt: now,
  });
} catch {
  duplicateBlocked = true;
}
assert.equal(duplicateBlocked, true, 'primary-key duplicates must be rejected');

store.deleteRow('projects', 'prj_it');
assert.equal(store.rowById('projects', 'prj_it'), null);

console.log('Server integration checks passed (auth, sessions, persistence, constraints).');
rmSync(process.env.DATABASE_PATH!, { force: true });
