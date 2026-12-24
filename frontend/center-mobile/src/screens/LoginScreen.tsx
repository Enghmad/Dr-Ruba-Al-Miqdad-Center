import React, { useState } from 'react';
import { ArrowRight, Lock, ShieldCheck, User } from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMobileMedical } from '../context/MobileMedicalContext';
import type { UserRole } from '../types/medical';

interface LoginScreenProps {
  onBack: () => void;
  onSuccess: () => void;
}

const ROLES: { value: UserRole; ar: string; en: string }[] = [
  { value: 'ADMIN', ar: 'إدارة', en: 'Admin' },
  { value: 'DOCTOR', ar: 'طبيب', en: 'Doctor' },
  { value: 'RECEPTIONIST', ar: 'استقبال', en: 'Reception' },
  { value: 'NURSE', ar: 'تمريض', en: 'Nursing' },
];

export const LoginScreen: React.FC<LoginScreenProps> = ({ onBack, onSuccess }) => {
  const { language, hasAdminAccount, loginWithAccount, registerAdminAccount } = useMobileMedical();
  const isAr = language === 'ar';

  const [isRegisterMode, setIsRegisterMode] = useState(!hasAdminAccount);
  const [role, setRole] = useState<UserRole>('ADMIN');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullNameAr, setFullNameAr] = useState('');
  const [fullNameEn, setFullNameEn] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!username.trim() || !password.trim()) {
      setErrorMsg(isAr ? 'يرجى إدخال اسم المستخدم وكلمة المرور' : 'Username and password required');
      return;
    }

    setSubmitting(true);
    const result = isRegisterMode
      ? await registerAdminAccount({
          username: username.trim(),
          password,
          fullNameAr: fullNameAr.trim() || username.trim(),
          fullNameEn: fullNameEn.trim() || fullNameAr.trim() || username.trim(),
        })
      : await loginWithAccount(username.trim(), password, role);
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error || (isAr ? 'فشل العملية' : 'Action failed'));
      return;
    }
    onSuccess();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Pressable style={styles.backRow} onPress={onBack}>
          <ArrowRight size={18} color="#0f766e" />
          <Text style={styles.backText}>{isAr ? 'العودة للرئيسية' : 'Back to Welcome'}</Text>
        </Pressable>

        <View style={styles.card}>
          <View style={styles.iconHeader}>
            <ShieldCheck size={28} color="#0f766e" />
          </View>
          <Text style={styles.title}>
            {isRegisterMode
              ? isAr
                ? 'إنشاء حساب المدير العام الأول'
                : 'Register Initial Admin'
              : isAr
                ? 'تسجيل دخول الكادر'
                : 'Staff Sign In'}
          </Text>

          {!isRegisterMode ? (
            <View style={styles.rolesRow}>
              {ROLES.map((item) => {
                const active = item.value === role;
                return (
                  <Pressable
                    key={item.value}
                    style={[styles.roleChip, active && styles.roleChipActive]}
                    onPress={() => setRole(item.value)}
                  >
                    <Text style={[styles.roleText, active && styles.roleTextActive]}>
                      {isAr ? item.ar : item.en}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <>
              <TextInput
                style={styles.input}
                placeholder={isAr ? 'الاسم الكامل (عربي)' : 'Full Name (AR)'}
                value={fullNameAr}
                onChangeText={setFullNameAr}
              />
              <TextInput
                style={styles.input}
                placeholder={isAr ? 'الاسم الكامل (إنجليزي)' : 'Full Name (EN)'}
                value={fullNameEn}
                onChangeText={setFullNameEn}
              />
            </>
          )}

          <View style={styles.inputWrap}>
            <User size={18} color="#64748b" />
            <TextInput
              style={styles.inputFlex}
              placeholder={isAr ? 'اسم المستخدم' : 'Username'}
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
            />
          </View>

          <View style={styles.inputWrap}>
            <Lock size={18} color="#64748b" />
            <TextInput
              style={styles.inputFlex}
              placeholder={isAr ? 'كلمة المرور' : 'Password'}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <Pressable style={styles.submitBtn} onPress={handleSubmit} disabled={submitting}>
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitText}>
                {isRegisterMode
                  ? isAr
                    ? 'إنشاء الحساب والدخول'
                    : 'Create & Sign In'
                  : isAr
                    ? 'دخول'
                    : 'Sign In'}
              </Text>
            )}
          </Pressable>

          {!hasAdminAccount ? (
            <Pressable
              style={styles.switchBtn}
              onPress={() => setIsRegisterMode((prev) => !prev)}
            >
              <Text style={styles.switchText}>
                {isRegisterMode
                  ? isAr
                    ? 'لدي حساب بالفعل — تسجيل الدخول'
                    : 'Already have an account — Sign In'
                  : isAr
                    ? 'إنشاء حساب المدير العام الأول'
                    : 'Create Initial Admin'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1, padding: 16, justifyContent: 'center', gap: 12 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  backText: { color: '#0f766e', fontWeight: '700' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  iconHeader: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#f0fdfa',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  title: { fontSize: 20, fontWeight: '700', color: '#0f172a', textAlign: 'center' },
  rolesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  roleChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  roleChipActive: { backgroundColor: '#0f766e', borderColor: '#0f766e' },
  roleText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  roleTextActive: { color: '#ffffff' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
  },
  inputFlex: { flex: 1, paddingVertical: 11, fontSize: 14, color: '#0f172a' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0f172a',
  },
  errorText: { color: '#b91c1c', fontSize: 13, textAlign: 'center' },
  submitBtn: {
    backgroundColor: '#0f766e',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  switchBtn: { alignItems: 'center', paddingVertical: 4 },
  switchText: { color: '#0f766e', fontWeight: '600', fontSize: 13 },
});
