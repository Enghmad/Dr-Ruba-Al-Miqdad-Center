export type Language = 'ar' | 'en';

export type UserRole = 'PATIENT' | 'NURSE' | 'RECEPTIONIST' | 'DOCTOR' | 'ADMIN';

export type ClinicalContext = 'ROUTINE' | 'EMERGENCY';

export type JourneyStage =
  | 'BOOKED'
  | 'CHECKED_IN'
  | 'TRIAGED'
  | 'IN_CONSULTATION'
  | 'TREATMENT_PLAN'
  | 'FOLLOW_UP'
  | 'RECOVERED';

export interface BilingualText {
  ar: string;
  en: string;
}

export interface Specialty {
  id: string;
  name: BilingualText;
  description: BilingualText;
  colorTheme: string;
  dynamicFields: {
    ar: string[];
    en: string[];
  };
}

export interface Doctor {
  id: string;
  name: BilingualText;
  specialtyId: string;
  title: BilingualText;
  schedule: BilingualText;
  status: 'AVAILABLE' | 'BUSY' | 'ON_LEAVE';
}

export interface StaffMember {
  id: string;
  name: BilingualText;
  position: BilingualText;
  department: BilingualText;
  phone: string;
  shift: 'MORNING' | 'EVENING' | 'NIGHT';
  permissions: {
    ar: string[];
    en: string[];
  };
}

export interface VitalSigns {
  bloodPressure?: string;
  heartRate?: string;
  temperature?: string;
  oxygenSaturation?: string;
  nursingNotes?: string;
  updatedAt?: string;
}

export interface TreatmentVisit {
  id: string;
  date: string;
  specialtyId: string;
  doctorId?: string;
  doctorName: string;
  diagnosis: string;
  notes: string;
  visualMarker?: string;
}

export interface Patient {
  id: string;
  fullName: string;
  age: number;
  phone: string;
  specialtyId: string;
  assignedDoctorId?: string;
  symptoms: string;
  priority: 'ROUTINE' | 'URGENT' | 'EMERGENCY';
  journeyStage: JourneyStage;
  createdAt: string;
  vitals?: VitalSigns;
  aiTriageSuggestion?: BilingualText;
  visits: TreatmentVisit[];
}

export interface FinancialRecord {
  id: string;
  date: string;
  patientName: string;
  specialtyName: string;
  type: 'CONSULTATION_INCOME' | 'PROCEDURE_INCOME' | 'OPERATIONAL_EXPENSE';
  amount: number;
  status: 'PAID' | 'PENDING';
  doctorId?: string;
  doctorName?: string;
}

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  fullName: BilingualText;
  doctorId?: string;
  patientId?: string;
}

export interface ActiveSession {
  userId: string;
  username: string;
  role: UserRole;
  fullName: BilingualText;
  doctorId?: string;
  patientId?: string;
}