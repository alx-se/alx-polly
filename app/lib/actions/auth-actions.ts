"use server";

import { createClient } from "@/lib/supabase/server";
import { validateLoginData, validateRegisterData } from "../validations/auth";
import { LoginFormData, RegisterFormData } from "../validations/auth";
import { rateLimitAuth, rateLimitRegistration } from "@/lib/rate-limit";
import {
  validateCSRFTokenFromRequest,
  generateAndSetCSRFToken,
} from "@/lib/csrf";

/**
 * Authenticates a user with email and password
 *
 * This function handles the complete authentication flow including:
 * - CSRF token validation for security
 * - Rate limiting to prevent brute force attacks
 * - Server-side input validation
 * - Supabase authentication
 *
 * @param data - Unknown data that should contain email and password
 * @returns Promise<{error: string | null, validationErrors?: Record<string, string>, rateLimited?: boolean, retryAfter?: number}>
 *
 * @example
 * ```typescript
 * const result = await login({ email: 'user@example.com', password: 'password123' });
 * if (result.error) {
 *   console.error('Login failed:', result.error);
 * } else {
 *   console.log('Login successful');
 * }
 * ```
 */
export async function login(data: unknown) {
  // CSRF protection - Validates token to prevent Cross-Site Request Forgery attacks
  const csrfValidation = await validateCSRFTokenFromRequest();
  if (!csrfValidation.valid) {
    return {
      error:
        "Security validation failed. Please refresh the page and try again.",
      csrfError: csrfValidation.error,
    };
  }

  // Rate limiting check - Prevents brute force attacks by limiting login attempts
  const rateLimitResult = await rateLimitAuth();
  if (!rateLimitResult.success) {
    return {
      error:
        rateLimitResult.error ||
        "Too many login attempts. Please try again later.",
      rateLimited: true,
      retryAfter: rateLimitResult.retryAfter,
    };
  }

  // Server-side validation - Ensures data integrity and format correctness
  const validation = validateLoginData(data);
  if (!validation.success) {
    return {
      error: "Invalid input data",
      validationErrors: validation.errors,
    };
  }

  // Initialize Supabase client for server-side operations
  const supabase = await createClient();

  try {
    // Attempt authentication with Supabase Auth
    const { error } = await supabase.auth.signInWithPassword({
      email: validation.data!.email,
      password: validation.data!.password,
    });

    if (error) {
      // Generic error message to prevent information disclosure and user enumeration
      return { error: "Invalid email or password" };
    }

    // Authentication successful - session is automatically managed by Supabase
    return { error: null };
  } catch (error) {
    // Log unexpected errors for debugging while returning generic message to user
    console.error("Login error:", error);
    return { error: "An unexpected error occurred. Please try again." };
  }
}

/**
 * Registers a new user account
 *
 * This function handles the complete user registration flow including:
 * - CSRF token validation for security
 * - Stricter rate limiting for registration attempts
 * - Server-side input validation (including password confirmation)
 * - Supabase user creation with metadata
 *
 * @param data - Unknown data that should contain name, email, password, and confirmPassword
 * @returns Promise<{error: string | null, validationErrors?: Record<string, string>, rateLimited?: boolean, retryAfter?: number}>
 *
 * @example
 * ```typescript
 * const result = await register({
 *   name: 'John Doe',
 *   email: 'john@example.com',
 *   password: 'securePassword123',
 *   confirmPassword: 'securePassword123'
 * });
 * if (result.error) {
 *   console.error('Registration failed:', result.error);
 * } else {
 *   console.log('Registration successful');
 * }
 * ```
 */
export async function register(data: unknown) {
  // CSRF protection - Validates token to prevent Cross-Site Request Forgery attacks
  const csrfValidation = await validateCSRFTokenFromRequest();
  if (!csrfValidation.valid) {
    return {
      error:
        "Security validation failed. Please refresh the page and try again.",
      csrfError: csrfValidation.error,
    };
  }

  // Rate limiting check (stricter for registration) - Prevents spam account creation
  const rateLimitResult = await rateLimitRegistration();
  if (!rateLimitResult.success) {
    return {
      error:
        rateLimitResult.error ||
        "Too many registration attempts. Please try again later.",
      rateLimited: true,
      retryAfter: rateLimitResult.retryAfter,
    };
  }

  // Server-side validation - Ensures all required fields and password confirmation
  const validation = validateRegisterData(data);
  if (!validation.success) {
    return {
      error: "Invalid input data",
      validationErrors: validation.errors,
    };
  }

  // Initialize Supabase client for server-side operations
  const supabase = await createClient();

  try {
    // Create new user account with Supabase Auth
    const { error } = await supabase.auth.signUp({
      email: validation.data!.email,
      password: validation.data!.password,
      options: {
        data: {
          // Store additional user metadata (name) in the auth user object
          name: validation.data!.name,
        },
      },
    });

    if (error) {
      // Generic error message to prevent information disclosure about existing accounts
      return {
        error:
          "Registration failed. Please check your information and try again.",
      };
    }

    // Registration successful - user may need to confirm email depending on Supabase config
    return { error: null };
  } catch (error) {
    // Log unexpected errors for debugging while returning generic message to user
    console.error("Registration error:", error);
    return { error: "An unexpected error occurred. Please try again." };
  }
}

/**
 * Signs out the current user
 *
 * This function terminates the user's session and clears all authentication state.
 * The session will be removed from both the server and client side.
 *
 * @returns Promise<{error: string | null}>
 *
 * @example
 * ```typescript
 * const result = await logout();
 * if (result.error) {
 *   console.error('Logout failed:', result.error);
 * } else {
 *   // Redirect user to login page
 *   router.push('/login');
 * }
 * ```
 */
export async function logout() {
  const supabase = await createClient();

  // Sign out the current user and invalidate their session
  const { error } = await supabase.auth.signOut();
  if (error) {
    return { error: error.message };
  }

  return { error: null };
}

/**
 * Retrieves the currently authenticated user
 *
 * This function fetches the current user's information from the active session.
 * Returns null if no user is authenticated.
 *
 * @returns Promise<User | null> - The authenticated user object or null
 *
 * @example
 * ```typescript
 * const user = await getCurrentUser();
 * if (user) {
 *   console.log('User logged in:', user.email);
 * } else {
 *   console.log('No user authenticated');
 * }
 * ```
 */
export async function getCurrentUser() {
  const supabase = await createClient();

  // Fetch current user from the active session
  const { data } = await supabase.auth.getUser();
  return data.user;
}

/**
 * Retrieves the current authentication session
 *
 * This function fetches the current session which contains user information
 * and authentication tokens. Returns null if no active session exists.
 *
 * @returns Promise<Session | null> - The current session object or null
 *
 * @example
 * ```typescript
 * const session = await getSession();
 * if (session) {
 *   console.log('Session active for user:', session.user.email);
 *   console.log('Session expires at:', session.expires_at);
 * }
 * ```
 */
export async function getSession() {
  const supabase = await createClient();

  // Fetch current authentication session
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/**
 * Generates and retrieves a CSRF token for form protection
 *
 * This function creates a new CSRF token that should be included in forms
 * to prevent Cross-Site Request Forgery attacks. The token is also set
 * in the response cookies for server-side validation.
 *
 * @returns Promise<string> - A unique CSRF token
 *
 * @example
 * ```typescript
 * const csrfToken = await getCSRFToken();
 * // Include this token in your form as a hidden input
 * <input type="hidden" name="csrf_token" value={csrfToken} />
 * ```
 */
export async function getCSRFToken() {
  // Generate a new CSRF token and set it in cookies for validation
  return await generateAndSetCSRFToken();
}
