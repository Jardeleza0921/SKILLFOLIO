import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { ResourceName } from '../src/services/resources';
import { createTableSql, indexSql, RESOURCE_ORDER, SCHEMA } from './schema';

/**
 * SQLite persistence with an explicit relational schema.
 * Every statement uses bound parameters; identifiers come only from SCHEMA.
 */

const databasePath = resolve(process.cwd(), process.env.DATABASE_PATH || 'server/data/profumes.db');
mkdirSync(dirname(databasePath), { recursive: true });

export const db = new DatabaseSync(databasePath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

/**
 * Additive migration: new optional columns are appended to existing tables so
 * an existing SQLite file keeps every record. Never drops or rewrites data.
 */
function migrateColumns(): void {
  for (const resource of RESOURCE_ORDER) {
    const def = SCHEMA[resource];
    const existing = new Set(
      (db.prepare(`PRAGMA table_info("${def.table}")`).all() as { name: string }[]).map((column) => column.name),
    );
    for (const [name, type] of Object.entries(def.columns)) {
      if (existing.has(name) || name === 'id') continue;
      const sqlType = type === 'number' ? 'REAL' : type === 'boolean' ? 'INTEGER' : 'TEXT';
      db.exec(`ALTER TABLE "${def.table}" ADD COLUMN "${name}" ${sqlType};`);
    }
  }
}

export function initialiseSchema(): void {
  for (const resource of RESOURCE_ORDER) {
    db.exec(createTableSql(resource));
    for (const statement of indexSql(resource)) db.exec(statement);
  }
  migrateColumns();
}

type Row = Record<string, unknown>;

function defOf(resource: ResourceName) {
  return SCHEMA[resource];
}

export function decodeRow(resource: ResourceName, row: Row): Row {
  const def = defOf(resource);
  const output: Row = {};
  for (const [column, type] of Object.entries(def.columns)) {
    if (def.hidden?.includes(column)) continue;
    const value = row[column];
    if (type === 'json') {
      if (value === null || value === undefined || value === '') output[column] = null;
      else {
        try {
          output[column] = JSON.parse(String(value));
        } catch {
          output[column] = null;
        }
      }
    } else if (type === 'boolean') {
      output[column] = value === null || value === undefined ? null : Boolean(value);
    } else {
      output[column] = value ?? null;
    }
  }
  return output;
}

function encodeValue(type: string, value: unknown): unknown {
  if (value === undefined || value === null) return null;
  if (type === 'json') return JSON.stringify(value);
  if (type === 'boolean') return value ? 1 : 0;
  if (type === 'number') {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : null;
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export interface ListQuery {
  where?: Row;
  search?: { fields: string[]; term: string };
  orderBy?: string;
  direction?: 'asc' | 'desc';
  limit?: number;
}

export function selectRows(resource: ResourceName, query: ListQuery = {}): Row[] {
  const def = defOf(resource);
  const clauses: string[] = [];
  const params: (string | number | null)[] = [];

  for (const [column, value] of Object.entries(query.where ?? {})) {
    if (!(column in def.columns) || value === undefined || value === null) continue;
    clauses.push(`"${column}" = ?`);
    params.push(encodeValue(def.columns[column], value) as string | number | null);
  }

  if (query.search?.term) {
    const term = `%${query.search.term.toLowerCase()}%`;
    const searchable = query.search.fields.filter((field) => field in def.columns);
    if (searchable.length > 0) {
      clauses.push(`(${searchable.map((field) => `LOWER(COALESCE("${field}", '')) LIKE ?`).join(' OR ')})`);
      searchable.forEach(() => params.push(term));
    }
  }

  const orderColumn = query.orderBy && query.orderBy in def.columns ? query.orderBy : 'id';
  const direction = query.direction === 'desc' ? 'DESC' : 'ASC';
  let sql = `SELECT * FROM "${def.table}"`;
  if (clauses.length) sql += ` WHERE ${clauses.join(' AND ')}`;
  sql += ` ORDER BY "${orderColumn}" ${direction}`;
  if (query.limit && Number.isFinite(query.limit)) {
    sql += ` LIMIT ?`;
    params.push(Math.max(1, Math.floor(query.limit)));
  }
  return db.prepare(sql).all(...params) as Row[];
}

export function rowById(resource: ResourceName, id: string): Row | null {
  const row = db.prepare(`SELECT * FROM "${defOf(resource).table}" WHERE "id" = ?`).get(id) as Row | undefined;
  return row ?? null;
}

export function insertRow(resource: ResourceName, record: Row): Row {
  const def = defOf(resource);
  const columns = Object.keys(def.columns);
  const placeholders = columns.map(() => '?').join(', ');
  const values = columns.map((column) => encodeValue(def.columns[column], record[column])) as (string | number | null)[];
  db.prepare(
    `INSERT INTO "${def.table}" (${columns.map((column) => `"${column}"`).join(', ')}) VALUES (${placeholders})`,
  ).run(...values);
  return rowById(resource, String(record.id)) as Row;
}

export function updateRow(resource: ResourceName, id: string, patch: Row): Row {
  const def = defOf(resource);
  const entries = Object.entries(patch).filter(([column]) => column in def.columns && column !== 'id');
  if (entries.length === 0) return rowById(resource, id) as Row;
  const assignments = entries.map(([column]) => `"${column}" = ?`).join(', ');
  const values = entries.map(([column, value]) => encodeValue(def.columns[column], value)) as (string | number | null)[];
  db.prepare(`UPDATE "${def.table}" SET ${assignments} WHERE "id" = ?`).run(...values, id);
  return rowById(resource, id) as Row;
}

export function deleteRow(resource: ResourceName, id: string): void {
  db.prepare(`DELETE FROM "${defOf(resource).table}" WHERE "id" = ?`).run(id);
}

export function listAll(resource: ResourceName): Row[] {
  return db.prepare(`SELECT * FROM "${defOf(resource).table}"`).all() as Row[];
}

export function findOne(resource: ResourceName, where: Row): Row | null {
  const rows = selectRows(resource, { where, limit: 1 });
  return rows[0] ?? null;
}

/** Hydrates questions with their answer options (the client model expects them inline). */
export function hydrateQuestions(rows: Row[]): Row[] {
  const options = listAll('answerOptions');
  return rows.map((row) => ({
    ...row,
    options: options
      .filter((option) => option.questionId === row.id)
      .sort((a, b) => Number(a.order) - Number(b.order))
      .map((option) => decodeRow('answerOptions', option)),
  }));
}

export function saveQuestionOptions(questionId: string, options: unknown): void {
  db.prepare(`DELETE FROM "answer_options" WHERE "questionId" = ?`).run(questionId);
  if (!Array.isArray(options)) return;
  options.forEach((option, index) => {
    const item = option as Record<string, unknown>;
    insertRow('answerOptions', {
      id: String(item.id ?? `${questionId}_o${index + 1}`),
      questionId,
      label: String(item.label ?? ''),
      score: Number(item.score ?? 0),
      order: Number(item.order ?? index + 1),
    });
  });
}
