import React, { useState } from 'react';
import { LogOut, Plus, RefreshCw, Trash2 } from 'lucide-react-native';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMobileMedical } from '../context/MobileMedicalContext';
import type { JourneyStage } from '../types/medical';

interface StaffDashboardScreenProps {
  onLoggedOut: () => void;
}

const STAGES: JourneyStage[] = [
  'BOOKED',
  'CHECKED_IN',
  'TRIAGED',
  'CONSULTATION',
  'TREATMENT_PLAN',
  'RECOVERED',
];

export const StaffDashboardScreen: React.FC<StaffDashboardScreenProps> = ({ onLoggedOut }) => {
  const {
    language,
    session,
    specialties,
    patients,
    financials,
    logout,
    refreshBootstrap,
    addSpecialty,
    deleteSpecialty,
    updatePatientStage,
    updatePatientVitals,
  } = useMobileMedical();

  const isAr = language === 'ar';
  const isAdmin = session?.role === 'ADMIN';

  const [specNameAr, setSpecNameAr] = useState('');
  const [specNameEn, setSpecNameEn] = useState('');
  const [bp, setBp] = useState('');
  const [hr, setHr] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const totalRevenue = financials.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const handleAddSpec = async () => {
    setStatusMsg(null);
    if (!specNameAr.trim()) return;
    const res = await addSpecialty({
      nameAr: specNameAr.trim(),
      nameEn: (specNameEn || specNameAr).trim(),
      descriptionAr: '',
      descriptionEn: '',
    });
    if (res.ok) {
      setSpecNameAr('');
      setSpecNameEn('');
      setStatusMsg(isAr ? 'تم حفظ التخصص' : 'Specialty saved');
    } else {
      setStatusMsg(res.error || 'Error');
    }
  };

  const handleSaveVitals = async (patientId: string) => {
    setStatusMsg(null);
    const res = await updatePatientVitals(patientId, {
      bloodPressure: bp.trim() || undefined,
      heartRate: hr.trim() || undefined,
    });
    if (res.ok) {
      setBp('');
      setHr('');
      setSelectedPatientId('');
      setStatusMsg(isAr ? 'تم حفظ العلامات الحيوية' : 'Vitals saved');
    }
  };

  const handleLogout = async () => {
    await logout();
    onLoggedOut();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.title}>
              {isAr ? session?.fullName.ar || 'لوحة الكادر' : session?.fullName.en || 'Staff Panel'}
            </Text>
            <Text style={styles.role}>{session?.role || 'STAFF'}</Text>
          </View>
          <View style={styles.actions}>
            <Pressable style={styles.iconBtn} onPress={refreshBootstrap}>
              <RefreshCw size={18} color="#0f766e" />
            </Pressable>
            <Pressable style={styles.logoutBtn} onPress={handleLogout}>
              <LogOut size={16} color="#ffffff" />
              <Text style={styles.logoutText}>{isAr ? 'خروج' : 'Logout'}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{isAr ? 'المرضى' : 'Patients'}</Text>
            <Text style={styles.statValue}>{patients.length}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{isAr ? 'التخصصات' : 'Specialties'}</Text>
            <Text style={styles.statValue}>{specialties.length}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{isAr ? 'الإجمالي المالي' : 'Total'}</Text>
            <Text style={styles.statValue}>{totalRevenue}</Text>
          </View>
        </View>

        {statusMsg ? <Text style={styles.statusMsg}>{statusMsg}</Text> : null}

        {isAdmin ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{isAr ? 'إدارة التخصصات' : 'Manage Specialties'}</Text>
            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.flex1]}
                placeholder={isAr ? 'اسم التخصص (عربي)' : 'Name (AR)'}
                value={specNameAr}
                onChangeText={setSpecNameAr}
              />
              <TextInput
                style={[styles.input, styles.flex1]}
                placeholder={isAr ? 'الاسم (إنجليزي)' : 'Name (EN)'}
                value={specNameEn}
                onChangeText={setSpecNameEn}
              />
              <Pressable style={styles.addBtn} onPress={handleAddSpec}>
                <Plus size={18} color="#ffffff" />
              </Pressable>
            </View>

            {specialties.map((spec) => (
              <View key={spec.id} style={styles.specRow}>
                <Text style={styles.specName}>{isAr ? spec.name.ar : spec.name.en}</Text>
                <Pressable onPress={() => deleteSpecialty(spec.id)}>
                  <Trash2 size={18} color="#dc2626" />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>{isAr ? 'متابعة المرضى' : 'Patients Queue'}</Text>
        {patients.map((p) => (
          <View key={p.id} style={styles.card}>
            <View style={styles.patientHead}>
              <Text style={styles.patientName}>{p.fullName}</Text>
              <Text style={styles.stageTag}>{p.journeyStage}</Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {STAGES.map((st) => (
                <Pressable
                  key={st}
                  style={[styles.stageChip, p.journeyStage === st && styles.stageChipActive]}
                  onPress={() => updatePatientStage(p.id, st)}
                >
                  <Text style={[styles.stageChipText, p.journeyStage === st && styles.stageChipTextActive]}>
                    {st}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {session?.role === 'NURSE' || isAdmin ? (
              selectedPatientId === p.id ? (
                <View style={styles.vitalsBox}>
                  <View style={styles.row}>
                    <TextInput
                      style={[styles.input, styles.flex1]}
                      placeholder={isAr ? 'الضغط (مثال 120/80)' : 'BP'}
                      value={bp}
                      onChangeText={setBp}
                    />
                    <TextInput
                      style={[styles.input, styles.flex1]}
                      placeholder={isAr ? 'النبض' : 'HR'}
                      value={hr}
                      onChangeText={setHr}
                    />
                    <Pressable style={styles.saveBtn} onPress={() => handleSaveVitals(p.id)}>
                      <Text style={styles.saveBtnText}>{isAr ? 'حفظ' : 'Save'}</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable style={styles.linkBtn} onPress={() => setSelectedPatientId(p.id)}>
                  <Text style={styles.linkText}>
                    {isAr ? 'إدخال العلامات الحيوية' : 'Enter Vitals'}
                  </Text>
                </Pressable>
              )
            ) : null}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  container: { padding: 16, gap: 12, paddingBottom: 32 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 19, fontWeight: '700', color: '#0f172a' },
  role: { fontSize: 12, color: '#0f766e', fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    padding: 9,
    borderRadius: 10,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#dc2626',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  logoutText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statLabel: { fontSize: 12, color: '#475569' },
  statValue: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginTop: 2 },
  statusMsg: { color: '#0f766e', fontWeight: '700', fontSize: 13 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  flex1: { flex: 1 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    backgroundColor: '#ffffff',
  },
  addBtn: { backgroundColor: '#0f766e', padding: 10, borderRadius: 10 },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  specName: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  patientHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  patientName: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  stageTag: { fontSize: 11, fontWeight: '700', color: '#0f766e' },
  stageChip: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 6,
  },
  stageChipActive: { backgroundColor: '#0f766e', borderColor: '#0f766e' },
  stageChipText: { fontSize: 11, color: '#334155', fontWeight: '600' },
  stageChipTextActive: { color: '#ffffff' },
  vitalsBox: { marginTop: 4 },
  saveBtn: { backgroundColor: '#0f766e', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 },
  saveBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  linkBtn: { alignSelf: 'flex-start' },
  linkText: { color: '#0f766e', fontWeight: '700', fontSize: 12 },
});
