import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { getSafeRedirectUrlServer } from '@/app/lib/utils/redirect-utils';
import { authConfig } from '@/app/lib/config/security-config';

export async function POST(request: Request) {
  const supabase = await createClient();
  
  // Sign out the user
  await supabase.auth.signOut();
  
  // Get the redirect URL from the request body or query parameters
  const formData = await request.formData().catch(() => null);
  const searchParams = new URL(request.url).searchParams;
  
  const redirectTo = formData?.get('redirect')?.toString() || 
                     searchParams.get('redirect') || 
                     authConfig.redirects.afterLogout;
  
  // Validate and sanitize the redirect URL
  const safeRedirectUrl = getSafeRedirectUrlServer(redirectTo, '/');
  
  // Create a response that redirects to the safe URL
  const response = NextResponse.redirect(new URL(safeRedirectUrl, request.url));
  
  // Clear any auth cookies
  response.cookies.set('sb-auth-token', '', {
    path: '/',
    maxAge: -1, // Expire immediately
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });
  
  return response;
}