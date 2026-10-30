/**
 * Password validation and strength evaluation utility.
 * Enforces strong password criteria and checks against commonly compromised passwords.
 */

// Common compromised passwords blocklist (top commonly leaked/cracked passwords and predictable patterns)
const COMMONLY_COMPROMISED_PASSWORDS = new Set([
  'password',
  'password1',
  'password12',
  'password123',
  'password1234',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'qwertyuiop',
  'admin123',
  'admin1234',
  'administrator',
  'welcome1',
  'welcome123',
  'letmein',
  'letmein123',
  'changeme',
  'changeme123',
  'iloveyou',
  'secret123',
  'dragon123',
  'master123',
  'monkey123',
  'shadow123',
  'football',
  'baseball',
  'superman',
  'trustno1',
  'login123',
  'access123',
  'passcode',
  'passcode123',
]);

export interface PasswordValidationResult {
  isValid: boolean;
  score: number; // 0 to 4
  strength: 'Too Weak' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  errors: string[];
}

export function validatePasswordStrength(
  password: string,
  userContext?: { name?: string; email?: string }
): PasswordValidationResult {
  const errors: string[] = [];
  let score = 0;

  if (!password) {
    return {
      isValid: false,
      score: 0,
      strength: 'Too Weak',
      errors: ['Password is required.'],
    };
  }

  // 1. Length check: Minimum 8 characters
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long.');
  } else if (password.length >= 12) {
    score += 2;
  } else {
    score += 1;
  }

  // 2. Character diversity checks
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  if (!hasUpper) {
    errors.push('Password must include at least one uppercase letter (A-Z).');
  }
  if (!hasLower) {
    errors.push('Password must include at least one lowercase letter (a-z).');
  }
  if (!hasDigit) {
    errors.push('Password must include at least one number (0-9).');
  }
  if (!hasSpecial) {
    errors.push('Password must include at least one special character (e.g. !@#$%^&*).');
  }

  if (hasUpper && hasLower) score += 1;
  if (hasDigit && hasSpecial) score += 1;

  // 3. Commonly compromised passwords check
  const normalized = password.toLowerCase().trim();
  if (COMMONLY_COMPROMISED_PASSWORDS.has(normalized)) {
    errors.push('This password is on the list of commonly compromised passwords. Choose a more unique password.');
  }

  // 4. Repeated sequential character check (e.g. "aaaaa", "11111111")
  if (/^(.)\1{5,}$/.test(password)) {
    errors.push('Password cannot consist of a single repeated character.');
  }

  // 5. User context check (avoid using name or email username in password)
  if (userContext) {
    if (userContext.email) {
      const emailUsername = userContext.email.split('@')[0]?.toLowerCase();
      if (emailUsername && emailUsername.length >= 3 && normalized.includes(emailUsername)) {
        errors.push('Password should not contain your email username.');
      }
    }
    if (userContext.name) {
      const nameParts = userContext.name.toLowerCase().split(/\s+/).filter((p) => p.length >= 3);
      for (const part of nameParts) {
        if (normalized.includes(part)) {
          errors.push('Password should not contain your name.');
          break;
        }
      }
    }
  }

  const isValid = errors.length === 0;

  // Calculate human-readable strength
  let strength: PasswordValidationResult['strength'] = 'Weak';
  if (score >= 4 && isValid) {
    strength = 'Strong';
  } else if (score >= 3 && isValid) {
    strength = 'Good';
  } else if (score >= 2) {
    strength = 'Fair';
  } else {
    strength = 'Weak';
  }

  return {
    isValid,
    score: Math.min(4, Math.max(0, score)),
    strength,
    errors,
  };
}
