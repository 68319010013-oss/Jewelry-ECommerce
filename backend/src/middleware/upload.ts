import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { HttpError } from '../utils/http';

export const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
export const PRODUCTS_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'products');
export const SLIPS_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'slips');

fs.mkdirSync(PRODUCTS_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(SLIPS_UPLOAD_DIR, { recursive: true });

const MIME_EXT_MAP: Record<string, '.jpg' | '.png' | '.webp'> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function createImageUploader(targetDir: string) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      // Derive stored extension from validated MIME type instead of client-controlled filename.
      const safeExt = MIME_EXT_MAP[file.mimetype] || '.jpg';
      cb(null, `${Date.now()}-${crypto.randomBytes(10).toString('hex')}${safeExt}`);
    }
  });

  return multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      const origExt = path.extname(file.originalname || '').toLowerCase();
      if (!MIME_EXT_MAP[file.mimetype] || (origExt && !ALLOWED_EXTS.has(origExt))) {
        return cb(new HttpError(422, 'รองรับเฉพาะไฟล์ภาพ JPG, PNG และ WEBP'));
      }
      cb(null, true);
    }
  });
}

export const uploadProduct = createImageUploader(PRODUCTS_UPLOAD_DIR);
export const uploadSlip = createImageUploader(SLIPS_UPLOAD_DIR);

export function safeUnlink(filePath?: string | null): void {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Best-effort cleanup
  }
}

/**
 * Inspect magic bytes of an uploaded file to prevent spoofed Content-Type or non-image payloads.
 * Also ensures the file content matches its declared MIME type. Removes the file on failure.
 */
export function assertValidImageMagicBytes(filePath: string, declaredMime?: string): void {
  let fd: number | undefined;
  try {
    fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    fd = undefined;

    if (bytesRead < 12) {
      throw new HttpError(422, 'ไฟล์ภาพไม่ถูกต้องหรือเสียหาย');
    }

    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng =
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a;
    const isWebp =
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP';

    if (!isJpeg && !isPng && !isWebp) {
      throw new HttpError(422, 'เนื้อหาไฟล์ไม่ใช่รูปภาพ JPG, PNG หรือ WEBP ที่ถูกต้อง');
    }

    if (declaredMime) {
      const matchesDeclared =
        (declaredMime === 'image/jpeg' && isJpeg) ||
        (declaredMime === 'image/png' && isPng) ||
        (declaredMime === 'image/webp' && isWebp);
      if (!matchesDeclared) {
        throw new HttpError(422, 'ชนิดไฟล์ไม่ตรงกับข้อมูลรูปภาพ');
      }
    }
  } catch (err) {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch {}
    }
    safeUnlink(filePath);
    throw err;
  }
}

/** Resolve a stored relative upload path safely within a specific base directory. */
export function resolveSafeUploadPath(baseDir: string, storedPath: string): string | null {
  if (!storedPath || storedPath.includes('\0')) return null;
  const normalized = storedPath.replace(/\\/g, '/').replace(/^\/+/, '');
  const resolved = path.resolve(UPLOADS_ROOT, '..', normalized);
  const baseResolved = path.resolve(baseDir);
  if (!resolved.startsWith(baseResolved + path.sep)) {
    return null;
  }
  return resolved;
}
