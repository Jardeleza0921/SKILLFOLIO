import { createSeedDatabase } from '../src/data/seed';
import { countUsers, hashPassword } from './auth';
import { db, initialiseSchema, insertRow } from './store';
import { RESOURCE_ORDER } from './schema';
import { saveQuestionOptions } from './store';

/**
 * Seeds the demonstration dataset once, on an empty database.
 * Never overwrites existing records. Run `npm run seed` for a fresh install.
 */
export function seedIfEmpty(): { seeded: boolean; counts: Record<string, number> } {
  initialiseSchema();
  if (countUsers() > 0) {
    return { seeded: false, counts: {} };
  }

  const { tables, demoPasswords } = createSeedDatabase();
  db.exec('BEGIN');
  try {
    for (const resource of RESOURCE_ORDER) {
      const rows = tables[resource] as unknown as Record<string, unknown>[];
      for (const row of rows) {
        if (resource === 'answerOptions') continue; // created with their questions below
        if (resource === 'users') {
          const password = demoPasswords[String(row.id)];
          insertRow(resource, { ...row, password_hash: password ? hashPassword(password) : null });
        } else if (resource === 'questions') {
          const { options, ...question } = row as Record<string, unknown> & { options?: unknown };
          insertRow(resource, question);
          saveQuestionOptions(String(question.id), options);
        } else {
          insertRow(resource, row);
        }
      }
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return {
    seeded: true,
    counts: Object.fromEntries(
      RESOURCE_ORDER.map((resource) => [resource, (tables[resource] as unknown[]).length]),
    ),
  };
}

const isDirectRun = process.argv[1]?.includes('seed');
if (isDirectRun) {
  const result = seedIfEmpty();
  if (result.seeded) {
    console.log('SkillFolio demo data seeded.');
    for (const [resource, count] of Object.entries(result.counts)) {
      if (count > 0) console.log(`  ${resource}: ${count}`);
    }
    console.log('\nDemo accounts are created from src/data/seed.ts and are labelled as demo in the UI.');
  } else {
    console.log('Database already contains accounts; nothing was seeded.');
  }
}
