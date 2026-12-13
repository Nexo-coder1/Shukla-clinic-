import { addDays, createDoc, serverTimestamp, todayStr, updateDocById, withTransaction } from '@/lib/firestore'
import { logAudit } from './audit'
import type { Medicine, MedicineBatch } from '@/types/models'

export function isExpired(expiryDate: string): boolean {
  if (!expiryDate) return false
  return expiryDate < todayStr()
}

export function isNearExpiry(expiryDate: string, days = 60): boolean {
  if (!expiryDate) return false
  const today = todayStr()
  if (expiryDate < today) return false
  return expiryDate <= addDays(today, days)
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
  const batchId = crypto.randomUUID()
  const movementId = crypto.randomUUID()
  await withTransaction(async (tx) => {
    tx.set('medicineBatches', batchId, {
      medicineId: input.medicineId,
      medicineName: input.medicineName,
      batchNo: input.batchNo,
      expiryDate: input.expiryDate,
      quantity: Number(input.quantity),
      mrp: Number(input.mrp),
      createdAt: serverTimestamp(),
    })
    tx.set('stockMovements', movementId, {
      medicineId: input.medicineId,
      medicineName: input.medicineName,
      batchId,
      type: 'in',
      quantity: Number(input.quantity),
      reason: 'stock-in',
      createdAt: serverTimestamp(),
    })
  })
  await logAudit('stock-in', 'medicineBatches', batchId, `${input.medicineName} +${input.quantity}`)
  return batchId
}

/** Deducts quantity from a specific batch inside a transaction (expiry guarded). */
export async function deductFromBatch(
  batch: MedicineBatch,
  quantity: number,
  reason: string,
  refId?: string,
) {
  if (isExpired(batch.expiryDate)) throw new Error(`Batch ${batch.batchNo} is expired and cannot be dispensed.`)
  const movementId = crypto.randomUUID()
  await withTransaction(async (tx) => {
    const current = await tx.get<{ quantity?: number }>('medicineBatches', batch.id)
    if (!current) throw new Error('Batch not found')
    const available = Number(current.quantity ?? 0)
    if (available < quantity) throw new Error(`Insufficient stock in batch ${batch.batchNo}`)
    tx.update('medicineBatches', batch.id, { quantity: available - quantity, updatedAt: serverTimestamp() })
    tx.set('stockMovements', movementId, {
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
