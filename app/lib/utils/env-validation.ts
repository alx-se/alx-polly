/**
 * Environment variable validation utility
 * This file validates that all required environment variables are present at startup
 */

import { getRequiredEnvVar } from './env-utils';

/**
 * List of required environment variables for the application
 */
const REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  // Add other required environment variables here
];

/**
 * List of server-only environment variables that should not be exposed to the client
 */
const SERVER_ONLY_ENV_VARS = [
  'SUPABASE_SERVICE_ROLE_KEY',
  // Add other server-only environment variables here
];

/**
 * Validates that all required environment variables are present
 * @throws Error if any required environment variable is missing
 */
export function validateRequiredEnvVars(): void {
  const missingVars: string[] = [];
  
  for (const envVar of REQUIRED_ENV_VARS) {
    try {
      getRequiredEnvVar(envVar);
    } catch (error) {
      missingVars.push(envVar);
    }
  }
  
  // Only check server-only variables when running on the server
  if (typeof window === 'undefined') {
    for (const envVar of SERVER_ONLY_ENV_VARS) {
      try {
        getRequiredEnvVar(envVar);
      } catch (error) {
        missingVars.push(envVar);
      }
    }
  }
  
  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }
}

/**
 * Validates that client-side environment variables don't contain server-only variables
 * @throws Error if any server-only environment variable is exposed to the client
 */
export function validateClientEnvVars(): void {
  // Skip validation on the server
  if (typeof window === 'undefined') {
    return;
  }
  
  const exposedServerVars: string[] = [];
  
  for (const envVar of SERVER_ONLY_ENV_VARS) {
    if (process.env[envVar]) {
      exposedServerVars.push(envVar);
    }
  }
  
  if (exposedServerVars.length > 0) {
    console.error(
      `Security warning: Server-only environment variables exposed to the client: ${exposedServerVars.join(', ')}. ` +
      `These should be prefixed with NEXT_ instead of NEXT_PUBLIC_.`
    );
  }
}