import { env } from '../../config/env.js';
import { LocalStorageAdapter } from './local-storage.adapter.js';
import type { StorageProvider } from './storage.interface.js';

export function createStorageProvider(): StorageProvider {
  if (env.STORAGE_DRIVER === 'local') {
    return new LocalStorageAdapter(env.LOCAL_STORAGE_PATH);
  }

  // S3-compatible / Cloudflare R2 adapter will be wired prior to production deployment.
  throw new Error(
    `STORAGE_DRIVER="${env.STORAGE_DRIVER}" is not yet enabled in Phase 1A local-first scaffold.`
  );
}

export const storageProvider = createStorageProvider();
