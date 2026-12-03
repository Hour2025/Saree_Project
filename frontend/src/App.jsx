import { lazy, Suspense } from 'react';
import { useApp } from './context/useApp';
import RequestState from './components/common/RequestState';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import PublicLayout from './layouts/PublicLayout';
import LandingPage from './pages/public/LandingPage';
const DashboardLayout = lazy(() => import('./layouts/DashboardLayout'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const DriverDashboardPage = lazy(() => import('./pages/driver/DriverDashboardPage'));
const DriverVehiclesPage = lazy(() => import('./pages/driver/DriverVehiclesPage'));
const DriverWalletPage = lazy(() => import('./pages/driver/DriverWalletPage'));
const AiUploadPage = lazy(() => import('./pages/driver/AiUploadPage'));
const DriverTransactionsPage = lazy(() => import('./pages/driver/DriverTransactionsPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminVehiclesPage = lazy(() => import('./pages/admin/AdminVehiclesPage'));
const AdminManualVerificationPage = lazy(() => import('./pages/admin/AdminManualVerificationPage'));
const AdminTransactionsPage = lazy(() => import('./pages/admin/AdminTransactionsPage'));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'));

function ProtectedPortal({ role }) {
  const { currentUser, restore } = useApp();
  if (restore.loading || restore.error) return <RequestState resource={restore} />;
  if (!currentUser) return <Navigate to="/login" replace />;
  if (currentUser.role !== role) return <Navigate to={`/${currentUser.role}`} replace />;
  return <DashboardLayout key={currentUser.id} portalRole={role} />;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Suspense fallback={<p role="status" className="p-6">جارٍ تحميل الصفحة…</p>}>
          <Routes>
            {/* Public & Auth Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Driver Dashboard Routes */}
            <Route path="/driver" element={<ProtectedPortal role="driver" />}>
              <Route index element={<DriverDashboardPage />} />
              <Route path="vehicles" element={<DriverVehiclesPage />} />
              <Route path="wallet" element={<DriverWalletPage />} />
              <Route path="ai-scan" element={<AiUploadPage />} />
              <Route path="transactions" element={<DriverTransactionsPage />} />
              <Route path="*" element={<Navigate to="/driver" replace />} />
            </Route>

            {/* Admin Dashboard Routes */}
            <Route path="/admin" element={<ProtectedPortal role="admin" />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="vehicles" element={<AdminVehiclesPage />} />
              <Route path="reviews" element={<AdminManualVerificationPage />} />
              <Route path="transactions" element={<AdminTransactionsPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AppProvider>
  );
}
