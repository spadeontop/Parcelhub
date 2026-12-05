# Customer Account Deletion & Hashed Blacklist

## Simple Concept Summary

1. **Soft-Delete + PII Anonymization (Never Hard Delete):**
   - `orders` and `order_audits` cascade-delete from `customers`. Hard-deleting a customer row would erase historical cash audits and corrupt `GET /api/v1/admin/reconciliation`.
   - Instead, we scrub all personal data in-place (`deleted+<id>@deleted.local`, `"Deleted User"`, empty phone, cleared MPIN, unusable password hash), set `deleted_at`, bump `token_version` (instantly revoking all JWTs/Realtime tokens), and purge `fcm_tokens` + `email_verification_codes`.
2. **Unsettled Order Protection:**
   - Deletion is blocked (`409 ActiveOrdersExist`) while the customer has an active parcel (`AWAITING_PARCEL`, `READY_TO_CLAIM`) or an unrefunded paid cancellation.
   - Abandoned unpaid drafts (`PENDING_INITIALIZATION`, `PAYMENT_REQUIRED`) are automatically cancelled inside the deletion transaction.
3. **Hashed Blacklist Retention (Zero Plaintext PII):**
   - Normal deleted users can re-register with their original email later (since `customers.email` was rewritten to a tombstone).
   - If a **blacklisted** customer deletes their account, their normalized email and phone are hashed with keyed `HMAC-SHA256` and saved to `blacklisted_identifiers` before PII is scrubbed. `POST /api/v1/customer/register` checks these hashes (`403 AccountBlacklisted`), preventing blacklist evasion without storing plaintext PII.

---

## API Reference

### 1. Delete Customer Account (3-Step Email OTP + Password Flow)

1. **`POST /api/v1/customer/account/delete/send-otp`**
   - **Auth:** `Authorization: Bearer <customerAuthToken>`
   - **Behavior:** Checks for blocking active parcels or pending refunds upfront (`409 ActiveOrdersExist` fast-fail). If eligible, issues a 6-digit `ACCOUNT_DELETION` OTP and emails it to the customer (`200` with `{ statusMessage, expiresInSeconds, retryAfterSeconds }`, or `429` on cooldown/rate-limit).
2. **`POST /api/v1/customer/account/delete/verify-otp`**
   - **Auth:** `Authorization: Bearer <customerAuthToken>`
   - **Request Body:** `{ "code": "123456" }`
   - **Behavior:** Verifies and consumes the 6-digit OTP and returns a short-lived signed `deleteAccountToken` (10 min TTL, bound to `customerId` + `tokenVersion`).
3. **`POST /api/v1/customer/account/delete`**
   - **Auth:** `Authorization: Bearer <customerAuthToken>` (allowed for logged-in blacklisted customers too)
   - **Request Body:**
     ```json
     {
       "deleteAccountToken": "<short-lived token from verify-otp>",
       "password": "CurrentPassword123!",
       "reason": "Optional feedback"
     }
     ```
   - **Responses:**
     - `200 OK` (also sends a best-effort confirmation email to the original email address captured prior to anonymization):
       ```json
       {
         "statusMessage": "Your account has been permanently deleted.",
         "deletedAt": "2026-12-05T09:30:00.000Z",
         "cancelledDraftCount": 0
       }
       ```
     - `401 InvalidDeleteToken` — Expired/invalid `deleteAccountToken`.
     - `401 InvalidCredentials` — Incorrect password.
     - `409 Conflict` (`ActiveOrdersExist`) — Customer still has active parcels or pending cash refunds:
       ```json
       {
         "error": "ActiveOrdersExist",
         "message": "You cannot delete your account while you have active parcels or pending cash refunds.",
         "blockingCounts": { "activeOrders": 1, "pendingRefunds": 0 }
       }
       ```

### 2. Unban Hashed Identifier (Admin)
- **Endpoint:** `POST /api/v1/admin/customers/unban-identifier`
- **Auth:** Admin session (`authenticateAdminRequest`)
- **Request Body:** `{ "email"?: string, "phoneNumber"?: string, "reason"?: string }` (at least one identifier required)
- **Behavior:** Computes the same `HMAC-SHA256` hash(es), deletes matching row(s) from `blacklisted_identifiers`, logs `IDENTIFIER_UNBANNED` to `admin_action_logs`, and returns `{ statusMessage, removedCount }`.

---

## Key Implementation Files

| File | Responsibility |
| :--- | :--- |
| `backend/app/api/v1/customer/account/delete/route.ts` | Transactional soft-delete, unsettled-order guard, draft auto-cancel, PII scrub, FCM/OTP purge, hashed blacklist insert |
| `backend/app/lib/v1/blacklist-hash.ts` | `HMAC-SHA256` email & normalized PH phone hashing (`BLACKLIST_HMAC_SECRET` -> `JWT_SECRET` fallback) |
| `backend/app/api/v1/customer/register/route.ts` | Checks `blacklisted_identifiers` before creating new customer (`403 AccountBlacklisted`) |
| `backend/app/lib/v1/auth.ts` & `customer/refresh/route.ts` | Enforces `deletedAt IS NULL` (and `tokenVersion` in `authenticateAnyV1User` for Realtime tokens) |
| `backend/app/api/v1/admin/customers/*` & `admin/dashboard/route.ts` | Excludes soft-deleted stubs from active customer listings/counts and blocks moderating deleted stubs (`409`) |
| `backend/db/migrations/0007_customer_account_deletion.sql` | Adds `customers.deleted_at` (+ index) and `blacklisted_identifiers` table |

---

## Environment Variables & Testing

- **`BLACKLIST_HMAC_SECRET`** *(optional, recommended in production)*: 32-byte hex secret (`openssl rand -hex 32`) used to key `HMAC-SHA256` hashes in `blacklisted_identifiers`. Falls back to `JWT_SECRET` if unset. Keep backed up; rotating it invalidates existing hash lookups.
- **Run Automated Tests (Local PGlite):**
  ```powershell
  $env:USE_PGLITE="true"
  npm run test:v1:account-deletion
  ```
