import { ShieldCheck, Stethoscope, UserCheck, ClipboardPlus, HeartHandshake } from 'lucide-react';
import type { UserRole } from '../types/medical';

export interface EntryOption {
  role: UserRole;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  requiresCredentials: boolean;
  icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}

export interface SpecialtyDisplayItem {
  id: string;
  name: { ar: string; en: string };
  description: { ar: string; en: string };
}

export const STAFF_PORTALS: EntryOption[] = [
  { role: 'ADMIN', labelAr: 'الإدارة العامة', labelEn: 'Administrator', descAr: 'إدارة الكوادر، الصلاحيات، والتقارير المالية', descEn: 'Staff, permissions & financial reports', requiresCredentials: true, icon: ShieldCheck },
  { role: 'DOCTOR', labelAr: 'بوابة الطبيب', labelEn: 'Doctor Portal', descAr: 'متابعة المرضى، التشخيص، والخطط العلاجية', descEn: 'Patient follow-up, diagnosis & treatment', requiresCredentials: true, icon: Stethoscope },
  { role: 'RECEPTIONIST', labelAr: 'الاستقبال والمواعيد', labelEn: 'Reception Desk', descAr: 'تنظيم الحجوزات، تأكيد الدفع، ومتابعة المراحل', descEn: 'Appointments, payment confirmation & flow', requiresCredentials: true, icon: UserCheck },
  { role: 'NURSE', labelAr: 'التمريض والفرز', labelEn: 'Nursing & Triage', descAr: 'تسجيل العلامات الحيوية والفرز الأولي للحالات', descEn: 'Vital signs & initial clinical triage', requiresCredentials: true, icon: ClipboardPlus },
];

export const PATIENT_OPTION: EntryOption = {
  role: 'PATIENT',
  labelAr: 'بوابة المريض والحجز',
  labelEn: 'Patient Portal',
  descAr: 'حجز موعد ومتابعة حالة الزيارة مباشرة',
  descEn: 'Direct patient booking & journey tracking',
  requiresCredentials: false,
  icon: HeartHandshake,
};

export const FALLBACK_SPECIALTIES: SpecialtyDisplayItem[] = [
  { id: 'dental', name: { ar: 'طب الأسنان', en: 'Dentistry' }, description: { ar: 'علاج الجذور، التركيبات، طب أسنان الأطفال، وتجميل الابتسامة.', en: 'Root canals, prosthetics, pediatric dentistry, and smile aesthetics.' } },
  { id: 'internal', name: { ar: 'الطب الباطني والداخلية', en: 'Internal Medicine' }, description: { ar: 'تشخيص ومتابعة الأمراض الباطنية والسكري والضغط والهضم.', en: 'Diagnosis and follow-up of internal medicine, diabetes, hypertension, and GI.' } },
  { id: 'cardiology', name: { ar: 'أمراض القلب والشرايين', en: 'Cardiology' }, description: { ar: 'تخطيط القلب، الإيكو، ومتابعة ضغط الدم والوقاية القلبية.', en: 'ECG, echo, blood pressure management, and cardiac prevention.' } },
  { id: 'neurology', name: { ar: 'الأمراض العصبية', en: 'Neurology' }, description: { ar: 'علاج الصداع المزمن، الاعتلالات العصبية، واضطرابات التوازن.', en: 'Chronic headache, neuropathies, and balance disorders.' } },
  { id: 'dermatology', name: { ar: 'الجلدية والتجميل الطبي', en: 'Dermatology & Aesthetics' }, description: { ar: 'العناية بالبشرة، علاج التصبغات، والإجراءات التجميلية الآمنة.', en: 'Skin care, pigmentation treatment, and safe aesthetic procedures.' } },
];

const SPECIALTY_KEYWORDS: Record<string, string[]> = {
  dental: ['dent', 'tooth', 'teeth', 'أسنان', 'اسنان', 'dental'],
  internal: ['intern', 'باطن', 'داخل', 'internal'],
  cardiology: ['cardio', 'heart', 'قلب', 'شرايين', 'cardiology'],
  neurology: ['neuro', 'nerve', 'عصب', 'أعصاب', 'اعصاب', 'neurology'],
  dermatology: ['derm', 'skin', 'cosmet', 'جلد', 'تجميل', 'dermatology'],
};

export const normalizeSpecialtyBucket = (specId: string, specNameText = '') => {
  const combined = `${specId} ${specNameText}`.toLowerCase();
  for (const [bucket, words] of Object.entries(SPECIALTY_KEYWORDS)) {
    if (words.some((w) => combined.includes(w.toLowerCase()))) return bucket;
  }
  return specId;
};

export const JOURNEY_STEPS = [
  { titleAr: '1. محجوز (بالانتظار)', titleEn: '1. Booked (Waiting)', subAr: 'الحالات المنتظرة', subEn: 'Active Patients', itemAr: 'تأكيد الموعد والدفع', itemEn: 'Deposit & Slot Queue' },
  { titleAr: '2. تسجيل الوصول', titleEn: '2. Checked-In', subAr: 'الحالات النشطة', subEn: 'Active Patients', itemAr: 'مكتب الاستقبال', itemEn: 'Reception Desk Check' },
  { titleAr: '3. الفرز والتمريض', titleEn: '3. Triaged (Vitals)', subAr: 'الحالات النشطة', subEn: 'Active Patients', itemAr: 'العلامات الحيوية', itemEn: 'Vitals & Triage Note' },
  { titleAr: '4. المعاينة الطبية', titleEn: '4. Consultation', subAr: 'الحالات النشطة', subEn: 'Active Patients', itemAr: 'فحص وتشخيص الطبيب', itemEn: 'Physician Exam' },
  { titleAr: '5. الخطة العلاجية', titleEn: '5. Treatment Plan', subAr: 'الحالات النشطة', subEn: 'Active Patients', itemAr: 'الوصفة والمتابعة', itemEn: 'Care & Follow-Up' },
  { titleAr: '6. التعافي والخروج', titleEn: '6. Recovered & Discharged', subAr: 'الحالات المكتملة', subEn: 'Completed Visits', itemAr: 'أرشفة التقرير الطبي', itemEn: 'Visit Summary Ready' },
];

const DAY_TOKENS: { keys: string[]; dayIndex: number }[] = [
  { keys: ['sun', 'sunday', 'الأحد', 'الاحد'], dayIndex: 0 },
  { keys: ['mon', 'monday', 'الإثنين', 'الاثنين', 'اثنين'], dayIndex: 1 },
  { keys: ['tue', 'tuesday', 'الثلاثاء', 'ثلاثاء'], dayIndex: 2 },
  { keys: ['wed', 'wednesday', 'الأربعاء', 'الاربعاء', 'أربعاء', 'اربعاء'], dayIndex: 3 },
  { keys: ['thu', 'thursday', 'الخميس', 'خميس'], dayIndex: 4 },
  { keys: ['fri', 'friday', 'الجمعة', 'جمعة'], dayIndex: 5 },
  { keys: ['sat', 'saturday', 'السبت', 'سبت'], dayIndex: 6 },
];

export const getSuggestedDatesForSchedule = (scheduleText: string, count = 6): string[] => {
  const lower = (scheduleText || '').toLowerCase();
  const allowed = DAY_TOKENS.filter((e) => e.keys.some((k) => lower.includes(k.toLowerCase()))).map((e) => e.dayIndex);
  const dates: string[] = [];
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);

  for (let i = 0; i < 30 && dates.length < count; i++) {
    if (!allowed.length || allowed.includes(cursor.getDay())) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
};
