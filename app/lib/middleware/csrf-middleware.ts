import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { nanoid } from 'nanoid';
import { csrfConfig } from '@/app/lib/config/security-config';

// Use values from security configuration
const CSRF_TOKEN_COOKIE = csrfConfig.cookie.key;
const CSRF_TOKEN_HEADER = csrfConfig.requestHeader;

/**
 * Middleware to handle CSRF protection
 * - For GET requests: Sets a CSRF token cookie if not present
 * - For mutation requests (POST, PUT, DELETE): Validates the CSRF token
 */
export async function csrfMiddleware(request: NextRequest) {
  const cookieStore = cookies();
  const response = NextResponse.next();
  
  // Get the current CSRF token from cookies
  let csrfToken = cookieStore.get(CSRF_TOKEN_COOKIE)?.value;
  
  // For GET requests, ensure a CSRF token exists
  if (request.method === 'GET') {
    // If no CSRF token exists, create one
    if (!csrfToken) {
      csrfToken = nanoid(32); // Generate a secure random token
      
      // Set the CSRF token using configuration values
      response.cookies.set({
        name: CSRF_TOKEN_COOKIE,
        value: csrfToken,
        httpOnly: csrfConfig.cookie.httpOnly,
        secure: csrfConfig.cookie.secure,
        sameSite: csrfConfig.cookie.sameSite,
        path: csrfConfig.cookie.path,
        maxAge: csrfConfig.cookie.maxAge,
      });
    }
    
    return response;
  }
  
  // For mutation requests (POST, PUT, DELETE), validate the CSRF token
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method)) {
    // Get the CSRF token from the request header
    const headerToken = request.headers.get(CSRF_TOKEN_HEADER);
    
    // If no CSRF token in cookie or header, or tokens don't match, reject the request
    if (!csrfToken || !headerToken || csrfToken !== headerToken) {
      return new NextResponse(JSON.stringify({ error: 'Invalid CSRF token' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }
  
  return response;
}

/**
 * Helper function to get the current CSRF token
 * To be used in client components to get the token for form submissions
 */
export function getCsrfToken(): string | undefined {
  const cookieStore = cookies();
  return cookieStore.get(CSRF_TOKEN_COOKIE)?.value;
}