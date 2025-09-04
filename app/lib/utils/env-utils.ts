/**
 * Utility functions for securely handling environment variables and sensitive operations
 */

/**
 * Get a required environment variable
 * @param key - The environment variable key
 * @throws Error if the environment variable is not defined
 * @returns The environment variable value
 */
export function getRequiredEnvVar(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Required environment variable ${key} is not defined`);
  }
  return value;
}

/**
 * Get an optional environment variable with a default value
 * @param key - The environment variable key
 * @param defaultValue - The default value to return if the environment variable is not defined
 * @returns The environment variable value or the default value
 */
export function getOptionalEnvVar(key: string, defaultValue: string): string {
  const value = process.env[key];
  return value ?? defaultValue;
}

/**
 * Check if the application is running in development mode
 * @returns True if the application is running in development mode
 */
export function isDevelopment(): boolean {
  return process.env.NODE_ENV === 'development';
}

/**
 * Check if the application is running in production mode
 * @returns True if the application is running in production mode
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Get the Supabase URL
 * @returns The Supabase URL
 */
export function getSupabaseUrl(): string {
  return getRequiredEnvVar('NEXT_PUBLIC_SUPABASE_URL');
}

/**
 * Get the Supabase anonymous key
 * @returns The Supabase anonymous key
 */
export function getSupabaseAnonKey(): string {
  return getRequiredEnvVar('NEXT_PUBLIC_SUPABASE_ANON_KEY');
}

/**
 * Get the Supabase service role key (only available on the server)
 * @returns The Supabase service role key
 */
export function getSupabaseServiceRoleKey(): string {
  return getRequiredEnvVar('SUPABASE_SERVICE_ROLE_KEY');
}

/**
 * Mask a sensitive string for logging (e.g., API keys, tokens)
 * @param value - The sensitive string to mask
 * @param visibleChars - The number of characters to show at the beginning and end
 * @returns The masked string
 */
export function maskSensitiveString(value: string, visibleChars = 4): string {
  if (!value) return '';
  if (value.length <= visibleChars * 2) return '*'.repeat(value.length);
  
  const start = value.slice(0, visibleChars);
  const end = value.slice(-visibleChars);
  return `${start}${'*'.repeat(value.length - visibleChars * 2)}${end}`;
}

/**
 * Safely log sensitive information by masking it
 * @param data - The data to log
 * @param sensitiveKeys - The keys that contain sensitive information
 * @returns The data with sensitive information masked
 */
export function safePrintObject(data: Record<string, any>, sensitiveKeys: string[] = ['password', 'token', 'key', 'secret']): Record<string, any> {
  const result: Record<string, any> = {};
  
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'object' && value !== null) {
      result[key] = safePrintObject(value, sensitiveKeys);
    } else if (typeof value === 'string' && sensitiveKeys.some(k => key.toLowerCase().includes(k.toLowerCase()))) {
      result[key] = maskSensitiveString(value);
    } else {
      result[key] = value;
    }
  }
  
  return result;
}