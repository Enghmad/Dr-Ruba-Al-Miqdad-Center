import React, { useState, useEffect } from 'react';
import {
  ClipboardPlus,
  Activity,
  Users,
  Sparkles,
  RotateCcw,
  History,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export interface NursingPatientOption {
  id: string;
  fullName: string;
}

export interface NursingSectionProps {
  language: 'ar' | 'en';
  isDark?: boolean;
  cardClasses: string;
  inputClasses: string;
  compactInputClasses: string;
  patients: NursingPatientOption[];
  nursePatientId: string;
  onChangeNursePatientId: (id: string) => void;
  bloodPressure: string;
  onChangeBloodPressure: (val: string) => void;
  heartRate: string;
  onChangeHeartRate: (val: string) => void;
  temperature: string;
  onChangeTemperature: (val: string) => void;
  oxygenSaturation: string;
  onChangeOxygenSaturation: (val: string) => void;
  nursingNotes: string;
  onChangeNursingNotes: (val: string) => void;
  onSaveVitals: (e: React.FormEvent) => void;
}

interface VitalLogEntry {
  id: string;
  patientId: string;
  patientName: string;
  time: string;
  bp: string;
  hr: string;
  temp: string;
  spo2: string;
  weightKg: string;
  heightCm: string;
  pain: string;
  allergies: string;
  notes: string;
}

interface ExtraVitalsCache {
  weightKg?: string;
  heightCm?: string;
  painScore?: string;
  allergies?: string;
  updatedAt?: string;
}

const primaryBtnStyle: React.CSSProperties = {
  background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
  color: '#ffffff',
};

const getExtraStorageKey = (patientId: string) => `mc_vitals_extra_${patientId}`;

function readExtraVitals(patientId?: string): ExtraVitalsCache {
  if (!patientId) return {};
  try {
    const raw = localStorage.getItem(getExtraStorageKey(patientId));
    return raw ? (JSON.parse(raw) as ExtraVitalsCache) : {};
  } catch {
    return {};
  }
}

function writeExtraVitals(patientId: string, data: ExtraVitalsCache): void {
  try {
    localStorage.setItem(getExtraStorageKey(patientId), JSON.stringify(data));
  } catch {
    // ignore
  }
}

function evaluateBp(bp: string): 'ok' | 'warn' | null {
  const match = bp.match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
  if (!match) return null;
  const sys = Number(match[1]);
  const dia = Number(match[2]);
  if (sys >= 140 || dia >= 90 || sys < 90 || dia < 60) return 'warn';
  return 'ok';
}

function evaluateHr(hr: string): 'ok' | 'warn' | null {
  const num = Number(hr.replace(/[^\d.]/g, ''));
  if (!num) return null;
  if (num < 60 || num > 100) return 'warn';
  return 'ok';
}

function evaluateTemp(temp: string): 'ok' | 'warn' | null {
  const num = Number(temp.replace(/[^\d.]/g, ''));
  if (!num) return null;
  if (num >= 37.8 || num < 35.5) return 'warn';
  return 'ok';
}

function evaluateSpo2(spo2: string): 'ok' | 'warn' | null {
  const num = Number(spo2.replace(/[^\d.]/g, ''));
  if (!num) return null;
  if (num < 94) return 'warn';
  return 'ok';
}

export const NursingSection: React.FC<NursingSectionProps> = ({
  language,
  isDark,
  cardClasses,
  inputClasses,
  compactInputClasses,
  patients,
  nursePatientId,
  onChangeNursePatientId,
  bloodPressure,
  onChangeBloodPressure,
  heartRate,
  onChangeHeartRate,
  temperature,
  onChangeTemperature,
  oxygenSaturation,
  onChangeOxygenSaturation,
  nursingNotes,
  onChangeNursingNotes,
  onSaveVitals,
}) => {
  const isAr = language === 'ar';

  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [painScore, setPainScore] = useState('0');
  const [allergies, setAllergies] = useState('');
  const [logs, setLogs] = useState<VitalLogEntry[]>([]);

  const darkModeActive =
    typeof isDark === 'boolean'
      ? isDark
      : cardClasses.includes('bg-slate-900') ||
        cardClasses.includes('bg-[#121212]') ||
        cardClasses.includes('dark');

  const selectedPatient =
    patients.find((p) => p.id === nursePatientId) || patients[0];
  const activePatientId = selectedPatient?.id || nursePatientId;

  useEffect(() => {
    const cached = readExtraVitals(activePatientId);
    setWeightKg(cached.weightKg || '');
    setHeightCm(cached.heightCm || '');
    setPainScore(cached.painScore || '0');
    setAllergies(cached.allergies || '');
  }, [activePatientId]);

  const bannerStyle: React.CSSProperties = darkModeActive
    ? {
        background: 'linear-gradient(90deg, #121212 0%, #240b12 55%, #3b0814 100%)',
        color: '#ffffff',
      }
    : {
        background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 52%, #a8324c 100%)',
        color: '#ffffff',
      };

  const subSurface = darkModeActive
    ? 'border-[#262626] bg-[#171717] text-white'
    : 'border-[#e3a7b5] bg-[#fdf2f4]/80 text-[#3b0814]';

  const bpStatus = evaluateBp(bloodPressure);
  const hrStatus = evaluateHr(heartRate);
  const tempStatus = evaluateTemp(temperature);
  const spo2Status = evaluateSpo2(oxygenSaturation);
  const hasAlert = [bpStatus, hrStatus, tempStatus, spo2Status].includes('warn');

  const renderBadge = (status: 'ok' | 'warn' | null) => {
    if (!status) return null;
    if (status === 'warn') {
      return (
        <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-black text-rose-300">
          <AlertCircle className="h-3 w-3" />
          {isAr ? 'تنبيه' : 'Alert'}
        </span>
      );
    }
    return (
      <span
        className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-black ${
          darkModeActive
            ? 'bg-[#a8324c]/25 text-[#f9dce2]'
            : 'bg-[#f9dce2] text-[#5c1222]'
        }`}
      >
        <CheckCircle2 className="h-3 w-3" />
        {isAr ? 'طبيعي' : 'Normal'}
      </span>
    );
  };

  const fillNormalPreset = () => {
    onChangeBloodPressure('120/80');
    onChangeHeartRate('75');
    onChangeTemperature('37.0');
    onChangeOxygenSaturation('98');
    setPainScore('0');
    if (!nursingNotes.trim()) {
      onChangeNursingNotes(
        isAr
          ? 'الحالة مستقرة، لا توجد آلام حادة، جاهز للمعاينة.'
          : 'Stable vitals, no acute distress, ready for consult.'
      );
    }
  };

  const clearFields = () => {
    onChangeBloodPressure('');
    onChangeHeartRate('');
    onChangeTemperature('');
    onChangeOxygenSaturation('');
    onChangeNursingNotes('');
    setWeightKg('');
    setHeightCm('');
    setPainScore('0');
    setAllergies('');
    if (activePatientId) {
      writeExtraVitals(activePatientId, {
        weightKg: '',
        heightCm: '',
        painScore: '0',
        allergies: '',
        updatedAt: '',
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    onSaveVitals(e);
    if (!selectedPatient) return;

    const timeLabel = new Date().toLocaleTimeString(isAr ? 'ar-SY' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const cleanWeight = weightKg.trim();
    const cleanHeight = heightCm.trim();
    const cleanAllergies = allergies.trim();

    writeExtraVitals(selectedPatient.id, {
      weightKg: cleanWeight,
      heightCm: cleanHeight,
      painScore,
      allergies: cleanAllergies,
      updatedAt: timeLabel,
    });

    const entry: VitalLogEntry = {
      id: `${Date.now()}`,
      patientId: selectedPatient.id,
      patientName: selectedPatient.fullName,
      time: timeLabel,
      bp: bloodPressure || '—',
      hr: heartRate || '—',
      temp: temperature || '—',
      spo2: oxygenSaturation || '—',
      weightKg: cleanWeight || '—',
      heightCm: cleanHeight || '—',
      pain: painScore,
      allergies: cleanAllergies || '—',
      notes: nursingNotes || '—',
    };
    setLogs((prev) => [entry, ...prev].slice(0, 8));
  };

  const patientLogs = logs.filter((l) => l.patientId === activePatientId);

  return (
    <section className={`overflow-hidden ${cardClasses}`}>
      <div
        style={bannerStyle}
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6 ${
          darkModeActive ? 'border-[#d89aa8]/35' : 'border-[#d89aa8]/70'
        }`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
              darkModeActive
                ? 'border-[#d89aa8]/40 bg-[#a8324c]/20 text-[#f9dce2]'
                : 'border-white/35 bg-white/15 text-white'
            }`}
          >
            <ClipboardPlus className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-black tracking-tight text-white sm:text-base">
              {isAr
                ? 'التمريض والفرز والمؤشرات الحيوية'
                : 'Nursing Triage & Vital Signs'}
            </h2>
            <p
              className={`mt-0.5 text-[11px] font-semibold ${
                darkModeActive ? 'text-[#f9dce2]' : 'text-[#fdf2f4]'
              }`}
            >
              {isAr
                ? 'تسجيل القياسات الحيوية وملاحظات الفرز قبل المعاينة'
                : 'Record vital signs and triage notes before consultation'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-black ${
              hasAlert
                ? 'border-rose-300/60 bg-rose-950/70 text-rose-200'
                : 'border-white/25 bg-black/25 text-white'
            }`}
          >
            {hasAlert
              ? isAr
                ? 'يوجد تنبيه في القراءات'
                : 'Vitals Alert'
              : isAr
              ? 'الفرز جاهز'
              : 'Triage Ready'}
          </span>
        </div>
      </div>

      <div className="space-y-5 p-4 sm:p-6">
        {patients.length > 0 && (
          <div className={`rounded-xl border p-3 ${subSurface}`}>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black">
              <Users className="h-3.5 w-3.5" />
              <span>
                {isAr ? 'اختيار سريع لقائمة الانتظار:' : 'Quick Queue Switch:'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {patients.slice(0, 8).map((pt) => {
                const active = pt.id === activePatientId;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => onChangeNursePatientId(pt.id)}
                    style={active ? primaryBtnStyle : undefined}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-black transition ${
                      active
                        ? 'border-[#7f1d32] text-white'
                        : darkModeActive
                        ? 'border-[#262626] bg-[#121212] text-neutral-200 hover:border-[#d89aa8]/40'
                        : 'border-[#e3a7b5] bg-white text-[#3b0814] hover:bg-[#fdf2f4]'
                    }`}
                  >
                    {pt.fullName}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-black">
                  {isAr ? 'المريض' : 'Patient'}
                </label>
              </div>
              <select
                value={nursePatientId}
                onChange={(e) => onChangeNursePatientId(e.target.value)}
                className={compactInputClasses}
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-1">
                <label className="text-xs font-black">
                  {isAr ? 'ضغط الدم' : 'Blood Pressure'}
                </label>
                {renderBadge(bpStatus)}
              </div>
              <input
                type="text"
                value={bloodPressure}
                onChange={(e) => onChangeBloodPressure(e.target.value)}
                placeholder="120/80"
                className={compactInputClasses}
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-1">
                <label className="text-xs font-black">
                  {isAr ? 'النبض' : 'Heart Rate'}
                </label>
                {renderBadge(hrStatus)}
              </div>
              <input
                type="text"
                value={heartRate}
                onChange={(e) => onChangeHeartRate(e.target.value)}
                placeholder="75 bpm"
                className={compactInputClasses}
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-1">
                <label className="text-xs font-black">
                  {isAr ? 'الحرارة' : 'Temperature'}
                </label>
                {renderBadge(tempStatus)}
              </div>
              <input
                type="text"
                value={temperature}
                onChange={(e) => onChangeTemperature(e.target.value)}
                placeholder="37.0 °C"
                className={compactInputClasses}
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-1">
                <label className="text-xs font-black">
                  {isAr ? 'الأكسجة' : 'SpO2'}
                </label>
                {renderBadge(spo2Status)}
              </div>
              <input
                type="text"
                value={oxygenSaturation}
                onChange={(e) => onChangeOxygenSaturation(e.target.value)}
                placeholder="98%"
                className={compactInputClasses}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-black">
                {isAr ? 'الوزن (كغ)' : 'Weight (kg)'}
              </label>
              <input
                type="text"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="70"
                className={compactInputClasses}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-black">
                {isAr ? 'الطول (سم)' : 'Height (cm)'}
              </label>
              <input
                type="text"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="172"
                className={compactInputClasses}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-black">
                {isAr ? 'مؤشر الألم (0–10)' : 'Pain Scale (0–10)'}
              </label>
              <select
                value={painScore}
                onChange={(e) => setPainScore(e.target.value)}
                className={compactInputClasses}
              >
                {Array.from({ length: 11 }, (_, n) => (
                  <option key={n} value={String(n)}>
                    {n} / 10
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-black">
                {isAr ? 'حساسية دوائية' : 'Allergies'}
              </label>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder={isAr ? 'لا يوجد / بنسلين' : 'None / Penicillin'}
                className={compactInputClasses}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-black">
              {isAr ? 'ملاحظات التمريض' : 'Nursing Notes'}
            </label>
            <input
              type="text"
              value={nursingNotes}
              onChange={(e) => onChangeNursingNotes(e.target.value)}
              placeholder={
                isAr
                  ? 'ملاحظات إضافية حول حالة المريض...'
                  : 'Additional triage observations...'
              }
              className={inputClasses}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              style={primaryBtnStyle}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black text-white shadow-xs transition hover:brightness-105 active:scale-[0.99]"
            >
              <Activity className="h-4 w-4" />
              <span>{isAr ? 'حفظ المؤشرات الحيوية' : 'Save Vital Signs'}</span>
            </button>

            <button
              type="button"
              onClick={fillNormalPreset}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-black transition ${subSurface} hover:brightness-95`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isAr ? 'تعبئة قراءة طبيعية' : 'Fill Normal Preset'}</span>
            </button>

            <button
              type="button"
              onClick={clearFields}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-black transition ${subSurface} hover:brightness-95`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isAr ? 'تفريغ الحقول' : 'Clear'}</span>
            </button>
          </div>
        </form>

        <div className={`rounded-xl border p-4 ${subSurface}`}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-black">
              <History className="h-4 w-4" />
              <span>
                {isAr
                  ? `سجل الفرز الأخير (${selectedPatient?.fullName || 'المريض'})`
                  : `Recent Triage Log (${selectedPatient?.fullName || 'Patient'})`}
              </span>
            </div>
            <span className="text-[11px] font-bold opacity-75">
              {isAr ? `${patientLogs.length} سجلات` : `${patientLogs.length} entries`}
            </span>
          </div>

          {patientLogs.length > 0 ? (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {patientLogs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onChangeBloodPressure(item.bp === '—' ? '' : item.bp);
                    onChangeHeartRate(item.hr === '—' ? '' : item.hr);
                    onChangeTemperature(item.temp === '—' ? '' : item.temp);
                    onChangeOxygenSaturation(item.spo2 === '—' ? '' : item.spo2);
                    setWeightKg(item.weightKg === '—' ? '' : item.weightKg);
                    setHeightCm(item.heightCm === '—' ? '' : item.heightCm);
                    setPainScore(item.pain);
                    setAllergies(item.allergies === '—' ? '' : item.allergies);
                    onChangeNursingNotes(item.notes === '—' ? '' : item.notes);
                  }}
                  className={`rounded-xl border p-3 text-start text-xs transition ${
                    darkModeActive
                      ? 'border-[#262626] bg-[#121212] hover:border-[#d89aa8]/45'
                      : 'border-[#e3a7b5] bg-white hover:border-[#7f1d32]'
                  }`}
                >
                  <div className="flex items-center justify-between font-black">
                    <span dir="ltr">
                      BP: {item.bp} • HR: {item.hr} • SpO2: {item.spo2}
                    </span>
                    <span className="text-[11px] opacity-70" dir="ltr">
                      {item.time}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] opacity-80">
                    {isAr ? 'الحرارة:' : 'Temp:'} {item.temp} •{' '}
                    {isAr ? 'الوزن:' : 'Weight:'} {item.weightKg} •{' '}
                    {isAr ? 'الطول:' : 'Height:'} {item.heightCm} •{' '}
                    {isAr ? 'الألم:' : 'Pain:'} {item.pain}/10
                  </div>
                  <div className="mt-0.5 text-[11px] opacity-75">
                    {isAr ? 'الحساسية:' : 'Allergies:'} {item.allergies} — {item.notes}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs font-semibold opacity-75">
              {isAr
                ? 'لا توجد قراءات مسجلة في هذه الجلسة بعد؛ عند حفظ المؤشرات ستظهر هنا للمراجعة السريعة.'
                : 'No vitals logged in this session yet; saved readings will appear here for quick recall.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
