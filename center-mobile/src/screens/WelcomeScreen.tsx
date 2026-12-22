import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Calendar,
  Globe,
  LogIn,
  RefreshCw,
  Stethoscope,
} from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useMobileMedical } from '../context/MobileMedicalContext';

interface WelcomeScreenProps {
  onOpenPatientPortal: (specialtyId?: string, doctorId?: string) => void;
  onOpenLogin: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onOpenPatientPortal,
  onOpenLogin,
}) => {
  const {
    language,
    toggleLanguage,
    loading,
    error,
    specialties,
    doctors,
    refreshBootstrap,
  } = useMobileMedical();

  const [selectedSpecialtyId, setSelectedSpecialtyId] = useState<string>('');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('');
  const [refreshing, setRefreshing] = useState(false);

  const isAr = language === 'ar';

  const activeSpecialtyId = selectedSpecialtyId || specialties[0]?.id || '';

  const filteredDoctors = useMemo(() => {
    if (!activeSpecialtyId) return doctors;
    const matches = doctors.filter((d) => d.specialtyId === activeSpecialtyId);
    return matches.length > 0 ? matches : doctors;
  }, [activeSpecialtyId, doctors]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshBootstrap();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>RSMC</Text>
            <Text style={styles.subtitle}>
              {isAr ? 'نظام إدارة المركز الطبي المتكامل' : 'Integrated Medical Center System'}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable style={styles.iconBtn} onPress={toggleLanguage}>
              <Globe size={18} color="#0f766e" />
              <Text style={styles.iconBtnText}>{isAr ? 'EN' : 'AR'}</Text>
            </Pressable>
            <Pressable style={styles.iconBtn} onPress={handleRefresh}>
              <RefreshCw size={18} color="#0f766e" />
            </Pressable>
          </View>
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <Activity size={16} color="#0f766e" />
            <Text style={styles.heroBadgeText}>
              {isAr ? 'حجز فوري ومتابعة طبية' : 'Instant Booking & Care Tracking'}
            </Text>
          </View>
          <Text style={styles.heroTitle}>
            {isAr ? 'اختر التخصص والطبيب المناسب' : 'Choose Your Specialty & Doctor'}
          </Text>
          <Text style={styles.heroDesc}>
            {isAr
              ? 'عربون الحجز الثابت 100 ل.س مع متابعة مباشرة لمراحل الزيارة.'
              : 'Fixed 100 SYP booking deposit with live visit stage tracking.'}
          </Text>

          <View style={styles.ctaRow}>
            <Pressable
              style={styles.primaryBtn}
              onPress={() => onOpenPatientPortal(activeSpecialtyId, selectedDoctorId || undefined)}
            >
              <Calendar size={18} color="#ffffff" />
              <Text style={styles.primaryBtnText}>
                {isAr ? 'حجز موعد / بوابة المريض' : 'Book / Patient Portal'}
              </Text>
              <ArrowLeft size={16} color="#ffffff" />
            </Pressable>

            <Pressable style={styles.secondaryBtn} onPress={onOpenLogin}>
              <LogIn size={18} color="#0f766e" />
              <Text style={styles.secondaryBtnText}>
                {isAr ? 'دخول الكادر' : 'Staff Login'}
              </Text>
            </Pressable>
          </View>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>
          {isAr ? `التخصصات (${specialties.length})` : `Specialties (${specialties.length})`}
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color="#0f766e" style={styles.loader} />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
            {specialties.map((spec) => {
              const active = spec.id === activeSpecialtyId;
              return (
                <Pressable
                  key={spec.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => {
                    setSelectedSpecialtyId(spec.id);
                    setSelectedDoctorId('');
                  }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {isAr ? spec.name.ar : spec.name.en}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <Text style={styles.sectionTitle}>
          {isAr ? `الأطباء المتاحون (${filteredDoctors.length})` : `Doctors (${filteredDoctors.length})`}
        </Text>

        {filteredDoctors.map((doc) => {
          const active = doc.id === selectedDoctorId;
          const scheduleText =
            typeof doc.schedule === 'string'
              ? doc.schedule
              : isAr
                ? doc.schedule?.ar
                : doc.schedule?.en;

          return (
            <Pressable
              key={doc.id}
              style={[styles.docCard, active && styles.docCardActive]}
              onPress={() => setSelectedDoctorId(doc.id)}
            >
              <View style={styles.docIcon}>
                <Stethoscope size={20} color="#0f766e" />
              </View>
              <View style={styles.docBody}>
                <Text style={styles.docName}>{isAr ? doc.name.ar : doc.name.en}</Text>
                <Text style={styles.docMeta}>
                  {isAr ? doc.title?.ar || 'طبيب اختصاصي' : doc.title?.en || 'Specialist'}
                </Text>
                {scheduleText ? <Text style={styles.docSchedule}>{scheduleText}</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  container: { padding: 16, gap: 12, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { fontSize: 24, fontWeight: '800', color: '#0f172a' },
  subtitle: { fontSize: 13, color: '#475569' },
  headerActions: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  iconBtnText: { fontWeight: '700', color: '#0f766e', fontSize: 12 },
  heroCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#f0fdfa',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroBadgeText: { color: '#0f766e', fontSize: 12, fontWeight: '600' },
  heroTitle: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  heroDesc: { fontSize: 14, color: '#475569', lineHeight: 20 },
  ctaRow: { gap: 8, marginTop: 4 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0f766e',
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#f0fdfa',
    borderWidth: 1,
    borderColor: '#99f6e4',
    paddingVertical: 11,
    borderRadius: 12,
  },
  secondaryBtnText: { color: '#0f766e', fontWeight: '700', fontSize: 14 },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  errorText: { color: '#b91c1c', fontSize: 13 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginTop: 4 },
  loader: { marginVertical: 16 },
  chipsRow: { flexGrow: 0 },
  chip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#0f766e', borderColor: '#0f766e' },
  chipText: { color: '#334155', fontWeight: '600', fontSize: 13 },
  chipTextActive: { color: '#ffffff' },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    padding: 12,
  },
  docCardActive: { borderColor: '#0f766e', backgroundColor: '#f0fdfa' },
  docIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#ccfbf1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docBody: { flex: 1, gap: 2 },
  docName: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  docMeta: { fontSize: 13, color: '#475569' },
  docSchedule: { fontSize: 12, color: '#0f766e', fontWeight: '600' },
});
