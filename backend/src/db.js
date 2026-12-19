import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const connectionString = process.env.DATABASE_URL?.trim();
const isPostgres = Boolean(connectionString);

let sqliteDb = null;
let pgPool = null;

if (isPostgres) {
  pgPool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });
} else {
  const defaultDbPath = path.join(__dirname, '..', 'medical_center.db');
  const rawDbPath = process.env.SQLITE_DB_PATH?.trim();
  const dbPath = rawDbPath ? path.resolve(rawDbPath) : defaultDbPath;

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
}

function toPgSql(sql) {
  let index = 0;
  let converted = sql.replace(/\?/g, () => `$${++index}`);

  converted = converted.replace(
    /INSERT\s+OR\s+REPLACE\s+INTO\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/gi,
    (_, table, cols, vals) => {
      const colList = cols
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const pkCol = colList[0];
      const updateCols = colList.slice(1);
      const updateClause =
        updateCols.length > 0
          ? updateCols.map((c) => `${c} = EXCLUDED.${c}`).join(', ')
          : `${pkCol} = EXCLUDED.${pkCol}`;

      return `INSERT INTO ${table} (${cols}) VALUES (${vals}) ON CONFLICT (${pkCol}) DO UPDATE SET${updateClause}`;
    }
  );

  converted = converted.replace(/\bORDER\s+BY\s+rowid\s+DESC\b/gi, 'ORDER BY ctid DESC');
  converted = converted.replace(/\bORDER\s+BY\s+rowid\s+ASC\b/gi, 'ORDER BY ctid ASC');
  converted = converted.replace(/datetime\('now'\)/gi, 'CURRENT_TIMESTAMP::text');

  return converted;
}

export const db = {
  isPostgres,

  async exec(sql) {
    if (isPostgres) {
      const statements = sql
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      for (const stmt of statements) {
        await pgPool.query(toPgSql(stmt));
      }
      return;
    }
    sqliteDb.exec(sql);
  },

  prepare(sql) {
    if (isPostgres) {
      const pgSql = toPgSql(sql);
      return {
        async get(...params) {
          const res = await pgPool.query(pgSql, params);
          return res.rows[0];
        },
        async all(...params) {
          const res = await pgPool.query(pgSql, params);
          return res.rows;
        },
        async run(...params) {
          const res = await pgPool.query(pgSql, params);
          return { rowCount: res.rowCount };
        },
      };
    }

    const stmt = sqliteDb.prepare(sql);
    return {
      async get(...params) {
        return stmt.get(...params);
      },
      async all(...params) {
        return stmt.all(...params);
      },
      async run(...params) {
        return stmt.run(...params);
      },
    };
  },

  async hasColumn(tableName, columnName) {
    if (isPostgres) {
      const res = await pgPool.query(
        `SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2`,
        [tableName, columnName]
      );
      return res.rows.length > 0;
    }
    const cols = sqliteDb.prepare(`PRAGMA table_info(${tableName})`).all();
    return cols.some((c) => c.name === columnName);
  },
};

async function ensureFinancialDoctorColumns() {
  if (!(await db.hasColumn('financial_records', 'doctor_id'))) {
    await db.exec('ALTER TABLE financial_records ADD COLUMN doctor_id TEXT');
  }
  if (!(await db.hasColumn('financial_records', 'doctor_name'))) {
    await db.exec('ALTER TABLE financial_records ADD COLUMN doctor_name TEXT');
  }
}

async function ensureDoctorsColumns() {
  const hasTable = isPostgres
    ? Boolean(
        (
          await pgPool.query(
            `SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'doctors'`
          )
        ).rows.length
      )
    : sqliteDb.prepare(`PRAGMA table_info(doctors)`).all().length > 0;

  if (!hasTable) return;

  if (!(await db.hasColumn('doctors', 'username'))) {
    await db.exec('ALTER TABLE doctors ADD COLUMN username TEXT');
  }
  if (!(await db.hasColumn('doctors', 'phone'))) {
    await db.exec("ALTER TABLE doctors ADD COLUMN phone TEXT NOT NULL DEFAULT '—'");
  }
  if (!(await db.hasColumn('doctors', 'title_ar'))) {
    await db.exec("ALTER TABLE doctors ADD COLUMN title_ar TEXT NOT NULL DEFAULT 'طبيب اختصاصي'");
  }
  if (!(await db.hasColumn('doctors', 'title_en'))) {
    await db.exec("ALTER TABLE doctors ADD COLUMN title_en TEXT NOT NULL DEFAULT 'Specialist'");
  }
  if (!(await db.hasColumn('doctors', 'schedule_ar'))) {
    await db.exec("ALTER TABLE doctors ADD COLUMN schedule_ar TEXT NOT NULL DEFAULT 'يومياً (9 ص - 5 م)'");
  }
  if (!(await db.hasColumn('doctors', 'schedule_en'))) {
    await db.exec("ALTER TABLE doctors ADD COLUMN schedule_en TEXT NOT NULL DEFAULT 'Daily (9 AM - 5 PM)'");
  }
  if (!(await db.hasColumn('doctors', 'status'))) {
    await db.exec("ALTER TABLE doctors ADD COLUMN status TEXT NOT NULL DEFAULT 'AVAILABLE'");
  }
}

export async function initDatabase() {
  await db.exec(`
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
    )
  `);

  await ensureFinancialDoctorColumns();
  await ensureDoctorsColumns();

  const specRow = await db.prepare('SELECT COUNT(*) AS count FROM specialties').get();
  if (Number(specRow?.count || 0) === 0) {
    const insertSpec = db.prepare(`
      INSERT INTO specialties (id, name_ar, name_en, description_ar, description_en)
      VALUES (?, ?, ?, ?, ?)
    `);
    await insertSpec.run(
      'dentistry',
      'طب الأسنان',
      'Dentistry',
      'علاج الجذور، التركيبات، طب أسنان الأطفال، وتجميل الابتسامة.',
      'Endodontics, prosthetics, pediatric dentistry, and smile aesthetics.'
    );
    await insertSpec.run(
      'internal-medicine',
      'الطب الباطني والداخلية',
      'Internal Medicine',
      'تشخيص ومتابعة الأمراض الباطنية والسكري والضغط والهضم.',
      'Diagnosis and management of internal disorders, diabetes, hypertension, and GI.'
    );
    await insertSpec.run(
      'cardiology',
      'أمراض القلب والشرايين',
      'Cardiology',
      'تخطيط القلب، الإيكو، ومتابعة ضغط الدم والوقاية القلبية.',
      'ECG, echocardiography, blood pressure care, and cardiovascular prevention.'
    );
    await insertSpec.run(
      'neurology',
      'الأمراض العصبية',
      'Neurology',
      'علاج الصداع المزمن، الاعتلالات العصبية، واضطرابات التوازن.',
      'Chronic headache care, neuropathies, and balance disorders.'
    );
    await insertSpec.run(
      'cosmetic',
      'الجلدية والتجميل الطبي',
      'Dermatology & Medical Aesthetics',
      'العناية بالبشرة، علاج التصبغات، والإجراءات التجميلية الآمنة.',
      'Skin care, pigmentation treatment, and safe aesthetic procedures.'
    );
  }
}
