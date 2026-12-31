export interface StoredObject {
  key: string;
  mimeType: string;
  sizeBytes: number;
}

export interface UploadInput {
  category: 'logos' | 'drives' | 'gallery' | 'rules' | 'profiles' | 'trainings' | 'internships';
  originalFileName: string;
  declaredMimeType: string;
  buffer: Buffer;
}

/**
 * Storage provider abstraction so local development disk storage can later
 * switch cleanly to Cloudflare R2 / AWS S3 via environment variables only.
 */
export interface StorageProvider {
  upload(input: UploadInput): Promise<StoredObject>;
  readStream(key: string): Promise<{ stream: NodeJS.ReadableStream | null; exists: boolean }>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
