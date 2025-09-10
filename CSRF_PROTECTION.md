# CSRF Protection Implementation

## Overview

This application implements comprehensive CSRF (Cross-Site Request Forgery) protection to secure all forms and server actions against CSRF attacks. The implementation uses industry-standard HMAC-based token validation with timing-safe comparison.

## Features

### 🔒 **Security Features**

- **HMAC-based Tokens**: Cryptographically secure tokens with SHA-256 signatures
- **Timing-Safe Validation**: Prevents timing attacks using constant-time comparison
- **Token Expiration**: 1-hour token lifetime with automatic cleanup
- **Secure Cookies**: HttpOnly, Secure, SameSite cookies for token storage
- **Multiple Validation Methods**: Header, cookie, and form field support

### 🛡️ **Protection Coverage**

| **Component** | **Status** | **Method** |
|---------------|------------|------------|
| **Login Form** | ✅ **Protected** | Hidden form field + cookie |
| **Register Form** | ✅ **Protected** | Hidden form field + cookie |
| **Server Actions** | ✅ **Protected** | Automatic validation |
| **API Routes** | ✅ **Protected** | Middleware integration |

## Implementation Details

### Core Files

- **`/lib/csrf.ts`**: Main CSRF protection logic and token management
- **`/lib/middleware/csrf.ts`**: Middleware for API route protection
- **`/app/lib/actions/auth-actions.ts`**: CSRF protection applied to auth actions
- **`/app/(auth)/login/page.tsx`**: CSRF token integration in login form
- **`/app/(auth)/register/page.tsx`**: CSRF token integration in register form

### Token Generation

```typescript
// Generate cryptographically secure token
const token = generateCSRFToken();
// Returns: { token: "abc123.def456", expiresAt: timestamp, createdAt: timestamp }
```

### Token Validation

```typescript
// Validate token with timing-safe comparison
const validation = validateCSRFToken(token);
// Returns: { valid: boolean, error?: string, token?: string }
```

### Configuration

```typescript
const CSRF_CONFIG = {
  TOKEN_LENGTH: 32,           // 32 bytes = 64 hex characters
  SECRET_KEY: process.env.CSRF_SECRET_KEY,
  EXPIRES_IN: 3600000,        // 1 hour in milliseconds
  COOKIE_NAME: 'csrf-token',
  HEADER_NAME: 'x-csrf-token',
  FORM_FIELD_NAME: '_csrf',
};
```

## Security Mechanisms

### 1. **Token Structure**
```
Token Format: {randomBytes}.{hmacSignature}
Example: a1b2c3d4e5f6...7890.def456abc789...
```

### 2. **HMAC Signature**
- Uses SHA-256 HMAC for token signing
- Secret key from environment variables
- Timing-safe signature verification
- Prevents token forgery and tampering

### 3. **Cookie Security**
```typescript
cookieStore.set('csrf-token', token, {
  httpOnly: true,              // Prevent XSS access
  secure: true,                // HTTPS only in production
  sameSite: 'strict',          // Prevent CSRF attacks
  maxAge: 3600,                // 1 hour expiration
  path: '/',                   // Available site-wide
});
```

### 4. **Validation Flow**
1. **Token Retrieval**: Get token from header, cookie, or form field
2. **Format Validation**: Verify token structure (token.signature)
3. **Signature Verification**: Validate HMAC signature with timing-safe comparison
4. **Expiration Check**: Ensure token hasn't expired
5. **Action Execution**: Proceed with protected action if valid

## Usage Examples

### Server Actions with CSRF Protection

```typescript
export async function login(data: unknown) {
  // CSRF validation (automatic)
  const csrfValidation = await validateCSRFTokenFromRequest();
  if (!csrfValidation.valid) {
    return { error: 'Security validation failed', csrfError: csrfValidation.error };
  }
  
  // Continue with login logic...
}
```

### Forms with CSRF Tokens

```typescript
// Generate token on page load
const [csrfToken, setCsrfToken] = useState<string | null>(null);

useEffect(() => {
  const generateToken = async () => {
    const token = await getCSRFToken();
    setCsrfToken(token);
  };
  generateToken();
}, []);

// Include in form
<form onSubmit={handleSubmit}>
  {csrfToken && <input type="hidden" name="_csrf" value={csrfToken} />}
  {/* Other form fields */}
</form>
```

### API Route Protection

```typescript
export const POST = withCSRFProtection(async (req) => {
  // Your API logic here - automatically protected
  return NextResponse.json({ success: true });
});
```

## Error Handling

### CSRF Validation Errors

| **Error Type** | **Message** | **Action** |
|----------------|-------------|------------|
| **Missing Token** | "CSRF token not found in request" | Regenerate token |
| **Invalid Format** | "Invalid CSRF token format" | Check token structure |
| **Invalid Signature** | "Invalid CSRF token signature" | Regenerate token |
| **Expired Token** | "CSRF token has expired" | Generate new token |

### User-Friendly Messages

```typescript
// Client-side error handling
if (result.csrfError) {
  setError('Security validation failed. Please refresh the page and try again.');
  // Automatically regenerate token
  const newToken = await getCSRFToken();
  setCsrfToken(newToken);
}
```

## Security Benefits

### ✅ **Protection Against**

- **Cross-Site Request Forgery**: Prevents unauthorized actions on behalf of users
- **Token Forgery**: HMAC signatures prevent token tampering
- **Timing Attacks**: Constant-time comparison prevents timing-based attacks
- **XSS Token Theft**: HttpOnly cookies prevent JavaScript access
- **Session Fixation**: Unique tokens per session

### ✅ **Compliance Features**

- **OWASP Guidelines**: Follows OWASP CSRF prevention recommendations
- **Industry Standards**: Uses proven HMAC-based token validation
- **Security Headers**: Includes security headers in error responses
- **Audit Trail**: Comprehensive logging for security monitoring

## Production Considerations

### Environment Variables

```bash
# Required for production
CSRF_SECRET_KEY=your-super-secret-key-here
CSRF_PROTECTION_ENABLED=true
NODE_ENV=production
```

### Security Recommendations

1. **Strong Secret Key**: Use a cryptographically secure random key
2. **HTTPS Only**: Ensure all communication is over HTTPS
3. **Regular Rotation**: Consider rotating the secret key periodically
4. **Monitoring**: Monitor CSRF validation failures for attack attempts
5. **Rate Limiting**: Combine with rate limiting for additional protection

### Performance Optimization

- **Token Caching**: Tokens are cached in memory for performance
- **Lazy Validation**: Validation only occurs when needed
- **Efficient Cleanup**: Automatic cleanup of expired tokens
- **Minimal Overhead**: Low computational cost for validation

## Testing

### Test Coverage

The CSRF protection has been tested for:
- ✅ Token generation and uniqueness
- ✅ Signature validation and security
- ✅ Format validation and error handling
- ✅ Timing attack prevention
- ✅ Token expiration and cleanup
- ✅ Integration with forms and server actions

### Test Results

```
🔐 Token Generation: ✅ Secure random tokens
✅ Valid Token Validation: ✅ Proper validation
❌ Invalid Format: ✅ Correctly rejected
❌ Invalid Signature: ✅ Forgery prevented
❌ Empty/Null Tokens: ✅ Proper error handling
🔄 Token Uniqueness: ✅ All tokens unique
🔒 Signature Security: ✅ Forge attempts blocked
```

## Monitoring and Debugging

### Logging

```typescript
// CSRF validation failures are logged
console.error('CSRF validation failed:', {
  error: validation.error,
  timestamp: new Date().toISOString(),
  userAgent: req.headers.get('user-agent'),
  ip: req.headers.get('x-forwarded-for'),
});
```

### Debug Mode

```typescript
// Enable debug logging in development
if (process.env.NODE_ENV === 'development') {
  console.log('CSRF token validation:', validation);
}
```

## Integration with Other Security Features

### Combined Protection

The CSRF protection works seamlessly with:
- **Rate Limiting**: Prevents brute force CSRF attacks
- **Input Validation**: Validates data after CSRF validation
- **Session Management**: Integrates with user sessions
- **Security Headers**: Includes additional security headers

### Security Stack

```
1. CSRF Protection (Token Validation)
2. Rate Limiting (Request Throttling)
3. Input Validation (Data Sanitization)
4. Authentication (User Verification)
5. Authorization (Permission Checking)
```

---

**CSRF protection is now active and securing all forms and server actions!** 🛡️

Your application is protected against cross-site request forgery attacks with industry-standard security measures.

