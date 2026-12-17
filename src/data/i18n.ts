import type { Language, UserRole, JourneyStage } from '../types/medical';

export interface UITextBlock {
  switchLangLabel: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  enterRoleAction: string;
  backToWelcome: string;
  roleLabel: string;
  roles: Record<UserRole, string>;
  roleDescriptions: Record<UserRole, { ar: string; en: string }>;
  routineMode: string;
  emergencyMode: string;
  specialtiesTitle: string;
  bookingTitle: string;
  patientName: string;
  age: string;
  phone: string;
  symptoms: string;
  submitBooking: string;
  financialTitle: string;
  journeyStages: Record<JourneyStage, string>;
}

export const UI_TEXT: Record<Language, UITextBlock> = {
  ar: {
    switchLangLabel: 'English',
    welcomeTitle: 'بوابة الدخول وتحديد الصلاحية',
    welcomeSubtitle:
      'يرجى اختيار صفتك وصلاحيتك للدخول إلى الواجهة المخصصة لك وفق سياسة الخصوصية وحماية البيانات.',
    enterRoleAction: 'دخول إلى الواجهة المخصصة',
    backToWelcome: 'العودة للصفحة الترحيبية',
    roleLabel: 'الصلاحية الحالية',
    roles: {
      PATIENT: 'مريض / زائر',
      NURSE: 'ممرض / تمريض',
      RECEPTIONIST: 'موظف استقبال',
      DOCTOR: 'طبيب اختصاصي',
      ADMIN: 'المدير / المشرف العام',
    },
    roleDescriptions: {
      PATIENT: {
        ar: 'حجز المواعيد والفرز الأولي، ومتابعة رحلتك العلاجية وحالة شفائك الخاصة بك فقط.',
        en: 'Book appointments, initial triage, and track your own treatment journey and recovery.',
      },
      NURSE: {
        ar: 'الفرز التمريضي وتسجيل المؤشرات الحيوية وتجهيز الحالات للمعاينة الطبية.',
        en: 'Nursing triage, recording vital signs, and preparing cases for clinical examination.',
      },
      RECEPTIONIST: {
        ar: 'تنظيم مواعيد المرضى ومراحل دخولهم وحركة الاستقبال دون الوصول للسجلات المالية.',
        en: 'Manage appointments and patient check-in stages without financial record access.',
      },
      DOCTOR: {
        ar: 'متابعة الحالات المخصصة لعيادتك وتسجيل التشخيص والخطط العلاجية والزيارات.',
        en: 'Manage assigned clinic patients, diagnoses, treatment plans, and clinical visits.',
      },
      ADMIN: {
        ar: 'إشراف عام كامل على جميع الواجهات، التخصصات، الكادر، والتقارير المالية للمركز.',
        en: 'Full general oversight across all views, specialties, staff, and financial reports.',
      },
    },
    routineMode: 'الوضع الروتيني',
    emergencyMode: 'الوضع الإسعافي',
    specialtiesTitle: 'التخصصات الطبية المعتمدة',
    bookingTitle: 'حجز موعد وفرز ذكي أولي',
    patientName: 'الاسم الكامل',
    age: 'العمر',
    phone: 'رقم الهاتف',
    symptoms: 'وصف الأعراض أو الشكوى',
    submitBooking: 'تأكيد الحجز والفرز الذكي',
    financialTitle: 'الإدارة المالية والتقارير (صلاحية المدير / المشرف العام)',
    journeyStages: {
      BOOKED: 'حجز جديد',
      CHECKED_IN: 'في الاستقبال',
      TRIAGED: 'تم الفرز التمريضي',
      IN_CONSULTATION: 'قيد المعاينة والاستشارة',
      TREATMENT_PLAN: 'خطة علاجية نشطة',
      FOLLOW_UP: 'متابعة دورية',
      RECOVERED: 'شفاء تام',
    },
  },
  en: {
    switchLangLabel: 'العربية',
    welcomeTitle: 'Welcome Gate & Role Access',
    welcomeSubtitle:
      'Please select your role to enter your dedicated workspace according to data privacy and RBAC rules.',
    enterRoleAction: 'Enter Role Workspace',
    backToWelcome: 'Back to Welcome Gate',
    roleLabel: 'Active Role',
    roles: {
      PATIENT: 'Patient / Visitor',
      NURSE: 'Nurse / Triage',
      RECEPTIONIST: 'Reception Staff',
      DOCTOR: 'Specialist Doctor',
      ADMIN: 'Director / General Supervisor',
    },
    roleDescriptions: {
      PATIENT: {
        ar: 'حجز المواعيد والفرز الأولي، ومتابعة رحلتك العلاجية وحالة شفائك الخاصة بك فقط.',
        en: 'Book appointments, initial triage, and track your own treatment journey and recovery.',
      },
      NURSE: {
        ar: 'الفرز التمريضي وتسجيل المؤشرات الحيوية وتجهيز الحالات للمعاينة الطبية.',
        en: 'Nursing triage, recording vital signs, and preparing cases for clinical examination.',
      },
      RECEPTIONIST: {
        ar: 'تنظيم مواعيد المرضى ومراحل دخولهم وحركة الاستقبال دون الوصول للسجلات المالية.',
        en: 'Manage appointments and patient check-in stages without financial record access.',
      },
      DOCTOR: {
        ar: 'متابعة الحالات المخصصة لعيادتك وتسجيل التشخيص والخطط العلاجية والزيارات.',
        en: 'Manage assigned clinic patients, diagnoses, treatment plans, and clinical visits.',
      },
      ADMIN: {
        ar: 'إشراف عام كامل على جميع الواجهات، التخصصات، الكادر، والتقارير المالية للمركز.',
        en: 'Full general oversight across all views, specialties, staff, and financial reports.',
      },
    },
    routineMode: 'Routine Mode',
    emergencyMode: 'Emergency Mode',
    specialtiesTitle: 'Accredited Medical Specialties',
    bookingTitle: 'Appointment Booking & Initial AI Triage',
    patientName: 'Full Name',
    age: 'Age',
    phone: 'Phone Number',
    symptoms: 'Symptoms or Chief Complaint',
    submitBooking: 'Confirm Booking & Triage',
    financialTitle: 'Financial Management & Reports (Director / General Supervisor)',
    journeyStages: {
      BOOKED: 'Booked',
      CHECKED_IN: 'Checked In',
      TRIAGED: 'Triaged',
      IN_CONSULTATION: 'In Consultation',
      TREATMENT_PLAN: 'Treatment Plan',
      FOLLOW_UP: 'Follow Up',
      RECOVERED: 'Recovered',
    },
  },
};
