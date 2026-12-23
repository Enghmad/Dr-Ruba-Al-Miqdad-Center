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

export const INITIAL_SPECIALTIES: Specialty[] = [];

export const INITIAL_DOCTORS: Doctor[] = [];

export const INITIAL_STAFF: StaffMember[] = [];

export const INITIAL_PATIENTS: Patient[] = [];

export const INITIAL_FINANCIALS: FinancialRecord[] = [];
