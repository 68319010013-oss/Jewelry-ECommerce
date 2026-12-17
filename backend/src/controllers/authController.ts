import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../config/database';
import { signToken } from '../middleware/auth';
import { asPlainObject } from '../utils/http';

// Precomputed dummy bcrypt hash to equalize login timing when an email is not registered.
const DUMMY_PASSWORD_HASH = '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW';

export async function register(req: Request, res: Response) {
  const body = asPlainObject(req.body);
  const full_name = String(body.full_name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const phoneRaw = body.phone !== undefined && body.phone !== null ? String(body.phone).trim() : '';

  if (full_name.length < 2 || full_name.length > 150) {
    return res.status(422).json({ message: 'ชื่อ-นามสกุลต้องมี 2–150 ตัวอักษร' });
  }
  if (email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(422).json({ message: 'รูปแบบอีเมลไม่ถูกต้อง (ต้องมี @ และโดเมน เช่น name@email.com)' });
  }
  if (!/^[0-9]{10}$/.test(phoneRaw)) {
    return res.status(422).json({ message: 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลักเท่านั้น (เช่น 0812345678)' });
  }
  const phone = phoneRaw;
  if (
    password.length < 8 ||
    password.length > 128 ||
    !/[A-Za-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    return res.status(422).json({
      message: 'รหัสผ่านต้องมี 8–128 ตัวอักษร และประกอบด้วยทั้งตัวอักษรและตัวเลข'
    });
  }

  try {
    const hash = await bcrypt.hash(password, 12);
    const result: any = await query(
      'INSERT INTO users(full_name,email,phone,password_hash) VALUES(?,?,?,?)',
      [full_name, email, phone, hash]
    );
    const user = {
      id: Number(result.insertId),
      full_name,
      email,
      phone,
      role: 'customer' as const
    };
    return res.status(201).json({ token: signToken(user), user });
  } catch (e: any) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'อีเมลนี้ถูกใช้งานแล้ว' });
    }
    throw e;
  }
}

export async function login(req: Request, res: Response) {
  const body = asPlainObject(req.body);
  const email = String(body.email || '').trim().toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(422).json({ message: 'รูปแบบอีเมลไม่ถูกต้อง (ต้องมี @ และโดเมน)' });
  }
  if (!password || password.length > 128) {
    return res.status(422).json({ message: 'กรุณากรอกรหัสผ่าน' });
  }

  const rows: any[] = await query(
    'SELECT id,full_name,email,phone,password_hash,role FROM users WHERE email=?',
    [email]
  );
  const user = rows[0];
  const hashToCheck = user ? user.password_hash : DUMMY_PASSWORD_HASH;
  const isValid = await bcrypt.compare(password, hashToCheck);
  if (!user || !isValid) {
    return res.status(401).json({ message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
  }

  const safeUser = {
    id: Number(user.id),
    full_name: user.full_name,
    email: user.email,
    phone: user.phone || null,
    role: user.role
  };
  return res.json({ token: signToken(safeUser), user: safeUser });
}
