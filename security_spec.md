# SVALY Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Identity Integrity**: Users can only read/write their own `/users/{userId}` document and subcollections (`addresses`, `wishlist`, `notifications`). PII (`email`, `phone`, `streetAddress`) is never exposed in public list queries.
2. **RBAC Isolation**: Admin privileges require either the verified bootstrapped admin email (`yeasinahmed230604@gmail.com` with `email_verified == true`) or an explicit document in `/admins/{uid}`. Users cannot self-assign admin roles or alter `admins` documents.
3. **Order Integrity**: Orders can only be created by verified signed-in users with `status == 'Order Placed'`, `userId == request.auth.uid`, bounded `items` (`1 <= size <= 30`), and server timestamps (`request.time`). Customers can only cancel an order while `status == 'Order Placed'`; once `Delivered` or `Cancelled`, terminal states are locked for non-admins.
4. **Catalog & Stock Protection**: Only admins can create/delete products or modify prices/metadata. Verified buyers during checkout may only decrement `stock` (`0 <= newStock < oldStock`) alongside `updatedAt == request.time`.
5. **Tracking Lookup Privacy**: `/orderTracking/{orderNumber}` exposes zero PII (only status, district, itemCount, total, phoneLast4) and blocks collection listing (`allow list: if false`).
6. **Coupon & Subscriber Privacy**: Coupons cannot be listed by shoppers (`allow list: if isAdmin()`), only fetched by exact coupon code (`allow get`). Newsletter subscribers can be created publicly with valid email format, and read/managed solely by admins.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on User Profile**: `{ uid: "u1", name: "Test", email: "a@b.com", phone: "01711111111", language: "en", isAdmin: true, createdAt: serverTimestamp, updatedAt: serverTimestamp }` -> Denied by `hasOnly(...)`.
2. **Unverified Email Spoofing Admin**: Request with `email: "yeasinahmed230604@gmail.com"`, `email_verified: false` -> Denied by `request.auth.token.email_verified == true`.
3. **Cross-User Order Read / List**: User `u2` attempting `get(/orders/ord1)` or `list(/orders)` without `where('userId', '==', 'u2')` -> Denied by `resource.data.userId == request.auth.uid`.
4. **Order Price/Status Tampering on Create**: Creating `/orders/ord2` with `status: "Delivered"` or `paymentStatus: "Verified"` bypass ->Wait: non-COD payments created by user start `Pending` or `Verified`? In our rule, user create requires `status == 'Order Placed'` and for `COD`, `paymentStatus == 'Pending'`, preventing fake `'Delivered'` state shortcutting.
5. **Terminal State Bypass on Order Update**: Customer attempting to update an already `'Delivered'` order back to `'Cancelled'` -> Denied by `existing().status == 'Order Placed'`.
6. **Product Price Tampering During Stock Decrement**: Non-admin buyer attempting to update `/products/p1` changing `price` and `stock` -> Denied by `affectedKeys().hasOnly(['stock', 'updatedAt'])`.
7. **Negative Stock Exhaustion**: Non-admin buyer attempting to set `/products/p1` `stock: -5` -> Denied by `incoming().stock >= 0`.
8. **ID Poisoning (1.5KB Document ID)**: Creating `/orders/<2000-char-id>` -> Denied by `isValidId()` (`size() <= 128 && matches('^[a-zA-Z0-9_\\-]+$')`).
9. **Client Timestamp Forgery**: Creating review/order with backdated `createdAt: "2020-01-01"` -> Denied by `incoming().createdAt == request.time`.
10. **PII Scraping on Subscribers**: Non-admin running `list(/subscribers)` -> Denied by `allow read: if isAdmin()`.
11. **Coupon Enumeration**: Non-admin running `list(/coupons)` -> Denied by `allow list: if isAdmin()`.
12. **Order Tracking Enumeration**: Unauthenticated or non-admin user running `list(/orderTracking)` -> Denied by `allow list: if false`.
