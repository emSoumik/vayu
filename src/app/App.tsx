import { LanguageProvider } from './context/LanguageContext';
import { PlacesProvider } from './context/PlacesContext';
import { PhoneStage } from './mobile/PhoneStage';

export default function App() {
  return (
    <LanguageProvider>
      <PlacesProvider>
        <main aria-label="Vayu" tabIndex={-1} style={{ outline: 'none' }}>
          <PhoneStage />
        </main>
      </PlacesProvider>
    </LanguageProvider>
  );
}
