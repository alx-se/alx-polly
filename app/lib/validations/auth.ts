import { z } from 'zod';

// Password strength validation
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must be less than 128 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

// Email validation with additional security checks
const emailSchema = z
  .string()
  .min(1, 'Email is required')
  .max(254, 'Email must be less than 254 characters')
  .email('Please enter a valid email address')
  .toLowerCase()
  .refine(
    (email) => {
      // Additional security: prevent common injection patterns
      const dangerousPatterns = [
        /<script/i,
        /javascript:/i,
        /on\w+\s*=/i,
        /data:/i,
        /vbscript:/i
      ];
      return !dangerousPatterns.some(pattern => pattern.test(email));
    },
    'Email contains invalid characters'
  );

// Name validation
const nameSchema = z
  .string()
  .min(1, 'Name is required')
  .max(100, 'Name must be less than 100 characters')
  .regex(/^[a-zA-Z\s\-'\.]+$/, 'Name can only contain letters, spaces, hyphens, apostrophes, and periods')
  .refine(
    (name) => {
      // Prevent common injection patterns
      const dangerousPatterns = [
        /<script/i,
        /javascript:/i,
        /on\w+\s*=/i,
        /data:/i,
        /vbscript:/i,
        /[<>]/,
        /[{}]/,
        /[()]/,
        /[\[\]]/
      ];
      return !dangerousPatterns.some(pattern => pattern.test(name));
    },
    'Name contains invalid characters'
  );

// Login form validation schema
export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, 'Password is required')
    .max(128, 'Password must be less than 128 characters')
});

// Register form validation schema
export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, 'Please confirm your password')
}).refine(
  (data) => data.password === data.confirmPassword,
  {
    message: "Passwords don't match",
    path: ["confirmPassword"]
  }
);

// Type exports for TypeScript
export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;

// Validation helper functions
export function validateLoginData(data: unknown): { success: boolean; data?: LoginFormData; errors?: string[] } {
  try {
    const validatedData = loginSchema.parse(data);
    return { success: true, data: validatedData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        errors: error.issues.map(err => err.message) 
      };
    }
    return { success: false, errors: ['Invalid data format'] };
  }
}

export function validateRegisterData(data: unknown): { success: boolean; data?: RegisterFormData; errors?: string[] } {
  try {
    const validatedData = registerSchema.parse(data);
    return { success: true, data: validatedData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        errors: error.issues.map(err => err.message) 
      };
    }
    return { success: false, errors: ['Invalid data format'] };
  }
}
