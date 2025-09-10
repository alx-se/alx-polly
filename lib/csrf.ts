import { headers, cookies } from 'next/headers';
import { randomBytes, createHmac, timingSafeEqual } from 'crypto';

// CSRF configuration
const CSRF_CONFIG = {
  // Token length in bytes (32 bytes = 64 hex characters)
  TOKEN_LENGTH: 32,
  // Secret key for HMAC (should be from environment in production)
  SECRET_KEY: process.env.CSRF_SECRET_KEY || 'default-csrf-secret-key-change-in-production',
  // Token expiration time in milliseconds (1 hour)
  EXPIRES_IN: 60 * 60 * 1000,
  // Cookie name for CSRF token
  COOKIE_NAME: 'csrf-token',
  // Header name for CSRF token
  HEADER_NAME: 'x-csrf-token',
  // Form field name for CSRF token
  FORM_FIELD_NAME: '_csrf',
} as const;

// CSRF token interface
export interface CSRFToken {
  token: string;
  expiresAt: number;
  createdAt: number;
}

// CSRF validation result
export interface CSRFValidationResult {
  valid: boolean;
  error?: string;
  token?: string;
}

/**
 * Generate a cryptographically secure random token
 */
function generateRandomToken(): string {
  return randomBytes(CSRF_CONFIG.TOKEN_LENGTH).toString('hex');
}

/**
 * Create HMAC signature for token validation
 */
function createTokenSignature(token: string, secret: string): string {
  return createHmac('sha256', secret).update(token).digest('hex');
}

/**
 * Verify token signature using timing-safe comparison
 */
function verifyTokenSignature(token: string, signature: string, secret: string): boolean {
  const expectedSignature = createTokenSignature(token, secret);
  const expectedBuffer = Buffer.from(expectedSignature, 'hex');
  const actualBuffer = Buffer.from(signature, 'hex');
  
  // Use timing-safe comparison to prevent timing attacks
  return expectedBuffer.length === actualBuffer.length && 
         timingSafeEqual(expectedBuffer, actualBuffer);
}

/**
 * Generate a new CSRF token
 */
export function generateCSRFToken(): CSRFToken {
  const token = generateRandomToken();
  const signature = createTokenSignature(token, CSRF_CONFIG.SECRET_KEY);
  const now = Date.now();
  
  return {
    token: `${token}.${signature}`,
    expiresAt: now + CSRF_CONFIG.EXPIRES_IN,
    createdAt: now,
  };
}

/**
 * Validate a CSRF token
 */
export function validateCSRFToken(token: string): CSRFValidationResult {
  if (!token || typeof token !== 'string') {
    return { valid: false, error: 'CSRF token is required' };
  }
  
  // Split token and signature
  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false, error: 'Invalid CSRF token format' };
  }
  
  const [tokenPart, signature] = parts;
  
  // Verify signature
  if (!verifyTokenSignature(tokenPart, signature, CSRF_CONFIG.SECRET_KEY)) {
    return { valid: false, error: 'Invalid CSRF token signature' };
  }
  
  // Token is valid
  return { valid: true, token: tokenPart };
}

/**
 * Get CSRF token from request headers or cookies
 */
export async function getCSRFTokenFromRequest(): Promise<string | null> {
  const headersList = await headers();
  const cookieStore = await cookies();
  
  // Try to get token from header first (for AJAX requests)
  const headerToken = headersList.get(CSRF_CONFIG.HEADER_NAME);
  if (headerToken) {
    return headerToken;
  }
  
  // Fall back to cookie (for form submissions)
  const cookieToken = cookieStore.get(CSRF_CONFIG.COOKIE_NAME);
  if (cookieToken) {
    return cookieToken.value;
  }
  
  return null;
}

/**
 * Set CSRF token in response cookie
 */
export async function setCSRFTokenCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  
  cookieStore.set(CSRF_CONFIG.COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: Math.floor(CSRF_CONFIG.EXPIRES_IN / 1000),
    path: '/',
  });
}

/**
 * Validate CSRF token from request
 */
export async function validateCSRFTokenFromRequest(): Promise<CSRFValidationResult> {
  const token = await getCSRFTokenFromRequest();
  
  if (!token) {
    return { valid: false, error: 'CSRF token not found in request' };
  }
  
  return validateCSRFToken(token);
}

/**
 * Generate and set CSRF token for a new session
 */
export async function generateAndSetCSRFToken(): Promise<string> {
  const csrfToken = generateCSRFToken();
  await setCSRFTokenCookie(csrfToken.token);
  return csrfToken.token;
}

/**
 * CSRF protection middleware for Server Actions
 */
export async function withCSRFProtection<T extends any[]>(
  action: (...args: T) => Promise<any>,
  options?: {
    skipValidation?: boolean;
    customTokenGetter?: () => Promise<string | null>;
  }
) {
  return async (...args: T): Promise<any> => {
    // Skip CSRF validation if explicitly disabled
    if (options?.skipValidation) {
      return await action(...args);
    }
    
    // Get token from request
    const token = options?.customTokenGetter 
      ? await options.customTokenGetter()
      : await getCSRFTokenFromRequest();
    
    // Validate token
    const validation = validateCSRFToken(token || '');
    if (!validation.valid) {
      return {
        error: 'CSRF token validation failed',
        csrfError: validation.error,
      };
    }
    
    // Execute the protected action
    return await action(...args);
  };
}

/**
 * Get CSRF token for client-side forms
 */
export async function getCSRFTokenForForm(): Promise<string | null> {
  const token = await getCSRFTokenFromRequest();
  return token;
}

/**
 * Create CSRF token input field for forms
 */
export function createCSRFTokenField(token: string): string {
  return `<input type="hidden" name="${CSRF_CONFIG.FORM_FIELD_NAME}" value="${token}" />`;
}

/**
 * CSRF configuration constants for client-side use
 */
export const CSRF_CONSTANTS = {
  HEADER_NAME: CSRF_CONFIG.HEADER_NAME,
  FORM_FIELD_NAME: CSRF_CONFIG.FORM_FIELD_NAME,
  COOKIE_NAME: CSRF_CONFIG.COOKIE_NAME,
} as const;

/**
 * Check if CSRF protection is enabled
 */
export function isCSRFProtectionEnabled(): boolean {
  return process.env.CSRF_PROTECTION_ENABLED !== 'false';
}

/**
 * Get CSRF token expiration time
 */
export function getCSRFTokenExpiration(): number {
  return CSRF_CONFIG.EXPIRES_IN;
}

