import type { Timestamp } from 'firebase/firestore'

export type Role = 'doctor' | 'reception' | 'medical' | 'owner' | 'superadmin'

export interface Patient {
  id: string
  fullName: string
  phone: string
  age?: number | null
  gender?: 'male' | 'female' | 'other' | ''
  address?: string
  photoUrl?: string
  notes?: string
  createdAt?: Timestamp | null
  updatedAt?: Timestamp | null
  createdBy?: string
}

export type AppointmentStatus =
  | 'requested'
  | 'confirmed'
  | 'checked-in'
  | 'completed'
  | 'cancelled'
  | 'no-show'

export interface Appointment {
  id: string
  patientId?: string
  patientName: string
  phone: string
  date: string
  slot?: string
  source: 'online' | 'walkin'
  status: AppointmentStatus
  tokenNumber?: number
  createdAt?: Timestamp | null
  updatedAt?: Timestamp | null
}

export type QueueStatus =
  | 'waiting'
  | 'in-consultation'
  | 'completed'
  | 'skipped'
  | 'cancelled'

export interface QueueToken {
  id: string
  tokenNumber: number
  patientId?: string
  patientName: string
  phone?: string
  appointmentId?: string
  type: 'appointment' | 'walkin'
  priority: 'normal' | 'emergency'
  reason?: string
  status: QueueStatus
  date: string
  createdAt?: Timestamp | null
  calledAt?: Timestamp | null
  completedAt?: Timestamp | null
}

export type DoctorState =
  | 'available'
  | 'in-consultation'
  | 'break'
  | 'unavailable'
  | 'closed'

export interface DoctorStatus {
  id: string
  state: DoctorState
  note?: string
  updatedAt?: Timestamp | null
}

export interface DoctorBreak {
  id: string
  startAt: string
  endAt: string
  reason?: string
  createdAt?: Timestamp | null
}

export interface Consultation {
  id: string
  patientId: string
  patientName: string
  appointmentId?: string
  queueTokenId?: string
  complaints: string
  symptoms?: string
  diagnosis: string
  notes?: string
  advice?: string
  followUpDate?: string
  status: 'draft' | 'completed'
  doctorId?: string
  createdAt?: Timestamp | null
  updatedAt?: Timestamp | null
}

export interface PrescriptionItem {
  medicineId?: string
  name: string
  dosage: string
  frequency: string
  duration: string
  beforeFood?: 'before' | 'after' | ''
  quantity?: number
  price?: number
}

export type PrescriptionStatus =
  | 'draft'
  | 'sent'
  | 'preparing'
  | 'ready'
  | 'dispensed'
  | 'cancelled'

export interface Prescription {
  id: string
  number: string
  consultationId?: string
  patientId: string
  patientName: string
  phone?: string
  items: PrescriptionItem[]
  advice?: string
  followUpDate?: string
  status: PrescriptionStatus
  substitutionRequest?: { medicineName: string; alternative: string; note?: string; requestedBy?: string }
  createdAt?: Timestamp | null
  updatedAt?: Timestamp | null
  doctorId?: string
}

export interface PrescriptionRevision {
  id: string
  prescriptionId: string
  items: PrescriptionItem[]
  advice?: string
  followUpDate?: string
  reason?: string
  revisedBy?: string
  createdAt?: Timestamp | null
}

export interface Medicine {
  id: string
  name: string
  genericName?: string
  brand?: string
  composition?: string
  strength?: string
  unit: string
  reorderLevel: number
  defaultPrice: number
  createdAt?: Timestamp | null
}

export interface MedicineBatch {
  id: string
  medicineId: string
  medicineName: string
  batchNo: string
  expiryDate: string
  quantity: number
  mrp: number
  createdAt?: Timestamp | null
}

export interface StockMovement {
  id: string
  medicineId: string
  medicineName: string
  batchId?: string
  type: 'in' | 'out' | 'adjust'
  quantity: number
  reason?: string
  refId?: string
  createdAt?: Timestamp | null
  createdBy?: string
}

export interface BillItem {
  name: string
  qty: number
  price: number
  medicineId?: string
  batchId?: string
}

export type BillStatus = 'unpaid' | 'partial' | 'paid'

export interface Bill {
  id: string
  number: string
  patientId?: string
  customerName: string
  phone?: string
  items: BillItem[]
  subtotal: number
  discount: number
  taxPercent: number
  tax: number
  total: number
  paid: number
  balance: number
  status: BillStatus
  createdAt?: Timestamp | null
  createdBy?: string
}

export interface Payment {
  id: string
  billId: string
  billNumber?: string
  customerName?: string
  amount: number
  method: 'cash' | 'upi'
  reference?: string
  createdAt?: Timestamp | null
  createdBy?: string
}

export interface LedgerEntry {
  id: string
  ledgerId: string
  billId?: string
  type: 'bill' | 'payment' | 'adjustment'
  amount: number
  note?: string
  createdAt?: Timestamp | null
}

export interface CustomerLedger {
  id: string
  name: string
  phone: string
  totalBilled: number
  totalPaid: number
  balance: number
  updatedAt?: Timestamp | null
}

export interface Feedback {
  id: string
  name: string
  phone?: string
  rating: number
  message: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt?: Timestamp | null
}

export interface ClinicSettings {
  id: string
  name: string
  doctorName: string
  location: string
  phone?: string
  email?: string
  about?: string
  timings?: { morning?: string; evening?: string }
  consultationFee?: number
  taxPercent: number
  currency: string
  gallery?: string[]
  doctorPhotoUrl?: string
  qualifications?: string
  registrationNo?: string
  experience?: string
}

export interface StaffMember {
  id: string
  name: string
  email: string
  role: Role
  active: boolean
  createdAt?: Timestamp | null
}

export interface NotificationDoc {
  id: string
  title: string
  body: string
  audienceRole?: Role | 'all'
  read: boolean
  createdAt?: Timestamp | null
}

export interface AuditLog {
  id: string
  action: string
  entity: string
  entityId?: string
  actorUid?: string
  actorEmail?: string
  details?: string
  createdAt?: Timestamp | null
}

export interface WhatsappTemplate {
  id: string
  key: string
  body: string
  updatedAt?: Timestamp | null
}

export interface QueueStats {
  id: string
  waiting: number
  currentToken: number | null
  avgMinutes: number
  updatedAt?: Timestamp | null
}

export interface PublicQueueState {
  waiting: number
  currentToken: number | null
  avgMinutes: number
  doctorState: DoctorState
  doctorNote?: string
}
