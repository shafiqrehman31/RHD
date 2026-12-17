# Security Specification & Payload-First Verification

## 1. Data Invariants
1. **PII Isolation on `/leads/{leadId}`**: Lead documents contain customer names, phone numbers, email addresses, and postcodes. Unauthenticated visitors and non-admin users may create a new lead only with initial status `'new'`, `pipedriveSynced == false`, and server timestamps (`request.time`), and may NEVER read, list, update, or delete any lead.
2. **Strict Admin RBAC**: Administrative access (`isAdmin()`) requires `request.auth != null`, `request.auth.token.email_verified == true`, and either the bootstrapped owner email (`falcondev60@gmail.com`) or an explicit document in `/admins/{request.auth.uid}`.
3. **Public CMS Isolation**: Publicly readable collections (`/siteConfig`, `/cms`, `/testimonials`) contain strictly public website copy, logos, contact details, and approved testimonials. They NEVER hold CRM tokens, SMTP passwords, or private customer data.
4. **Admin Integration Settings (`/adminSettings`)**: Pipedrive domain/pipeline configuration and customer email templates are readable and writable exclusively by verified admins. Private API tokens (`PIPEDRIVE_API_TOKEN`, `SMTP_PASS`) remain strictly in server-side `process.env` or volatile server memory and are never stored in Firestore.
5. **Payload & ID Bounds**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string enforces explicit `.size()` bounds, `repairIssues` is bounded `1..10`, and updates validate `affectedKeys().hasOnly(...)` alongside `isValid[Entity](incoming())`.

## 2. Adversarial "Dirty Dozen" Payloads Blocked by Rules
1. **Shadow Admin Escalation**: Creating `/leads/{id}` with `status: "sent_to_pipedrive"` or `pipedriveSynced: true` -> Rejected by `isValidLeadCreate`.
2. **Ghost Field Injection**: Creating `/leads/{id}` with extra field `isAdminApproved: true` -> Rejected by `data.keys().hasOnly(...)`.
3. **PII Scraping**: Unauthenticated or non-admin `get` or `list` query on `/leads` -> Rejected by `allow get, list: if isAdmin()`.
4. **Unverified Admin Email Spoof**: Request with matching email in auth token where `email_verified == false` -> Rejected by `isAdmin()`.
5. **Oversized ID Poisoning**: Document ID longer than 128 chars or containing slashes -> Rejected by `isValidId()`.
6. **Denial-of-Wallet String Bomb**: Creating `/leads/{id}` with 50KB `notes` -> Rejected by `data.notes.size() <= 1500`.
7. **Unbounded Array Injection**: Creating `/leads/{id}` with 50 items in `repairIssues` -> Rejected by `data.repairIssues.size() <= 10`.
8. **Client Timestamp Forgery**: Creating `/leads/{id}` with backdated `createdAt` (`!= request.time`) -> Rejected by `incoming().createdAt == request.time`.
9. **Immutable `createdAt` Tampering**: Admin or user attempting to alter `createdAt` during `update` -> Rejected by `incoming().createdAt == existing().createdAt`.
10. **Unauthorized CMS Overwrite**: Non-admin attempting `update` on `/siteConfig/public` or `/cms/content` -> Rejected by `if isAdmin()`.
11. **Integration Settings Leak**: Non-admin attempting `get` on `/adminSettings/integrations` -> Rejected by `if isAdmin()`.
12. **Self-Assigned Admin**: Non-admin creating `/admins/{uid}` -> Rejected by `if isAdmin()`.
