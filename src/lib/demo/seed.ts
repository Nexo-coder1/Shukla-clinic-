/**
 * Demo dataset for Shukla Clinic.
 *
 * Everything here is fictional sample data for exploring the app without
 * Firebase. It is clearly labelled as demo data in the UI and can be reset from
 * the demo banner at any time.
 */
import { Timestamp } from 'firebase/firestore'
import { demoStore } from './store'

export const DEMO_PASSWORD = 'demo1234'

export const DEMO_ACCOUNTS = [
  { email: 'owner@demo.clinic', name: 'Ravi Shukla', role: 'owner' as const, label: 'Owner / Admin' },
  { email: 'doctor@demo.clinic', name: 'Dr. Ravi Shukla', role: 'doctor' as const, label: 'Doctor' },
  { email: 'reception@demo.clinic', name: 'Sunita Devi', role: 'reception' as const, label: 'Reception' },
  { email: 'medical@demo.clinic', name: 'Amit Kumar', role: 'medical' as const, label: 'Medical Store' },
  { email: 'admin@demo.clinic', name: 'System Admin', role: 'superadmin' as const, label: 'Super Admin' },
]

const now = () => Timestamp.now()

function at(hours: number, minutes = 0, dayOffset = 0): Timestamp {
  const d = new Date()
  d.setDate(d.getDate() + dayOffset)
  d.setHours(hours, minutes, 0, 0)
  return Timestamp.fromDate(d)
}

function isoDate(dayOffset = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + dayOffset)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function futureDate(days: number): string {
  return isoDate(days)
}

export function seedDemoData() {
  const today = isoDate(0)
  const tomorrow = isoDate(1)
  const t = now()

  demoStore.reset({
    clinicSettings: {
      clinic: {
        id: 'clinic',
        name: 'Shukla Clinic',
        doctorName: 'Dr. Ravi Shukla',
        location: 'Sahpau, in front of Hathras Block, Uttar Pradesh, India',
        phone: '9876543210',
        email: 'clinic@shuklaclinic.in',
        about:
          'General consultation, an in-house medical store and digital records for every patient — all under one roof.',
        timings: { morning: '09:00 – 14:00', evening: '17:00 – 20:00' },
        consultationFee: 300,
        taxPercent: 0,
        currency: 'INR',
        gallery: ['/images/consultation.webp', '/images/pharmacy.webp', '/images/ward.webp', '/images/care.webp'],
        doctorPhotoUrl: '/images/doctor-avatar.webp',
        qualifications: 'MBBS, MD (General Medicine)',
        registrationNo: 'UP-12345',
        experience: '12+ years',
      },
    },

    doctorStatus: {
      current: {
        id: 'current',
        state: 'available',
        note: 'Morning OPD running',
        updatedAt: t,
      },
    },

    queueStats: {
      [today]: {
        id: today,
        waiting: 3,
        currentToken: 4,
        avgMinutes: 12,
        updatedAt: t,
      },
    },

    patients: {
      p1: {
        id: 'p1',
        fullName: 'Ramesh Verma',
        phone: '9812345670',
        age: 52,
        gender: 'male',
        address: 'Sahpau, Hathras',
        notes: 'Hypertension, on medication',
        photoUrl: '',
        createdAt: at(9, 10, -30),
        updatedAt: at(9, 10, -30),
      },
      p2: {
        id: 'p2',
        fullName: 'Sunita Sharma',
        phone: '9823456781',
        age: 34,
        gender: 'female',
        address: 'Hathras Road, Sahpau',
        notes: '',
        photoUrl: '',
        createdAt: at(10, 5, -20),
        updatedAt: at(10, 5, -20),
      },
      p3: {
        id: 'p3',
        fullName: 'Mohd. Irfan',
        phone: '9834567892',
        age: 27,
        gender: 'male',
        address: 'Sikandra Rao',
        notes: 'Seasonal allergy',
        photoUrl: '',
        createdAt: at(11, 0, -12),
        updatedAt: at(11, 0, -12),
      },
      p4: {
        id: 'p4',
        fullName: 'Kamla Devi',
        phone: '9845678903',
        age: 61,
        gender: 'female',
        address: 'Sahpau',
        notes: 'Diabetes follow-up',
        photoUrl: '',
        createdAt: at(9, 45, -6),
        updatedAt: at(9, 45, -6),
      },
      p5: {
        id: 'p5',
        fullName: 'Arjun Singh',
        phone: '9856789014',
        age: 41,
        gender: 'male',
        address: 'Hathras',
        notes: '',
        photoUrl: '',
        createdAt: at(17, 20, -3),
        updatedAt: at(17, 20, -3),
      },
      p6: {
        id: 'p6',
        fullName: 'Priya Yadav',
        phone: '9867890125',
        age: 19,
        gender: 'female',
        address: 'Sahpau',
        notes: 'First visit',
        photoUrl: '',
        createdAt: at(10, 30),
        updatedAt: at(10, 30),
      },
    },

    appointments: {
      a1: {
        id: 'a1',
        patientId: 'p1',
        patientName: 'Ramesh Verma',
        phone: '9812345670',
        date: today,
        slot: '09:15',
        source: 'walkin',
        status: 'completed',
        tokenNumber: 1,
        createdAt: at(8, 50),
        updatedAt: at(9, 20),
      },
      a2: {
        id: 'a2',
        patientId: 'p2',
        patientName: 'Sunita Sharma',
        phone: '9823456781',
        date: today,
        slot: '10:00',
        source: 'online',
        status: 'checked-in',
        tokenNumber: 3,
        createdAt: at(9, 0),
        updatedAt: at(9, 55),
      },
      a3: {
        id: 'a3',
        patientId: 'p3',
        patientName: 'Mohd. Irfan',
        phone: '9834567892',
        date: today,
        slot: '11:30',
        source: 'online',
        status: 'confirmed',
        createdAt: at(9, 30),
        updatedAt: at(9, 30),
      },
      a4: {
        id: 'a4',
        patientId: 'p4',
        patientName: 'Kamla Devi',
        phone: '9845678903',
        date: today,
        slot: '17:30',
        source: 'online',
        status: 'requested',
        createdAt: at(9, 40),
        updatedAt: at(9, 40),
      },
      a5: {
        id: 'a5',
        patientId: 'p5',
        patientName: 'Arjun Singh',
        phone: '9856789014',
        date: tomorrow,
        slot: '10:30',
        source: 'online',
        status: 'confirmed',
        createdAt: at(10, 0),
        updatedAt: at(10, 0),
      },
    },

    queueTokens: {
      q1: {
        id: 'q1',
        tokenNumber: 1,
        patientId: 'p1',
        patientName: 'Ramesh Verma',
        phone: '9812345670',
        type: 'walkin',
        priority: 'normal',
        reason: 'Fever, body ache',
        status: 'completed',
        date: today,
        createdAt: at(8, 55),
        calledAt: at(9, 5),
        completedAt: at(9, 20),
      },
      q2: {
        id: 'q2',
        tokenNumber: 2,
        patientId: 'p6',
        patientName: 'Priya Yadav',
        phone: '9867890125',
        type: 'walkin',
        priority: 'normal',
        reason: 'Headache',
        status: 'completed',
        date: today,
        createdAt: at(9, 0),
        calledAt: at(9, 25),
        completedAt: at(9, 40),
      },
      q3: {
        id: 'q3',
        tokenNumber: 3,
        patientId: 'p2',
        patientName: 'Sunita Sharma',
        phone: '9823456781',
        type: 'appointment',
        priority: 'normal',
        reason: 'Routine check-up',
        status: 'completed',
        date: today,
        createdAt: at(9, 10),
        calledAt: at(9, 45),
        completedAt: at(10, 0),
      },
      q4: {
        id: 'q4',
        tokenNumber: 4,
        patientId: 'p4',
        patientName: 'Kamla Devi',
        phone: '9845678903',
        type: 'appointment',
        priority: 'normal',
        reason: 'Diabetes follow-up',
        status: 'in-consultation',
        date: today,
        createdAt: at(9, 20),
        calledAt: at(10, 5),
        completedAt: null,
      },
      q5: {
        id: 'q5',
        tokenNumber: 5,
        patientId: 'p3',
        patientName: 'Mohd. Irfan',
        phone: '9834567892',
        type: 'walkin',
        priority: 'normal',
        reason: 'Allergy',
        status: 'waiting',
        date: today,
        createdAt: at(10, 10),
        calledAt: null,
        completedAt: null,
      },
      q6: {
        id: 'q6',
        tokenNumber: 6,
        patientName: 'Anil Kumar',
        phone: '9871234560',
        type: 'walkin',
        priority: 'emergency',
        reason: 'Chest pain',
        status: 'waiting',
        date: today,
        createdAt: at(10, 12),
        calledAt: null,
        completedAt: null,
      },
      q7: {
        id: 'q7',
        tokenNumber: 7,
        patientName: 'Meena Gupta',
        phone: '9872234561',
        type: 'walkin',
        priority: 'normal',
        reason: 'Skin rash',
        status: 'waiting',
        date: today,
        createdAt: at(10, 18),
        calledAt: null,
        completedAt: null,
      },
    },

    consultations: {
      c1: {
        id: 'c1',
        patientId: 'p1',
        patientName: 'Ramesh Verma',
        appointmentId: 'a1',
        queueTokenId: 'q1',
        complaints: 'Fever and body ache for 3 days',
        symptoms: 'Temperature 101°F, mild throat pain',
        diagnosis: 'Viral fever',
        notes: 'Advise rest and fluids',
        advice: 'Plenty of fluids, rest for 3 days',
        followUpDate: futureDate(3),
        status: 'completed',
        doctorId: 'doctor',
        createdAt: at(9, 10),
        updatedAt: at(9, 20),
      },
      c2: {
        id: 'c2',
        patientId: 'p2',
        patientName: 'Sunita Sharma',
        appointmentId: 'a2',
        queueTokenId: 'q3',
        complaints: 'General weakness',
        symptoms: 'BP 118/78',
        diagnosis: 'Mild anaemia',
        notes: '',
        advice: 'Iron rich diet',
        followUpDate: futureDate(14),
        status: 'completed',
        doctorId: 'doctor',
        createdAt: at(9, 50),
        updatedAt: at(10, 0),
      },
    },

    prescriptions: {
      rx1: {
        id: 'rx1',
        number: 'RX-2026-0001',
        consultationId: 'c1',
        patientId: 'p1',
        patientName: 'Ramesh Verma',
        phone: '9812345670',
        items: [
          { name: 'Paracetamol 500mg', dosage: '1 tablet', frequency: '1-0-1', duration: '3 days', beforeFood: 'after', quantity: 6 },
          { name: 'Cetirizine 10mg', dosage: '1 tablet', frequency: '0-0-1', duration: '5 days', beforeFood: 'after', quantity: 5 },
        ],
        advice: 'Plenty of fluids, rest for 3 days',
        followUpDate: futureDate(3),
        status: 'sent',
        createdAt: at(9, 15),
        updatedAt: at(9, 20),
      },
      rx2: {
        id: 'rx2',
        number: 'RX-2026-0002',
        consultationId: 'c2',
        patientId: 'p2',
        patientName: 'Sunita Sharma',
        phone: '9823456781',
        items: [
          { name: 'Ferrous Sulphate 100mg', dosage: '1 tablet', frequency: '1-0-0', duration: '30 days', beforeFood: 'after', quantity: 30 },
        ],
        advice: 'Iron rich diet',
        followUpDate: futureDate(14),
        status: 'dispensed',
        createdAt: at(9, 55),
        updatedAt: at(10, 20),
      },
    },

    medicines: {
      m1: { id: 'm1', name: 'Paracetamol', genericName: 'Acetaminophen', strength: '500mg', unit: 'tablet', reorderLevel: 50, defaultPrice: 2, createdAt: at(8, 0, -60) },
      m2: { id: 'm2', name: 'Cetirizine', genericName: 'Cetirizine', strength: '10mg', unit: 'tablet', reorderLevel: 40, defaultPrice: 3, createdAt: at(8, 0, -60) },
      m3: { id: 'm3', name: 'Amoxicillin', genericName: 'Amoxicillin', strength: '500mg', unit: 'capsule', reorderLevel: 30, defaultPrice: 8, createdAt: at(8, 0, -45) },
      m4: { id: 'm4', name: 'Ferrous Sulphate', genericName: 'Ferrous Sulphate', strength: '100mg', unit: 'tablet', reorderLevel: 60, defaultPrice: 2.5, createdAt: at(8, 0, -40) },
      m5: { id: 'm5', name: 'ORS Powder', genericName: 'Oral Rehydration Salt', strength: '21.8g', unit: 'sachet', reorderLevel: 20, defaultPrice: 20, createdAt: at(8, 0, -30) },
      m6: { id: 'm6', name: 'Cough Syrup', genericName: 'Dextromethorphan', strength: '100ml', unit: 'bottle', reorderLevel: 15, defaultPrice: 85, createdAt: at(8, 0, -20) },
    },

    medicineBatches: {
      b1: { id: 'b1', medicineId: 'm1', medicineName: 'Paracetamol 500mg', batchNo: 'PCM-241', expiryDate: futureDate(400), quantity: 180, mrp: 2, createdAt: at(8, 0, -60) },
      b2: { id: 'b2', medicineId: 'm2', medicineName: 'Cetirizine 10mg', batchNo: 'CTZ-118', expiryDate: futureDate(300), quantity: 120, mrp: 3, createdAt: at(8, 0, -60) },
      b3: { id: 'b3', medicineId: 'm3', medicineName: 'Amoxicillin 500mg', batchNo: 'AMX-077', expiryDate: futureDate(45), quantity: 24, mrp: 8, createdAt: at(8, 0, -45) },
      b4: { id: 'b4', medicineId: 'm4', medicineName: 'Ferrous Sulphate 100mg', batchNo: 'FES-233', expiryDate: futureDate(500), quantity: 210, mrp: 2.5, createdAt: at(8, 0, -40) },
      b5: { id: 'b5', medicineId: 'm5', medicineName: 'ORS Powder', batchNo: 'ORS-090', expiryDate: futureDate(200), quantity: 48, mrp: 20, createdAt: at(8, 0, -30) },
      b6: { id: 'b6', medicineId: 'm6', medicineName: 'Cough Syrup', batchNo: 'CGH-044', expiryDate: futureDate(20), quantity: 9, mrp: 85, createdAt: at(8, 0, -20) },
    },

    bills: {
      bl1: {
        id: 'bl1',
        number: 'BILL-2026-0001',
        patientId: 'p1',
        customerName: 'Ramesh Verma',
        phone: '9812345670',
        items: [
          { name: 'Paracetamol 500mg', qty: 6, price: 2 },
          { name: 'Cetirizine 10mg', qty: 5, price: 3 },
        ],
        subtotal: 27,
        discount: 0,
        taxPercent: 0,
        tax: 0,
        total: 27,
        paid: 27,
        balance: 0,
        status: 'paid',
        createdAt: at(9, 25),
      },
      bl2: {
        id: 'bl2',
        number: 'BILL-2026-0002',
        patientId: 'p2',
        customerName: 'Sunita Sharma',
        phone: '9823456781',
        items: [{ name: 'Ferrous Sulphate 100mg', qty: 30, price: 2.5 }],
        subtotal: 75,
        discount: 5,
        taxPercent: 0,
        tax: 0,
        total: 70,
        paid: 30,
        balance: 40,
        status: 'partial',
        createdAt: at(10, 15),
      },
      bl3: {
        id: 'bl3',
        number: 'BILL-2026-0003',
        patientName: 'Walk-in customer',
        customerName: 'Mohan Lal',
        phone: '9876543211',
        items: [{ name: 'Cough Syrup', qty: 1, price: 85 }],
        subtotal: 85,
        discount: 0,
        taxPercent: 0,
        tax: 0,
        total: 85,
        paid: 0,
        balance: 85,
        status: 'unpaid',
        createdAt: at(10, 30),
      },
    },

    payments: {
      pay1: {
        id: 'pay1',
        billId: 'bl1',
        billNumber: 'BILL-2026-0001',
        customerName: 'Ramesh Verma',
        amount: 27,
        method: 'cash',
        reference: '',
        createdAt: at(9, 25),
      },
      pay2: {
        id: 'pay2',
        billId: 'bl2',
        billNumber: 'BILL-2026-0002',
        customerName: 'Sunita Sharma',
        amount: 30,
        method: 'upi',
        reference: 'UTR 4471',
        createdAt: at(10, 16),
      },
    },

    customerLedgers: {
      ledger_9812345670: { id: 'ledger_9812345670', name: 'Ramesh Verma', phone: '9812345670', totalBilled: 27, totalPaid: 27, balance: 0, updatedAt: at(9, 25) },
      ledger_9823456781: { id: 'ledger_9823456781', name: 'Sunita Sharma', phone: '9823456781', totalBilled: 70, totalPaid: 30, balance: 40, updatedAt: at(10, 16) },
      ledger_9876543211: { id: 'ledger_9876543211', name: 'Mohan Lal', phone: '9876543211', totalBilled: 85, totalPaid: 0, balance: 85, updatedAt: at(10, 30) },
    },

    ledgerEntries: {
      le1: { id: 'le1', ledgerId: 'ledger_9812345670', billId: 'bl1', type: 'bill', amount: 27, note: 'BILL-2026-0001', createdAt: at(9, 25) },
      le2: { id: 'le2', ledgerId: 'ledger_9812345670', billId: 'bl1', type: 'payment', amount: 27, note: 'BILL-2026-0001', createdAt: at(9, 25) },
      le3: { id: 'le3', ledgerId: 'ledger_9823456781', billId: 'bl2', type: 'bill', amount: 70, note: 'BILL-2026-0002', createdAt: at(10, 15) },
      le4: { id: 'le4', ledgerId: 'ledger_9823456781', billId: 'bl2', type: 'payment', amount: 30, note: 'BILL-2026-0002', createdAt: at(10, 16) },
      le5: { id: 'le5', ledgerId: 'ledger_9876543211', billId: 'bl3', type: 'bill', amount: 85, note: 'BILL-2026-0003', createdAt: at(10, 30) },
    },

    feedback: {
      f1: { id: 'f1', name: 'Ramesh Verma', rating: 5, message: 'Doctor ne bahut dhyan se suna aur dawa bhi wahin mil gayi. Bahut accha anubhav raha.', status: 'approved', createdAt: at(11, 0, -5) },
      f2: { id: 'f2', name: 'Sunita Sharma', rating: 5, message: 'Clinic saaf hai aur staff bahut vinamr hai. Appointment time par mila.', status: 'approved', createdAt: at(12, 0, -3) },
      f3: { id: 'f3', name: 'Mohd. Irfan', rating: 4, message: 'Quick service, medicine shop is right inside. Convenient.', status: 'approved', createdAt: at(17, 0, -2) },
      f4: { id: 'f4', name: 'Anita', rating: 5, message: 'Bahut acchi salah mili.', status: 'pending', createdAt: at(10, 0) },
    },

    staff: {
      doctor: { id: 'doctor', name: 'Dr. Ravi Shukla', email: 'doctor@demo.clinic', role: 'doctor', active: true, createdAt: at(8, 0, -120) },
      reception: { id: 'reception', name: 'Sunita Devi', email: 'reception@demo.clinic', role: 'reception', active: true, createdAt: at(8, 0, -120) },
      medical: { id: 'medical', name: 'Amit Kumar', email: 'medical@demo.clinic', role: 'medical', active: true, createdAt: at(8, 0, -120) },
      owner: { id: 'owner', name: 'Ravi Shukla', email: 'owner@demo.clinic', role: 'owner', active: true, createdAt: at(8, 0, -120) },
    },

    users: {
      owner: { id: 'owner', displayName: 'Ravi Shukla', email: 'owner@demo.clinic', role: 'owner', active: true },
      doctor: { id: 'doctor', displayName: 'Dr. Ravi Shukla', email: 'doctor@demo.clinic', role: 'doctor', active: true },
      reception: { id: 'reception', displayName: 'Sunita Devi', email: 'reception@demo.clinic', role: 'reception', active: true },
      medical: { id: 'medical', displayName: 'Amit Kumar', email: 'medical@demo.clinic', role: 'medical', active: true },
      admin: { id: 'admin', displayName: 'System Admin', email: 'admin@demo.clinic', role: 'superadmin', active: true },
    },

    whatsappTemplates: {
      payment: {
        id: 'payment',
        key: 'payment',
        body: 'Namaste {name}, this is a payment reminder from {clinic}. Outstanding balance: ₹{amount}. Kindly clear the due amount at your convenience. Thank you.',
        updatedAt: t,
      },
      appointment: {
        id: 'appointment',
        key: 'appointment',
        body: 'Namaste {name}, your appointment at {clinic} is confirmed. Thank you.',
        updatedAt: t,
      },
    },

    notifications: {
      n1: { id: 'n1', title: 'New prescription', body: 'Ramesh Verma · RX-2026-0001', audienceRole: 'medical', read: false, createdAt: at(9, 16) },
      n2: { id: 'n2', title: 'Low stock', body: 'Cough Syrup is below reorder level', audienceRole: 'owner', read: false, createdAt: at(10, 0) },
    },

    auditLogs: {
      al1: { id: 'al1', action: 'create', entity: 'patients', entityId: 'p6', actorEmail: 'reception@demo.clinic', details: 'Priya Yadav', createdAt: at(18, 0, -1) },
      al2: { id: 'al2', action: 'payment', entity: 'bills', entityId: 'bl2', actorEmail: 'medical@demo.clinic', details: '30 upi partial', createdAt: at(10, 16) },
      al3: { id: 'al3', action: 'create', entity: 'prescriptions', entityId: 'rx1', actorEmail: 'doctor@demo.clinic', details: 'RX-2026-0001', createdAt: at(9, 15) },
    },

    counters: {
      [`token_${today}`]: { id: `token_${today}`, value: 7, updatedAt: t },
      'bill_2026': { id: 'bill_2026', value: 3, updatedAt: t },
      'prescription_2026': { id: 'prescription_2026', value: 2, updatedAt: t },
    },
  })
}

export function ensureDemoSeed() {
  if (demoStore.isEmpty()) seedDemoData()
}
