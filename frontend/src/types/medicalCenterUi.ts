import type { Patient } from './medical';

export interface PersonProfileCard {
  key: string;
  name: string;
  roleLabel: string;
  position: string;
  specialty?: string;
  phone?: string;
  residence?: string;
  credentials?: string;
  bioNotes?: string;
  schedule?: string;
  username?: string;
  doctorId?: string;
  staffId?: string;
  accountId?: string;
  isDoctor?: boolean;
}

export interface ExtraProfileDetails {
  phone?: string;
  residence?: string;
  credentials?: string;
  bioNotes?: string;
  positionAr?: string;
  specialtyId?: string;
  schedule?: string;
}

export interface PendingShamCashRequest {
  requestId: string;
  fullName: string;
  age: number;
  phone: string;
  specialtyId: string;
  specialtyName: string;
  doctorId?: string;
  doctorName: string;
  preferredSlot: string;
  symptoms: string;
  depositAmount: number;
  currency: 'SYP';
  accountId: string;
  createdAt: string;
}

export interface ConfirmedBookingPayment {
  patientId: string;
  depositAmount: number;
  currency: 'SYP';
  paymentMethod: string;
  accountId: string;
  confirmedBy: string;
  preferredSlot: string;
  doctorName: string;
  confirmedAt: string;
}

export interface LiveNotificationItem {
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  time: string;
}

export interface FinancialEntryItem {
  id?: string;
  date?: string;
  patientName: string;
  specialtyName: string;
  type: 'CONSULTATION_INCOME' | 'PROCEDURE_INCOME' | 'OPERATIONAL_EXPENSE' | string;
  amount: number;
  status?: string;
  doctorId?: string;
  doctorName?: string;
}

export interface DoctorCustomClinicalEntry {
  id: string;
  patientId: string;
  patientName: string;
  doctorName: string;
  date: string;
  customTitle: string;
  customValue: string;
}

export interface PatientSessionRecord {
  id: string;
  sessionNumber: number;
  date: string;
  doctorName: string;
  specialtyName: string;
  diagnosis: string;
  healthStatus: string;
  medications: string;
  notes: string;
  visualMarker?: string;
}

export type OptionalContextAction = (...args: unknown[]) => void;
export type PatientJourneyStage = Patient['journeyStage'];