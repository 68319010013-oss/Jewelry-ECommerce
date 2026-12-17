import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { User } from '../types';

const BASE = (process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.10:4000/api').replace(/\/+$/, '');
const HOST_BASE = BASE.replace(/\/api$/, '');

export const imageUrl = (path?: string | null): string | undefined => {
  if (!path) return undefined;
  const clean = path.replace(/^\/+/, '');
  return `${HOST_BASE}/${clean}`;
};

export const slipUrl = (orderId: number): string => `${BASE}/payments/${orderId}/slip`;

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem('token');
}

export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await AsyncStorage.getItem('token');
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...((options.headers as Record<string, string>) || {})
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({ message: 'เซิร์ฟเวอร์ส่งข้อมูลไม่ถูกต้อง' }));

  if (response.status === 401 && token && !path.startsWith('/auth/')) {
    await clearSession();
  }

  if (!response.ok) {
    throw new Error(data.message || 'เกิดข้อผิดพลาด');
  }
  return data as T;
}

export async function fetchAuthorizedImageUri(url: string): Promise<string> {
  const token = await getToken();
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  if (!res.ok) {
    throw new Error('ไม่สามารถโหลดไฟล์ภาพได้');
  }
  const blob = await res.blob();
  if (Platform.OS === 'web') {
    return URL.createObjectURL(blob);
  }
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ภาพได้'));
    reader.readAsDataURL(blob);
  });
}

export async function saveSession(token: string, user: User) {
  await AsyncStorage.multiSet([
    ['token', token],
    ['user', JSON.stringify(user)]
  ]);
}

export async function clearSession() {
  await AsyncStorage.multiRemove(['token', 'user']);
}

export async function getUser(): Promise<User | null> {
  const [token, raw] = await Promise.all([
    AsyncStorage.getItem('token'),
    AsyncStorage.getItem('user')
  ]);
  if (!token || !raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}
