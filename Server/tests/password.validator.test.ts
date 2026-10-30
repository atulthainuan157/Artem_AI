import { describe, it, expect } from 'vitest';
import { validatePasswordStrength } from '../src/utils/passwordValidator.js';

describe('Password Validator & Compromised Check', () => {
  it('should reject passwords shorter than 8 characters', () => {
    const res = validatePasswordStrength('Ab1!');
    expect(res.isValid).toBe(false);
    expect(res.errors).toContain('Password must be at least 8 characters long.');
  });

  it('should reject passwords missing uppercase, lowercase, numbers, or special characters', () => {
    const res1 = validatePasswordStrength('lowercase123!');
    expect(res1.isValid).toBe(false);
    expect(res1.errors).toContain('Password must include at least one uppercase letter (A-Z).');

    const res2 = validatePasswordStrength('UPPERCASE123!');
    expect(res2.isValid).toBe(false);
    expect(res2.errors).toContain('Password must include at least one lowercase letter (a-z).');

    const res3 = validatePasswordStrength('NoNumbersHere!');
    expect(res3.isValid).toBe(false);
    expect(res3.errors).toContain('Password must include at least one number (0-9).');

    const res4 = validatePasswordStrength('NoSpecialChars123');
    expect(res4.isValid).toBe(false);
    expect(res4.errors).toContain('Password must include at least one special character (e.g. !@#$%^&*).');
  });

  it('should reject commonly compromised passwords', () => {
    const res = validatePasswordStrength('password123');
    expect(res.isValid).toBe(false);
    expect(res.errors.some((e) => e.includes('commonly compromised'))).toBe(true);
  });

  it('should reject passwords containing user name or email username', () => {
    const res = validatePasswordStrength('AlexSecret123!', {
      name: 'Alex Morgan',
      email: 'alex@example.com',
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.some((e) => e.includes('contain your name') || e.includes('email username'))).toBe(true);
  });

  it('should accept a strong, secure password', () => {
    const res = validatePasswordStrength('K7#mP9$xL2!qR');
    expect(res.isValid).toBe(true);
    expect(res.errors.length).toBe(0);
    expect(res.strength).toBe('Strong');
    expect(res.score).toBeGreaterThanOrEqual(3);
  });
});
