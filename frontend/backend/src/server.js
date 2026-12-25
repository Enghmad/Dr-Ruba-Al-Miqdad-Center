import crypto from 'crypto';
import express from 'express';
import cors from 'cors';
import { db, initDatabase } from './db.js';

const ALLOWED_COLLECTIONS = new Set([
  'all_system_inputs',
  'patients_registry',
  'patient_stage_updates',
  'latest_vitals',
  'clinical_visits_snapshot',
  'doctor_custom_entries',
  'financial_records_snapshot',
  'financial_edits',
  'syp_financial_ids',
  'pending_shamcash_requests',
  'confirmed_payments',
  'live_notifications',
  'schedule_overrides',
  'profile_details',
  'accounts_registry',
  'doctors_registry',
  'staff_registry',
  'patient_journey_sessions',
  'doctor_available_slots',
  'booking_waitlist',
  'reception_replies',
]);

function orderByCreatedOrId(alias = '') {
  const prefix = alias ? `${alias}.` : '';
  return db.isPostgres
    ? `ORDER BY ${prefix}created_at DESC NULLS LAST, ${prefix}id DESC`
    : `ORDER BY ${prefix}created_at DESC, ${prefix}id DESC`;
}

function orderByIdDesc(alias = '') {
  const prefix = alias ? `${alias}.` : '';
  return `ORDER BY ${prefix}id DESC`;
}

function orderByIdAsc(alias = '') {
  const prefix = alias ? `${alias}.` : '';
  return `ORDER BY ${prefix}id ASC`;
}

function toDbActiveFlag(value) {
  const isActive = !(value === false || value === 0 || value === '0' || value === 'false');
  return db.isPostgres ? isActive : isActive ? 1 : 0;
}

function normalizeIsoTimestampOrNull(value) {
  if (!value) return null;
  const parsed = Date.parse(String(value));
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString();
}

async function ensureSpecialtiesColumns() {
  try {
    if (!(await db.hasColumn('specialties', 'notes'))) {
      await db.exec("ALTER TABLE specialties ADD COLUMN notes TEXT NOT NULL DEFAULT ''");
    }
  } catch (err) {
    console.error('Error ensuring specialties columns:', err);
  }
}

async function ensureUsersColumns() {
  try {
    if (!(await db.hasColumn('users', 'account_category'))) {
      await db.exec(
        "ALTER TABLE users ADD COLUMN account_category TEXT NOT NULL DEFAULT 'PATIENT_ACCOUNT'"
      );
    }
    if (!(await db.hasColumn('users', 'specialty_id'))) {
      await db.exec('ALTER TABLE users ADD COLUMN specialty_id TEXT');
    }
    if (!(await db.hasColumn('users', 'doctor_id'))) {
      await db.exec('ALTER TABLE users ADD COLUMN doctor_id TEXT');
    }
    if (!(await db.hasColumn('users', 'staff_id'))) {
      await db.exec('ALTER TABLE users ADD COLUMN staff_id TEXT');
    }
    if (!(await db.hasColumn('users', 'patient_id'))) {
      await db.exec('ALTER TABLE users ADD COLUMN patient_id TEXT');
    }
    if (!(await db.hasColumn('users', 'created_at'))) {
      await db.exec('ALTER TABLE users ADD COLUMN created_at TEXT');
      const nowExpr = db.isPostgres ? 'CURRENT_TIMESTAMP::text' : "datetime('now')";
      await db.exec(`UPDATE users SET created_at = ${nowExpr} WHERE created_at IS NULL`);
    }
  } catch (err) {
    console.error('Error ensuring users columns:', err);
  }
}

async function ensurePatientsColumns() {
  try {
    if (!(await db.hasColumn('patients', 'vitals_json'))) {
      await db.exec('ALTER TABLE patients ADD COLUMN vitals_json TEXT');
    }
    if (!(await db.hasColumn('patients', 'registered_by_username'))) {
      await db.exec('ALTER TABLE patients ADD COLUMN registered_by_username TEXT');
    }
  } catch (err) {
    console.error('Error ensuring patients columns:', err);
  }
}

async function ensureAnnouncementsColumns() {
  try {
    if (!(await db.hasColumn('announcements', 'style_json'))) {
      await db.exec('ALTER TABLE announcements ADD COLUMN style_json TEXT');
    }
  } catch (err) {
    console.error('Error ensuring announcements columns:', err);
  }
}

async function initExtraSchema() {
  const nowExpr = db.isPostgres ? 'CURRENT_TIMESTAMP' : "datetime('now')";
  const announcementsIdType = db.isPostgres ? 'UUID PRIMARY KEY DEFAULT gen_random_uuid()' : 'TEXT PRIMARY KEY';
  const announcementsActiveType = db.isPostgres
    ? 'BOOLEAN NOT NULL DEFAULT TRUE'
    : 'INTEGER NOT NULL DEFAULT 1';
  const announcementsDateType = db.isPostgres ? 'TIMESTAMPTZ' : 'TEXT';

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      account_category TEXT NOT NULL DEFAULT 'PATIENT_ACCOUNT',
      full_name_ar TEXT NOT NULL,
      full_name_en TEXT NOT NULL,
      specialty_id TEXT,
      doctor_id TEXT,
      staff_id TEXT,
      patient_id TEXT,
      created_at TEXT NOT NULL DEFAULT (${nowExpr})
    );

    CREATE TABLE IF NOT EXISTS doctors (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      specialty_id TEXT NOT NULL DEFAULT 'dentistry',
      title_ar TEXT NOT NULL DEFAULT 'طبيب اختصاصي',
      title_en TEXT NOT NULL DEFAULT 'Specialist',
      schedule_ar TEXT NOT NULL DEFAULT 'يومياً (9 ص - 5 م)',
      schedule_en TEXT NOT NULL DEFAULT 'Daily (9 AM - 5 PM)',
      phone TEXT NOT NULL DEFAULT '—',
      status TEXT NOT NULL DEFAULT 'AVAILABLE',
      created_at TEXT NOT NULL DEFAULT (${nowExpr})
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
      created_at TEXT NOT NULL DEFAULT (${nowExpr})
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
      created_at TEXT NOT NULL DEFAULT (${nowExpr})
    );

    CREATE TABLE IF NOT EXISTS patients (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      age INTEGER NOT NULL DEFAULT 0,
      phone TEXT NOT NULL DEFAULT '',
      specialty_id TEXT NOT NULL DEFAULT 'dentistry',
      assigned_doctor_id TEXT,
      registered_by_username TEXT,
      symptoms TEXT NOT NULL DEFAULT '',
      priority TEXT NOT NULL DEFAULT 'ROUTINE',
      journey_stage TEXT NOT NULL DEFAULT 'BOOKED',
      vitals_json TEXT,
      created_at TEXT NOT NULL DEFAULT (${nowExpr})
    );

    CREATE TABLE IF NOT EXISTS app_collections (
      collection_name TEXT PRIMARY KEY,
      payload_json TEXT NOT NULL DEFAULT 'null',
      updated_at TEXT NOT NULL DEFAULT (${nowExpr})
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id ${announcementsIdType},
      title TEXT NOT NULL,
      description TEXT,
      type TEXT NOT NULL DEFAULT 'announcement',
      image_url TEXT,
      badge_text TEXT,
      start_date ${announcementsDateType},
      end_date ${announcementsDateType},
      is_active ${announcementsActiveType},
      style_json TEXT,
      created_at ${announcementsDateType} NOT NULL DEFAULT (${nowExpr})
    );
  `);

  await ensureSpecialtiesColumns();
  await ensureUsersColumns();
  await ensurePatientsColumns();
  await ensureAnnouncementsColumns();
}

async function recordAuditLog(_entry) {
  // Disabled: audit_logs table removed
}

function isAdminRequest(req) {
  const role = String(req.headers['x-user-role'] || '').toUpperCase();
  return role === 'ADMIN';
}

function parseJsonSafe(raw, fallback = undefined) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function normalizeAnnouncementRow(row) {
  if (!row) return null;
  return {
    id: String(row.id),
    title: String(row.title || ''),
    description: row.description ?? null,
    type: String(row.type || 'announcement'),
    image_url: row.image_url ?? null,
    badge_text: row.badge_text ?? null,
    start_date: row.start_date ?? null,
    end_date: row.end_date ?? null,
    is_active: Boolean(row.is_active),
    created_at: row.created_at ?? null,
    style_config: parseJsonSafe(row.style_json, null),
  };
}

async function nextSequentialId(tableName, width = 3) {
  if (typeof db.nextId === 'function') {
    return db.nextId(tableName, { width, prefix: '' });
  }
  const rows = await db.prepare(`SELECT id FROM ${tableName}`).all();
  let maxNum = 0;
  for (const r of rows) {
    const match = String(r.id || '').match(/^\d+$/);
    if (match) {
      const n = Number(match[0]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return String(maxNum + 1).padStart(width, '0');
}

async function getPatientsWithVisits() {
  const rows = await db.prepare(`SELECT * FROM patients ${orderByCreatedOrId()}`).all();
  const visitRows = await db.prepare(`SELECT * FROM visits ${orderByIdAsc()}`).all();

  const visitsByPatient = new Map();
  for (const v of visitRows) {
    const list = visitsByPatient.get(v.patient_id) || [];
    list.push({
      id: v.id,
      specialtyId: v.specialty_id,
      doctorId: v.doctor_id || undefined,
      doctorName: v.doctor_name,
      diagnosis: v.diagnosis,
      notes: v.notes,
      date: v.date,
    });
    visitsByPatient.set(v.patient_id, list);
  }

  return rows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    age: Number(row.age) || 0,
    phone: row.phone || '',
    specialtyId: row.specialty_id || 'dentistry',
    assignedDoctorId: row.assigned_doctor_id || undefined,
    registeredByUsername: row.registered_by_username || undefined,
    symptoms: row.symptoms || '',
    priority: row.priority || 'ROUTINE',
    journeyStage: row.journey_stage || 'BOOKED',
    createdAt: row.created_at || new Date().toISOString().slice(0, 10),
    vitals: parseJsonSafe(row.vitals_json, undefined),
    visits: visitsByPatient.get(row.id) || [],
  }));
}

async function syncPatientVisitsToTable(patientId, fallbackSpecialtyId, fallbackDoctorName, visits) {
  if (!Array.isArray(visits)) return;
  const upsertVisit = db.prepare(`
    INSERT INTO visits (
      id, patient_id, specialty_id, doctor_id, doctor_name, diagnosis, notes, date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      patient_id = excluded.patient_id,
      specialty_id = excluded.specialty_id,
      doctor_id = excluded.doctor_id,
      doctor_name = excluded.doctor_name,
      diagnosis = excluded.diagnosis,
      notes = excluded.notes,
      date = excluded.date
  `);

  for (const v of visits) {
    if (!v || !v.diagnosis) continue;
    const rawVisitId = v.id ? String(v.id).trim() : '';
    const visitId = /^\d{3,}$/.test(rawVisitId)
      ? rawVisitId
      : await nextSequentialId('visits');
    await upsertVisit.run(
      visitId,
      patientId,
      String(v.specialtyId || fallbackSpecialtyId || 'dentistry'),
      v.doctorId || null,
      String(v.doctorName || fallbackDoctorName || 'طبيب المركز'),
      String(v.diagnosis),
      String(v.notes || ''),
      String(v.date || new Date().toISOString().slice(0, 10))
    );
  }
}

await initDatabase();
await initExtraSchema();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '6mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'medical-center-backend',
    database: db.isPostgres ? 'postgres' : 'sqlite',
    port: PORT,
  });
});

// --- الإعلانات والعروض المؤقتة ---
app.get('/api/announcements', async (_req, res) => {
  try {
    const rows = await db.prepare(`SELECT * FROM announcements ${orderByCreatedOrId()}`).all();
    const now = Date.now();
    const active = rows
      .map(normalizeAnnouncementRow)
      .filter((item) => {
        if (!item || !item.is_active) return false;
        if (!item.end_date) return true;
        const exp = Date.parse(item.end_date);
        return Number.isNaN(exp) || exp > now;
      });
    return res.json(active);
  } catch (err) {
    console.error('Error fetching public announcements:', err);
    return res.status(500).json({ error: 'فشل جلب الإعلانات' });
  }
});

app.get('/api/admin/announcements', async (req, res) => {
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: 'غير مصرح لك' });
  }
  try {
    const rows = await db.prepare(`SELECT * FROM announcements ${orderByCreatedOrId()}`).all();
    return res.json(rows.map(normalizeAnnouncementRow));
  } catch (err) {
    console.error('Error fetching admin announcements:', err);
    return res.status(500).json({ error: 'فشل جلب الإعلانات' });
  }
});

app.post('/api/announcements', async (req, res) => {
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: 'غير مصرح لك' });
  }
  const {
    title,
    description,
    type,
    image_url,
    badge_text,
    start_date,
    end_date,
    is_active,
    style_config,
  } = req.body || {};

  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) {
    return res.status(400).json({ error: 'عنوان الإعلان مطلوب' });
  }

  try {
    const id = db.isPostgres
      ? crypto.randomUUID()
      : `ann_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const activeVal = toDbActiveFlag(is_active);
    const createdAt = new Date().toISOString();
    const startIso = normalizeIsoTimestampOrNull(start_date) || createdAt;
    const endIso = normalizeIsoTimestampOrNull(end_date);
    const styleJson =
      style_config !== undefined && style_config !== null
        ? JSON.stringify(style_config)
        : null;

    await db
      .prepare(
        `INSERT INTO announcements (
          id, title, description, type, image_url, badge_text, start_date, end_date, is_active, style_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        cleanTitle,
        description ? String(description).trim() : null,
        String(type || 'announcement'),
        image_url ? String(image_url) : null,
        badge_text ? String(badge_text).trim() : null,
        startIso,
        endIso,
        activeVal,
        styleJson,
        createdAt
      );

    const created = await db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
    return res.status(201).json(normalizeAnnouncementRow(created));
  } catch (err) {
    console.error('Error creating announcement:', err);
    return res.status(500).json({ error: 'فشل إنشاء الإعلان' });
  }
});

app.put('/api/announcements/:id', async (req, res) => {
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: 'غير مصرح لك' });
  }
  const id = String(req.params.id || '').trim();
  try {
    const existing = await db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'الإعلان غير موجود' });
    }

    const body = req.body || {};
    const cleanTitle =
      body.title !== undefined ? String(body.title).trim() : String(existing.title || '');
    if (!cleanTitle) {
      return res.status(400).json({ error: 'عنوان الإعلان مطلوب' });
    }

    const nextDesc =
      body.description !== undefined
        ? body.description
          ? String(body.description).trim()
          : null
        : existing.description;
    const nextType = body.type ? String(body.type) : existing.type;
    const nextBadge =
      body.badge_text !== undefined
        ? body.badge_text
          ? String(body.badge_text).trim()
          : null
        : existing.badge_text;
    const nextImage =
      body.image_url !== undefined
        ? body.image_url
          ? String(body.image_url)
          : null
        : existing.image_url;
    const nextEndDate =
      body.end_date !== undefined
        ? normalizeIsoTimestampOrNull(body.end_date)
        : existing.end_date;
    const nextActive =
      body.is_active !== undefined ? toDbActiveFlag(body.is_active) : existing.is_active;
    const nextStyleJson =
      body.style_config !== undefined
        ? body.style_config === null
          ? null
          : JSON.stringify(body.style_config)
        : existing.style_json;

    await db
      .prepare(
        `UPDATE announcements
         SET title = ?, description = ?, type = ?, image_url = ?, badge_text = ?,
             end_date = ?, is_active = ?, style_json = ?
         WHERE id = ?`
      )
      .run(
        cleanTitle,
        nextDesc,
        nextType,
        nextImage,
        nextBadge,
        nextEndDate,
        nextActive,
        nextStyleJson,
        id
      );

    const updated = await db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
    return res.json(normalizeAnnouncementRow(updated));
  } catch (err) {
    console.error('Error updating announcement:', err);
    return res.status(500).json({ error: 'فشل تعديل الإعلان' });
  }
});

app.patch('/api/announcements/:id', async (req, res) => {
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: 'غير مصرح لك' });
  }
  const id = String(req.params.id || '').trim();
  const { is_active } = req.body || {};
  try {
    const existing = await db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'الإعلان غير موجود' });
    }
    const nextActive =
      is_active !== undefined
        ? toDbActiveFlag(is_active)
        : toDbActiveFlag(!Boolean(existing.is_active));

    await db.prepare('UPDATE announcements SET is_active = ? WHERE id = ?').run(nextActive, id);

    const updated = await db.prepare('SELECT * FROM announcements WHERE id = ?').get(id);
    return res.json(normalizeAnnouncementRow(updated));
  } catch (err) {
    console.error('Error updating announcement:', err);
    return res.status(500).json({ error: 'فشل تحديث الإعلان' });
  }
});

app.delete('/api/announcements/:id', async (req, res) => {
  if (!isAdminRequest(req)) {
    return res.status(403).json({ error: 'غير مصرح لك' });
  }
  const id = String(req.params.id || '').trim();
  try {
    const existing = await db.prepare('SELECT id FROM announcements WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'الإعلان غير موجود' });
    }
    await db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
    return res.json({ success: true, id });
  } catch (err) {
    console.error('Error deleting announcement:', err);
    return res.status(500).json({ error: 'فشل حذف الإعلان' });
  }
});

app.get('/api/audit-logs', async (_req, res) => {
  return res.json({ ok: true, logs: [] });
});

app.get('/api/specialties', async (_req, res) => {
  try {
    const rows = await db.prepare(`SELECT * FROM specialties ${orderByIdAsc()}`).all();
    return res.json({ ok: true, specialties: rows });
  } catch (err) {
    console.error('Error in GET /api/specialties:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Get specialties error' });
  }
});

app.post('/api/specialties', async (req, res) => {
  try {
    const body = req.body || {};
    const nameAr = String(body.name_ar ?? body.nameAr ?? body.name?.ar ?? '').trim();
    if (!nameAr) {
      return res.status(400).json({ ok: false, error: 'اسم التخصص بالعربية مطلوب' });
    }

    const nameEn = String(body.name_en ?? body.nameEn ?? body.name?.en ?? nameAr).trim();
    const descAr = String(
      body.description_ar ?? body.descriptionAr ?? body.description?.ar ?? 'تخصص طبي معتمد في المركز'
    ).trim();
    const descEn = String(
      body.description_en ?? body.descriptionEn ?? body.description?.en ?? 'Approved medical specialty'
    ).trim();
    const notes = String(body.notes ?? '').trim();

    const rawId = body.id ? String(body.id).trim() : '';
    const id = /^\d{3,}$/.test(rawId) ? rawId : await nextSequentialId('specialties');

    await db
      .prepare(
        `INSERT INTO specialties (id, name_ar, name_en, description_ar, description_en, notes)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(id, nameAr, nameEn, descAr, descEn, notes);

    await recordAuditLog({
      actorUsername: String(req.headers['x-actor-username'] || 'admin'),
      actorRole: String(req.headers['x-user-role'] || 'ADMIN'),
      action: 'CREATE_SPECIALTY',
      entityType: 'specialty',
      entityId: id,
      details: `إضافة تخصص طبي: ${nameAr}`,
    });

    const specialty = await db.prepare('SELECT * FROM specialties WHERE id = ?').get(id);
    return res.status(201).json({ ok: true, specialty });
  } catch (err) {
    console.error('Error in POST /api/specialties:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Create specialty error' });
  }
});

app.put('/api/specialties/:id', async (req, res) => {
  try {
    if (!isAdminRequest(req)) {
      return res.status(403).json({ ok: false, error: 'غير مخوّل لتعديل التخصصات الطبية' });
    }

    const specId = String(req.params.id || '').trim();
    if (!specId) {
      return res.status(400).json({ ok: false, error: 'معرف التخصص مطلوب' });
    }

    const existing = await db.prepare('SELECT * FROM specialties WHERE id = ?').get(specId);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'التخصص غير موجود' });
    }

    const body = req.body || {};
    const nameAr = String(
      body.name_ar ?? body.nameAr ?? body.name?.ar ?? existing.name_ar
    ).trim();
    if (!nameAr) {
      return res.status(400).json({ ok: false, error: 'اسم التخصص بالعربية مطلوب' });
    }

    const nameEn = String(
      body.name_en ?? body.nameEn ?? body.name?.en ?? existing.name_en ?? nameAr
    ).trim();
    const descAr = String(
      body.description_ar ?? body.descriptionAr ?? body.description?.ar ?? existing.description_ar ?? ''
    ).trim();
    const descEn = String(
      body.description_en ?? body.descriptionEn ?? body.description?.en ?? existing.description_en ?? ''
    ).trim();
    const notes =
      body.notes !== undefined ? String(body.notes).trim() : String(existing.notes ?? '');

    await db
      .prepare(
        `UPDATE specialties
         SET name_ar = ?, name_en = ?, description_ar = ?, description_en = ?, notes = ?
         WHERE id = ?`
      )
      .run(nameAr, nameEn, descAr, descEn, notes, specId);

    await recordAuditLog({
      actorUsername: String(req.headers['x-actor-username'] || 'admin'),
      actorRole: 'ADMIN',
      action: 'UPDATE_SPECIALTY',
      entityType: 'specialty',
      entityId: specId,
      details: `تعديل التخصص الطبي (${specId}): ${nameAr}`,
    });

    const specialty = await db.prepare('SELECT * FROM specialties WHERE id = ?').get(specId);
    return res.json({ ok: true, specialty });
  } catch (err) {
    console.error('Error in PUT /api/specialties/:id:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Update specialty error' });
  }
});

app.delete('/api/specialties/:id', async (req, res) => {
  try {
    if (!isAdminRequest(req)) {
      return res.status(403).json({ ok: false, error: 'غير مخوّل لحذف التخصصات الطبية' });
    }

    const specId = String(req.params.id || '').trim();
    if (!specId) {
      return res.status(400).json({ ok: false, error: 'معرف التخصص مطلوب' });
    }

    const existing = await db.prepare('SELECT * FROM specialties WHERE id = ?').get(specId);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'التخصص غير موجود' });
    }

    await db.prepare('DELETE FROM specialties WHERE id = ?').run(specId);

    await recordAuditLog({
      actorUsername: String(req.headers['x-actor-username'] || 'admin'),
      actorRole: 'ADMIN',
      action: 'DELETE_SPECIALTY',
      entityType: 'specialty',
      entityId: specId,
      details: `حذف التخصص الطبي (${specId}): ${existing.name_ar}`,
    });

    return res.json({ ok: true, deletedId: specId });
  } catch (err) {
    console.error('Error in DELETE /api/specialties/:id:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Delete specialty error' });
  }
});

app.get('/api/auth/admin-status', async (_req, res) => {
  try {
    const row = await db
      .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'ADMIN'")
      .get();
    return res.json({ ok: true, hasAdmin: Number(row?.count || 0) > 0 });
  } catch (err) {
    console.error('Error in GET /api/auth/admin-status:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Admin status error' });
  }
});

app.post('/api/auth/register-admin', async (req, res) => {
  try {
    const adminRow = await db
      .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'ADMIN'")
      .get();
    if (Number(adminRow?.count || 0) > 0) {
      return res.status(409).json({
        ok: false,
        message: 'يوجد حساب مدير عام مسجّل بالفعل لهذا المركز',
      });
    }

    const { username, password, fullNameAr, fullNameEn } = req.body || {};
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPass = String(password || '');
    const cleanAr = String(fullNameAr || cleanUser).trim();
    const cleanEn = String(fullNameEn || cleanAr).trim();

    if (!cleanUser || !cleanPass) {
      return res.status(400).json({ ok: false, message: 'اسم المستخدم وكلمة المرور مطلوبان' });
    }

    const existing = await db
      .prepare('SELECT id FROM users WHERE LOWER(TRIM(username)) = ?')
      .get(cleanUser);
    if (existing) {
      return res.status(409).json({ ok: false, message: 'اسم المستخدم مستخدم مسبقاً' });
    }

    const id = await nextSequentialId('users');
    await db
      .prepare(`
        INSERT INTO users (
          id, username, password, role, account_category,
          full_name_ar, full_name_en, specialty_id, doctor_id, staff_id, patient_id
        ) VALUES (?, ?, ?, 'ADMIN', 'ADMIN_ACCOUNT', ?, ?, NULL, NULL, NULL, NULL)
      `)
      .run(id, cleanUser, cleanPass, cleanAr, cleanEn);

    await recordAuditLog({
      actorUsername: cleanUser,
      actorRole: 'ADMIN',
      action: 'REGISTER_INITIAL_ADMIN',
      entityType: 'user',
      entityId: id,
      details: `إنشاء حساب المدير العام الأول: ${cleanAr}`,
    });

    return res.status(201).json({
      ok: true,
      session: {
        userId: id,
        username: cleanUser,
        role: 'ADMIN',
        fullName: { ar: cleanAr, en: cleanEn },
      },
    });
  } catch (err) {
    console.error('Error in POST /api/auth/register-admin:', err);
    return res.status(500).json({ ok: false, message: err?.message || 'Register admin error' });
  }
});

app.get('/api/bootstrap', async (_req, res) => {
  try {
    const specialties = await db.prepare('SELECT * FROM specialties').all();
    const doctors = await db.prepare(`SELECT * FROM doctors ${orderByCreatedOrId()}`).all();
    const receptionists = await db
      .prepare(`SELECT * FROM reception_staff ${orderByCreatedOrId()}`)
      .all();
    const nurses = await db
      .prepare(`SELECT * FROM nursing_staff ${orderByCreatedOrId()}`)
      .all();
    const patients = await getPatientsWithVisits();
    const financials = await db
      .prepare(`SELECT * FROM financial_records ${orderByIdDesc()}`)
      .all();
    const users = await db
      .prepare(
        `SELECT id, username, role, account_category, full_name_ar, full_name_en,
                specialty_id, doctor_id, staff_id, patient_id, created_at
         FROM users`
      )
      .all();

    return res.json({
      ok: true,
      specialties,
      doctors,
      receptionists,
      nurses,
      patients,
      financials,
      users,
    });
  } catch (err) {
    console.error('Error in GET /api/bootstrap:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Bootstrap error' });
  }
});

app.get('/api/doctors', async (_req, res) => {
  try {
    const rows = await db.prepare(`SELECT * FROM doctors ${orderByCreatedOrId()}`).all();
    return res.json({ ok: true, doctors: rows });
  } catch (err) {
    console.error('Error in GET /api/doctors:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Get doctors error' });
  }
});

app.post('/api/doctors', async (req, res) => {
  try {
    const body = req.body || {};
    const nameAr = String(body.name_ar ?? body.nameAr ?? body.name?.ar ?? '').trim();
    if (!nameAr) {
      return res.status(400).json({ ok: false, error: 'اسم الطبيب بالعربية مطلوب' });
    }

    const nameEn = String(body.name_en ?? body.nameEn ?? body.name?.en ?? nameAr).trim();
    const specialtyId = String(body.specialty_id ?? body.specialtyId ?? 'dentistry').trim();
    const titleAr = String(body.title_ar ?? body.titleAr ?? body.title?.ar ?? 'طبيب اختصاصي').trim();
    const titleEn = String(body.title_en ?? body.titleEn ?? body.title?.en ?? 'Specialist').trim();
    const scheduleAr = String(
      body.schedule_ar ?? body.scheduleAr ?? body.schedule?.ar ?? 'يومياً (9 ص - 5 م)'
    ).trim();
    const scheduleEn = String(
      body.schedule_en ?? body.scheduleEn ?? body.schedule?.en ?? 'Daily (9 AM - 5 PM)'
    ).trim();
    const phone = String(body.phone ?? '—').trim() || '—';
    const status = String(body.status ?? 'AVAILABLE').trim() || 'AVAILABLE';

    const rawId = body.id ? String(body.id).trim() : '';
    const id = /^\d{3,}$/.test(rawId) ? rawId : await nextSequentialId('doctors');

    const rawUsername = String(body.username || '')
      .trim()
      .toLowerCase();
    const username = rawUsername || `doc_${id}_${Date.now().toString(36).slice(-4)}`;

    await db
      .prepare(`
        INSERT INTO doctors (
          id, username, name_ar, name_en, specialty_id,
          title_ar, title_en, schedule_ar, schedule_en, phone, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        id,
        username,
        nameAr,
        nameEn,
        specialtyId,
        titleAr,
        titleEn,
        scheduleAr,
        scheduleEn,
        phone,
        status
      );

    await recordAuditLog({
      actorUsername: String(req.headers['x-actor-username'] || 'admin'),
      actorRole: String(req.headers['x-user-role'] || 'ADMIN'),
      action: 'CREATE_DOCTOR',
      entityType: 'doctor',
      entityId: id,
      details: `إضافة طبيب: ${nameAr} (${specialtyId})`,
    });

    const doctor = await db.prepare('SELECT * FROM doctors WHERE id = ?').get(id);
    return res.status(201).json({ ok: true, doctor });
  } catch (err) {
    console.error('Error in POST /api/doctors:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Create doctor error' });
  }
});

app.patch('/api/doctors/:id', async (req, res) => {
  try {
    const docId = String(req.params.id || '').trim();
    const existing = await db.prepare('SELECT * FROM doctors WHERE id = ?').get(docId);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'الطبيب غير موجود' });
    }

    const body = req.body || {};
    const nextScheduleAr =
      body.schedule_ar ?? body.schedule?.ar ?? body.schedule ?? existing.schedule_ar;
    const nextScheduleEn =
      body.schedule_en ?? body.schedule?.en ?? body.schedule ?? existing.schedule_en;
    const nextStatus = body.status ? String(body.status) : existing.status;

    await db
      .prepare(`
        UPDATE doctors
        SET schedule_ar = ?, schedule_en = ?, status = ?
        WHERE id = ?
      `)
      .run(String(nextScheduleAr), String(nextScheduleEn), nextStatus, docId);

    await recordAuditLog({
      actorUsername: String(req.headers['x-actor-username'] || 'admin'),
      actorRole: String(req.headers['x-user-role'] || 'ADMIN'),
      action: 'UPDATE_DOCTOR_SCHEDULE',
      entityType: 'doctor',
      entityId: docId,
      details: `تحديث جدول دوام الطبيب (${existing.name_ar}): ${nextScheduleAr}`,
    });

    const updated = await db.prepare('SELECT * FROM doctors WHERE id = ?').get(docId);
    return res.json({ ok: true, doctor: updated });
  } catch (err) {
    console.error('Error in PATCH /api/doctors/:id:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Update doctor error' });
  }
});

app.delete('/api/doctors/:id', async (req, res) => {
  try {
    if (!isAdminRequest(req)) {
      return res.status(403).json({ ok: false, error: 'غير مخوّل لحذف الأطباء' });
    }

    const docId = String(req.params.id || '').trim();
    if (!docId) {
      return res.status(400).json({ ok: false, error: 'معرف الطبيب مطلوب' });
    }

    const existing = await db.prepare('SELECT * FROM doctors WHERE id = ?').get(docId);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'الطبيب غير موجود' });
    }

    await db.prepare('DELETE FROM users WHERE doctor_id = ?').run(docId);
    await db.prepare('DELETE FROM doctors WHERE id = ?').run(docId);

    await recordAuditLog({
      actorUsername: String(req.headers['x-actor-username'] || 'admin'),
      actorRole: 'ADMIN',
      action: 'DELETE_DOCTOR',
      entityType: 'doctor',
      entityId: docId,
      details: `حذف الطبيب (${docId}): ${existing.name_ar}`,
    });

    return res.json({ ok: true, deletedId: docId });
  } catch (err) {
    console.error('Error in DELETE /api/doctors/:id:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Delete doctor error' });
  }
});

app.get('/api/patients', async (_req, res) => {
  try {
    return res.json({ ok: true, patients: await getPatientsWithVisits() });
  } catch (err) {
    console.error('Error in GET /api/patients:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Get patients error' });
  }
});

app.post('/api/patients', async (req, res) => {
  try {
    const body = req.body || {};
    const fullName = String(body.fullName ?? body.full_name ?? '').trim();

    if (!fullName) {
      return res.status(400).json({ ok: false, error: 'اسم المريض مطلوب' });
    }

    const rawId = body.id ? String(body.id).trim() : '';
    const isSequentialId = /^\d{3,}$/.test(rawId);
    const id = isSequentialId ? rawId : await nextSequentialId('patients');

    const age = Number(body.age) || 0;
    const phone = String(body.phone ?? '').trim();
    const specialtyId = String(body.specialtyId ?? body.specialty_id ?? 'dentistry');
    const assignedDoctorId = body.assignedDoctorId ?? body.assigned_doctor_id ?? null;
    const registeredByUsername =
      body.registeredByUsername ?? body.registered_by_username ?? null;
    const symptoms = String(body.symptoms ?? '').trim();
    const priority = String(body.priority || 'ROUTINE');
    const journeyStage = String(body.journeyStage ?? body.journey_stage ?? 'BOOKED');
    const createdAt = String(
      body.createdAt ?? body.created_at ?? new Date().toISOString().slice(0, 10)
    );
    const vitalsJson = body.vitals ? JSON.stringify(body.vitals) : null;

    await db
      .prepare(`
        INSERT INTO patients (
          id, full_name, age, phone, specialty_id, assigned_doctor_id,
          registered_by_username, symptoms, priority, journey_stage, vitals_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          full_name = excluded.full_name,
          age = excluded.age,
          phone = excluded.phone,
          specialty_id = excluded.specialty_id,
          assigned_doctor_id = excluded.assigned_doctor_id,
          registered_by_username = excluded.registered_by_username,
          symptoms = excluded.symptoms,
          priority = excluded.priority,
          journey_stage = excluded.journey_stage,
          vitals_json = excluded.vitals_json,
          created_at = excluded.created_at
      `)
      .run(
        id,
        fullName,
        age,
        phone,
        specialtyId,
        assignedDoctorId,
        registeredByUsername,
        symptoms,
        priority,
        journeyStage,
        vitalsJson,
        createdAt
      );

    if (Array.isArray(body.visits) && body.visits.length > 0) {
      await syncPatientVisitsToTable(id, specialtyId, body.doctorName, body.visits);
    }

    await recordAuditLog({
      actorUsername: registeredByUsername || 'reception_or_guest',
      actorRole: 'CLINICAL',
      action: 'SAVE_PATIENT',
      entityType: 'patient',
      entityId: id,
      details: `تسجيل/تحديث ملف المريض: ${fullName} (${priority})`,
    });

    const allPatients = await getPatientsWithVisits();
    const saved = allPatients.find((p) => p.id === id) || null;
    return res.status(201).json({ ok: true, patient: saved });
  } catch (err) {
    console.error('Error in POST /api/patients:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Save patient error' });
  }
});

app.patch('/api/patients/:id', async (req, res) => {
  try {
    const patientId = String(req.params.id || '').trim();
    if (!patientId) {
      return res.status(400).json({ ok: false, error: 'معرف المريض مطلوب' });
    }

    const existing = await db.prepare('SELECT * FROM patients WHERE id = ?').get(patientId);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'المريض غير موجود في قاعدة البيانات' });
    }

    const body = req.body || {};
    const nextFullName =
      body.fullName !== undefined || body.full_name !== undefined
        ? String(body.fullName ?? body.full_name).trim()
        : existing.full_name;
    const nextAge = body.age !== undefined ? Number(body.age) || 0 : existing.age;
    const nextPhone = body.phone !== undefined ? String(body.phone).trim() : existing.phone;
    const nextSpecialtyId =
      body.specialtyId !== undefined || body.specialty_id !== undefined
        ? String(body.specialtyId ?? body.specialty_id)
        : existing.specialty_id;
    const nextAssignedDoctorId =
      body.assignedDoctorId !== undefined || body.assigned_doctor_id !== undefined
        ? body.assignedDoctorId ?? body.assigned_doctor_id ?? null
        : existing.assigned_doctor_id;
    const nextSymptoms =
      body.symptoms !== undefined ? String(body.symptoms).trim() : existing.symptoms;
    const nextPriority =
      body.priority !== undefined ? String(body.priority) : existing.priority;
    const nextJourneyStage =
      body.journeyStage !== undefined || body.journey_stage !== undefined
        ? String(body.journeyStage ?? body.journey_stage)
        : existing.journey_stage;
    const nextVitalsJson =
      body.vitals !== undefined ? JSON.stringify(body.vitals) : existing.vitals_json;

    await db
      .prepare(`
        UPDATE patients SET
          full_name = ?,
          age = ?,
          phone = ?,
          specialty_id = ?,
          assigned_doctor_id = ?,
          symptoms = ?,
          priority = ?,
          journey_stage = ?,
          vitals_json = ?
        WHERE id = ?
      `)
      .run(
        nextFullName,
        nextAge,
        nextPhone,
        nextSpecialtyId,
        nextAssignedDoctorId,
        nextSymptoms,
        nextPriority,
        nextJourneyStage,
        nextVitalsJson,
        patientId
      );

    if (Array.isArray(body.visits) && body.visits.length > 0) {
      await syncPatientVisitsToTable(patientId, nextSpecialtyId, body.doctorName, body.visits);
    }

    await recordAuditLog({
      actorUsername: String(req.headers['x-actor-username'] || 'staff'),
      actorRole: String(req.headers['x-user-role'] || 'CLINICAL'),
      action: 'UPDATE_PATIENT',
      entityType: 'patient',
      entityId: patientId,
      details: `تحديث حالة المريض (${nextFullName}) إلى المرحلة: ${nextJourneyStage}`,
    });

    const allPatients = await getPatientsWithVisits();
    const updated = allPatients.find((p) => p.id === patientId) || null;
    return res.json({ ok: true, patient: updated });
  } catch (err) {
    console.error('Error in PATCH /api/patients/:id:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Update patient error' });
  }
});

app.delete('/api/patients/:id', async (req, res) => {
  try {
    const patientId = String(req.params.id || '').trim();
    if (!patientId) {
      return res.status(400).json({ ok: false, error: 'معرف المريض مطلوب' });
    }

    await db.prepare('DELETE FROM patients WHERE id = ?').run(patientId);
    await recordAuditLog({
      actorUsername: String(req.headers['x-actor-username'] || 'admin'),
      actorRole: String(req.headers['x-user-role'] || 'ADMIN'),
      action: 'DELETE_PATIENT',
      entityType: 'patient',
      entityId: patientId,
      details: `حذف سجل المريض رقم ${patientId}`,
    });
    return res.json({ ok: true, deletedId: patientId });
  } catch (err) {
    console.error('Error in DELETE /api/patients/:id:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Delete patient error' });
  }
});

app.get('/api/financials', async (req, res) => {
  try {
    const doctorId = req.query.doctorId ? String(req.query.doctorId) : null;
    const rows = doctorId
      ? await db
          .prepare(`SELECT * FROM financial_records WHERE doctor_id = ? ${orderByIdDesc()}`)
          .all(doctorId)
      : await db.prepare(`SELECT * FROM financial_records ${orderByIdDesc()}`).all();
    return res.json({ ok: true, financials: rows });
  } catch (err) {
    console.error('Error in GET /api/financials:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Get financials error' });
  }
});

app.post('/api/financials', async (req, res) => {
  try {
    const {
      id,
      date,
      patientName,
      specialtyName,
      type = 'CONSULTATION_INCOME',
      amount,
      status = 'PAID',
      doctorId = null,
      doctorName = null,
    } = req.body || {};

    if (!patientName || amount === undefined || Number.isNaN(Number(amount))) {
      return res.status(400).json({ ok: false, error: 'البيان والمبلغ مطلوبان' });
    }

    const rawId = id ? String(id).trim() : '';
    const recordId = /^\d{3,}$/.test(rawId)
      ? rawId
      : await nextSequentialId('financial_records');
    const recordDate = date || new Date().toISOString().slice(0, 10);
    const specLabel = specialtyName || 'عام';

    await db
      .prepare(
        `INSERT INTO financial_records (
          id, date, patient_name, specialty_name, type, amount, status, doctor_id, doctor_name
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        recordId,
        recordDate,
        String(patientName).trim(),
        String(specLabel).trim(),
        String(type),
        Number(amount),
        String(status),
        doctorId || null,
        doctorName || null
      );

    await recordAuditLog({
      actorUsername: String(req.headers['x-actor-username'] || 'admin_or_reception'),
      actorRole: String(req.headers['x-user-role'] || 'FINANCE'),
      action: 'CREATE_FINANCIAL_RECORD',
      entityType: 'financial',
      entityId: recordId,
      details: `${type}: ${patientName} (${Number(amount)})`,
    });

    return res.status(201).json({
      ok: true,
      record: {
        id: recordId,
        date: recordDate,
        patientName: String(patientName).trim(),
        specialtyName: String(specLabel).trim(),
        type,
        amount: Number(amount),
        status,
        doctorId: doctorId || null,
        doctorName: doctorName || null,
      },
    });
  } catch (err) {
    console.error('Error in POST /api/financials:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Create financial error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password, expectedRole } = req.body || {};
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPass = String(password || '');
    const validRoles = ['PATIENT', 'NURSE', 'RECEPTIONIST', 'DOCTOR', 'ADMIN'];

    if (!cleanUser || !cleanPass) {
      return res.status(400).json({
        ok: false,
        error: 'يرجى إدخال اسم المستخدم وكلمة المرور',
      });
    }

    const user = await db
      .prepare('SELECT * FROM users WHERE LOWER(TRIM(username)) = ? AND password = ?')
      .get(cleanUser, cleanPass);

    if (!user) {
      return res.status(401).json({
        ok: false,
        error: 'اسم المستخدم أو كلمة المرور غير صحيحة',
      });
    }

    if (expectedRole && validRoles.includes(expectedRole) && user.role !== expectedRole) {
      return res.status(403).json({
        ok: false,
        error: `هذا الحساب مسجل كـ (${user.role}) ولا يُسمح له بالدخول من بوابة (${expectedRole})`,
      });
    }

    await recordAuditLog({
      actorUsername: user.username,
      actorRole: user.role,
      action: 'LOGIN',
      entityType: 'session',
      entityId: user.id,
      details: `تسجيل دخول عبر بوابة ${expectedRole || user.role}`,
    });

    return res.json({
      ok: true,
      session: {
        userId: user.id,
        username: user.username,
        role: user.role,
        accountRole: user.role,
        fullName: {
          ar: user.full_name_ar,
          en: user.full_name_en,
        },
        specialtyId: user.specialty_id,
        doctorId: user.doctor_id,
        staffId: user.staff_id,
        patientId: user.patient_id,
      },
    });
  } catch (err) {
    console.error('Error in POST /api/auth/login:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Login error' });
  }
});

app.get('/api/users', async (_req, res) => {
  try {
    const rows = await db
      .prepare(
        `SELECT id, username, role, account_category, full_name_ar, full_name_en,
                specialty_id, doctor_id, staff_id, patient_id, created_at
         FROM users ${orderByCreatedOrId()}`
      )
      .all();
    return res.json({ ok: true, users: rows });
  } catch (err) {
    console.error('Error in GET /api/users:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Get users error' });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const {
      username,
      password,
      role = 'DOCTOR',
      fullName,
      specialtyId = null,
      doctorId = null,
      staffId = null,
      patientId = null,
      phone = '—',
      schedule = 'يومياً (9 ص - 5 م)',
      shift = 'MORNING',
    } = req.body || {};

    const cleanUsername = String(username || '').trim().toLowerCase();
    const cleanPassword = String(password || '');
    const fullNameAr = String(
      typeof fullName === 'string' ? fullName : fullName?.ar || fullName?.en || cleanUsername
    ).trim();
    const fullNameEn = String(
      typeof fullName === 'string' ? fullName : fullName?.en || fullName?.ar || fullNameAr
    ).trim();

    if (!cleanUsername || !cleanPassword) {
      return res.status(400).json({
        ok: false,
        error: 'اسم المستخدم وكلمة المرور مطلوبان',
      });
    }

    const existing = await db
      .prepare('SELECT id FROM users WHERE LOWER(TRIM(username)) = ?')
      .get(cleanUsername);

    if (existing) {
      return res.status(409).json({
        ok: false,
        error: 'اسم المستخدم مستخدم مسبقاً',
      });
    }

    const safeRole = String(role || 'DOCTOR').toUpperCase();
    const id = await nextSequentialId('users');
    let resolvedDoctorId = doctorId || null;
    let resolvedStaffId = staffId || null;
    const resolvedSpecialtyId = safeRole === 'DOCTOR' ? specialtyId || 'dentistry' : null;
    const cleanPhone = String(phone || '—').trim() || '—';

    if (safeRole === 'DOCTOR') {
      resolvedDoctorId = resolvedDoctorId || (await nextSequentialId('doctors'));
      await db
        .prepare(`
          INSERT INTO doctors (
            id, username, name_ar, name_en, specialty_id, title_ar, title_en,
            schedule_ar, schedule_en, phone, status
          ) VALUES (?, ?, ?, ?, ?, 'طبيب اختصاصي', 'Specialist', ?, ?, ?, 'AVAILABLE')
          ON CONFLICT(id) DO UPDATE SET
            username = excluded.username,
            name_ar = excluded.name_ar,
            name_en = excluded.name_en,
            specialty_id = excluded.specialty_id,
            schedule_ar = excluded.schedule_ar,
            schedule_en = excluded.schedule_en,
            phone = excluded.phone,
            status = excluded.status
        `)
        .run(
          resolvedDoctorId,
          cleanUsername,
          fullNameAr,
          fullNameEn,
          resolvedSpecialtyId,
          String(schedule || 'يومياً (9 ص - 5 م)'),
          String(schedule || 'Daily (9 AM - 5 PM)'),
          cleanPhone
        );
    } else if (safeRole === 'RECEPTIONIST') {
      resolvedStaffId = resolvedStaffId || (await nextSequentialId('reception_staff'));
      await db
        .prepare(`
          INSERT INTO reception_staff (
            id, username, name_ar, name_en, phone, shift
          ) VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            username = excluded.username,
            name_ar = excluded.name_ar,
            name_en = excluded.name_en,
            phone = excluded.phone,
            shift = excluded.shift
        `)
        .run(
          resolvedStaffId,
          cleanUsername,
          fullNameAr,
          fullNameEn,
          cleanPhone,
          String(shift || 'MORNING')
        );
    } else if (safeRole === 'NURSE') {
      resolvedStaffId = resolvedStaffId || (await nextSequentialId('nursing_staff'));
      await db
        .prepare(`
          INSERT INTO nursing_staff (
            id, username, name_ar, name_en, phone, shift
          ) VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            username = excluded.username,
            name_ar = excluded.name_ar,
            name_en = excluded.name_en,
            phone = excluded.phone,
            shift = excluded.shift
        `)
        .run(
          resolvedStaffId,
          cleanUsername,
          fullNameAr,
          fullNameEn,
          cleanPhone,
          String(shift || 'MORNING')
        );
    }

    const categoryMap = {
      ADMIN: 'ADMIN_ACCOUNT',
      DOCTOR: 'DOCTOR_ACCOUNT',
      NURSE: 'STAFF_ACCOUNT',
      RECEPTIONIST: 'STAFF_ACCOUNT',
      PATIENT: 'PATIENT_ACCOUNT',
    };
    const accountCategory = categoryMap[safeRole] || 'STAFF_ACCOUNT';

    await db
      .prepare(
        `INSERT INTO users (
          id, username, password, role, account_category,
          full_name_ar, full_name_en, specialty_id, doctor_id, staff_id, patient_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        cleanUsername,
        cleanPassword,
        safeRole,
        accountCategory,
        fullNameAr,
        fullNameEn,
        resolvedSpecialtyId,
        resolvedDoctorId,
        resolvedStaffId,
        patientId
      );

    await recordAuditLog({
      actorUsername: String(req.headers['x-actor-username'] || 'admin'),
      actorRole: 'ADMIN',
      action: 'CREATE_USER',
      entityType: 'user',
      entityId: id,
      details: `إضافة حساب (${safeRole}): ${fullNameAr} (${cleanUsername})`,
    });

    return res.status(201).json({
      ok: true,
      id,
      account: {
        id,
        username: cleanUsername,
        role: safeRole,
        fullName: { ar: fullNameAr, en: fullNameEn },
        specialtyId: resolvedSpecialtyId,
        doctorId: resolvedDoctorId,
        staffId: resolvedStaffId,
        patientId,
      },
    });
  } catch (err) {
    console.error('Error in POST /api/users:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Create user error' });
  }
});

app.get('/api/collections/:name', async (req, res) => {
  try {
    const name = String(req.params.name || '').trim();
    if (!ALLOWED_COLLECTIONS.has(name)) {
      return res.status(400).json({ ok: false, error: 'Invalid collection name' });
    }
    const row = await db
      .prepare('SELECT payload_json, updated_at FROM app_collections WHERE collection_name = ?')
      .get(name);
    return res.json({
      ok: true,
      collection: name,
      payload: row ? parseJsonSafe(row.payload_json, null) : null,
      updatedAt: row?.updated_at || null,
    });
  } catch (err) {
    console.error('Error in GET /api/collections/:name:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Get collection error' });
  }
});

app.put('/api/collections/:name', async (req, res) => {
  try {
    const name = String(req.params.name || '').trim();
    if (!ALLOWED_COLLECTIONS.has(name)) {
      return res.status(400).json({ ok: false, error: 'Invalid collection name' });
    }
    const payload = req.body?.payload ?? null;
    const payloadJson = JSON.stringify(payload);
    const nowIso = new Date().toISOString();

    await db
      .prepare(`
        INSERT INTO app_collections (collection_name, payload_json, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(collection_name) DO UPDATE SET
          payload_json = excluded.payload_json,
          updated_at = excluded.updated_at
      `)
      .run(name, payloadJson, nowIso);

    return res.json({ ok: true, collection: name, updatedAt: nowIso });
  } catch (err) {
    console.error('Error in PUT /api/collections/:name:', err);
    return res.status(500).json({ ok: false, error: err?.message || 'Save collection error' });
  }
});

app.post('/api/payments/shamcash/webhook', (req, res) => {
  const {
    bookingId,
    patientName,
    transactionId,
    amount = 100,
    accountId = 'e4578dbcdba133679529c448c2ef335b',
    status = 'PAID',
  } = req.body || {};

  if (accountId !== 'e4578dbcdba133679529c448c2ef335b') {
    return res.status(400).json({ ok: false, error: 'Invalid ShamCash account ID' });
  }

  const payload = {
    bookingId: bookingId || null,
    patientName: patientName || 'مريض',
    transactionId: transactionId || `SC-${Date.now()}`,
    amount: Number(amount) || 100,
    currency: 'SYP',
    accountId,
    status,
    confirmedAt: new Date().toISOString(),
  };

  return res.json({
    ok: true,
    message: 'ShamCash payment notification received and booking confirmed',
    data: payload,
  });
});

app.get('/api/:collection', async (req, res) => {
  try {
    const collection = String(req.params.collection || '').trim();
    if (!ALLOWED_COLLECTIONS.has(collection)) {
      return res.status(404).json({ ok: false, error: 'Not found' });
    }

    const row = await db
      .prepare('SELECT payload_json, updated_at FROM app_collections WHERE collection_name = ?')
      .get(collection);

    if (!row) {
      return res.json({ ok: true, collection, data: null });
    }

    return res.json({
      ok: true,
      collection,
      updatedAt: row.updated_at,
      data: parseJsonSafe(row.payload_json, null),
    });
  } catch (err) {
    console.error(`Error in GET /api/${req.params.collection}:`, err);
    return res.status(500).json({ ok: false, error: err?.message || 'Collection read error' });
  }
});

app.post('/api/:collection', async (req, res) => {
  try {
    const collection = String(req.params.collection || '').trim();
    if (!ALLOWED_COLLECTIONS.has(collection)) {
      return res.status(404).json({ ok: false, error: 'Not found' });
    }

    const body = req.body || {};
    const payload = body.data !== undefined ? body.data : body;
    const serialized = JSON.stringify(payload ?? null);
    const updatedAt = String(body.updatedAt || new Date().toISOString());

    await db
      .prepare(`
        INSERT INTO app_collections (collection_name, payload_json, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(collection_name) DO UPDATE SET
          payload_json = excluded.payload_json,
          updated_at = excluded.updated_at
      `)
      .run(collection, serialized, updatedAt);

    return res.json({ ok: true, collection, updatedAt });
  } catch (err) {
    console.error(`Error in POST /api/${req.params.collection}:`, err);
    return res.status(500).json({ ok: false, error: err?.message || 'Collection write error' });
  }
});

app.use((_req, res) => {
  return res.status(404).json({ ok: false, error: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
