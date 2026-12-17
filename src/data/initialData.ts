import type {
  Specialty,
  Doctor,
  StaffMember,
  Patient,
  FinancialRecord,
  UserAccount,
} from '../types/medical';

export const CENTER_INFO = {
  name: {
    ar: 'مركز الدكتورة ربا المقداد التخصصي',
    en: 'Dr. Ruba Al-Miqdad Specialized Medical Center',
  },
  supervisor: {
    ar: 'إشراف عام: الدكتورة ربا المقداد',
    en: 'General Supervision: Dr. Ruba Al-Miqdad',
  },
  workingHours: {
    ar: 'السبت – الخميس | 08:30 ص – 09:00 م',
    en: 'Sat – Thu | 08:30 AM – 09:00 PM',
  },
};

export const INITIAL_ACCOUNTS: UserAccount[] = [];

export const INITIAL_SPECIALTIES: Specialty[] = [
  {
    id: 'dentistry',
    name: { ar: 'طب الأسنان', en: 'Dentistry' },
    description: {
      ar: 'علاج الجذور، التركيبات، طب أسنان الأطفال، وتجميل الابتسامة.',
      en: 'Endodontics, prosthetics, pediatric dentistry, and smile aesthetics.',
    },
    colorTheme: 'teal',
    dynamicFields: {
      ar: ['رقم السن / الفك', 'صورة الأشعة / التوثيق'],
      en: ['Tooth / Arch Number', 'Radiograph / Chart Marker'],
    },
  },
  {
    id: 'internal-medicine',
    name: { ar: 'الطب الباطني والداخلية', en: 'Internal Medicine' },
    description: {
      ar: 'تشخيص ومتابعة الأمراض الباطنية والسكري والضغط والهضم.',
      en: 'Diagnosis and management of internal disorders, diabetes, hypertension, and GI.',
    },
    colorTheme: 'sky',
    dynamicFields: {
      ar: ['التحاليل المخبرية', 'خطة الأدوية المزمنة'],
      en: ['Lab Panels', 'Chronic Medication Plan'],
    },
  },
  {
    id: 'cardiology',
    name: { ar: 'أمراض القلب والشرايين', en: 'Cardiology' },
    description: {
      ar: 'تخطيط القلب، الإيكو، ومتابعة ضغط الدم والوقاية القلبية.',
      en: 'ECG, echocardiography, blood pressure care, and cardiovascular prevention.',
    },
    colorTheme: 'rose',
    dynamicFields: {
      ar: ['نتيجة التخطيط / الإيكو', 'تقييم الخطورة القلبية'],
      en: ['ECG / Echo Summary', 'Cardiac Risk Score'],
    },
  },
  {
    id: 'neurology',
    name: { ar: 'الأمراض العصبية', en: 'Neurology' },
    description: {
      ar: 'علاج الصداع المزمن، الاعتلالات العصبية، واضطرابات التوازن.',
      en: 'Chronic headache care, neuropathies, and balance disorders.',
    },
    colorTheme: 'indigo',
    dynamicFields: {
      ar: ['الفحص العصبي السريري', 'نتائج التصوير العصبي'],
      en: ['Neurological Exam', 'Neuroimaging Notes'],
    },
  },
  {
    id: 'cosmetic',
    name: { ar: 'الجلدية والتجميل الطبي', en: 'Dermatology & Medical Aesthetics' },
    description: {
      ar: 'العناية بالبشرة، علاج التصبغات، والإجراءات التجميلية الآمنة.',
      en: 'Skin care, pigmentation treatment, and safe aesthetic procedures.',
    },
    colorTheme: 'amber',
    dynamicFields: {
      ar: ['نوع البشرة / الحالة', 'جلسات المتابعة والوقاية'],
      en: ['Skin Type / Condition', 'Follow-up & Care Protocol'],
    },
  },
];

export const INITIAL_DOCTORS: Doctor[] = [];

export const INITIAL_STAFF: StaffMember[] = [];

export const INITIAL_PATIENTS: Patient[] = [];

export const INITIAL_FINANCIALS: FinancialRecord[] = [];
