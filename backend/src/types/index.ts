import { Request } from 'express';
export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  role: 'customer' | 'admin';
}
export interface AuthRequest extends Request {
  user?: AuthUser;
}
