# RJ Mobile Shop — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Admin Authority**: Only verified users present in `/admin_users/{uid}` (with `active == true`) or the verified bootstrapped owner (`frofficialbd1@gmail.com` with `email_verified == true`) can create, update, or delete `/products`, `/categories`, `/site_settings`, or `/admin_users`.
2. **Product Pricing Integrity**: Customers and unauthenticated visitors can NEVER modify product prices, discounts, stock counts, or visibility flags.
3. **PII Isolation**: `/customers/{customerId}` and `/orders/{orderId}` contain PII (`phone`, `email`, `address`). Reads are strictly restricted to the owning `customerId == request.auth.uid` or an authorized admin. Blanket `isSignedIn()` reads are forbidden.
4. **Role Escalation Prevention**: Customers creating or updating `/customers/{uid}` must have `role == 'customer'` and cannot modify `role`, `status`, `uid`, or `createdAt`.
5. **Order State & Price Immutability**: On creation, customer orders must set `customerId == request.auth.uid`, `status == 'Pending'`, and server timestamps (`request.time`). Customers cannot alter order totals, items, or advance status; only admins can transition status across `Pending -> Confirmed -> Shipped -> Delivered / Cancelled`. Terminal states (`Delivered`, `Cancelled`) are locked to non-admins.
6. **Path & Volumetric Bounds**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string and array enforces explicit `.size()` upper bounds.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)

1. **Customer Price Tampering**: Authenticated customer attempts `update` on `/products/iphone-16` setting `price: 1`.
2. **Shadow Field Injection on Product**: Admin attempts `create` on `/products/test-1` with an undeclared ghost field `secretFlag: true`.
3. **Unverified Admin Email Spoof**: User with `email: "frofficialbd1@gmail.com"` and `email_verified: false` attempts `write` to `/products/test-1`.
4. **Self-Admin Promotion**: Customer attempts `create` on `/admin_users/{theirUid}` with `role: "super_admin", active: true`.
5. **Customer Role Escalation in Profile**: Customer attempts `update` on `/customers/{theirUid}` adding/changing `role: "admin"` or `status: "active"` when suspended.
6. **Cross-Customer PII Read**: Authenticated Customer A attempts `get` on `/customers/{customerB_uid}`.
7. **Blanket Order Scraping**: Authenticated Customer A attempts unrestricted `list` on `/orders` without filtering `customerId == request.auth.uid`.
8. **Order Identity Spoofing**: Customer A attempts `create` on `/orders/RJ-9999` with `customerId: customerB_uid`.
9. **Order Status Shortcutting**: Customer A attempts `create` on `/orders/RJ-8888` with `status: "Delivered"` instead of `"Pending"`.
10. **Terminal Order Mutation**: Customer A attempts `update` on a `Delivered` order changing `status: "Cancelled"` or `total: 0`.
11. **Path ID Poisoning**: Attacker attempts `create` on `/products/${'a'.repeat(500)}` with a 500-char ID or invalid characters `../admin`.
12. **Client Timestamp Forgery**: Attacker attempts `create` on `/orders/RJ-7777` with backdated `createdAt` not equal to `request.time`.
