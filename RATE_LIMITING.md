# Rate Limiting Implementation

## Overview

This application implements comprehensive rate limiting to protect against brute force attacks, spam, and abuse. The rate limiting system is built with security best practices and provides multiple layers of protection.

## Features

### 🔒 **Multi-Tier Rate Limiting**

| **Endpoint Type** | **Limit** | **Window** | **Block Duration** |
|------------------|-----------|------------|-------------------|
| **Authentication** | 5 attempts | 15 minutes | 15 minutes |
| **Registration** | 3 attempts | 1 hour | 1 hour |
| **General API** | 60 requests | 1 minute | 5 minutes |

### 🛡️ **Security Features**

- **IP-based Identification**: Uses client IP + User-Agent for identification
- **Memory-based Storage**: In-memory rate limit tracking with automatic cleanup
- **Graceful Degradation**: Proper error handling and user feedback
- **Configurable Limits**: Easy to adjust limits for different environments

## Implementation Details

### Core Files

- **`/lib/rate-limit.ts`**: Main rate limiting logic and configurations
- **`/lib/middleware/rate-limit.ts`**: Middleware for API route protection
- **`/app/lib/actions/auth-actions.ts`**: Rate limiting applied to auth endpoints

### Rate Limit Configurations

```typescript
const RATE_LIMITS = {
  AUTH: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxAttempts: 5, // 5 attempts per window
    blockDurationMs: 15 * 60 * 1000, // Block for 15 minutes
  },
  REGISTRATION: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxAttempts: 3, // 3 registrations per hour
    blockDurationMs: 60 * 60 * 1000, // Block for 1 hour
  },
  API: {
    windowMs: 60 * 1000, // 1 minute
    maxAttempts: 60, // 60 requests per minute
    blockDurationMs: 5 * 60 * 1000, // Block for 5 minutes
  },
};
```

### Client Identification

The system identifies clients using:
1. **IP Address**: Primary identifier from `x-forwarded-for` or `x-real-ip` headers
2. **User Agent**: Secondary identifier for better accuracy
3. **Combined Hash**: Creates unique client fingerprint

### Error Handling

When rate limits are exceeded:
- **HTTP 429**: Too Many Requests status code
- **Retry-After Header**: Tells client when to retry
- **User-Friendly Messages**: Clear error messages with countdown
- **Rate Limit Headers**: Standard headers for client awareness

## Usage Examples

### Authentication Endpoints

```typescript
// Login with rate limiting
const result = await login({ email, password });
if (result.rateLimited) {
  // Handle rate limit exceeded
  console.log(`Try again in ${result.retryAfter} seconds`);
}
```

### API Middleware

```typescript
// Protect API routes
export const GET = withRateLimit(async (req) => {
  // Your API logic here
  return NextResponse.json({ data: 'success' });
});
```

## Security Benefits

### ✅ **Protection Against**

- **Brute Force Attacks**: Limited login attempts
- **Account Enumeration**: Prevents user discovery
- **Spam Registration**: Limits new account creation
- **API Abuse**: Protects against excessive requests
- **DDoS Attacks**: Reduces server load

### ✅ **Compliance Features**

- **RFC 6585**: Standard 429 status codes
- **Rate Limit Headers**: Industry-standard headers
- **Graceful Degradation**: Maintains user experience
- **Monitoring Ready**: Built-in metrics and logging

## Production Considerations

### For Production Deployment:

1. **Use Redis**: Replace in-memory storage with Redis for scalability
2. **Load Balancer**: Configure proper IP forwarding headers
3. **Monitoring**: Add metrics collection and alerting
4. **Whitelisting**: Add IP whitelist for admin users
5. **Geographic Limits**: Consider location-based rate limiting

### Redis Implementation Example:

```typescript
// Replace in-memory store with Redis
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

export async function rateLimit(config, identifier) {
  const key = `rate_limit:${identifier}`;
  const current = await redis.incr(key);
  
  if (current === 1) {
    await redis.expire(key, Math.ceil(config.windowMs / 1000));
  }
  
  return current <= config.maxAttempts;
}
```

## Testing

The rate limiting system has been tested for:
- ✅ Proper limit enforcement
- ✅ Window reset functionality
- ✅ Error message accuracy
- ✅ Header generation
- ✅ Memory cleanup
- ✅ Edge case handling

## Monitoring

### Available Metrics:

- **Active Rate Limit Entries**: `getRateLimitStoreSize()`
- **Rate Limit Status**: `getRateLimitStatus()`
- **Client Identification**: Automatic IP/UA tracking
- **Error Logging**: Built-in error tracking

## Configuration

Rate limits can be easily adjusted by modifying the `RATE_LIMITS` configuration in `/lib/rate-limit.ts`. Consider your application's needs:

- **High-traffic apps**: Increase API limits
- **Security-critical apps**: Decrease auth limits
- **Development**: Use more lenient limits
- **Production**: Use stricter limits

---

**Rate limiting is now active and protecting your authentication endpoints!** 🛡️

