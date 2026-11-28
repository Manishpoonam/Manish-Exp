# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Admin Identity Invariant**: Only an authenticated Google user whose `email == 'manishkumarkashyap14@gmail.com'` AND `email_verified == true` (or an explicit `admins/{uid}` document) is recognized as `isAdmin()`. Unverified emails are always denied.
2. **Public Visibility Invariant**: Public visitors may only `get` or `list` `projects` and `journal` documents where `resource.data.status == 'published'`, and `milestones` / `externalMedia` documents where `resource.data.visibility == 'public'`. Hidden items are strictly restricted to `isAdmin()`.
3. **PII Isolation Invariant**: `contactMessages` contains visitor names and email addresses. Public `get`, `list`, `update`, and `delete` are strictly forbidden. Only `isAdmin()` may read, triage, or delete contact messages.
4. **Contact Creation Integrity**: Anonymous or authenticated visitors creating a `contactMessages` document must supply exact allowed keys (`hasOnly`), `status == 'new'`, `createdAt == request.time`, valid email pattern, and bounded field lengths.
5. **Path & Payload Bounds**: Every document ID on single-doc operations passes `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and every string/array field enforces strict `.size()` bounds.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unverified Admin Spoof**: `auth.token.email = "manishkumarkashyap14@gmail.com"`, `email_verified = false` writing to `/siteSettings/main` -> `PERMISSION_DENIED`.
2. **Public Read of Contact Inbox**: Unauthenticated `list` on `/contactMessages` -> `PERMISSION_DENIED`.
3. **Public Get of Single Contact Message**: Authenticated non-admin `get` on `/contactMessages/msg1` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Contact Submit**: `create` on `/contactMessages/msg1` including extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Forged Timestamp on Contact Submit**: `create` on `/contactMessages/msg1` with client-supplied `createdAt` != `request.time` -> `PERMISSION_DENIED`.
6. **Status Shortcutting on Contact Submit**: `create` on `/contactMessages/msg1` with `status: "replied"` -> `PERMISSION_DENIED`.
7. **Oversized Message Poisoning**: `create` on `/contactMessages/msg1` with 10,000-char `message` -> `PERMISSION_DENIED`.
8. **ID Poisoning on Contact Submit**: `create` on `/contactMessages/invalid id with spaces!` -> `PERMISSION_DENIED`.
9. **Hidden Project Leak**: Unauthenticated `list` on `/projects` without `where('status', '==', 'published')` -> `PERMISSION_DENIED`.
10. **Non-Admin Project Modification**: Signed-in non-admin user attempting `update` on `/projects/the-manish-experience-v1` -> `PERMISSION_DENIED`.
11. **Self-Promotion in Admins Collection**: Signed-in non-admin user attempting `create` on `/admins/{uid}` -> `PERMISSION_DENIED`.
12. **Hidden Journal Entry Get**: Unauthenticated `get` on `/journal/private-draft` where `status == 'hidden'` -> `PERMISSION_DENIED`.
