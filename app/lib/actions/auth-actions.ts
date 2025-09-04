'use server';

import { createClient } from '@/lib/supabase/server';
import { validateLoginData, validateRegisterData } from '../validations/auth';
import { LoginFormData, RegisterFormData } from '../validations/auth';
import { rateLimitAuth, rateLimitRegistration } from '@/lib/rate-limit';
import { validateCSRFTokenFromRequest, generateAndSetCSRFToken } from '@/lib/csrf';

export async function login(data: unknown) {
  // CSRF protection
  const csrfValidation = await validateCSRFTokenFromRequest();
  if (!csrfValidation.valid) {
    return { 
      error: 'Security validation failed. Please refresh the page and try again.',
      csrfError: csrfValidation.error
    };
  }

  // Rate limiting check
  const rateLimitResult = await rateLimitAuth();
  if (!rateLimitResult.success) {
    return { 
      error: rateLimitResult.error || 'Too many login attempts. Please try again later.',
      rateLimited: true,
      retryAfter: rateLimitResult.retryAfter
    };
  }

  // Server-side validation
  const validation = validateLoginData(data);
  if (!validation.success) {
    return { 
      error: 'Invalid input data', 
      validationErrors: validation.errors 
    };
  }

  const supabase = await createClient();

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: validation.data!.email,
      password: validation.data!.password,
    });

    if (error) {
      // Generic error message to prevent information disclosure
      return { error: 'Invalid email or password' };
    }

    // Success: no error
    return { error: null };
  } catch (error) {
    console.error('Login error:', error);
    return { error: 'An unexpected error occurred. Please try again.' };
  }
}

export async function register(data: unknown) {
  // CSRF protection
  const csrfValidation = await validateCSRFTokenFromRequest();
  if (!csrfValidation.valid) {
    return { 
      error: 'Security validation failed. Please refresh the page and try again.',
      csrfError: csrfValidation.error
    };
  }

  // Rate limiting check (stricter for registration)
  const rateLimitResult = await rateLimitRegistration();
  if (!rateLimitResult.success) {
    return { 
      error: rateLimitResult.error || 'Too many registration attempts. Please try again later.',
      rateLimited: true,
      retryAfter: rateLimitResult.retryAfter
    };
  }

  // Server-side validation
  const validation = validateRegisterData(data);
  if (!validation.success) {
    return { 
      error: 'Invalid input data', 
      validationErrors: validation.errors 
    };
  }

  const supabase = await createClient();

  try {
    const { error } = await supabase.auth.signUp({
      email: validation.data!.email,
      password: validation.data!.password,
      options: {
        data: {
          name: validation.data!.name,
        },
      },
    });

    if (error) {
      // Generic error message to prevent information disclosure
      return { error: 'Registration failed. Please check your information and try again.' };
    }

    // Success: no error
    return { error: null };
  } catch (error) {
    console.error('Registration error:', error);
    return { error: 'An unexpected error occurred. Please try again.' };
  }
}

export async function logout() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    return { error: error.message };
  }
  return { error: null };
}

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
}

export async function getSession() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function getCSRFToken() {
  return await generateAndSetCSRFToken();
}
