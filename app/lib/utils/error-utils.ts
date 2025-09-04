/**
 * Utility functions for error handling and sanitization
 */

/**
 * Error types for the application
 */
export enum ErrorType {
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  VALIDATION = 'VALIDATION',
  NOT_FOUND = 'NOT_FOUND',
  SERVER_ERROR = 'SERVER_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
}

/**
 * Standard error response structure
 */
export interface ErrorResponse {
  error: string;
  type?: ErrorType;
  code?: string;
}

/**
 * Sanitizes error messages to prevent sensitive information disclosure
 * @param error - The error object or message
 * @param type - The type of error
 * @returns A sanitized error response
 */
export function sanitizeError(error: unknown, type: ErrorType = ErrorType.SERVER_ERROR): ErrorResponse {
  // Default error message for each error type
  const defaultMessages: Record<ErrorType, string> = {
    [ErrorType.AUTHENTICATION]: 'Authentication failed. Please log in and try again.',
    [ErrorType.AUTHORIZATION]: 'You do not have permission to perform this action.',
    [ErrorType.VALIDATION]: 'The provided data is invalid.',
    [ErrorType.NOT_FOUND]: 'The requested resource was not found.',
    [ErrorType.SERVER_ERROR]: 'An unexpected error occurred. Please try again later.',
    [ErrorType.DATABASE_ERROR]: 'A database error occurred. Please try again later.',
  };
  
  // Get the error message
  let errorMessage = defaultMessages[type];
  let errorCode: string | undefined;
  
  if (error instanceof Error) {
    // For validation errors, we can show the actual message
    if (type === ErrorType.VALIDATION) {
      errorMessage = error.message;
    }
    
    // For debugging in development
    if (process.env.NODE_ENV === 'development') {
      console.error(`[${type}]`, error);
    }
    
    // Extract error code if available
    if ('code' in error && typeof error.code === 'string') {
      errorCode = error.code;
    }
  } else if (typeof error === 'string' && type === ErrorType.VALIDATION) {
    // For validation errors, we can show the actual message
    errorMessage = error;
  }
  
  return {
    error: errorMessage,
    type,
    ...(errorCode && { code: errorCode }),
  };
}

/**
 * Handles database errors and returns a sanitized error response
 * @param error - The database error
 * @returns A sanitized error response
 */
export function handleDatabaseError(error: unknown): ErrorResponse {
  if (error instanceof Error) {
    // Log the full error in development
    const { isDevelopment } = require('@/app/lib/utils/env-utils');
    if (isDevelopment()) {
      console.error('[DATABASE_ERROR]', error);
    }
    
    // Check for specific database error codes
    if ('code' in error) {
      const code = (error as any).code;
      
      // Foreign key constraint violation
      if (code === '23503') {
        return sanitizeError('Referenced record does not exist.', ErrorType.VALIDATION);
      }
      
      // Unique constraint violation
      if (code === '23505') {
        return sanitizeError('A record with this information already exists.', ErrorType.VALIDATION);
      }
      
      // Check constraint violation
      if (code === '23514') {
        return sanitizeError('The data does not meet the required constraints.', ErrorType.VALIDATION);
      }
    }
  }
  
  // Default database error
  return sanitizeError(error, ErrorType.DATABASE_ERROR);
}

/**
 * Logs an error with appropriate level and context
 * @param error - The error object
 * @param context - Additional context information
 */
export function logError(error: unknown, context?: Record<string, unknown>): void {
  const { isDevelopment, safePrintObject } = require('@/app/lib/utils/env-utils');
  
  if (isDevelopment()) {
    console.error('[ERROR]', {
      error: error instanceof Error ? { 
        message: error.message, 
        stack: error.stack,
        ...(error as any),
      } : error,
      context: context ? safePrintObject(context) : undefined,
      timestamp: new Date().toISOString(),
    });
  } else {
    // In production, log less verbose information
    console.error('[ERROR]', {
      error: error instanceof Error ? error.message : String(error),
      ...(context && { context: safePrintObject(context) }),
      timestamp: new Date().toISOString(),
    });
  }
}