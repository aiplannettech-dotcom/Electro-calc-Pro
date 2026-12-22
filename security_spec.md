# Security Specification — Electro Calc Pro

## 1. Data Invariants
1. **Identity Isolation**: Every `calculations/{calcId}` and `subscriptionRequests/{requestId}` document MUST belong to an authenticated, email-verified user (`ownerId == request.auth.uid`), and `ownerId` is immutable after creation.
2. **PII Protection**: `users/{userId}` and `subscriptionRequests/{requestId}` contain email addresses and MUST only be readable (`get` and `list`) by the owner or a verified admin.
3. **Zero Self-Promotion**: On user creation, `role` MUST be `'user'` and `plan` MUST be `'free'`, `planBillingCycle` MUST be `'none'`, and `savedCount` MUST be `0`. Users CANNOT modify `role`, `plan`, `planBillingCycle`, `uid`, `email`, or `createdAt` on update.
4. **Admin Integrity**: Admin status is verified solely via `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` OR verified Google email match `aiplannettech@gmail.com` with `request.auth.token.email_verified == true`.
5. **Config & Formula Authority**: `formulas/{formulaId}` and `config/{configId}` are publicly readable for offline-resilient engineering calculations and pricing display, and writable strictly by verified admins.
6. **Terminal State Locking**: `subscriptionRequests/{requestId}` cannot be modified after reaching `'approved'` or `'rejected'`, except by a verified admin.
7. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps MUST equal `request.time`.
8. **ID & Boundary Hardening**: All document IDs must match `^[a-zA-Z0-9_\-]+$` and be ≤ 128 chars; all strings have strict `.size()` caps; `favorites` list is capped at 35 items and first element type-checked when non-empty.

## 2. The Dirty Dozen Payloads (Must All Be Denied)
1. **Self-assign Admin**: `POST /users/{uid}` with `{ role: "admin", ... }`.
2. **Self-grant Premium**: `POST /users/{uid}` with `{ plan: "premium", planBillingCycle: "yearly" }`.
3. **Privilege Escalation Update**: `PATCH /users/{uid}` changing `role` or `plan` as non-admin.
4. **Shadow Ghost Field**: `POST /calculations/{id}` adding `{ isVerified: true }` (extra key).
5. **Cross-User Read (PII Leak)**: `GET /users/{otherUid}` as a non-admin signed-in user.
6. **Blanket List Scrape**: `LIST /users` or `LIST /calculations` without `where('ownerId', '==', uid)`.
7. **Spoofed Calculation Owner**: `POST /calculations/{id}` with `ownerId: "victim-uid"`.
8. **Client-Forged Timestamp**: `POST /calculations/{id}` with `createdAt: "2020-01-01T00:00:00Z"`.
9. **ID Poisoning**: `PUT /calculations/<200-char-invalid-id>` containing spaces or slashes.
10. **Non-Admin Formula Tampering**: `POST /formulas/motor_flc` as a regular user.
11. **Non-Admin Pricing Tampering**: `UPDATE /config/pricing` setting `monthlyPriceInr: 0`.
12. **Terminal State Override**: Regular user changing `subscriptionRequests/{id}.status` from `'rejected'` to `'approved'`.
