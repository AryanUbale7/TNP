import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import type { StorageProvider, StoredObject, UploadInput } from './storage.interface.js';

interface AllowedFileSpec {
  ext: string;
  mime: string;
  maxBytes: number;
  matchesMagicBytes: (buf: Buffer) => boolean;
}

const IMAGE_MAX = env.MAX_IMAGE_UPLOAD_MB * 1024 * 1024;
const DOC_MAX = env.MAX_DOC_UPLOAD_MB * 1024 * 1024;

const ALLOWED_TYPES: AllowedFileSpec[] = [
  {
    ext: '.pdf',
    mime: 'application/pdf',
    maxBytes: DOC_MAX,
    matchesMagicBytes: (b) => b.length >= 4 && b.subarray(0, 4).toString('ascii') === '%PDF',
  },
  {
    ext: '.png',
    mime: 'image/png',
    maxBytes: IMAGE_MAX,
    matchesMagicBytes: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47,
  },
  {
    ext: '.jpg',
    mime: 'image/jpeg',
    maxBytes: IMAGE_MAX,
    matchesMagicBytes: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: '.jpeg',
    mime: 'image/jpeg',
    maxBytes: IMAGE_MAX,
    matchesMagicBytes: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: '.webp',
    mime: 'image/webp',
    maxBytes: IMAGE_MAX,
    matchesMagicBytes: (b) =>
      b.length >= 12 &&
      b.subarray(0, 4).toString('ascii') === 'RIFF' &&
      b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

/**
 * Private local filesystem adapter for development ONLY.
 * - Never mounted via express.static or public Next.js assets.
 * - Uses opaque UUID storage keys to prevent path traversal and filename collisions.
 * - Validates extension, declared MIME type, magic-byte signature, and file size.
 */
export class LocalStorageAdapter implements StorageProvider {
  private readonly rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = path.resolve(rootDir);
  }

  private resolveSafePath(key: string): string {
    const normalized = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, '');
    const fullPath = path.resolve(this.rootDir, normalized);
    if (!fullPath.startsWith(this.rootDir + path.sep)) {
      throw new AppError(400, 'INVALID_STORAGE_KEY', 'Invalid file storage key.');
    }
    return fullPath;
  }

  async upload(input: UploadInput): Promise<StoredObject> {
    const ext = path.extname(input.originalFileName).toLowerCase();
    const spec = ALLOWED_TYPES.find(
      (item) => item.ext === ext && item.mime === input.declaredMimeType
    );

    if (!spec) {
      throw new AppError(400, 'UNSUPPORTED_FILE_TYPE', 'File extension or MIME type is not allowed.');
    }

    if (input.buffer.length === 0 || input.buffer.length > spec.maxBytes) {
      throw new AppError(400, 'INVALID_FILE_SIZE', 'File exceeds the allowed size limit.');
    }

    if (!spec.matchesMagicBytes(input.buffer)) {
      throw new AppError(400, 'FILE_SIGNATURE_MISMATCH', 'File content does not match declared type.');
    }

    const opaqueKey = `${input.category}/${crypto.randomUUID()}${spec.ext}`;
    const fullPath = this.resolveSafePath(opaqueKey);

    await fsp.mkdir(path.dirname(fullPath), { recursive: true });
    await fsp.writeFile(fullPath, input.buffer, { flag: 'wx' });

    return {
      key: opaqueKey,
      mimeType: spec.mime,
      sizeBytes: input.buffer.length,
    };
  }

  async readStream(key: string): Promise<{ stream: NodeJS.ReadableStream | null; exists: boolean }> {
    const fullPath = this.resolveSafePath(key);
    if (!(await this.exists(key))) {
      return { stream: null, exists: false };
    }
    return { stream: fs.createReadStream(fullPath), exists: true };
  }

  async delete(key: string): Promise<void> {
    const fullPath = this.resolveSafePath(key);
    try {
      await fsp.unlink(fullPath);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw err;
      }
    }
  }

  async exists(key: string): Promise<boolean> {
    const fullPath = this.resolveSafePath(key);
    try {
      await fsp.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }
}
