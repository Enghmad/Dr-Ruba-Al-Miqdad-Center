import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { MobileMedicalProvider, useMobileMedical } from './src/context/MobileMedicalContext';
import { LoginScreen } from './src/screens/LoginScreen';
import { PatientPortalScreen } from './src/screens/PatientPortalScreen';
import { StaffDashboardScreen } from './src/screens/StaffDashboardScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';

type RouteName = 'WELCOME' | 'LOGIN' | 'PATIENT_PORTAL' | 'STAFF_DASHBOARD';

const RootNavigator: React.FC = () => {
  const { session } = useMobileMedical();
  const [route, setRoute] = useState<RouteName>('WELCOME');
  const [selectedSpecialtyId, setSelectedSpecialtyId] = useState<string | undefined>();
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | undefined>();

  if (session && route === 'LOGIN') {
    return <StaffDashboardScreen onLoggedOut={() => setRoute('WELCOME')} />;
  }

  if (session && route === 'STAFF_DASHBOARD') {
    return <StaffDashboardScreen onLoggedOut={() => setRoute('WELCOME')} />;
  }

  if (route === 'LOGIN') {
    return (
      <LoginScreen
        onBack={() => setRoute('WELCOME')}
        onSuccess={() => setRoute('STAFF_DASHBOARD')}
      />
    );
  }

  if (route === 'PATIENT_PORTAL') {
    return (
      <PatientPortalScreen
        initialSpecialtyId={selectedSpecialtyId}
        initialDoctorId={selectedDoctorId}
        onBack={() => setRoute('WELCOME')}
      />
    );
  }

  return (
    <WelcomeScreen
      onOpenPatientPortal={(specialtyId, doctorId) => {
        setSelectedSpecialtyId(specialtyId);
        setSelectedDoctorId(doctorId);
        setRoute('PATIENT_PORTAL');
      }}
      onOpenLogin={() => setRoute(session ? 'STAFF_DASHBOARD' : 'LOGIN')}
    />
  );
};

export default function App() {
  return (
    <MobileMedicalProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </MobileMedicalProvider>
  );
}
