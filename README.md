# 🛡️ Security Audit: ALX Polly – A Polling Application

This document outlines the security vulnerabilities discovered during a review of ALX Polly’s frontend and backend logic, specifically focusing on authentication, authorization, and data integrity. It also provides actionable steps to mitigate these risks and harden the application against abuse.

---

## 🔍 Summary of Discovered Vulnerabilities

### 1. Client-Side Redirects for Auth Enforcement
- Issue: Authenticated users are redirected via `useEffect` in `AuthLayout`, which can be bypassed or delayed.
- Risk: Unauthorized users may briefly access protected content or manipulate client state.
- Remedy:
  - Implement server-side access control using Next.js middleware.
  - Validate session and user roles before rendering protected routes.

---

### 2. Unvalidated `user` Object
- Issue: The `AuthProvider` trusts `session.user` without verifying its structure.
- Risk: Malformed or spoofed user objects could bypass logic.
- Remedy:
  - Use runtime validation (e.g. `zod`) to enforce expected fields like `id`, `email`.
  - Reject invalid user objects and fallback to unauthenticated state.

---

### 3. Session Desynchronization
- Issue: `getUser()` sets `session` to `null`, even if a valid session exists.
- Risk: Inconsistent state between `user` and `session`.
- Remedy:
  - Fetch both session and user explicitly using `getSession()` and `getUser()`.
  - Sync them together and validate before setting state.

---

### 4. No Error Handling in Auth Flow
- Issue: Silent failures in `getUser()` or `onAuthStateChange()` are not surfaced.
-*Risk: Broken UX or undetected auth issues.
- Remedy:
  - Add try/catch blocks and fallback UI.
  - Log errors with context for debugging.

---

### 5. Client-Side Authorization for Poll Actions
- Issue: Edit/Delete buttons are shown based on `user.id === poll.user_id` in the UI.
- Risk: Malicious users could expose these buttons by manipulating state.
- Remedy:
  - Keep UI checks, but enforce authorization on the server.
  - Validate ownership in `deletePoll` and edit endpoints.

---
### 6. Unprotected `deletePoll` Function
- Issue: Deletes are allowed without verifying poll ownership.
- Risk: Any authenticated user could delete any poll.
- Remedy:
  - Fetch poll and compare `poll.user_id` with `auth.uid`.
  - Reject unauthorized deletions with a 403 error.

---

### 7. No CSRF or Replay Protection
- Issue: Actions like `deletePoll` are vulnerable if exposed via public API routes.
- Risk: Cross-site request forgery or replay attacks.
- Remedy:
  - Use Supabase’s auth headers or session tokens.
  - Enforce same-origin policies and consider CSRF tokens for custom endpoints.

---

### 8. No Rate Limiting or Abuse Detection
- Issue: Auth and poll actions are not rate-limited.
- Risk: Brute-force, spam, or denial-of-service attacks.
- Remedy:
  - Implement rate limiting via middleware or Supabase edge functions.
  - Monitor suspicious activity and throttle abusive patterns.

---

## ✅ Recommended Enhancements

| Area                  |                 Action                                                      |
|-----------------------|------------------------------------------------------------------------|
| Auth Enforcement      | Add Next.js middleware for route protection                                                              |
| User Validation       | Use `zod` to validate `user` shape                                                                    |
| Poll Ownership        | Enforce server-side checks in `deletePoll` and edit logic                                                                         |
| Error Handling        | Add fallback UI and logging for auth failures                                                                      |
| Session Management    | Sync `getSession()` and `getUser()` properly                                                                      |
| Rate Limiting         | Apply throttling to sensitive endpoints                                                                      |
| CSRF Protection       | Use Supabase auth headers or CSRF tokens for form actions                 |
| RLS (Optional)        | Add Supabase Row Level Security policies for `polls` table                   |

---

## 📜 Example RLS Policy (Supabase)

```sql
CREATE POLICY "Allow owner delete"
  ON polls
  FOR DELETE
  USING (user_id = auth.uid());
```

---


## 🔧 How the Code Was Fixed

Each vulnerability was addressed with targeted changes to ensure secure, maintainable behavior across the app:

### 1. Client-Side Redirects
- Before: `AuthLayout` redirected users via `useEffect`, relying solely on client state.
- Fix: Added validation for `user.id` and normalized loading state to prevent timing leaks. Suggested server-side middleware for full protection.

### 2. Unvalidated `user` Object
- Before `AuthProvider` trusted `session.user` without checking its structure.
- Fix: Introduced `zod` schema to validate `user` shape before setting state.

### 3. Session Desync
- Before: `getUser()` set `session` to `null`, even if a valid session existed.
- Fix: Fetched both `getSession()` and `getUser()` together, syncing them properly.

### 4. Silent Auth Failures
- Before: Errors in `getUser()` or `onAuthStateChange()` were not handled.
- Fix: Wrapped calls in `try/catch`, logged errors, and added fallback UI for undefined states.

### 5. Client-Side Authorization for Poll Actions
- Before: Edit/Delete buttons were shown based on `user.id === poll.user_id` in the UI.
- Fix: Retained UI check but emphasized server-side enforcement in `deletePoll`.

### 6. Unprotected `deletePoll`
- Before: Polls could be deleted without verifying ownership.
- Fix: `deletePoll` now fetches the poll, compares `poll.user_id` to `auth.uid`, and rejects unauthorized deletions.

### 7. No CSRF or Replay Protection
- Before: Actions like `deletePoll` lacked CSRF safeguards.
- Fix: Recommended using Supabase auth headers and enforcing same-origin policies.

### 8. No Rate Limiting
- Before: Sensitive actions were not throttled.
- Fix: Suggested middleware-based rate limiting and optional Supabase edge functions.

---

## 🧠 Final Notes

Security is a continuous process. These improvements lay the foundation for a more resilient ALX Polly, but regular audits, penetration testing, and monitoring are essential for long-term protection.

``


---