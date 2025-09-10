import { NextRequest, NextResponse } from 'next/server';
import { validateCSRFTokenFromRequest, generateAndSetCSRFToken, isCSRFProtectionEnabled } from '@/lib/csrf';

/**
 * CSRF protection middleware for API routes
 * This middleware can be used to protect API endpoints from CSRF attacks
 */
export function withCSRFProtection(
  handler: (req: NextRequest) => Promise<NextResponse> | NextResponse,
  options?: {
    skipValidation?: boolean;
    skipForGET?: boolean;
    customErrorResponse?: (error: string) => NextResponse;
  }
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    // Skip CSRF validation if explicitly disabled
    if (options?.skipValidation || !isCSRFProtectionEnabled()) {
      return await handler(req);
    }

    // Skip CSRF validation for GET requests if configured
    if (options?.skipForGET && req.method === 'GET') {
      return await handler(req);
    }

    // Skip CSRF validation for safe methods
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      return await handler(req);
    }

    try {
      // Validate CSRF token
      const csrfValidation = await validateCSRFTokenFromRequest();
      
      if (!csrfValidation.valid) {
        // Return custom error response if provided
        if (options?.customErrorResponse) {
          return options.customErrorResponse(csrfValidation.error || 'CSRF validation failed');
        }

        // Default error response
        return new NextResponse(
          JSON.stringify({
            error: 'CSRF token validation failed',
            message: 'Security validation failed. Please refresh the page and try again.',
            code: 'CSRF_VALIDATION_FAILED'
          }),
          {
            status: 403,
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );
      }

      // CSRF validation passed, proceed with the handler
      return await handler(req);
    } catch (error) {
      console.error('CSRF middleware error:', error);
      
      return new NextResponse(
        JSON.stringify({
          error: 'Internal server error',
          message: 'An unexpected error occurred during security validation.',
          code: 'CSRF_MIDDLEWARE_ERROR'
        }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
    }
  };
}

/**
 * Generate CSRF token endpoint handler
 * This can be used to create an API endpoint for generating CSRF tokens
 */
export async function generateCSRFTokenHandler(req: NextRequest): Promise<NextResponse> {
  try {
    const token = await generateAndSetCSRFToken();
    
    return new NextResponse(
      JSON.stringify({
        csrfToken: token,
        expiresIn: 3600, // 1 hour in seconds
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      }
    );
  } catch (error) {
    console.error('Failed to generate CSRF token:', error);
    
    return new NextResponse(
      JSON.stringify({
        error: 'Failed to generate CSRF token',
        message: 'Unable to generate security token. Please try again.',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
}

/**
 * Validate CSRF token endpoint handler
 * This can be used to validate CSRF tokens without processing a full request
 */
export async function validateCSRFTokenHandler(req: NextRequest): Promise<NextResponse> {
  try {
    const csrfValidation = await validateCSRFTokenFromRequest();
    
    return new NextResponse(
      JSON.stringify({
        valid: csrfValidation.valid,
        error: csrfValidation.error,
      }),
      {
        status: csrfValidation.valid ? 200 : 403,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Failed to validate CSRF token:', error);
    
    return new NextResponse(
      JSON.stringify({
        valid: false,
        error: 'Failed to validate CSRF token',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
}

/**
 * CSRF protection for specific routes
 * This can be used to apply CSRF protection to specific route patterns
 */
export function createCSRFProtectedRoute(
  routePattern: string | RegExp,
  options?: {
    skipForGET?: boolean;
    customErrorResponse?: (error: string) => NextResponse;
  }
) {
  return {
    pattern: routePattern,
    middleware: withCSRFProtection,
    options,
  };
}

/**
 * Check if a request should be protected by CSRF
 * This can be used to conditionally apply CSRF protection
 */
export function shouldProtectWithCSRF(req: NextRequest): boolean {
  // Skip CSRF protection if disabled
  if (!isCSRFProtectionEnabled()) {
    return false;
  }

  // Skip for safe methods
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return false;
  }

  // Skip for static assets
  const pathname = req.nextUrl.pathname;
  if (pathname.startsWith('/_next/') || 
      pathname.startsWith('/api/health') ||
      pathname.includes('.')) {
    return false;
  }

  // Protect all other requests
  return true;
}

/**
 * CSRF error response helper
 */
export function createCSRFErrorResponse(error: string): NextResponse {
  return new NextResponse(
    JSON.stringify({
      error: 'CSRF validation failed',
      message: error,
      code: 'CSRF_VALIDATION_FAILED',
      timestamp: new Date().toISOString(),
    }),
    {
      status: 403,
      headers: {
        'Content-Type': 'application/json',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-XSS-Protection': '1; mode=block',
      },
    }
  );
}

