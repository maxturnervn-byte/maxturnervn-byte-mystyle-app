# Security Specification — My_style.tm

## 1. Data Invariants
1. **Catalog Integrity**: Only verified owners (`maxturner.vn@gmail.com` or an invited email in `/admins/{email}`) can create, update, or delete documents in `/products/{productId}`.
2. **PII Isolation**: Customer orders (`/orders/{orderId}`) and unlisted item requests (`/customRequests/{requestId}`) contain customer PII (`customerName`, `customerPhone`, `city`, `instagramHandle`). Unauthenticated shoppers and non-owner signed-in users are strictly forbidden from reading (`get` or `list`), updating, or deleting orders or custom requests.
3. **Order & Request State Integrity**: New orders and custom requests submitted by shoppers MUST start with `status == 'New'`, an empty `adminNote == ''`, and server-verified `createdAt == request.time` and `updatedAt == request.time`.
4. **Co-Owner Escalation Prevention**: Only the primary owner (`maxturner.vn@gmail.com` with `email_verified == true`) can add or remove entries in `/admins/{adminEmail}`. Co-owners or outsiders cannot escalate privileges.
5. **No Shadow Fields or Unbounded Payloads**: Every write enforces `keys().hasAll(...)` and `keys().hasOnly(...)` along with explicit string `.size()` and list `.size()` limits.

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on Order Create**: `{ ..., isAdmin: true }` -> `PERMISSION_DENIED` (blocked by `hasOnly`).
2. **Status Spoofing on Order Create**: `{ ..., status: "Delivered" }` -> `PERMISSION_DENIED` (`status == 'New'` required).
3. **Timestamp Forgery on Order Create**: `{ ..., createdAt: "2020-01-01T00:00:00Z" }` -> `PERMISSION_DENIED` (`createdAt == request.time`).
4. **Resource Exhaustion / 1MB ID Poisoning**: Document ID longer than 128 chars or containing `/` or spaces -> `PERMISSION_DENIED` (`isValidId`).
5. **Unauthenticated Order Listing (PII Scrape)**: `list /orders` without owner auth -> `PERMISSION_DENIED`.
6. **Non-Owner Authenticated Order Read**: `get /orders/{id}` as random Gmail user -> `PERMISSION_DENIED`.
7. **Unverified Email Admin Spoof**: Sign-in with `email == 'maxturner.vn@gmail.com'` and `email_verified == false` -> `PERMISSION_DENIED`.
8. **Product Creation by Non-Admin**: `create /products/{id}` as non-admin signed-in user -> `PERMISSION_DENIED`.
9. **Self-Promotion to Co-Owner**: `create /admins/attacker@gmail.com` by non-primary user -> `PERMISSION_DENIED`.
10. **Order Status Tampering by Shopper**: `update /orders/{id}` changing `status` without owner credentials -> `PERMISSION_DENIED`.
11. **Value Poisoning on Product Update**: `update /products/{id}` with `priceTmt: -50` or `sizes` exceeding 12 items -> `PERMISSION_DENIED`.
12. **Admin Note Injection on Public Create**: `create /orders/{id}` with `adminNote: "Approved"` -> `PERMISSION_DENIED` (`adminNote == ''` enforced on create).
