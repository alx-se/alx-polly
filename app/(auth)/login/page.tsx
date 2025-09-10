'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { login, getCSRFToken } from '@/app/lib/actions/auth-actions';
import { loginSchema } from '@/app/lib/validations/auth';
import { z } from 'zod';

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);

  // Generate CSRF token on component mount
  useEffect(() => {
    const generateToken = async () => {
      try {
        const token = await getCSRFToken();
        setCsrfToken(token);
      } catch (error) {
        console.error('Failed to generate CSRF token:', error);
      }
    };
    generateToken();
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setValidationErrors({});

    // Check if CSRF token is available
    if (!csrfToken) {
      setError('Security token not available. Please refresh the page and try again.');
      setLoading(false);
      return;
    }

    const formData = new FormData(event.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    // Client-side validation
    try {
      const validatedData = loginSchema.parse({ email, password });
      
      const result = await login(validatedData);

      if (result?.error) {
        if (result.csrfError) {
          // Handle CSRF errors
          setError('Security validation failed. Please refresh the page and try again.');
          // Regenerate CSRF token
          try {
            const newToken = await getCSRFToken();
            setCsrfToken(newToken);
          } catch (error) {
            console.error('Failed to regenerate CSRF token:', error);
          }
        } else if (result.rateLimited) {
          // Handle rate limiting
          setError(result.error);
          if (result.retryAfter) {
            setError(`${result.error} (${result.retryAfter} seconds)`);
          }
        } else if (result.validationErrors) {
          // Handle server-side validation errors
          const errors: Record<string, string> = {};
          result.validationErrors.forEach((error, index) => {
            errors[`field_${index}`] = error;
          });
          setValidationErrors(errors);
        } else {
          setError(result.error);
        }
        setLoading(false);
      } else {
        window.location.href = '/polls'; // Full reload to pick up session
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            errors[err.path[0] as string] = err.message;
          }
        });
        setValidationErrors(errors);
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">Login to ALX Polly</CardTitle>
          <CardDescription className="text-center">Enter your credentials to access your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* CSRF Token */}
            {csrfToken && (
              <input type="hidden" name="_csrf" value={csrfToken} />
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                name="email"
                type="email" 
                placeholder="your@email.com" 
                required
                autoComplete="email"
                className={validationErrors.email ? 'border-red-500' : ''}
              />
              {validationErrors.email && (
                <p className="text-red-500 text-sm">{validationErrors.email}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                name="password"
                type="password" 
                required
                autoComplete="current-password"
                className={validationErrors.password ? 'border-red-500' : ''}
              />
              {validationErrors.password && (
                <p className="text-red-500 text-sm">{validationErrors.password}</p>
              )}
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center">
          <p className="text-sm text-slate-500">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="text-blue-600 hover:underline">
              Register
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}