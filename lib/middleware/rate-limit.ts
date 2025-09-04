import { NextRequest, NextResponse } from 'next/server';
import { rateLimitAPI, getRateLimitStatus, RATE_LIMITS } from '@/lib/rate-limit';

/**
 * Rate limiting middleware for API routes
 * This can be used to protect API endpoints from abuse
 */
export function withRateLimit(
  handler: (req: NextRequest) => Promise<NextResponse> | NextResponse,
  options?: {
    limit?: typeof RATE_LIMITS.API;
    skipSuccessfulRequests?: boolean;
  }
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    const config = options?.limit || RATE_LIMITS.API;
    
    // Check rate limit
    const rateLimitResult = await rateLimitAPI();
    
    if (!rateLimitResult.success) {
      // Return rate limit exceeded response
      return new NextResponse(
        JSON.stringify({
          error: rateLimitResult.error || 'Rate limit exceeded',
          retryAfter: rateLimitResult.retryAfter,
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': rateLimitResult.limit.toString(),
            'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
            'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
            'Retry-After': rateLimitResult.retryAfter?.toString() || '60',
          },
        }
      );
    }
    
    // Call the original handler
    const response = await handler(req);
    
    // Add rate limit headers to successful responses
    if (response.status < 400) {
      response.headers.set('X-RateLimit-Limit', rateLimitResult.limit.toString());
      response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
      response.headers.set('X-RateLimit-Reset', new Date(rateLimitResult.resetTime).toISOString());
    }
    
    return response;
  };
}

/**
 * Get rate limit status for a request without incrementing the counter
 * Useful for checking limits before processing
 */
export async function getRateLimitHeaders(req: NextRequest) {
  const status = await getRateLimitStatus(RATE_LIMITS.API);
  
  return {
    'X-RateLimit-Limit': status.limit.toString(),
    'X-RateLimit-Remaining': status.remaining.toString(),
    'X-RateLimit-Reset': new Date(status.resetTime).toISOString(),
    ...(status.retryAfter && { 'Retry-After': status.retryAfter.toString() }),
  };
}

/**
 * Create a rate limit response
 */
export function createRateLimitResponse(
  error: string,
  retryAfter?: number,
  limit?: number,
  remaining?: number,
  resetTime?: number
): NextResponse {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  if (limit !== undefined) headers['X-RateLimit-Limit'] = limit.toString();
  if (remaining !== undefined) headers['X-RateLimit-Remaining'] = remaining.toString();
  if (resetTime !== undefined) headers['X-RateLimit-Reset'] = new Date(resetTime).toISOString();
  if (retryAfter !== undefined) headers['Retry-After'] = retryAfter.toString();
  
  return new NextResponse(
    JSON.stringify({
      error,
      retryAfter,
    }),
    {
      status: 429,
      headers,
    }
  );
}
