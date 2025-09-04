import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'
import { csrfMiddleware } from '@/app/lib/middleware/csrf-middleware'
import { getSupabaseUrl, getSupabaseAnonKey } from '@/app/lib/utils/env-utils'

export async function middleware(request: NextRequest) {
  // First update the Supabase session
  const response = await updateSession(request)
  
  // Skip CSRF protection for routes defined in security config
  const path = request.nextUrl.pathname
  const { csrfConfig } = require('@/app/lib/config/security-config')
  
  if (csrfConfig.ignoredRoutes.some(route => path.startsWith(route))) {
    return response
  }
  
  // Apply CSRF protection for all other routes
  try {
    return await csrfMiddleware(request)
  } catch (error) {
    console.error('CSRF middleware error:', error)
    return response
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|login|register|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}