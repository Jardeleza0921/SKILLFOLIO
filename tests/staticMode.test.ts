import { beforeEach, describe, expect, it } from 'vitest';
import { StaticAdapter } from '../src/services/staticAdapter';
import { DataError } from '../src/services/types';

/** Minimal localStorage shim so the browser adapter can run under the node test environment. */
class MemoryStorage {
  private store = new Map<string, string>();
  get length() {
    return this.store.size;
  }
  clear() {
    this.store.clear();
  }
  getItem(key: string) {
    return this.store.get(key) ?? null;
  }
  key(index: number) {
    return [...this.store.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.store.delete(key);
  }
  setItem(key: string, value: string) {
    this.store.set(key, value);
  }
}

const storage = new MemoryStorage();
Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });

beforeEach(() => {
  storage.clear();
});

async function signInDemo(role: 'student' | 'admin') {
  const adapter = new StaticAdapter();
  const user = await adapter.runAction<{ id: string; role: string; studentId?: string }>('demo.signin', { role });
  return { adapter, user };
}

describe('Static mode adapter', () => {
  it('seeds demo accounts and signs a student in', async () => {
    const { user } = await signInDemo('student');
    expect(user.role).toBe('student');
    expect(user.id).toBeTruthy();
    expect(user.studentId).toBeTruthy();
  });

  it('scopes student records to the signed-in student', async () => {
    const { adapter } = await signInDemo('student');
    const projects = await adapter.list('projects');
    expect(projects.length).toBeGreaterThan(0);
    const studentIds = new Set(projects.map((project) => project.studentId));
    expect(studentIds.size).toBe(1);
  });

  it('blocks students from reading accounts and writing administrative resources', async () => {
    const { adapter, user } = await signInDemo('student');
    const visibleUsers = await adapter.list('users');
    expect(visibleUsers.map((entry) => entry.id)).toEqual([user.id]);
    await expect(
      adapter.create('careerRoles', {
        code: 'ghost',
        title: 'Ghost role',
        description: 'Should never be created by a student.',
      }),
    ).rejects.toBeInstanceOf(DataError);
  });

  it('forces student-submitted records into a pending, unverified state', async () => {
    const { adapter, user } = await signInDemo('student');
    const certification = await adapter.create('certifications', {
      name: 'Test Certificate',
      issuer: 'Example Institute',
      issueDate: '2026-01-05',
      category: 'course',
      domainIds: ['dom-sd'],
      status: 'verified',
      studentId: 'someone-else',
    });
    expect(certification.studentId).toBe(user.studentId);
    expect(certification.status).toBe('pending');
    expect(certification.reviewedBy).toBeNull();
  });

  it('persists records across adapter instances using local storage', async () => {
    const first = await signInDemo('student');
    const created = await first.adapter.create('projects', {
      title: 'Persisted project',
      description: 'Created during the test run',
      objectives: 'Prove persistence',
      category: 'personal',
      technologies: ['TypeScript'],
      skills: [],
      domainIds: [],
      contribution: 'Sole author',
      status: 'completed',
      screenshots: [],
    });

    const second = new StaticAdapter();
    const session = await second.auth.getSession();
    expect(session?.id).toBe(first.user.id);
    const projects = await second.list('projects');
    expect(projects.some((project) => project.id === created.id)).toBe(true);
  });

  it('validates registration input and never creates administrators', async () => {
    const adapter = new StaticAdapter();
    await expect(
      adapter.auth.signUp({
        email: 'not-an-email',
        password: 'Student123!',
        firstName: 'Sam',
        lastName: 'Lee',
        institution: 'Northbridge Institute of Technology',
        course: 'BS IT',
        yearLevel: 1,
      }),
    ).rejects.toThrow(/valid email/i);

    const created = await adapter.auth.signUp({
      email: 'sam.lee@example.edu',
      password: 'Student123!',
      firstName: 'Sam',
      lastName: 'Lee',
      institution: 'Northbridge Institute of Technology',
      course: 'BS IT',
      yearLevel: 1,
    });
    expect(created.role).toBe('student');
    const visibleUsers = await adapter.list('users');
    expect(visibleUsers.map((entry) => entry.id)).toEqual([created.id]);
  });

  it('signs out and requires a session for protected reads', async () => {
    const { adapter } = await signInDemo('admin');
    await adapter.auth.signOut();
    await expect(adapter.list('studentProfiles')).rejects.toBeInstanceOf(DataError);
  });

  it('only allows administrators to verify a certification', async () => {
    const { adapter: studentAdapter } = await signInDemo('student');
    const certification = await studentAdapter.create('certifications', {
      name: 'Pending Certificate',
      issuer: 'Example Institute',
      issueDate: '2026-01-05',
      category: 'course',
      domainIds: [],
    });
    await expect(
      studentAdapter.runAction('certification.review', {
        certificationId: certification.id,
        decision: 'verified',
        notes: 'Self approval attempt',
      }),
    ).rejects.toThrow();

    const admin = await signInDemo('admin');
    await admin.adapter.runAction('certification.review', {
      certificationId: certification.id,
      decision: 'verified',
      notes: 'Evidence checked against the issuer directory.',
    });
    const updated = await admin.adapter.get('certifications', certification.id);
    expect(updated?.status).toBe('verified');
  });
});
