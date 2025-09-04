import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSafeRedirectUrlServer } from '@/app/lib/utils/redirect-utils'
import { getSupabaseUrl, getSupabaseAnonKey } from '@/app/lib/utils/env-utils'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    getSupabaseUrl(),
    getSupabaseAnonKey(),
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Import auth configuration
  const { authConfig } = require('@/app/lib/config/security-config');
  
  // Check if the current path is a protected route
  const pathname = request.nextUrl.pathname;
  const isProtectedRoute = authConfig.protectedRoutes.some(route => pathname.startsWith(route));
  const isPublicRoute = authConfig.publicRoutes.some(route => pathname.startsWith(route));
  
  // If the user is not authenticated and trying to access a protected route,
  // redirect them to the login page
  if (!user && isProtectedRoute && !isPublicRoute) {
    // Add the current path as a redirect parameter, unless it's the root path
    const url = request.nextUrl.clone();
    url.pathname = authConfig.redirects.unauthenticated;
    
    if (pathname !== '/') {
      url.searchParams.set('redirect', pathname + request.nextUrl.search);
    }
    
    return NextResponse.redirect(url);
  }

  return supabaseResponse
}