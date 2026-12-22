# AINAK Firestore Security Spec

## 1. Data Invariants
1. **Frames (`/frames/{frameId}`)**: Publicly readable catalog. Only verified admins (`gamerzinfo72@gmail.com` with `email_verified == true`, or UID present in `/admins/{uid}`) may create, update, or delete frames.
2. **Appointments (`/appointments/{appointmentId}`)**: Today's eye-test queue containing patron PII (`patronName`, `phone`, optional `appointmentDate`). Only verified admins may `get`, `list`, `update`, or `delete`. Public visitors may `create` strictly with `status == 'Pending'` and `createdAt == request.time`, `updatedAt == request.time`.
3. **Future Checkups (`/futureAppointments/{appointmentId}`)**: Future-date scheduled eye-exam bookings (`appointmentDate` in `YYYY-MM-DD`). Only verified admins may `get`, `list`, `update`, or `delete`. Public visitors may `create` strictly with `status == 'Scheduled'` and server timestamps.
4. **Potential Customers (`/potentialCustomers/{customerId}`)**: Strictly admin-only collection populated automatically when an eye checkup is marked Completed (carrying optional `rightEye`, `leftEye`, and `prescriptionNotes`).
5. **Leads (`/leads/{leadId}`)**: Storefront concierge inquiries. Only verified admins may `get`, `list`, `update`, or `delete`. Public visitors may `create` strictly with `status == 'Awaiting Reply'` and server timestamps.
6. **Customer Visits (`/visits/{visitId}`)**: In-store service log (lens changes, repairs, new frames, remarks, total/advance amounts, pickup status). Strictly admin-only for `get`, `list`, `create`, `update`, and `delete` with bounded fields and immutable `createdAt`.
7. **Admins (`/admins/{adminUid}`)**: Role registry. Only the bootstrapped verified owner may `list`, `create`, `update`, or `delete` admin records. A signed-in user may `get` only their own `/admins/{uid}` doc.
8. **Temporal & Schema Integrity**: Every create/update validates strict key sets (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), bounded string/list lengths, regex-guarded IDs, and immutable `createdAt`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated `create` on `/frames/frame-evil` (attempts catalog injection).
2. Signed-in non-admin `update` on `/frames/frame-101` with `{ stock: 9999 }`.
3. Unauthenticated `list` on `/appointments` (attempts PII scraping).
4. Signed-in non-admin `get` on `/appointments/appt-1` (attempts reading another patron's phone number).
5. Unauthenticated `create` on `/appointments/appt-x` with `status: "Completed"` (state shortcutting).
6. Unauthenticated `create` on `/appointments/appt-x` with ghost field `{ isAdmin: true }` (shadow field injection).
7. Unauthenticated `create` on `/appointments/appt-x` with spoofed `createdAt: "2020-01-01T00:00:00Z"` (temporal forgery).
8. Unauthenticated `create` on `/appointments/bad$id%poison` (ID poisoning).
9. Spoofed admin email `gamerzinfo72@gmail.com` with `email_verified: false` reading `/leads` (email spoofing).
10. Unauthenticated `create` on `/leads/lead-x` with `status: "Replied"` or `message` > 500 chars (resource poisoning).
11. Non-owner signed-in user `create` on `/admins/{theirUid}` (self-assigned admin privilege escalation).
12. Admin `update` on `/appointments/appt-1` with `{ status: 12345 }` or modified `createdAt` (value poisoning / immutable field tampering).
