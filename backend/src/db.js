import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const defaultDbPath = path.join(__dirname, '..', 'medical_center.db');
const rawDbPath = process.env.SQLITE_DB_PATH?.trim();
const dbPath = rawDbPath ? path.resolve(rawDbPath) : defaultDbPath;

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

function ensureFinancialDoctorColumns() {
  const cols = db.prepare('PRAGMA table_info(financial_records)').all();
  const colNames = new Set(cols.map((c) => c.name));
  if (!colNames.has('doctor_id')) {
    db.exec('ALTER TABLE financial_records ADD COLUMN doctor_id TEXT');
  }
  if (!colNames.has('doctor_name')) {
    db.exec('ALTER TABLE financial_records ADD COLUMN doctor_name TEXT');
  }
}

function ensureDoctorsColumns() {
  const cols = db.prepare('PRAGMA table_info(doctors)').all();
  if (!cols || cols.length === 0) return;
  const colNames = new Set(cols.map((c) => c.name));

  if (!colNames.has('username')) {
    db.exec('ALTER TABLE doctors ADD COLUMN username TEXT');
  }
  if (!colNames.has('phone')) {
    db.exec("ALTER TABLE doctors ADD COLUMN phone TEXT NOT NULL DEFAULT '—'");
  }
  if (!colNames.has('title_ar')) {
    db.exec("ALTER TABLE doctors ADD COLUMN title_ar TEXT NOT NULL DEFAULT 'طبيب اختصاصي'");
  }
  if (!colNames.has('title_en')) {
    db.exec("ALTER TABLE doctors ADD COLUMN title_en TEXT NOT NULL DEFAULT 'Specialist'");
  }
  if (!colNames.has('schedule_ar')) {
    db.exec("ALTER TABLE doctors ADD COLUMN schedule_ar TEXT NOT NULL DEFAULT 'يومياً (9 ص - 5 م)'");
  }
  if (!colNames.has('schedule_en')) {
    db.exec("ALTER TABLE doctors ADD COLUMN schedule_en TEXT NOT NULL DEFAULT 'Daily (9 AM - 5 PM)'");
  }
  if (!colNames.has('status')) {
    db.exec("ALTER TABLE doctors ADD COLUMN status TEXT NOT NULL DEFAULT 'AVAILABLE'");
  }
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('PATIENT', 'NURSE', 'RECEPTIONIST', 'DOCTOR', 'ADMIN')),
      account_category TEXT NOT NULL DEFAULT 'PATIENT_ACCOUNT' CHECK (
        account_category IN ('ADMIN_ACCOUNT', 'DOCTOR_ACCOUNT', 'STAFF_ACCOUNT', 'PATIENT_ACCOUNT')
      ),
      full_name_ar TEXT NOT NULL,
      full_name_en TEXT NOT NULL,
      specialty_id TEXT,
      doctor_id TEXT,
      staff_id TEXT,
      patient_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS specialties (
      id TEXT PRIMARY KEY,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      description_ar TEXT NOT NULL,
      description_en TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS doctors (
      id TEXT PRIMARY KEY,
      username TEXT,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      specialty_id TEXT NOT NULL,
      title_ar TEXT NOT NULL DEFAULT 'طبيب اختصاصي',
      title_en TEXT NOT NULL DEFAULT 'Specialist',
      schedule_ar TEXT NOT NULL DEFAULT 'يومياً (9 ص - 5 م)',
      schedule_en TEXT NOT NULL DEFAULT 'Daily (9 AM - 5 PM)',
      phone TEXT NOT NULL DEFAULT '—',
      status TEXT NOT NULL DEFAULT 'AVAILABLE'
    );

    CREATE TABLE IF NOT EXISTS reception_staff (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '—',
      shift TEXT NOT NULL DEFAULT 'MORNING',
      desk_name_ar TEXT NOT NULL DEFAULT 'مكتب الاستقبال والحجوزات',
      desk_name_en TEXT NOT NULL DEFAULT 'Reception & Appointments Desk',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS nursing_staff (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '—',
      shift TEXT NOT NULL DEFAULT 'MORNING',
      unit_name_ar TEXT NOT NULL DEFAULT 'قسم التمريض والفرز',
      unit_name_en TEXT NOT NULL DEFAULT 'Nursing & Triage Unit',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS patients (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      age INTEGER NOT NULL,
      phone TEXT NOT NULL,
      specialty_id TEXT NOT NULL,
      assigned_doctor_id TEXT,
      registered_by_username TEXT,
      symptoms TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'ROUTINE',
      journey_stage TEXT NOT NULL DEFAULT 'BOOKED',
      vitals_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS visits (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      specialty_id TEXT NOT NULL,
      doctor_id TEXT,
      doctor_name TEXT NOT NULL,
      diagnosis TEXT NOT NULL,
      notes TEXT NOT NULL,
      date TEXT NOT NULL,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS financial_records (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      patient_name TEXT NOT NULL,
      specialty_name TEXT NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'PAID',
      doctor_id TEXT,
      doctor_name TEXT
    );
  `);

  ensureFinancialDoctorColumns();
  ensureDoctorsColumns();

  const specRow = db.prepare('SELECT COUNT(*) AS count FROM specialties').get();
  if ((specRow?.count || 0) === 0) {
    const insertSpec = db.prepare(`
      INSERT INTO specialties (id, name_ar, name_en, description_ar, description_en)
      VALUES (?, ?, ?, ?, ?)
    `);
    insertSpec.run(
      'dentistry',
      'طب الأسنان',
      'Dentistry',
      'علاج الجذور، التركيبات، طب أسنان الأطفال، وتجميل الابتسامة.',
      'Endodontics, prosthetics, pediatric dentistry, and smile aesthetics.'
    );
    insertSpec.run(
      'internal-medicine',
      'الطب الباطني والداخلية',
      'Internal Medicine',
      'تشخيص ومتابعة الأمراض الباطنية والسكري والضغط والهضم.',
      'Diagnosis and management of internal disorders, diabetes, hypertension, and GI.'
    );
    insertSpec.run(
      'cardiology',
      'أمراض القلب والشرايين',
      'Cardiology',
      'تخطيط القلب، الإيكو، ومتابعة ضغط الدم والوقاية القلبية.',
      'ECG, echocardiography, blood pressure care, and cardiovascular prevention.'
    );
    insertSpec.run(
      'neurology',
      'الأمراض العصبية',
      'Neurology',
      'علاج الصداع المزمن، الاعتلالات العصبية، واضطرابات التوازن.',
      'Chronic headache care, neuropathies, and balance disorders.'
    );
    insertSpec.run(
      'cosmetic',
      'الجلدية والتجميل الطبي',
      'Dermatology & Medical Aesthetics',
      'العناية بالبشرة، علاج التصبغات، والإجراءات التجميلية الآمنة.',
      'Skin care, pigmentation treatment, and safe aesthetic procedures.'
    );
  }
}
