/**
 * Utility functions for input validation and sanitization
 */

import { DOMPurify } from 'isomorphic-dompurify';

/**
 * Sanitizes a string to prevent XSS attacks
 * @param input - The string to sanitize
 * @returns Sanitized string
 */
export function sanitizeString(input: string): string {
  if (!input) return '';
  return DOMPurify.sanitize(input.trim());
}

/**
 * Validates and sanitizes a poll question
 * @param question - The poll question to validate
 * @returns Object with validation result and sanitized question
 */
export function validatePollQuestion(question: string): { isValid: boolean; sanitized: string; error?: string } {
  if (!question) {
    return { isValid: false, sanitized: '', error: 'Question is required' };
  }
  
  const sanitized = sanitizeString(question);
  
  if (!sanitized) {
    return { isValid: false, sanitized: '', error: 'Question cannot be empty' };
  }
  
  if (sanitized.length < 3) {
    return { isValid: false, sanitized, error: 'Question must be at least 3 characters long' };
  }
  
  if (sanitized.length > 200) {
    return { isValid: false, sanitized, error: 'Question must be less than 200 characters long' };
  }
  
  return { isValid: true, sanitized };
}

/**
 * Validates and sanitizes poll options
 * @param options - Array of poll options to validate
 * @returns Object with validation result and sanitized options
 */
export function validatePollOptions(options: string[]): { isValid: boolean; sanitized: string[]; error?: string } {
  if (!options || !Array.isArray(options)) {
    return { isValid: false, sanitized: [], error: 'Options must be an array' };
  }
  
  // Filter out empty options and sanitize
  const sanitized = options
    .map(option => sanitizeString(option))
    .filter(option => option.length > 0);
  
  if (sanitized.length < 2) {
    return { isValid: false, sanitized, error: 'At least two options are required' };
  }
  
  // Check for duplicate options
  const uniqueOptions = new Set(sanitized);
  if (uniqueOptions.size !== sanitized.length) {
    return { isValid: false, sanitized, error: 'Options must be unique' };
  }
  
  // Check option length
  const invalidOption = sanitized.find(option => option.length > 100);
  if (invalidOption) {
    return { isValid: false, sanitized, error: 'Options must be less than 100 characters long' };
  }
  
  return { isValid: true, sanitized };
}

/**
 * Validates an email address
 * @param email - The email to validate
 * @returns Whether the email is valid
 */
export function validateEmail(email: string): boolean {
  if (!email) return false;
  
  // Basic email validation regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validates a URL
 * @param url - The URL to validate
 * @returns Whether the URL is valid
 */
export function validateUrl(url: string): boolean {
  if (!url) return false;
  
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:';
  } catch (error) {
    return false;
  }
}