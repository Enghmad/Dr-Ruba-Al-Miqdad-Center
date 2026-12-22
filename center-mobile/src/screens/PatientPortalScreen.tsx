import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMobileMedical } from '../context/MobileMedicalContext';

interface PatientPortalScreenProps {
  initialSpecialtyId?: string;
  initialDoctorId?: string;
  onBack: () => void;
}

export const PatientPortalScreen: React.FC<PatientPortalScreenProps> = ({
  initialSpecialtyId,
  initialDoctorId,
  onBack,
}) => {
  const { language, specialties, doctors, patients, createPatientBooking } = useMobileMedical();
  const isAr = language === 'ar';

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [specialtyId, setSpecialtyId] = useState(initialSpecialtyId || specialties[0]?.id || 'dentistry');
  const [assignedDoctorId, setAssignedDoctorId] = useState(initialDoctorId || '');
  const [symptoms, setSymptoms] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleBook = async () => {
    setFeedback(null);
    if (!fullName.trim()) {
      setFeedback(isAr ? 'يرجى إدخال اسم المريض' : 'Patient name is required');
      return;
    }

    setSubmitting(true);
    const res = await createPatientBooking({
      fullName: fullName.trim(),
      age: Number(age) || 0,
      phone: phone.trim(),
      specialtyId: specialtyId || specialties[0]?.id || 'dentistry',
      assignedDoctorId: assignedDoctorId || undefined,
      symptoms: symptoms.trim(),
      depositAmount: 100,
    });
    setSubmitting(false);

    if (!res.ok) {
      setFeedback(res.error || (isAr ? 'فشل تسجيل الحجز' : 'Booking failed'));
      return;
    }

    setFullName('');
    setAge('');
    setPhone('');
    setSymptoms('');
    setFeedback(
      isAr
        ? 'تم تأكيد الحجز وتسجيل العربون (100 ل.س) بنجاح.'
        : 'Booking confirmed and deposit recorded.'
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Pressable style={styles.backRow} onPress={onBack}>
          <ArrowRight size={18} color="#0f766e" />
          <Text style={styles.backText}>{isAr ? 'العودة للرئيسية' : 'Back to Welcome'}</Text>
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.title}>{isAr ? 'بوابة المريض والحجز' : 'Patient Booking Portal'}</Text>

          <TextInput
            style={styles.input}
            placeholder={isAr ? 'الاسم الكامل' : 'Full Name'}
            value={fullName}
            onChangeText={setFullName}
          />
          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.flex1]}
              placeholder={isAr ? 'العمر' : 'Age'}
              keyboardType="numeric"
              value={age}
              onChangeText={setAge}
            />
            <TextInput
              style={[styles.input, styles.flex2]}
              placeholder={isAr ? 'رقم الهاتف' : 'Phone'}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          <Text style={styles.label}>{isAr ? 'التخصص' : 'Specialty'}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {specialties.map((spec) => {
              const active = spec.id === specialtyId;
              return (
                <Pressable
                  key={spec.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSpecialtyId(spec.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {isAr ? spec.name.ar : spec.name.en}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={styles.label}>{isAr ? 'الطبيب (اختياري)' : 'Doctor (Optional)'}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {doctors.map((doc) => {
              const active = doc.id === assignedDoctorId;
              return (
                <Pressable
                  key={doc.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setAssignedDoctorId(active ? '' : doc.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {isAr ? doc.name.ar : doc.name.en}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder={isAr ? 'الأعراض أو سبب الزيارة' : 'Symptoms or reason'}
            multiline
            value={symptoms}
            onChangeText={setSymptoms}
          />

          {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}

          <Pressable style={styles.submitBtn} onPress={handleBook} disabled={submitting}>
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitText}>
                {isAr ? 'تأكيد الحجز (100 ل.س)' : 'Confirm Booking (100 SYP)'}
              </Text>
            )}
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>
          {isAr ? `سجل الحجوزات (${patients.length})` : `Bookings (${patients.length})`}
        </Text>

        {patients.map((p) => (
          <View key={p.id} style={styles.patientCard}>
            <View style={styles.patientTop}>
              <Text style={styles.patientName}>{p.fullName}</Text>
              <View style={styles.stageBadge}>
                {p.journeyStage === 'RECOVERED' ? (
                  <CheckCircle2 size={14} color="#0f766e" />
                ) : (
                  <Clock size={14} color="#0369a1" />
                )}
                <Text style={styles.stageText}>{p.journeyStage}</Text>
              </View>
            </View>
            <Text style={styles.patientMeta}>
              {isAr ? `العمر: ${p.age} • الهاتف: ${p.phone || '—'}` : `Age: ${p.age} • ${p.phone || '—'}`}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  container: { padding: 16, gap: 12, paddingBottom: 32 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  backText: { color: '#0f766e', fontWeight: '700' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  title: { fontSize: 19, fontWeight: '700', color: '#0f172a' },
  row: { flexDirection: 'row', gap: 8 },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#ffffff',
  },
  textArea: { minHeight: 76, textAlignVertical: 'top' },
  label: { fontSize: 13, fontWeight: '700', color: '#334155', marginTop: 2 },
  chip: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#0f766e', borderColor: '#0f766e' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  chipTextActive: { color: '#ffffff' },
  feedback: { color: '#0f766e', fontWeight: '600', fontSize: 13 },
  submitBtn: {
    backgroundColor: '#0f766e',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginTop: 4 },
  patientCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 4,
  },
  patientTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  patientName: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  stageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  stageText: { fontSize: 11, fontWeight: '700', color: '#0369a1' },
  patientMeta: { fontSize: 12, color: '#475569' },
});
