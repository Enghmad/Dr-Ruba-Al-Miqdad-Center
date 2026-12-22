export type Language = 'ar' | 'en';
export type UserRole = 'ADMIN' | 'DOCTOR' | 'RECEPTIONIST' | 'NURSE' | 'PATIENT';
export type ClinicalContext = 'ROUTINE' | 'EMERGENCY';
export type JourneyStage =
  | 'BOOKED'
  | 'CHECKED_IN'
  | 'TRIAGED'
  | 'CONSULTATION'
  | 'TREATMENT_PLAN'
  | 'RECOVERED';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface Specialty {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  colorTheme?: 'teal' | 'sky' | 'rose' | 'violet' | 'amber';
}

export interface Doctor {
  id: string;
  name: LocalizedText;
  specialtyId: string;
  title?: LocalizedText;
  schedule?: LocalizedText | string;
  status?: 'AVAILABLE' | 'BUSY' | 'ON_LEAVE';
}

export interface VitalSigns {
  bloodPressure?: string;
  heartRate?: string;
  temperature?: string;
  oxygen?: string;
  updatedAt?: string;
}

export interface TreatmentVisit {
  id: string;
  specialtyId: string;
  doctorId?: string;
  doctorName: string;
  diagnosis: string;
  notes: string;
  date: string;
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
  visits: TreatmentVisit[];
}

export interface FinancialRecord {
  id: string;
  date: string;
  patientName: string;
  specialtyName: string;
  type: string;
  amount: number;
  status: 'PAID' | 'PENDING';
  doctorId?: string;
  doctorName?: string;
}

export interface ActiveSession {
  userId: string;
  username: string;
  role: UserRole;
  fullName: LocalizedText;
  specialtyId?: string | null;
  doctorId?: string | null;
  patientId?: string | null;
}
