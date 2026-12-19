import React from 'react';
import { ClipboardPlus, Activity } from 'lucide-react';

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

const primaryBtnStyle: React.CSSProperties = {
  background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 55%, #a8324c 100%)',
  color: '#ffffff',
};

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

  const darkModeActive =
    typeof isDark === 'boolean'
      ? isDark
      : cardClasses.includes('bg-slate-900') ||
        cardClasses.includes('bg-[#121212]') ||
        cardClasses.includes('dark');

  const bannerStyle: React.CSSProperties = darkModeActive
    ? {
        background: 'linear-gradient(90deg, #121212 0%, #240b12 55%, #3b0814 100%)',
        color: '#ffffff',
      }
    : {
        background: 'linear-gradient(90deg, #4a0e1c 0%, #7f1d32 52%, #a8324c 100%)',
        color: '#ffffff',
      };

  return (
    <section className={`overflow-hidden ${cardClasses}`}>
      <div
        style={bannerStyle}
        className={`flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-6 ${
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
      </div>

      <form onSubmit={onSaveVitals} className="space-y-4 p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              className={`mb-1 block text-xs font-black ${
                darkModeActive ? 'text-white' : 'text-[#3b0814]'
              }`}
            >
              {isAr ? 'المريض' : 'Patient'}
            </label>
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
            <label
              className={`mb-1 block text-xs font-black ${
                darkModeActive ? 'text-white' : 'text-[#3b0814]'
              }`}
            >
              {isAr ? 'ضغط الدم' : 'Blood Pressure'}
            </label>
            <input
              type="text"
              value={bloodPressure}
              onChange={(e) => onChangeBloodPressure(e.target.value)}
              placeholder="120/80"
              className={compactInputClasses}
            />
          </div>
          <div>
            <label
              className={`mb-1 block text-xs font-black ${
                darkModeActive ? 'text-white' : 'text-[#3b0814]'
              }`}
            >
              {isAr ? 'النبض' : 'Heart Rate'}
            </label>
            <input
              type="text"
              value={heartRate}
              onChange={(e) => onChangeHeartRate(e.target.value)}
              placeholder="75 bpm"
              className={compactInputClasses}
            />
          </div>
          <div>
            <label
              className={`mb-1 block text-xs font-black ${
                darkModeActive ? 'text-white' : 'text-[#3b0814]'
              }`}
            >
              {isAr ? 'الحرارة' : 'Temperature'}
            </label>
            <input
              type="text"
              value={temperature}
              onChange={(e) => onChangeTemperature(e.target.value)}
              placeholder="37.0 °C"
              className={compactInputClasses}
            />
          </div>
          <div>
            <label
              className={`mb-1 block text-xs font-black ${
                darkModeActive ? 'text-white' : 'text-[#3b0814]'
              }`}
            >
              {isAr ? 'الأكسجة' : 'SpO2'}
            </label>
            <input
              type="text"
              value={oxygenSaturation}
              onChange={(e) => onChangeOxygenSaturation(e.target.value)}
              placeholder="98%"
              className={compactInputClasses}
            />
          </div>
        </div>

        <div>
          <label
            className={`mb-1 block text-xs font-black ${
              darkModeActive ? 'text-white' : 'text-[#3b0814]'
            }`}
          >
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

        <button
          type="submit"
          style={primaryBtnStyle}
          className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black text-white shadow-xs hover:brightness-105 active:scale-[0.99] transition"
        >
          <Activity className="h-4 w-4" />
          <span>{isAr ? 'حفظ المؤشرات الحيوية' : 'Save Vital Signs'}</span>
        </button>
      </form>
    </section>
  );
};
