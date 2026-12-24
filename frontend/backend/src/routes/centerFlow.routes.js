import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';

const router = Router();

const ALLOWED_ID_TABLES = new Set(['audit_logs', 'visits', 'doctor_time_off']);
let idCountersReady = false;

async function ensureIdCountersTable() {
  if (idCountersReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS id_counters (
        table_name TEXT PRIMARY KEY,
        last_seq INTEGER NOT NULL DEFAULT 0
      )`
    )
    .run();
  idCountersReady = true;
}

async function getNextSequentialId(tableName, prefix = '') {
  if (!ALLOWED_ID_TABLES.has(tableName)) {
    throw new Error(`INVALID_ID_COUNTER_TABLE: ${tableName}`);
  }

  await ensureIdCountersTable();

  const existing = await (
    await db.prepare('SELECT last_seq FROM id_counters WHERE table_name = ?')
  ).get(tableName);

  let nextSeq = 1;
  if (existing) {
    nextSeq = Number(existing.last_seq || 0) + 1;
    await db
      .prepare('UPDATE id_counters SET last_seq = ? WHERE table_name = ?')
      .run(nextSeq, tableName);
  } else {
    const rows = await (await db.prepare(`SELECT id FROM ${tableName}`)).all();
    const maxExisting = rows.reduce((max, row) => {
      const match = String(row?.id ?? '').match(/(\d+)$/);
      const num = match ? Number(match[1]) : 0;
      return Number.isFinite(num) && num > max ? num : max;
    }, 0);
    nextSeq = maxExisting + 1;
    await db
      .prepare('INSERT INTO id_counters (table_name, last_seq) VALUES (?, ?)')
      .run(tableName, nextSeq);
  }

  const formatted = String(nextSeq).padStart(3, '0');
  return prefix ? `${prefix}${formatted}` : formatted;
}

async function writeAuditLog({
  actorId,
  actorRole,
  action,
  entityType,
  entityId,
  beforeData = null,
  afterData = null,
}) {
  const logId = await getNextSequentialId('audit_logs');
  const stmt = await db.prepare(
    `INSERT INTO audit_logs
      (id, actor_username, actor_role, action, entity_type, entity_id, details)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  await stmt.run(
    logId,
    actorId ?? 'system',
    actorRole || 'SYSTEM',
    action,
    entityType,
    String(entityId),
    JSON.stringify({ before: beforeData, after: afterData })
  );
}

async function getVisitById(id) {
  return (await db.prepare('SELECT * FROM visits WHERE id = ?')).get(id);
}

async function getVisitByQr(qrToken) {
  return (await db.prepare('SELECT * FROM visits WHERE qr_token = ?')).get(qrToken);
}

export function createCenterFlowRouter(options = {}) {
  const {
    requireAuth = (_req, _res, next) => next(),
    requireRole = () => (_req, _res, next) => next(),
    onDepositConfirmed,
    onCheckedIn,
  } = options;

  const flowRouter = Router();

  flowRouter.post('/appointments', async (req, res) => {
    const b = req.body || {};
    const patientId = b.patientId ?? b.patient_id;
    const doctorId = b.doctorId ?? b.doctor_id;
    const appointmentDate = b.appointmentDate ?? b.date;
    const appointmentTime = b.appointmentTime ?? b.visit_time;
    const specialtyId = b.specialtyId ?? b.specialty_id ?? 'general';
    const doctorName = b.doctorName ?? b.doctor_name ?? '';
    const diagnosis = b.diagnosis ?? '';
    const notes = b.notes ?? '';

    if (!patientId || !doctorId || !appointmentDate || !appointmentTime) {
      return res.status(400).json({ error: 'MISSING_BOOKING_FIELDS' });
    }

    try {
      const leaveStmt = await db.prepare(
        `SELECT id, start_date, end_date, reason FROM doctor_time_off
         WHERE doctor_id = ? AND start_date <= ? AND end_date >= ? LIMIT 1`
      );
      const leaves = await leaveStmt.all(doctorId, appointmentDate, appointmentDate);
      if (leaves?.length) {
        return res.status(409).json({ error: 'DOCTOR_ON_LEAVE', time_off: leaves[0] });
      }

      const id = await getNextSequentialId('visits');
      const qrToken = `RSMC-${crypto.randomBytes(16).toString('hex')}`;

      const ins = await db.prepare(
        `INSERT INTO visits
          (id, patient_id, specialty_id, doctor_id, doctor_name, diagnosis, notes, date, visit_time, status, deposit_status, qr_token)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'BOOKED', 'PENDING', ?)`
      );
      await ins.run(
        id,
        patientId,
        specialtyId,
        doctorId,
        doctorName,
        diagnosis,
        notes,
        appointmentDate,
        appointmentTime,
        qrToken
      );

      const visit = await getVisitById(id);
      await writeAuditLog({
        actorId: req.user?.username || req.user?.id || patientId,
        actorRole: req.user?.role || 'PATIENT',
        action: 'APPOINTMENT_CREATED',
        entityType: 'visit',
        entityId: id,
        afterData: visit,
      });

      return res.status(201).json({ visit, appointment: visit });
    } catch (err) {
      const msg = String(err?.message || '');
      if (
        err?.code === '23505' ||
        msg.includes('UNIQUE constraint failed') ||
        msg.includes('uq_doctor_slot_active')
      ) {
        return res.status(409).json({ error: 'SLOT_ALREADY_BOOKED' });
      }
      console.error('create appointment error:', err);
      return res.status(500).json({ error: 'INTERNAL_SERVER_ERROR' });
    }
  });

  flowRouter.post('/appointments/:id/payment-proof', async (req, res) => {
    const { id } = req.params;
    const shamcashTxRef = req.body?.shamcashTxRef ?? req.body?.shamcash_tx_ref ?? null;
    const receiptUrl = req.body?.receiptUrl ?? req.body?.receipt_url ?? null;
    if (!shamcashTxRef && !receiptUrl) {
      return res.status(400).json({ error: 'PROOF_REQUIRED' });
    }

    const before = await getVisitById(id);
    if (!before) return res.status(404).json({ error: 'APPOINTMENT_NOT_FOUND' });

    const qrToken = before.qr_token || `RSMC-${crypto.randomBytes(16).toString('hex')}`;
    const upd = await db.prepare(
      `UPDATE visits
       SET shamcash_tx_ref = COALESCE(?, shamcash_tx_ref),
           receipt_url = COALESCE(?, receipt_url),
           deposit_status = 'UNDER_REVIEW',
           qr_token = ?
       WHERE id = ?`
    );
    await upd.run(shamcashTxRef, receiptUrl, qrToken, id);

    const updated = await getVisitById(id);
    await writeAuditLog({
      actorId: req.user?.username || req.user?.id || 'patient',
      actorRole: req.user?.role || 'PATIENT',
      action: 'PAYMENT_PROOF_SUBMITTED',
      entityType: 'visit',
      entityId: id,
      beforeData: { deposit_status: before.deposit_status, shamcash_tx_ref: before.shamcash_tx_ref },
      afterData: { deposit_status: 'UNDER_REVIEW', shamcash_tx_ref: updated.shamcash_tx_ref },
    });

    return res.json({ visit: updated, appointment: updated });
  });

  flowRouter.patch(
    '/appointments/:id/payment-review',
    requireAuth,
    requireRole('ADMIN', 'RECEPTIONIST'),
    async (req, res) => {
      const { id } = req.params;
      const { decision } = req.body || {};
      if (!['CONFIRMED', 'REJECTED'].includes(decision)) {
        return res.status(400).json({ error: 'INVALID_DECISION' });
      }

      const before = await getVisitById(id);
      if (!before) return res.status(404).json({ error: 'APPOINTMENT_NOT_FOUND' });

      const qrToken =
        decision === 'CONFIRMED'
          ? before.qr_token || `RSMC-${crypto.randomBytes(16).toString('hex')}`
          : before.qr_token;
      const nextStatus = decision === 'CONFIRMED' ? 'CONFIRMED' : before.status;

      const upd = await db.prepare(
        `UPDATE visits SET deposit_status = ?, status = ?, qr_token = ? WHERE id = ?`
      );
      await upd.run(decision, nextStatus, qrToken, id);

      const updated = await getVisitById(id);
      await writeAuditLog({
        actorId: req.user?.username || req.user?.id || 'reception',
        actorRole: req.user?.role || 'RECEPTIONIST',
        action: decision === 'CONFIRMED' ? 'DEPOSIT_CONFIRMED' : 'DEPOSIT_REJECTED',
        entityType: 'visit',
        entityId: id,
        beforeData: { deposit_status: before.deposit_status, qr_token: before.qr_token },
        afterData: { deposit_status: decision, qr_token: qrToken },
      });

      if (decision === 'CONFIRMED' && typeof onDepositConfirmed === 'function') {
        Promise.resolve(onDepositConfirmed(updated)).catch((e) =>
          console.error('push hook failed:', e)
        );
      }

      return res.json({ visit: updated, appointment: updated });
    }
  );

  flowRouter.post(
    '/reception/check-in-qr',
    requireAuth,
    requireRole('ADMIN', 'RECEPTIONIST'),
    async (req, res) => {
      const qrToken = req.body?.qrToken ?? req.body?.qr_token;
      if (!qrToken) return res.status(400).json({ error: 'QR_TOKEN_REQUIRED' });

      const appt = await getVisitByQr(qrToken);
      if (!appt) return res.status(404).json({ error: 'INVALID_QR_TOKEN' });
      if (appt.deposit_status !== 'CONFIRMED')
        return res.status(409).json({ error: 'DEPOSIT_NOT_CONFIRMED' });
      if (appt.checked_in_at)
        return res
          .status(409)
          .json({ error: 'ALREADY_CHECKED_IN', visit: appt, appointment: appt });

      const checkedInAt = new Date().toISOString();
      const upd = await db.prepare(
        `UPDATE visits SET status = 'CHECKED_IN', checked_in_at = ? WHERE id = ?`
      );
      await upd.run(checkedInAt, appt.id);

      const updated = await getVisitById(appt.id);
      await writeAuditLog({
        actorId: req.user?.username || req.user?.id || 'reception',
        actorRole: req.user?.role || 'RECEPTIONIST',
        action: 'CHECKED_IN_VIA_QR',
        entityType: 'visit',
        entityId: appt.id,
        beforeData: { status: appt.status, checked_in_at: appt.checked_in_at },
        afterData: { status: 'CHECKED_IN', checked_in_at: updated.checked_in_at },
      });

      if (typeof onCheckedIn === 'function') {
        Promise.resolve(onCheckedIn(updated)).catch((e) =>
          console.error('checkin hook failed:', e)
        );
      }

      return res.json({ visit: updated, appointment: updated });
    }
  );

  flowRouter.patch('/visits/:id/follow-up', async (req, res) => {
    const { id } = req.params;
    const followUpDate = req.body?.followUpDate ?? req.body?.follow_up_date ?? null;
    const postVisitNotes = req.body?.postVisitNotes ?? req.body?.post_visit_notes ?? null;

    const before = await getVisitById(id);
    if (!before) return res.status(404).json({ error: 'VISIT_NOT_FOUND' });

    const upd = await db.prepare(
      `UPDATE visits
       SET follow_up_date = COALESCE(?, follow_up_date),
           post_visit_notes = COALESCE(?, post_visit_notes),
           status = 'COMPLETED'
       WHERE id = ?`
    );
    await upd.run(followUpDate, postVisitNotes, id);

    const updated = await getVisitById(id);
    await writeAuditLog({
      actorId: req.user?.username || req.user?.id || 'doctor',
      actorRole: req.user?.role || 'DOCTOR',
      action: 'FOLLOW_UP_UPDATED',
      entityType: 'visit',
      entityId: id,
      beforeData: {
        follow_up_date: before.follow_up_date,
        post_visit_notes: before.post_visit_notes,
        status: before.status,
      },
      afterData: {
        follow_up_date: updated.follow_up_date,
        post_visit_notes: updated.post_visit_notes,
        status: updated.status,
      },
    });

    return res.json({ visit: updated, appointment: updated });
  });

  flowRouter.post('/doctors/:doctorId/time-off', async (req, res) => {
    const { doctorId } = req.params;
    const startDate = req.body?.startDate ?? req.body?.start_date;
    const endDate = req.body?.endDate ?? req.body?.end_date;
    const reason = req.body?.reason ?? null;
    if (!startDate || !endDate) return res.status(400).json({ error: 'MISSING_TIME_OFF_DATES' });

    const id = await getNextSequentialId('doctor_time_off');
    const ins = await db.prepare(
      `INSERT INTO doctor_time_off (id, doctor_id, start_date, end_date, reason) VALUES (?, ?, ?, ?, ?)`
    );
    await ins.run(id, doctorId, startDate, endDate, reason);

    const record = { id, doctor_id: doctorId, start_date: startDate, end_date: endDate, reason };
    await writeAuditLog({
      actorId: req.user?.username || req.user?.id || 'admin',
      actorRole: req.user?.role || 'ADMIN',
      action: 'TIME_OFF_CREATED',
      entityType: 'doctor_time_off',
      entityId: id,
      afterData: record,
    });

    return res.status(201).json({ timeOff: record });
  });

  flowRouter.get('/analytics/summary', async (_req, res) => {
    const byStatus = await (
      await db.prepare('SELECT status, COUNT(*) AS count FROM visits GROUP BY status')
    ).all();
    const byDeposit = await (
      await db.prepare('SELECT deposit_status, COUNT(*) AS count FROM visits GROUP BY deposit_status')
    ).all();
    const upcomingFollowUps = await (
      await db.prepare(
        `SELECT id, patient_id, doctor_id, doctor_name, follow_up_date
         FROM visits WHERE follow_up_date IS NOT NULL ORDER BY follow_up_date ASC LIMIT 20`
      )
    ).all();
    return res.json({ byStatus, byDeposit, upcomingFollowUps });
  });

  flowRouter.get('/audit-logs', requireAuth, requireRole('ADMIN'), async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    const { entityType, action } = req.query;
    const conditions = [];
    const params = [];
    if (entityType) {
      conditions.push('entity_type = ?');
      params.push(entityType);
    }
    if (action) {
      conditions.push('action = ?');
      params.push(action);
    }
    params.push(limit);
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const logs = await (
      await db.prepare(`SELECT * FROM audit_logs ${whereClause} ORDER BY created_at DESC LIMIT ?`)
    ).all(...params);
    return res.json({ logs });
  });

  return flowRouter;
}

const defaultRouter = createCenterFlowRouter();
router.use('/', defaultRouter);

export default router;
