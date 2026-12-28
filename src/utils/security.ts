import type { UserRole } from '../types/network';

/**
 * Strips potentially unsafe characters from user-provided search/filter strings.
 * Note: React escapes JSX text by default, but explicit sanitization prevents
 * unexpected control characters or injection patterns in downstream logic.
 */
export function sanitizeInput(raw: string): string {
  return raw.replace(/[<>`"'\\]/g, '').slice(0, 64);
}

export interface LoginValidationResult {
  valid: boolean;
  error?: string;
}

export function validateLoginInputs(username: string, password: string): LoginValidationResult {
  const trimmedUser = username.trim();
  if (trimmedUser.length < 3 || trimmedUser.length > 32) {
    return { valid: false, error: 'Username must be between 3 and 32 characters.' };
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(trimmedUser)) {
    return { valid: false, error: 'Username may only contain letters, numbers, dots, underscores, or hyphens.' };
  }
  if (password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters.' };
  }
  return { valid: true };
}

/**
 * Masks IPv4 address for non-admin (viewer) roles to protect internal topology privacy.
 * Note: Client-side masking is a UX safeguard; real access control must be enforced server-side.
 */
export function maskIpForRole(ip: string, role: UserRole): string {
  if (role === 'admin') return ip;
  const parts = ip.split('.');
  if (parts.length !== 4) return '***.***.***.***';
  return `${parts[0]}.${parts[1]}.*.*`;
}

export function maskMacForRole(mac: string, role: UserRole): string {
  if (role === 'admin') return mac;
  return `${mac.slice(0, 8)}:**:**:**`;
}
