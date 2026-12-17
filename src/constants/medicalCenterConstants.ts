
import type { Patient, UserRole } from '../types/medical';

export const SHAMCASH_ACCOUNT_ID = 'e4578dbcdba133679529c448c2ef335b';
export const SHAMCASH_QR_IMAGE = '/shamcash-qr.jpg';
export const DEPOSIT_AMOUNT_SYP = 100;

export const ROLE_LABELS: Record<UserRole, { ar: string; en: string }> = {
  PATIENT: { ar: 'مريض / زائر', en: 'Patient / Visitor' },
  NURSE: { ar: 'موظف تمريض وفرز', en: 'Nursing & Triage Staff' },
  RECEPTIONIST: { ar: 'موظف استقبال وحجوزات', en: 'Reception & Bookings Staff' },
  DOCTOR: { ar: 'طبيب اختصاصي', en: 'Specialist Doctor' },
  ADMIN: { ar: 'المدير والمشرف العام', en: 'Director & Admin' },
};

export const STAFF_ACCOUNT_ROLES: ('DOCTOR' | 'NURSE' | 'RECEPTIONIST')[] = [
  'DOCTOR',
  'NURSE',
  'RECEPTIONIST',
];

export const STAGE_LABELS: Record<Patient['journeyStage'], { ar: string; en: string }> = {
  BOOKED: { ar: 'محجوز ومثبّت', en: 'Booked & Confirmed' },
  CHECKED_IN: { ar: 'تم الوصول', en: 'Checked In' },
  TRIAGED: { ar: 'تم الفرز التمريضي', en: 'Triaged' },
  IN_CONSULTATION: { ar: 'قيد المعاينة الطبية', en: 'In Consultation' },
  TREATMENT_PLAN: { ar: 'خطة علاجية قيد التنفيذ', en: 'Treatment Plan' },
  FOLLOW_UP: { ar: 'متابعة دورية', en: 'Follow-up' },
  RECOVERED: { ar: 'شفاء تام', en: 'Recovered' },
};

export const JOURNEY_STEPS_ORDER: Patient['journeyStage'][] = [
  'BOOKED',
  'CHECKED_IN',
  'TRIAGED',
  'IN_CONSULTATION',
  'TREATMENT_PLAN',
  'FOLLOW_UP',
  'RECOVERED',
];

export function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
