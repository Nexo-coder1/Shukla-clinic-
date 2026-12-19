import { useSyncExternalStore } from "react";
export type Role = "customer" | "shop" | "admin";
export type Medicine = {
  id: string;
  name: string;
  salt: string;
  company: string;
  price: number;
  gst: number;
  qty: number;
  expiry: string;
  batch: string;
  rx: boolean;
  min: number;
};
export type Request = {
  id: string;
  medicine: string;
  qty: number;
  name: string;
  phone: string;
  status:
    "new" | "available" | "not_available" | "tomorrow" | "ready" | "picked";
  createdAt: string;
  night: boolean;
  note: string;
  shopId: string;
};
export type Ticket = {
  id: string;
  subject: string;
  role: Role;
  status: "new" | "seen" | "answered" | "closed";
  createdAt: string;
  messages: { from: string; text: string; at: string }[];
};
export type Bill = {
  id: string;
  date: string;
  customer: string;
  phone: string;
  items: {
    medId: string;
    name: string;
    qty: number;
    rate: number;
    gst: number;
  }[];
  total: number;
  discount: number;
  payments: { mode: string; amount: number }[];
  status: "active" | "cancelled";
  reason?: string;
};
export type Shop = {
  id: string;
  name: string;
  owner: string;
  city: string;
  address: string;
  open: boolean;
  updatedAt: string;
  hours: string;
  nextOpen: string;
  subscription: string;
  phone: string;
};
export type Data = {
  shops: Shop[];
  medicines: Medicine[];
  requests: Request[];
  tickets: Ticket[];
  bills: Bill[];
  rights: {
    id: string;
    type: string;
    name: string;
    status: string;
    createdAt: string;
  }[];
  audit: { id: string; action: string; actor: string; at: string }[];
  cities: { name: string; online: boolean }[];
  profile: {
    name: string;
    phone: string;
    whatsapp: boolean;
    marketing: boolean;
  };
  policies: { title: string; version: string; text: string }[];
  reviews: { name: string; rating: number; text: string }[];
  ledger: {
    id: string;
    name: string;
    amount: number;
    note: string;
    date: string;
  }[];
};
export const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
export const uid = (prefix: string) =>
  `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
const now = new Date().toISOString();
const expiry = (days: number) =>
  new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
export const seed: Data = {
  shops: [
    {
      id: "sharma",
      name: "Sharma Medical Store",
      owner: "Ravi Sharma",
      city: "Sadabad",
      address: "Main Bazaar, near State Bank, Sadabad, Hathras",
      open: true,
      updatedAt: now,
      hours: "8:00 AM - 10:00 PM",
      nextOpen: "Tomorrow, 8:00 AM",
      subscription: "Trial active",
      phone: "9876501234",
    },
    {
      id: "janseva",
      name: "Jan Seva Pharmacy",
      owner: "Priya Gupta",
      city: "Hathras",
      address: "Agra Road, Hathras",
      open: false,
      updatedAt: now,
      hours: "9:00 AM - 9:00 PM",
      nextOpen: "Tomorrow, 9:00 AM",
      subscription: "Payment due",
      phone: "9876501235",
    },
    {
      id: "care",
      name: "Care Plus Medicals",
      owner: "Amit Verma",
      city: "Agra",
      address: "Kamla Nagar, Agra",
      open: true,
      updatedAt: now,
      hours: "8:00 AM - 10:00 PM",
      nextOpen: "Tomorrow, 8:00 AM",
      subscription: "Active",
      phone: "9876501236",
    },
  ],
  medicines: [
    {
      id: "m1",
      name: "Dolo 650",
      salt: "Paracetamol 650 mg",
      company: "Micro Labs",
      price: 32,
      gst: 12,
      qty: 84,
      expiry: expiry(380),
      batch: "DL2409",
      rx: false,
      min: 20,
    },
    {
      id: "m2",
      name: "Cetirizine 10 mg",
      salt: "Cetirizine hydrochloride",
      company: "Cipla",
      price: 24,
      gst: 12,
      qty: 16,
      expiry: expiry(42),
      batch: "CZ1102",
      rx: true,
      min: 20,
    },
    {
      id: "m3",
      name: "ORS Orange",
      salt: "Oral rehydration salts",
      company: "FDC",
      price: 22,
      gst: 5,
      qty: 52,
      expiry: expiry(280),
      batch: "OR4302",
      rx: false,
      min: 10,
    },
    {
      id: "m4",
      name: "Amoxicillin 500 mg",
      salt: "Amoxicillin",
      company: "Alkem",
      price: 112,
      gst: 12,
      qty: 8,
      expiry: expiry(25),
      batch: "AM2105",
      rx: true,
      min: 15,
    },
    {
      id: "m5",
      name: "Vitamin C 500 mg",
      salt: "Ascorbic acid",
      company: "Abbott",
      price: 45,
      gst: 12,
      qty: 36,
      expiry: expiry(190),
      batch: "VC2201",
      rx: false,
      min: 10,
    },
    {
      id: "m6",
      name: "Antiseptic Liquid",
      salt: "Chloroxylenol",
      company: "Reckitt",
      price: 85,
      gst: 18,
      qty: 0,
      expiry: expiry(-10),
      batch: "AS1120",
      rx: false,
      min: 8,
    },
  ],
  requests: [
    {
      id: "REQ-1024",
      medicine: "Dolo 650",
      qty: 2,
      name: "Neha Singh",
      phone: "9876501111",
      status: "new",
      createdAt: now,
      night: true,
      note: "",
      shopId: "sharma",
    },
    {
      id: "REQ-1023",
      medicine: "ORS Orange",
      qty: 3,
      name: "Aarav Kumar",
      phone: "9876502222",
      status: "ready",
      createdAt: now,
      night: false,
      note: "Ready at the counter. Please collect before 10 PM.",
      shopId: "sharma",
    },
    {
      id: "REQ-1022",
      medicine: "Vitamin C 500 mg",
      qty: 1,
      name: "Suman Devi",
      phone: "9876503333",
      status: "tomorrow",
      createdAt: now,
      night: true,
      note: "Expected tomorrow morning.",
      shopId: "sharma",
    },
  ],
  tickets: [
    {
      id: "SUP-104",
      subject: "Need help with a bill correction",
      role: "shop",
      status: "new",
      createdAt: new Date(Date.now() - 27 * 3600000).toISOString(),
      messages: [
        { from: "shop", text: "How do I correct a saved bill?", at: now },
      ],
    },
  ],
  bills: [
    {
      id: "DDH-2627-0001",
      date: now,
      customer: "Walk-in customer",
      phone: "",
      items: [
        { medId: "m1", name: "Dolo 650", qty: 2, rate: 32, gst: 12 },
        { medId: "m3", name: "ORS Orange", qty: 3, rate: 22, gst: 5 },
      ],
      total: 130,
      discount: 0,
      payments: [{ mode: "Cash", amount: 130 }],
      status: "active",
    },
  ],
  rights: [
    {
      id: "DR-101",
      type: "Access",
      name: "Demo customer",
      status: "received",
      createdAt: now,
    },
  ],
  audit: [
    {
      id: "LOG-1",
      action: "Demo workspace initialized",
      actor: "System",
      at: now,
    },
  ],
  cities: [
    { name: "Sadabad", online: true },
    { name: "Hathras", online: true },
    { name: "Agra", online: false },
  ],
  profile: {
    name: "Aarav Kumar",
    phone: "9876502222",
    whatsapp: false,
    marketing: false,
  },
  policies: [
    {
      title: "Privacy Policy",
      version: "1.0",
      text: "Demo draft, not legal advice. This prototype stores sample profiles, requests and bills only in this browser. No data is sent to a shop, WhatsApp or a backend. Use My data for access, correction, erasure or withdrawal. Production retention periods and legal contacts require professional review.",
    },
    {
      title: "Terms of Use",
      version: "1.0",
      text: "Demo draft. Availability is a sample, not a guarantee. No medical advice or home delivery. Prescription medicines require a valid prescription checked at the shop. Live-service support target: first reply within 24 hours, resolution within 72 hours; this demo sends no notifications. For emergencies call 108 or 112.",
    },
    {
      title: "Refund Policy",
      version: "1.0",
      text: "Demo draft. No money is collected. Planned subscription: Rs 1,000 per month plus applicable GST. Pickup pre-order and subscription refunds need legal review before launch. No real refund is processed.",
    },
  ],
  reviews: [
    {
      name: "Neha S. (sample)",
      rating: 5,
      text: "Quick response to my availability request. Easy to find the shop.",
    },
    {
      name: "Aarav K. (sample)",
      rating: 4,
      text: "Helpful staff and clear pickup timings.",
    },
  ],
  ledger: [
    {
      id: "LED-1",
      name: "Suman Devi",
      amount: 240,
      note: "Sample opening balance",
      date: now,
    },
  ],
};
const KEY = "ddh-demo-v1";
let current: Data = seed;
try {
  const saved = localStorage.getItem(KEY);
  if (saved) current = JSON.parse(saved);
} catch {
  /* Fall back to the demo seed when storage is unavailable. */
}
const listeners = new Set<() => void>();
let storageError = "";
export function getStorageError() {
  return storageError;
}
export function getData() {
  return current;
}
export function updateData(mutator: (data: Data) => void) {
  const next = structuredClone(current);
  mutator(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    storageError = "";
  } catch {
    storageError =
      "Browser storage is full or blocked. Changes are temporary until this page closes.";
  }
  current = next;
  listeners.forEach((l) => l());
}
export function log(data: Data, action: string, actor = "Demo user") {
  data.audit.unshift({
    id: uid("LOG"),
    action,
    actor,
    at: new Date().toISOString(),
  });
}
export function useData() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => current,
  );
}
window.addEventListener("storage", (e) => {
  if (e.key === KEY && e.newValue) {
    try {
      current = JSON.parse(e.newValue);
      listeners.forEach((l) => l());
    } catch {
      /* Ignore corrupt cross-tab data. */
    }
  }
});
export function resetDemo() {
  updateData((d) => Object.assign(d, structuredClone(seed)));
}
export const emergencyWords = [
  "saans",
  "saas",
  "behosh",
  "bebhosh",
  "khoon",
  "chest pain",
  "heart attack",
  "accident",
  "zehar",
  "poison",
  "suicide",
  "khudkushi",
  "marna",
  "dard bahut",
  "breathless",
  "unconscious",
  "bleeding",
  "सांस",
  "साँस",
  "बेहोश",
  "खून",
  "ज़हर",
  "जहर",
  "आत्महत्या",
  "सीने में दर्द",
];
export function isEmergency(text: string) {
  return emergencyWords.some((word) => text.toLowerCase().includes(word));
}
