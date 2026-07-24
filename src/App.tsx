import '@/lib/sentry';
import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ErrorBusProvider } from '@/components/ErrorBus';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import PublicPagesAdmin from '@/pages/PublicPagesAdmin';
import RestaurantsGerichtePage from '@/pages/RestaurantsGerichtePage';
import RestaurantsGerichteDetailPage from '@/pages/RestaurantsGerichteDetailPage';
import BestellrundenPage from '@/pages/BestellrundenPage';
import BestellrundenDetailPage from '@/pages/BestellrundenDetailPage';
import EinzelbestellungenPage from '@/pages/EinzelbestellungenPage';
import EinzelbestellungenDetailPage from '@/pages/EinzelbestellungenDetailPage';
// <custom:imports>
const BestellrundeStartenPage = lazy(() => import('@/pages/intents/BestellrundeStartenPage'));
const BestellrundeAbschliessenPage = lazy(() => import('@/pages/intents/BestellrundeAbschliessenPage'));
// </custom:imports>

// Lazy: public pages live outside <Layout> and only load on /#/public/:slug —
// dashboard users never pay for them, anonymous visitors skip the dashboard.
const PublicPage = lazy(() => import('@/pages/public/PublicPage'));

export default function App() {
  return (
    <ErrorBoundary>
      <ErrorBusProvider>
        <HashRouter>
          <ActionsProvider>
            <Routes>
              <Route path="public/:slug" element={<Suspense fallback={null}><PublicPage /></Suspense>} />
              <Route element={<Layout />}>
                <Route index element={<DashboardOverview />} />
                <Route path="restaurants-&-gerichte" element={<RestaurantsGerichtePage />} />
                <Route path="restaurants-&-gerichte/:id" element={<RestaurantsGerichteDetailPage />} />
                <Route path="bestellrunden" element={<BestellrundenPage />} />
                <Route path="bestellrunden/:id" element={<BestellrundenDetailPage />} />
                <Route path="einzelbestellungen" element={<EinzelbestellungenPage />} />
                <Route path="einzelbestellungen/:id" element={<EinzelbestellungenDetailPage />} />
                <Route path="admin" element={<AdminPage />} />
                <Route path="verwaltung/oeffentliche-seiten" element={<PublicPagesAdmin />} />
                {/* <custom:routes> */}
                <Route path="intents/bestellrunde-starten" element={<Suspense fallback={null}><BestellrundeStartenPage /></Suspense>} />
                <Route path="intents/bestellrunde-abschliessen" element={<Suspense fallback={null}><BestellrundeAbschliessenPage /></Suspense>} />
                {/* </custom:routes> */}
              </Route>
            </Routes>
          </ActionsProvider>
        </HashRouter>
      </ErrorBusProvider>
    </ErrorBoundary>
  );
}
