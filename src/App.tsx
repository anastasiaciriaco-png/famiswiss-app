import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { useTranslation } from 'react-i18next';
import BottomNav from './components/BottomNav';
import { useTheme } from './lib/store';

const Welcome = lazy(() => import('./components/Welcome'));
const MapScreen = lazy(() => import('./screens/MapScreen'));
const ExploreScreen = lazy(() => import('./screens/ExploreScreen'));
const FavoritesScreen = lazy(() => import('./screens/FavoritesScreen'));
const MoreScreen = lazy(() => import('./screens/MoreScreen'));
// SOS is part of the main bundle so it opens instantly, also offline.
import SosScreen from './screens/SosScreen';

function OfflineNote() {
  const { t } = useTranslation();
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener('online', on);
    addEventListener('offline', off);
    return () => {
      removeEventListener('online', on);
      removeEventListener('offline', off);
    };
  }, []);
  if (online) return null;
  return (
    <p role="status" className="fixed inset-x-0 top-0 z-40 bg-ink px-4 pt-[env(safe-area-inset-top)] py-1.5 text-center text-[13px] text-bg">
      {t('offline')}
    </p>
  );
}

export default function App() {
  useTheme();
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <OfflineNote />
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<MapScreen />} />
          <Route path="/e/:id" element={<MapScreen />} />
          <Route path="/entdecken" element={<ExploreScreen />} />
          <Route path="/favoriten" element={<FavoritesScreen />} />
          <Route path="/sos" element={<SosScreen />} />
          <Route path="/mehr" element={<MoreScreen />} />
          <Route path="*" element={<MapScreen />} />
        </Routes>
      </Suspense>
      <BottomNav />
      <Suspense fallback={null}>
        <Welcome />
      </Suspense>
    </BrowserRouter>
  );
}
