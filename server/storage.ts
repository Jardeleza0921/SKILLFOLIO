import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { HttpError } from './errors';

/**
 * File storage interface. The disk adapter keeps evidence files out of SQLite;
 * a future school deployment can swap in S3-compatible object storage behind the
 * same `FileStorage` contract without touching the database.
 */
export interface FileStorage {
  save(input: { filename: string; contentType: string; base64: string }): { url: string; bytes: number };
}

const ALLOWED_TYPES: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
};

const MAX_BYTES = 3 * 1024 * 1024;

export class LocalDiskStorage implements FileStorage {
  private directory: string;

  constructor(directory = process.env.UPLOAD_DIR || 'server/uploads') {
    this.directory = resolve(process.cwd(), directory);
    mkdirSync(this.directory, { recursive: true });
  }

  save(input: { filename: string; contentType: string; base64: string }): { url: string; bytes: number } {
    const extension = ALLOWED_TYPES[input.contentType];
    if (!extension) throw new HttpError('Only PDF, PNG, JPEG or WebP evidence files are accepted.', 415);
    const buffer = Buffer.from(input.base64.replace(/^data:[^;]+;base64,/, ''), 'base64');
    if (buffer.byteLength === 0) throw new HttpError('The uploaded file is empty.', 422);
    if (buffer.byteLength > MAX_BYTES) throw new HttpError('Attachments must be 3 MB or smaller.', 413);
    const safeName = `${Date.now()}-${randomBytes(6).toString('hex')}${extension}`;
    const original = extname(input.filename || '').toLowerCase();
    if (original && original !== extension) {
      // keep the detected extension; never trust a user-supplied path
    }
    writeFileSync(resolve(this.directory, safeName), buffer);
    return { url: `/uploads/${safeName}`, bytes: buffer.byteLength };
  }
}

export const fileStorage = new LocalDiskStorage();
