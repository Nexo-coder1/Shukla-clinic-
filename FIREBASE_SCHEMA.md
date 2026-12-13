# Firestore Schema

All timestamps are Firestore `Timestamp`s (`createdAt`, `updatedAt`). `date` fields are `YYYY-MM-DD` strings for cheap filtering.

## users/{uid}
| Field | Type | Notes |
| --- | --- | --- |
| displayName | string | |
| email | string | |
| role | `doctor \| reception \| medical \| owner \| superadmin` | **authoritative role** |
| active | boolean | blocked accounts cannot act |

## staff/{uid}
Mirror of staff profiles for the admin list: `name`, `email`, `role`, `active`, `createdAt`.

## patients/{id}
`fullName`, `phone`, `age`, `gender`, `address`, `photoUrl`, `notes`, `createdAt`, `updatedAt`.

## appointments/{id}
`patientId?`, `patientName`, `phone`, `date`, `slot?`, `source: online|walkin`, `status: requested|confirmed|checked-in|completed|cancelled|no-show`, `tokenNumber?`, `createdAt`, `updatedAt`.

## appointmentSlots/{id} *(reserved)*
Optional pre-materialised slots; the UI currently computes availability with `suggestSlots()`.

## queueTokens/{id}
`tokenNumber`, `patientId?`, `patientName`, `phone?`, `appointmentId?`, `type: appointment|walkin`, `priority: normal|emergency`, `reason?`, `status: waiting|in-consultation|completed|skipped|cancelled`, `date`, `createdAt`, `calledAt?`, `completedAt?`.

## queueStats/{date}
`waiting`, `currentToken`, `avgMinutes`, `updatedAt` — public read aggregate.

## doctorStatus/current
`state: available|in-consultation|break|unavailable|closed`, `note?`, `updatedAt`.

## doctorBreaks/{id}
`startAt`, `endAt`, `reason?`.

## consultations/{id}
`patientId`, `patientName`, `appointmentId?`, `queueTokenId?`, `complaints`, `symptoms`, `diagnosis`, `notes`, `advice`, `followUpDate?`, `status: draft|completed`, `doctorId`, `createdAt`, `updatedAt`.

## prescriptions/{id}
`number` (`RX-YYYY-NNNN`), `consultationId?`, `patientId`, `patientName`, `phone?`, `items[]` (`medicineId?`, `name`, `dosage`, `frequency`, `duration`, `beforeFood`, `quantity`, `price`), `advice`, `followUpDate`, `status: draft|sent|preparing|ready|dispensed|cancelled`, `substitutionRequest?`, `createdAt`, `updatedAt`.

## prescriptionRevisions/{id}
`prescriptionId`, `items[]`, `advice`, `followUpDate`, `reason`, `revisedBy`, `createdAt`. **Append-only.**

## medicines/{id}
`name`, `genericName?`, `brand?`, `composition?`, `strength?`, `unit`, `reorderLevel`, `defaultPrice`.

## medicineBatches/{id}
`medicineId`, `medicineName`, `batchNo`, `expiryDate`, `quantity`, `mrp`.

## stockMovements/{id}
`medicineId`, `medicineName`, `batchId?`, `type: in|out|adjust`, `quantity`, `reason`, `refId?`, `createdAt`. **Append-only.**

## bills/{id}
`number` (`BILL-YYYY-NNNN`), `patientId?`, `customerName`, `phone?`, `items[]`, `subtotal`, `discount`, `taxPercent`, `tax`, `total`, `paid`, `balance`, `status: unpaid|partial|paid`, `date`, `createdAt`.

## payments/{id}
`billId`, `billNumber`, `customerName`, `amount`, `method: cash|upi`, `reference?`, `createdAt`. **Append-only.**

## customerLedgers/{ledgerId}
`name`, `phone`, `totalBilled`, `totalPaid`, `balance`, `updatedAt`. `ledgerId` = `ledger_<digits>` or `ledger_<name_slug>`.

## ledgerEntries/{id}
`ledgerId`, `billId?`, `type: bill|payment|adjustment`, `amount`, `note?`, `createdAt`. **Append-only.**

## feedback/{id}
`name`, `phone?`, `rating` (1–5), `message`, `status: pending|approved|rejected`, `createdAt`.

## clinicSettings/clinic
`name`, `doctorName`, `location`, `phone?`, `email?`, `about?`, `timings{morning,evening}`, `consultationFee`, `taxPercent`, `currency`, `gallery[]`, `doctorPhotoUrl?`, `qualifications?`, `registrationNo?`, `experience?`.

## whatsappTemplates/{key}
`key`, `body` (with `{name}`, `{amount}`, `{clinic}` placeholders).

## notifications/{id}
`title`, `body`, `audienceRole`, `read`, `createdAt` (in-app centre).

## auditLogs/{id}
`action`, `entity`, `entityId?`, `actorUid?`, `actorEmail?`, `details?`, `createdAt`. **Append-only.**

## counters/{id}
`value`, `updatedAt`. Used by `token_{date}`, `bill_{year}`, `prescription_{year}`.

## dailyReports/{date} *(optional, Cloud Functions)*
`date`, `total`, `transactions`, `generatedAt`.
