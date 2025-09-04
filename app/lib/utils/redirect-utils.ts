/**
 * Utility functions for handling secure redirects
 */

/**
 * List of allowed redirect paths within the application
 * These are the only paths that users can be redirected to after authentication
 */
const ALLOWED_REDIRECT_PATHS = [
  '/',
  '/polls',
  '/create',
  '/admin',
  '/profile',
  '/settings',
];

/**
 * Validates and sanitizes a redirect URL to prevent open redirect vulnerabilities
 * 
 * @param redirectUrl - The URL to validate
 * @param defaultPath - The default path to redirect to if the provided URL is invalid
 * @returns A safe URL to redirect to
 */
export function getSafeRedirectUrl(redirectUrl: string | null | undefined, defaultPath = '/polls'): string {
  // If no redirect URL is provided, return the default path
  if (!redirectUrl) {
    return defaultPath;
  }

  try {
    // Try to parse the URL to check if it's valid
    const url = new URL(redirectUrl, window.location.origin);
    
    // Only allow redirects to the same origin
    if (url.origin !== window.location.origin) {
      console.warn('Attempted redirect to different origin blocked:', redirectUrl);
      return defaultPath;
    }
    
    // Get the pathname from the URL
    const path = url.pathname;
    
    // Check if the path is in the allowed list or starts with an allowed path
    const isAllowedPath = ALLOWED_REDIRECT_PATHS.some(allowedPath => 
      path === allowedPath || path.startsWith(`${allowedPath}/`)
    );
    
    if (!isAllowedPath) {
      console.warn('Redirect to unauthorized path blocked:', path);
      return defaultPath;
    }
    
    // Return the full path including query parameters
    return `${path}${url.search}`;
  } catch (error) {
    // If the URL is invalid, return the default path
    console.error('Invalid redirect URL:', error);
    return defaultPath;
  }
}

/**
 * Server-side function to validate and sanitize a redirect URL
 * 
 * @param redirectUrl - The URL to validate
 * @param defaultPath - The default path to redirect to if the provided URL is invalid
 * @returns A safe URL to redirect to
 */
export function getSafeRedirectUrlServer(redirectUrl: string | null | undefined, defaultPath = '/polls'): string {
  // If no redirect URL is provided, return the default path
  if (!redirectUrl) {
    return defaultPath;
  }

  try {
    // For relative URLs, we need to check if they start with a slash
    if (!redirectUrl.startsWith('/')) {
      return defaultPath;
    }
    
    // Extract just the pathname (remove query parameters for checking)
    const path = redirectUrl.split('?')[0];
    
    // Check if the path is in the allowed list or starts with an allowed path
    const isAllowedPath = ALLOWED_REDIRECT_PATHS.some(allowedPath => 
      path === allowedPath || path.startsWith(`${allowedPath}/`)
    );
    
    if (!isAllowedPath) {
      console.warn('Redirect to unauthorized path blocked:', path);
      return defaultPath;
    }
    
    // Return the original redirectUrl which may include query parameters
    return redirectUrl;
  } catch (error) {
    // If there's any error in processing, return the default path
    console.error('Invalid redirect URL:', error);
    return defaultPath;
  }
}