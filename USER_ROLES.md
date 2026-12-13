# User Roles & Permissions

Roles are stored in `users/{uid}.role` and enforced by Firestore rules. The client only *displays* what the role allows; it never grants access.

| Capability | doctor | reception | medical | owner | superadmin |
| --- | :-: | :-: | :-: | :-: | :-: |
| Dashboard | ✓ | ✓ | ✓ | ✓ | ✓ |
| Appointments | ✓ | ✓ | – | ✓ | – |
| Patients | ✓ | ✓ | – | ✓ | – |
| Queue | ✓ | ✓ | – | ✓ | – |
| Consultations | ✓ | – | – | ✓ | – |
| Prescriptions | ✓ | – | ✓ | ✓ | – |
| Medical store | – | – | ✓ | ✓ | – |
| Inventory | – | – | ✓ | ✓ | – |
| Billing | – | ✓ | ✓ | ✓ | – |
| Payments | – | ✓ | ✓ | ✓ | – |
| Udhaar | – | – | ✓ | ✓ | – |
| Reports | – | – | – | ✓ | – |
| Staff management | – | – | – | ✓ | ✓ |
| Settings | – | – | – | ✓ | ✓ |

## Panels

- `/doctor` — doctor workspace
- `/reception` — reception workspace
- `/medical` — medical store workspace
- `/owner` — owner/admin workspace
- `/superadmin` — privileged system administration

Each panel route is wrapped in `RequireRole`, which redirects unauthenticated users to `/staff-access` and unauthorised roles to `/no-access`.

## Provisioning staff

1. Firebase Console → Authentication → add user (email + password).
2. Copy the user's UID.
3. Create `users/{uid}` with `{ displayName, email, role, active: true }`.
4. Optionally add `staff/{uid}` with the same fields (Owner → Staff Management does this).

The client SDK cannot create other users' credentials; use the console or a Cloud Function with the Admin SDK.

## Patients

Patients have **no account**. They use the public site, the live queue, capability tracking links and feedback.
