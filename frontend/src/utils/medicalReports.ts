import { CENTER_INFO } from '../data/initialData';
import { ROLE_LABELS, STAGE_LABELS, escapeHtml } from '../constants/medicalCenterConstants';
import type { Patient, UserRole } from '../types/medical';
import type {
  ConfirmedBookingPayment,
  FinancialEntryItem,
  PatientSessionRecord,
} from '../types/medicalCenterUi';
import type { ReceptionReplyInfo } from '../components/ReceptionSection';

export function printPatientJourneyReport(params: {
  patient: Patient;
  specialtyName: string;
  sessions: PatientSessionRecord[];
  confirmedPay?: ConfirmedBookingPayment;
  replyInfo?: ReceptionReplyInfo;
}) {
  const { patient: pt, specialtyName, sessions, confirmedPay, replyInfo } = params;
  const currentStageLabel = STAGE_LABELS[pt.journeyStage].ar;
  const stopPointText =
    sessions.length > 0
      ? `توقف عند الجلسة رقم (${sessions[sessions.length - 1].sessionNumber}) بتاريخ ${escapeHtml(
          sessions[sessions.length - 1].date
        )} — الحالة: ${escapeHtml(sessions[sessions.length - 1].healthStatus)}`
      : `توقف عند مرحلة (${escapeHtml(currentStageLabel)}) دون جلسات معاينة إضافية بعد`;

  const sessionsHtml =
    sessions.length > 0
      ? sessions
          .map(
            (s) => `
            <div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;margin-bottom:10px;background:#f8fafc;">
              <div style="display:flex;justify-content:space-between;font-weight:700;color:#0f766e;margin-bottom:4px;">
                <span>الجلسة رقم ${s.sessionNumber} — ${escapeHtml(s.doctorName)} (${escapeHtml(s.specialtyName)})</span>
                <span>${escapeHtml(s.date)}</span>
              </div>
              <div><strong>التشخيص:</strong> ${escapeHtml(s.diagnosis)}</div>
              <div><strong>الحالة الصحية في الجلسة:</strong> ${escapeHtml(s.healthStatus)}</div>
              <div><strong>الأدوية الموصوفة:</strong> ${escapeHtml(s.medications)}</div>
              <div><strong>الملاحظات والخطة:</strong> ${escapeHtml(s.notes)}</div>
            </div>`
          )
          .join('')
      : `<p style="color:#64748b;">لا توجد جلسات معاينة موثقة بعد؛ المريض حالياً في مرحلة: <strong>${escapeHtml(currentStageLabel)}</strong>.</p>`;

  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8" />
    <title>تقرير رحلة المريض - ${escapeHtml(pt.fullName)}</title>
    <style>
      @page { size: A4; margin: 16mm; }
      body { font-family: "Segoe UI", Tahoma, Arial, sans-serif; color: #0f172a; line-height: 1.6; margin: 0; }
      h1 { color: #0f766e; font-size: 20px; margin: 0 0 4px; }
      .box { border: 1px solid #cbd5e1; border-radius: 12px; padding: 12px 14px; margin-bottom: 14px; }
      h2 { font-size: 14px; border-right: 4px solid #0f766e; padding-right: 8px; margin: 16px 0 8px; }
    </style></head><body>
    <div style="border-bottom:2px solid #0f766e;padding-bottom:10px;margin-bottom:14px;display:flex;justify-content:space-between;">
      <div><h1>${escapeHtml(CENTER_INFO.name.ar)}</h1><div><strong>تقرير رحلة المريض المتكامل</strong></div></div>
      <div style="font-size:12px;color:#475569;text-align:left;">
        <div><strong>اسم المريض:</strong> ${escapeHtml(pt.fullName)}</div>
        <div><strong>العمر:</strong> ${pt.age} سنة</div>
        <div><strong>القسم:</strong> ${escapeHtml(specialtyName || '—')}</div>
      </div>
    </div>
    <div class="box">
      <div><strong>بداية الرحلة:</strong> ${escapeHtml(pt.symptoms || '—')}</div>
      <div><strong>المرحلة الحالية:</strong> ${escapeHtml(currentStageLabel)}</div>
      <div><strong>نقطة التوقف:</strong> ${stopPointText}</div>
      ${confirmedPay ? `<div><strong>تثبيت الموعد:</strong> ${confirmedPay.depositAmount} ل.س (${escapeHtml(confirmedPay.preferredSlot)}) مع ${escapeHtml(confirmedPay.doctorName)}</div>` : ''}
      ${replyInfo?.message ? `<div><strong>رد الاستقبال:</strong> ${escapeHtml(replyInfo.message)}</div>` : ''}
    </div>
    <h2>المؤشرات الحيوية</h2>
    <div class="box" style="font-size:12px;">
      <span><strong>الضغط:</strong> ${escapeHtml(pt.vitals?.bloodPressure || '—')} | </span>
      <span><strong>النبض:</strong> ${escapeHtml(pt.vitals?.heartRate || '—')} | </span>
      <span><strong>الحرارة:</strong> ${escapeHtml(pt.vitals?.temperature || '—')} | </span>
      <span><strong>الأكسجة:</strong> ${escapeHtml(pt.vitals?.oxygenSaturation || '—')}</span>
      <div style="margin-top:4px;"><strong>ملاحظات التمريض:</strong> ${escapeHtml(pt.vitals?.nursingNotes || '—')}</div>
    </div>
    <h2>تسلسل الجلسات</h2>${sessionsHtml}
    <script>window.onload = () => setTimeout(() => window.print(), 250);</script>
  </body></html>`;

  const win = window.open('', '_blank', 'width=900,height=700');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}

export function downloadMonthlyReportPdf(params: {
  reportMonth: string;
  targetDocId?: string;
  targetDocName: string;
  targetDocTitle: string;
  includeAllDoctors?: boolean;
  issuerName: string;
  issuerRole: UserRole;
  activeSpecialtyId: string;
  activeDoctors: Array<{ id: string; name: { ar: string; en: string } }>;
  patients: Patient[];
  allFinancialEntries: FinancialEntryItem[];
  isShamCashOrSypRecord: (rec: FinancialEntryItem) => boolean;
  currencyLabel: (curr: 'SYP' | 'USD') => string;
}) {
  const {
    reportMonth,
    targetDocId,
    targetDocName,
    targetDocTitle,
    includeAllDoctors,
    issuerName,
    issuerRole,
    activeSpecialtyId,
    activeDoctors,
    patients,
    allFinancialEntries,
    isShamCashOrSypRecord,
    currencyLabel,
  } = params;

  const monthPrefix = reportMonth || new Date().toISOString().slice(0, 7);
  const filteredFinancials = allFinancialEntries.filter((item) => {
    if (item.date && !item.date.startsWith(monthPrefix)) return false;
    if (includeAllDoctors) return true;
    return Boolean(
      (targetDocId && item.doctorId === targetDocId) ||
        item.doctorName?.trim().toLowerCase() === targetDocName.trim().toLowerCase()
    );
  });

  const monthIncome = filteredFinancials
    .filter((e) => e.type !== 'OPERATIONAL_EXPENSE')
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const monthCosts = filteredFinancials
    .filter((e) => e.type === 'OPERATIONAL_EXPENSE')
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  const relatedPatients = patients.filter((p) => {
    if (includeAllDoctors) return true;
    return Boolean(
      (targetDocId && p.assignedDoctorId === targetDocId) ||
        p.specialtyId === activeSpecialtyId ||
        p.visits?.some(
          (v) =>
            (targetDocId && v.doctorId === targetDocId) ||
            v.doctorName?.trim().toLowerCase() === targetDocName.trim().toLowerCase()
        )
    );
  });

  const patientRowsHtml =
    relatedPatients.length > 0
      ? relatedPatients
          .map((p, i) => {
            const latest = p.visits?.[p.visits.length - 1];
            return `<tr><td>${i + 1}</td><td><strong>${escapeHtml(p.fullName)}</strong></td><td>${p.age}</td><td>${escapeHtml(STAGE_LABELS[p.journeyStage].ar)}</td><td>${escapeHtml(latest?.diagnosis || p.symptoms || '—')}</td></tr>`;
          })
          .join('')
      : `<tr><td colspan="5" style="text-align:center;">لا توجد بيانات مرضى لهذا الشهر</td></tr>`;

  const finRowsHtml =
    filteredFinancials.length > 0
      ? filteredFinancials
          .map((f, i) => {
            const isExp = f.type === 'OPERATIONAL_EXPENSE';
            const curr = currencyLabel(isShamCashOrSypRecord(f) ? 'SYP' : 'USD');
            return `<tr><td>${i + 1}</td><td>${escapeHtml(f.date || monthPrefix)}</td><td>${escapeHtml(f.patientName)}</td><td>${escapeHtml(f.doctorName || 'عام')}</td><td>${isExp ? 'مصروف' : 'إيراد'}</td><td style="color:${isExp ? '#b91c1c' : '#047857'};font-weight:bold;">${isExp ? '-' : '+'}${f.amount} ${escapeHtml(curr)}</td></tr>`;
          })
          .join('')
      : `<tr><td colspan="6" style="text-align:center;">لا توجد حركات مالية لهذا الشهر</td></tr>`;

  const htmlContent = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8" />
    <title>تقرير شهري - ${escapeHtml(targetDocName)}</title>
    <style>
      @page { size: A4; margin: 16mm; }
      body { font-family: "Segoe UI", Tahoma, Arial, sans-serif; color: #0f172a; line-height: 1.6; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 12px; }
      th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: right; }
      th { background: #f1f5f9; }
    </style></head><body>
    <h2>${escapeHtml(CENTER_INFO.name.ar)} — تقرير (${escapeHtml(monthPrefix)})</h2>
    <p><strong>الجهة:</strong> ${escapeHtml(targetDocName)} (${escapeHtml(targetDocTitle)}) | <strong>المصدر:</strong> ${escapeHtml(issuerName)} (${escapeHtml(ROLE_LABELS[issuerRole].ar)})</p>
    <p><strong>الإيرادات:</strong> +${monthIncome} | <strong>التكاليف:</strong> -${monthCosts} | <strong>الصافي:</strong> ${monthIncome - monthCosts}</p>
    <table><thead><tr><th>#</th><th>المريض</th><th>العمر</th><th>المرحلة</th><th>التشخيص</th></tr></thead><tbody>${patientRowsHtml}</tbody></table>
    <table><thead><tr><th>#</th><th>التاريخ</th><th>البيان</th><th>الطبيب</th><th>النوع</th><th>المبلغ</th></tr></thead><tbody>${finRowsHtml}</tbody></table>
    ${
      includeAllDoctors
        ? `<table><thead><tr><th>#</th><th>الطبيب</th><th>الإيرادات</th><th>التكاليف</th><th>الصافي</th></tr></thead><tbody>${activeDoctors
            .map((doc, i) => {
              const entries = filteredFinancials.filter(
                (f) =>
                  f.doctorId === doc.id ||
                  f.doctorName?.trim().toLowerCase() === doc.name.ar.trim().toLowerCase()
              );
              const inc = entries.filter((e) => e.type !== 'OPERATIONAL_EXPENSE').reduce((s, e) => s + Number(e.amount || 0), 0);
              const cst = entries.filter((e) => e.type === 'OPERATIONAL_EXPENSE').reduce((s, e) => s + Number(e.amount || 0), 0);
              return `<tr><td>${i + 1}</td><td>${escapeHtml(doc.name.ar)}</td><td>+${inc}</td><td>-${cst}</td><td>${inc - cst}</td></tr>`;
            })
            .join('')}</tbody></table>`
        : ''
    }
    <script>window.onload = () => setTimeout(() => window.print(), 250);</script>
  </body></html>`;

  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  }
}
