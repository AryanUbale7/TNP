import jpeg from 'jpeg-js';
import { z } from 'zod';
import { AppError } from '../../lib/errors.js';

const prefix = 'data:image/jpeg;base64,';
const maxEncodedLength = 220_000;
export const photoDataUrlSchema = z.string().max(maxEncodedLength).startsWith(prefix);

export function normalizeStudentPhoto(dataUrl: string): Uint8Array<ArrayBuffer> {
  const encoded = dataUrl.slice(prefix.length);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) {
    throw new AppError(400, 'INVALID_PROFILE_PHOTO', 'Choose a valid profile photo.');
  }

  try {
    const image = jpeg.decode(Buffer.from(encoded, 'base64'), {
      maxResolutionInMP: 0.25,
      maxMemoryUsageInMB: 8,
      tolerantDecoding: false,
    });
    if (image.width < 1 || image.height < 1 || image.width > 400 || image.height > 400) {
      throw new Error('Photo dimensions out of range');
    }

    return new Uint8Array(jpeg.encode(image, 82).data);
  } catch {
    throw new AppError(400, 'INVALID_PROFILE_PHOTO', 'Choose a valid profile photo and try again.');
  }
}

export function studentPhotoDataUrl(photo: { jpeg: Uint8Array } | null) {
  return photo ? prefix + Buffer.from(photo.jpeg).toString('base64') : null;
}
