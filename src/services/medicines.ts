import { doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { createDoc, requireDb, todayStr, updateDocById } from '@/lib/firestore'
import { logAudit } from './audit'
import type { Medicine, MedicineBatch } from '@/types/models'

export function isExpired(expiryDate: string): boolean {
  if (!expiryDate) return false
  return expiryDate < todayStr()
}

export function isNearExpiry(expiryDate: string, days = 60): boolean {
  if (!expiryDate) return false
  const d = new Date(expiryDate + 'T00:00:00')
  d.setDate(d.getDate() + days)
  return expiryDate >= todayStr() && todayStr(d) >= expiryDate
}

export interface MedicineInput {
  name: string
  genericName?: string
  brand?: string
  composition?: string
  strength?: string
  unit: string
  reorderLevel: number
  defaultPrice: number
}

export async function createMedicine(input: MedicineInput): Promise<string> {
  const id = await createDoc('medicines', {
    name: input.name.trim(),
    genericName: input.genericName ?? '',
    brand: input.brand ?? '',
    composition: input.composition ?? '',
    strength: input.strength ?? '',
    unit: input.unit || 'tablet',
    reorderLevel: Number(input.reorderLevel) || 0,
    defaultPrice: Number(input.defaultPrice) || 0,
    updatedAt: serverTimestamp(),
  })
  await logAudit('create', 'medicines', id, input.name)
  return id
}

export async function updateMedicine(id: string, patch: Partial<MedicineInput>) {
  await updateDocById('medicines', id, patch)
  await logAudit('update', 'medicines', id)
}

export interface BatchInput {
  medicineId: string
  medicineName: string
  batchNo: string
  expiryDate: string
  quantity: number
  mrp: number
}

/** Stock-in: creates a batch and records the movement atomically. */
export async function addBatch(input: BatchInput): Promise<string> {
  const database = requireDb()
  const batchRef = doc(database, 'medicineBatches', crypto.randomUUID())
  const movementRef = doc(database, 'stockMovements', crypto.randomUUID())
  await runTransaction(database, async (tx) => {
    tx.set(batchRef, {
      medicineId: input.medicineId,
      medicineName: input.medicineName,
      batchNo: input.batchNo,
      expiryDate: input.expiryDate,
      quantity: Number(input.quantity),
      mrp: Number(input.mrp),
      createdAt: serverTimestamp(),
    })
    tx.set(movementRef, {
      medicineId: input.medicineId,
      medicineName: input.medicineName,
      batchId: batchRef.id,
      type: 'in',
      quantity: Number(input.quantity),
      reason: 'stock-in',
      createdAt: serverTimestamp(),
    })
  })
  await logAudit('stock-in', 'medicineBatches', batchRef.id, `${input.medicineName} +${input.quantity}`)
  return batchRef.id
}

/** Deducts quantity from a specific batch inside a transaction (expiry guarded). */
export async function deductFromBatch(
  batch: MedicineBatch,
  quantity: number,
  reason: string,
  refId?: string,
) {
  if (isExpired(batch.expiryDate)) throw new Error(`Batch ${batch.batchNo} is expired and cannot be dispensed.`)
  const database = requireDb()
  const batchRef = doc(database, 'medicineBatches', batch.id)
  const movementRef = doc(database, 'stockMovements', crypto.randomUUID())
  await runTransaction(database, async (tx) => {
    const snap = await tx.get(batchRef)
    if (!snap.exists()) throw new Error('Batch not found')
    const available = Number(snap.data().quantity ?? 0)
    if (available < quantity) throw new Error(`Insufficient stock in batch ${batch.batchNo}`)
    tx.update(batchRef, { quantity: available - quantity, updatedAt: serverTimestamp() })
    tx.set(movementRef, {
      medicineId: batch.medicineId,
      medicineName: batch.medicineName,
      batchId: batch.id,
      type: 'out',
      quantity,
      reason,
      refId: refId ?? null,
      createdAt: serverTimestamp(),
    })
  })
}

export function sortBatchesFEFO(batches: MedicineBatch[]): MedicineBatch[] {
  return [...batches]
    .filter((b) => b.quantity > 0 && !isExpired(b.expiryDate))
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
}

export function totalStock(batches: MedicineBatch[], medicineId: string): number {
  return batches
    .filter((b) => b.medicineId === medicineId && !isExpired(b.expiryDate))
    .reduce((sum, b) => sum + Number(b.quantity ?? 0), 0)
}

export function medicineLabel(m: Medicine): string {
  return [m.name, m.strength].filter(Boolean).join(' ')
}
