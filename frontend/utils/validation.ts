export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^[0-9]{10}$/;

export function normalizeDigits(value: string, maxLen = 10): string {
  return value.replace(/[^0-9]/g, '').slice(0, maxLen);
}

export function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) return 'กรุณากรอกอีเมล';
  if (!trimmed.includes('@') || !EMAIL_REGEX.test(trimmed)) {
    return 'รูปแบบอีเมลไม่ถูกต้อง (ต้องมี @ และโดเมน เช่น name@email.com)';
  }
  if (trimmed.length > 190) return 'อีเมลต้องไม่เกิน 190 ตัวอักษร';
  return undefined;
}

export function validatePhone10(phone: string): string | undefined {
  const trimmed = phone.trim();
  if (!trimmed) return 'กรุณากรอกเบอร์โทรศัพท์ 10 หลัก';
  if (!PHONE_REGEX.test(trimmed)) {
    return 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลักเท่านั้น (เช่น 0812345678)';
  }
  return undefined;
}

export function validatePasswordStrong(password: string): string | undefined {
  if (!password) return 'กรุณากรอกรหัสผ่าน';
  if (password.length < 8 || password.length > 128) {
    return 'รหัสผ่านต้องมีความยาว 8–128 ตัวอักษร';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'รหัสผ่านต้องมีทั้งตัวอักษรภาษาอังกฤษและตัวเลข';
  }
  return undefined;
}
