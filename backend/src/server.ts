import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import multer from 'multer';
import router from './routes';
import { PRODUCTS_UPLOAD_DIR } from './middleware/upload';
import { HttpError } from './utils/http';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const rawOrigin = (process.env.CLIENT_ORIGIN || '*').trim();
const allowedOrigins = rawOrigin === '*' ? null : new Set(rawOrigin.split(',').map((o) => o.trim()).filter(Boolean));
app.use(
  cors({
    origin: (origin, callback) => {
      if (!allowedOrigins || !origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new HttpError(403, 'ไม่ได้รับอนุญาตจากนโยบาย CORS'));
    },
    credentials: false
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Only product images are publicly readable; payment slips stay private behind auth endpoints.
app.use(
  '/uploads/products',
  express.static(PRODUCTS_UPLOAD_DIR, {
    dotfiles: 'deny',
    maxAge: '7d',
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    }
  })
);

app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'ส่งคำขอบ่อยเกินไป กรุณารอสักครู่' }
  }),
  router
);

app.use((_req, res) => {
  res.status(404).json({ message: 'ไม่พบเส้นทาง API ที่ร้องขอ' });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'ไฟล์รูปภาพต้องมีขนาดไม่เกิน 5MB' });
    }
    return res.status(400).json({ message: 'ไม่สามารถอัปโหลดไฟล์ได้' });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'รูปแบบข้อมูล JSON ไม่ถูกต้อง' });
  }
  if (err instanceof HttpError && err.expose) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error(err);
  return res.status(500).json({ message: 'เกิดข้อผิดพลาดในระบบ' });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, '0.0.0.0', () => console.log(`Jewelry API running on http://0.0.0.0:${port}/api`));
