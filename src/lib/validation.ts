import type { FrameFilterCategory } from '../types';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'gamerzinfo72@gmail.com';

// Verbatim constraints synchronized with firebase-blueprint.json and firestore.rules
export const FIELD_LIMITS = {
  sku: { min: 1, max: 32, pattern: /^[A-Z0-9-]+$/ },
  frameName: { min: 1, max: 80 },
  price: { min: 0, max: 500000 },
  stock: { min: 0, max: 10000 },
  categoryLabel: { min: 1, max: 60 },
  materialSubtitle: { min: 1, max: 100 },
  cardSummary: { min: 1, max: 140 },
  description: { min: 1, max: 500 },
  specs: { min: 1, max: 140 },
  imageUrl: { min: 1, max: 1000, pattern: /^(https:\/\/|\.?\/).+/ },
  imageAlt: { min: 1, max: 180 },
  slot: { min: 1, max: 40 },
  patronName: { min: 1, max: 80 },
  service: { min: 1, max: 80 },
  phone: { min: 6, max: 24, pattern: /^[0-9+()\s-]+$/ },
  message: { min: 1, max: 500 },
  customerName: { min: 1, max: 80 },
  frameDetails: { min: 0, max: 120 },
  remarks: { min: 0, max: 500 },
  amount: { min: 0, max: 500000 },
  advanceAmount: { min: 0, max: 500000 },
  rightEye: { min: 0, max: 60 },
  leftEye: { min: 0, max: 60 },
  prescriptionNotes: { min: 0, max: 300 },
} as const;

export const VISIT_TYPES = [
  'Lens Change',
  'New Frame',
  'Repair / Adjustment',
  'Eye Exam',
  'Contact Lenses',
  'Other',
] as const;

export const VISIT_STATUSES = ['In Progress', 'Ready for Pickup', 'Delivered'] as const;

export const ALLOWED_CATEGORIES: Exclude<FrameFilterCategory, 'all'>[] = [
  'optical',
  'sunglasses',
  'titanium',
];

export function clampString(value: string, maxLen: number, fallback = ''): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback.slice(0, maxLen);
  return trimmed.slice(0, maxLen);
}

export function sanitizeSku(value: string): string {
  const cleaned = value
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return (cleaned || `SKU-${Date.now().toString().slice(-4)}`).slice(0, FIELD_LIMITS.sku.max);
}

export function sanitizePhone(value: string): string {
  return value.replace(/[^0-9+()\s-]/g, '').trim().slice(0, FIELD_LIMITS.phone.max);
}

export function isValidPhone(value: string): boolean {
  const cleaned = sanitizePhone(value);
  return (
    cleaned.length >= FIELD_LIMITS.phone.min &&
    cleaned.length <= FIELD_LIMITS.phone.max &&
    FIELD_LIMITS.phone.pattern.test(cleaned)
  );
}

export function parseCategoriesFromLabel(label: string): Exclude<FrameFilterCategory, 'all'>[] {
  const lower = label.toLowerCase();
  const categories: Exclude<FrameFilterCategory, 'all'>[] = [];
  if (lower.includes('optical')) categories.push('optical');
  if (lower.includes('sunglass') || lower.includes('sun clip')) categories.push('sunglasses');
  if (lower.includes('titanium')) categories.push('titanium');
  if (categories.length === 0) categories.push('optical');
  return categories.slice(0, 3);
}

export function sanitizeImageUrl(url: string, fallbackUrl: string): string {
  const trimmed = url.trim().slice(0, FIELD_LIMITS.imageUrl.max);
  if (FIELD_LIMITS.imageUrl.pattern.test(trimmed)) return trimmed;
  return fallbackUrl;
}

export const DATE_ISO_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function getTodayLocalDateISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidDateISO(value: string): boolean {
  return DATE_ISO_PATTERN.test(value.trim());
}

export function formatBookingDate(dateIso?: string): string {
  if (!dateIso || !DATE_ISO_PATTERN.test(dateIso)) return 'Today';
  const today = getTodayLocalDateISO();
  if (dateIso === today) return 'Today';
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
