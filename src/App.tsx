import { MedicalProvider } from './context/MedicalContext';
import { MedicalCenterApp } from './components/MedicalCenterApp';

export function App() {
  return (
    <MedicalProvider>
      <MedicalCenterApp />
    </MedicalProvider>
  );
}

export default App;