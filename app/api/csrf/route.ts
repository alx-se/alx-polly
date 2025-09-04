import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { nanoid } from 'nanoid';

// CSRF token cookie name
const CSRF_TOKEN_COOKIE = 'csrf_token';

/**
 * API route to get the current CSRF token
 * This is used by the CSRFTokenProvider component
 */
export async function GET(request: NextRequest) {
  const cookieStore = cookies();
  
  // Get the current CSRF token from cookies
  let csrfToken = cookieStore.get(CSRF_TOKEN_COOKIE)?.value;
  
  // If no CSRF token exists, create one
  if (!csrfToken) {
    csrfToken = nanoid(32); // Generate a secure random token
    
    // Set the CSRF token as an HTTP-only, secure, SameSite=Strict cookie
    cookieStore.set({
      name: CSRF_TOKEN_COOKIE,
      value: csrfToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
    });
  }
  
  // Return the CSRF token to the client
  return NextResponse.json({ csrfToken });
}