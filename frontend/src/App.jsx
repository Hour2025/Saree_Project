import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import LandingPage from './pages/public/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import DriverDashboardPage from './pages/driver/DriverDashboardPage';
import DriverVehiclesPage from './pages/driver/DriverVehiclesPage';
import DriverWalletPage from './pages/driver/DriverWalletPage';
import AiUploadPage from './pages/driver/AiUploadPage';
import DriverTransactionsPage from './pages/driver/DriverTransactionsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminVehiclesPage from './pages/admin/AdminVehiclesPage';
import AdminManualVerificationPage from './pages/admin/AdminManualVerificationPage';
import AdminTransactionsPage from './pages/admin/AdminTransactionsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public & Auth Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>

          {/* Driver Dashboard Routes */}
          <Route path="/driver" element={<DashboardLayout portalRole="driver" />}>
            <Route index element={<DriverDashboardPage />} />
            <Route path="vehicles" element={<DriverVehiclesPage />} />
            <Route path="wallet" element={<DriverWalletPage />} />
            <Route path="ai-scan" element={<AiUploadPage />} />
            <Route path="transactions" element={<DriverTransactionsPage />} />
          </Route>

          {/* Admin Dashboard Routes */}
          <Route path="/admin" element={<DashboardLayout portalRole="admin" />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="vehicles" element={<AdminVehiclesPage />} />
            <Route path="reviews" element={<AdminManualVerificationPage />} />
            <Route path="transactions" element={<AdminTransactionsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
