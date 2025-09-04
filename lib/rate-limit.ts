import { headers } from 'next/headers';

// In-memory store for rate limiting (in production, use Redis or similar)
interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

// Rate limit configurations
export const RATE_LIMITS = {
  // Authentication endpoints - strict limits
  AUTH: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxAttempts: 5, // 5 attempts per window
    blockDurationMs: 15 * 60 * 1000, // Block for 15 minutes after limit exceeded
  },
  // General API endpoints - more lenient
  API: {
    windowMs: 60 * 1000, // 1 minute
    maxAttempts: 60, // 60 requests per minute
    blockDurationMs: 5 * 60 * 1000, // Block for 5 minutes after limit exceeded
  },
  // Registration - very strict to prevent spam
  REGISTRATION: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxAttempts: 3, // 3 registrations per hour per IP
    blockDurationMs: 60 * 60 * 1000, // Block for 1 hour after limit exceeded
  },
} as const;

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetTime: number;
  retryAfter?: number;
  error?: string;
}

/**
 * Get client identifier for rate limiting
 * In production, consider using a combination of IP + User-Agent + other factors
 */
async function getClientIdentifier(): Promise<string> {
  const headersList = await headers();
  const forwarded = headersList.get('x-forwarded-for');
  const realIp = headersList.get('x-real-ip');
  const userAgent = headersList.get('user-agent') || 'unknown';
  
  // Use the first IP in the forwarded chain, or fall back to real-ip
  const ip = forwarded?.split(',')[0]?.trim() || realIp || 'unknown';
  
  // Combine IP with a hash of user agent for better identification
  // In a real app, you might want to use a proper hashing function
  return `${ip}-${userAgent.slice(0, 20)}`;
}

/**
 * Clean up expired entries from the rate limit store
 */
function cleanupExpiredEntries(): void {
  const now = Date.now();
  const entries = Array.from(rateLimitStore.entries());
  for (const [key, entry] of entries) {
    if (entry.resetTime < now) {
      rateLimitStore.delete(key);
    }
  }
}

/**
 * Apply rate limiting with the specified configuration
 */
export async function rateLimit(
  config: typeof RATE_LIMITS.AUTH | typeof RATE_LIMITS.API | typeof RATE_LIMITS.REGISTRATION,
  identifier?: string
): Promise<RateLimitResult> {
  const clientId = identifier || await getClientIdentifier();
  const now = Date.now();
  
  // Clean up expired entries periodically
  if (Math.random() < 0.1) { // 10% chance to cleanup
    cleanupExpiredEntries();
  }
  
  const entry = rateLimitStore.get(clientId);
  
  if (!entry) {
    // First request from this client
    const newEntry: RateLimitEntry = {
      count: 1,
      resetTime: now + config.windowMs,
    };
    rateLimitStore.set(clientId, newEntry);
    
    return {
      success: true,
      limit: config.maxAttempts,
      remaining: config.maxAttempts - 1,
      resetTime: newEntry.resetTime,
    };
  }
  
  // Check if the window has expired
  if (now > entry.resetTime) {
    // Reset the counter
    const newEntry: RateLimitEntry = {
      count: 1,
      resetTime: now + config.windowMs,
    };
    rateLimitStore.set(clientId, newEntry);
    
    return {
      success: true,
      limit: config.maxAttempts,
      remaining: config.maxAttempts - 1,
      resetTime: newEntry.resetTime,
    };
  }
  
  // Check if limit exceeded
  if (entry.count >= config.maxAttempts) {
    const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
    
    return {
      success: false,
      limit: config.maxAttempts,
      remaining: 0,
      resetTime: entry.resetTime,
      retryAfter,
      error: `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
    };
  }
  
  // Increment counter
  entry.count++;
  rateLimitStore.set(clientId, entry);
  
  return {
    success: true,
    limit: config.maxAttempts,
    remaining: config.maxAttempts - entry.count,
    resetTime: entry.resetTime,
  };
}

/**
 * Rate limit for authentication endpoints (login, logout)
 */
export async function rateLimitAuth(identifier?: string): Promise<RateLimitResult> {
  return await rateLimit(RATE_LIMITS.AUTH, identifier);
}

/**
 * Rate limit for registration endpoints
 */
export async function rateLimitRegistration(identifier?: string): Promise<RateLimitResult> {
  return await rateLimit(RATE_LIMITS.REGISTRATION, identifier);
}

/**
 * Rate limit for general API endpoints
 */
export async function rateLimitAPI(identifier?: string): Promise<RateLimitResult> {
  return await rateLimit(RATE_LIMITS.API, identifier);
}

/**
 * Get rate limit status without incrementing the counter
 */
export async function getRateLimitStatus(
  config: typeof RATE_LIMITS.AUTH | typeof RATE_LIMITS.API | typeof RATE_LIMITS.REGISTRATION,
  identifier?: string
): Promise<RateLimitResult> {
  const clientId = identifier || await getClientIdentifier();
  const now = Date.now();
  
  const entry = rateLimitStore.get(clientId);
  
  if (!entry || now > entry.resetTime) {
    return {
      success: true,
      limit: config.maxAttempts,
      remaining: config.maxAttempts,
      resetTime: now + config.windowMs,
    };
  }
  
  const remaining = Math.max(0, config.maxAttempts - entry.count);
  const isBlocked = entry.count >= config.maxAttempts;
  
  return {
    success: !isBlocked,
    limit: config.maxAttempts,
    remaining,
    resetTime: entry.resetTime,
    retryAfter: isBlocked ? Math.ceil((entry.resetTime - now) / 1000) : undefined,
    error: isBlocked ? `Rate limit exceeded. Try again in ${Math.ceil((entry.resetTime - now) / 1000)} seconds.` : undefined,
  };
}

/**
 * Reset rate limit for a specific client (useful for testing or admin actions)
 */
export async function resetRateLimit(identifier?: string): Promise<void> {
  const clientId = identifier || await getClientIdentifier();
  rateLimitStore.delete(clientId);
}

/**
 * Get current rate limit store size (for monitoring)
 */
export function getRateLimitStoreSize(): number {
  return rateLimitStore.size;
}
