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

const ALLOWED_ID_TABLES = new Set([
  'users',
  'specialties',
  'doctors',
  'reception_staff',
  'nursing_staff',
  'patients',
  'visits',
  'financial_records',
  'audit_logs',
  'doctor_time_off',
]);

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

      return `INSERT INTO ${table} (${cols}) VALUES (${vals}) ON CONFLICT (${pkCol}) DO UPDATE SET ${updateClause}`;
    }
  );

  converted = converted.replace(/\bORDER\s+BY\s+rowid\s+DESC\b/gi, 'ORDER BY ctid DESC');
  converted = converted.replace(/\bORDER\s+BY\s+rowid\s+ASC\b/gi, 'ORDER BY ctid ASC');
  converted = converted.replace(/datetime\('now'\)/gi, 'CURRENT_TIMESTAMP::text');

  return converted;
}

function formatSeqId(seq, width = 3, prefix = '') {
  const formatted = String(seq).padStart(width, '0');
  return prefix ? `${prefix}${formatted}` : formatted;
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

  async nextId(tableName, { width = 3, prefix = '' } = {}) {
    if (!ALLOWED_ID_TABLES.has(tableName)) {
      throw new Error(`INVALID_ID_TABLE: ${tableName}`);
    }

    await db.exec(`
      CREATE TABLE IF NOT EXISTS id_counters (
        table_name TEXT PRIMARY KEY,
        last_seq INTEGER NOT NULL DEFAULT 0
      )
    `);

    if (isPostgres) {
      const client = await pgPool.connect();
      try {
        await client.query('BEGIN');
        let row = (
          await client.query(
            `SELECT last_seq FROM id_counters WHERE table_name = $1 FOR UPDATE`,
            [tableName]
          )
        ).rows[0];

        if (!row) {
          const existingRows = (await client.query(`SELECT id FROM ${tableName}`)).rows;
          const maxNum = existingRows.reduce((max, r) => {
            const m = String(r?.id ?? '').match(/(\d+)$/);
            const n = m ? Number(m[1]) : 0;
            return Number.isFinite(n) && n > max ? n : max;
          }, 0);

          await client.query(
            `INSERT INTO id_counters (table_name, last_seq) VALUES ($1, $2)
             ON CONFLICT (table_name) DO NOTHING`,
            [tableName, maxNum]
          );
          row = (
            await client.query(
              `SELECT last_seq FROM id_counters WHERE table_name = $1 FOR UPDATE`,
              [tableName]
            )
          ).rows[0];
        }

        const nextSeq = Number(row?.last_seq || 0) + 1;
        await client.query(
          `UPDATE id_counters SET last_seq = $1 WHERE table_name = $2`,
          [nextSeq, tableName]
        );
        await client.query('COMMIT');
        return formatSeqId(nextSeq, width, prefix);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    sqliteDb.exec('BEGIN IMMEDIATE');
    try {
      let row = sqliteDb
        .prepare(`SELECT last_seq FROM id_counters WHERE table_name = ?`)
        .get(tableName);

      if (!row) {
        const existingRows = sqliteDb.prepare(`SELECT id FROM ${tableName}`).all();
        const maxNum = existingRows.reduce((max, r) => {
          const m = String(r?.id ?? '').match(/(\d+)$/);
          const n = m ? Number(m[1]) : 0;
          return Number.isFinite(n) && n > max ? n : max;
        }, 0);

        sqliteDb
          .prepare(`INSERT OR IGNORE INTO id_counters (table_name, last_seq) VALUES (?, ?)`)
          .run(tableName, maxNum);
        row = sqliteDb
          .prepare(`SELECT last_seq FROM id_counters WHERE table_name = ?`)
          .get(tableName);
      }

      const nextSeq = Number(row?.last_seq || 0) + 1;
      sqliteDb
        .prepare(`UPDATE id_counters SET last_seq = ? WHERE table_name = ?`)
        .run(nextSeq, tableName);
      sqliteDb.exec('COMMIT');
      return formatSeqId(nextSeq, width, prefix);
    } catch (err) {
      sqliteDb.exec('ROLLBACK');
      throw err;
    }
  },

  async migrateSequentialIds(tableConfigs = []) {
    if (isPostgres) {
      throw new Error('MIGRATE_SEQUENTIAL_IDS_SQLITE_ONLY');
    }

    await db.exec(`
      CREATE TABLE IF NOT EXISTS id_counters (
        table_name TEXT PRIMARY KEY,
        last_seq INTEGER NOT NULL DEFAULT 0
      )
    `);

    sqliteDb.exec('PRAGMA foreign_keys = OFF; BEGIN IMMEDIATE;');
    try {
      for (const cfg of tableConfigs) {
        const { table, width = 3, prefix = '', references = [] } = cfg;
        if (!ALLOWED_ID_TABLES.has(table)) continue;

        const rows = sqliteDb
          .prepare(`SELECT id FROM ${table} ORDER BY rowid ASC`)
          .all();

        const map = new Map();
        rows.forEach((r, idx) => {
          map.set(r.id, formatSeqId(idx + 1, width, prefix));
        });

        for (const [oldId, newId] of map.entries()) {
          if (oldId === newId) continue;
          const tempId = `__tmp_${cryptoRandomSuffix()}`;
          sqliteDb.prepare(`UPDATE ${table} SET id = ? WHERE id = ?`).run(tempId, oldId);
          for (const ref of references) {
            sqliteDb
              .prepare(`UPDATE ${ref.table} SET ${ref.column} = ? WHERE ${ref.column} = ?`)
              .run(tempId, oldId);
          }
        }

        for (const [oldId, newId] of map.entries()) {
          if (oldId === newId) continue;
          const tempId = `__tmp_${oldId}`;
          // تحديث من القيم المؤقتة إن وُجدت أو عبر جدول مؤقت عند الحاجة
        }

        // إعادة تعيين آمنة عبر جدول ربط مؤقت
        sqliteDb.exec('CREATE TEMP TABLE IF NOT EXISTS _id_map (old_id TEXT PRIMARY KEY, new_id TEXT NOT NULL)');
        sqliteDb.exec('DELETE FROM _id_map');
        const insertMap = sqliteDb.prepare('INSERT INTO _id_map (old_id, new_id) VALUES (?, ?)');
        for (const [oldId, newId] of map.entries()) {
          insertMap.run(oldId, newId);
        }

        // إرجاع أي قيم مؤقتة سابقة ثم تطبيق الترقيم النهائي
        sqliteDb.prepare(`UPDATE ${table} SET id = (SELECT new_id FROM _id_map WHERE old_id = ${table}.id) WHERE id IN (SELECT old_id FROM _id_map)`).run();

        for (const ref of references) {
          sqliteDb
            .prepare(
              `UPDATE ${ref.table} SET ${ref.column} = (SELECT new_id FROM _id_map WHERE old_id = ${ref.table}.${ref.column}) WHERE ${ref.column} IN (SELECT old_id FROM _id_map)`
            )
            .run();
        }

        sqliteDb
          .prepare(
            `INSERT INTO id_counters (table_name, last_seq) VALUES (?, ?)
             ON CONFLICT(table_name) DO UPDATE SET last_seq = excluded.last_seq`
          )
          .run(table, rows.length);
      }

      sqliteDb.exec('DROP TABLE IF EXISTS _id_map; COMMIT; PRAGMA foreign_keys = ON;');
    } catch (err) {
      sqliteDb.exec('ROLLBACK; PRAGMA foreign_keys = ON;');
      throw err;
    }
  },
};

function cryptoRandomSuffix() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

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
    CREATE TABLE IF NOT EXISTS id_counters (
      table_name TEXT PRIMARY KEY,
      last_seq INTEGER NOT NULL DEFAULT 0
    );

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
}
