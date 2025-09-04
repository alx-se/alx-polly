/**
 * Security configuration for the application
 * This file contains security-related configuration settings
 */

import { isDevelopment } from '../utils/env-utils';

/**
 * CSRF protection configuration
 */
export const csrfConfig = {
  // Cookie settings
  cookie: {
    key: 'csrf',
    path: '/',
    secure: !isDevelopment(), // Use secure cookies in production
    httpOnly: true,
    sameSite: 'strict' as const,
    maxAge: 3600, // 1 hour in seconds
  },
  // Request header that contains the CSRF token
  requestHeader: 'x-csrf-token',
  // Routes that are exempt from CSRF protection
  ignoredRoutes: [
    '/login',
    '/register',
    '/api/auth/logout',
  ],
};

/**
 * Content Security Policy configuration
 */
export const contentSecurityPolicy = {
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // Consider removing unsafe-inline and unsafe-eval in production
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", 'data:', 'blob:'],
    connectSrc: ["'self'", 'https://api.supabase.co'],
    fontSrc: ["'self'"],
    objectSrc: ["'none'"],
    mediaSrc: ["'self'"],
    frameSrc: ["'self'"],
  },
};

/**
 * Authentication configuration
 */
export const authConfig = {
  // Routes that require authentication
  protectedRoutes: [
    '/polls',
    '/create-poll',
    '/edit-poll',
    '/admin',
  ],
  // Routes that are accessible without authentication
  publicRoutes: [
    '/',
    '/login',
    '/register',
    '/api/auth/logout',
    '/vote', // Public voting page
  ],
  // Default redirect paths
  redirects: {
    afterLogin: '/polls',
    afterLogout: '/login',
    afterRegistration: '/polls',
    unauthenticated: '/login',
  },
};

/**
 * Rate limiting configuration
 */
export const rateLimitConfig = {
  // Maximum number of requests per window
  max: 100,
  // Time window in milliseconds (15 minutes)
  windowMs: 15 * 60 * 1000,
  // Message to send when rate limit is exceeded
  message: 'Too many requests, please try again later.',
  // Header names for rate limit information
  standardHeaders: true,
  // Disable the X-RateLimit-* headers
  legacyHeaders: false,
};