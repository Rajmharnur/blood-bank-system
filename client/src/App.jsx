import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Landing } from './pages/Landing';
import {
  AdminLogin,
  BloodBankLogin,
  DonorLogin,
  HospitalLogin,
  RequesterLogin,
} from './pages/auth/RoleLogins';
import { RegisterDonor } from './pages/auth/RegisterDonor';
import { RegisterRequester } from './pages/auth/RegisterRequester';
import { AdminDashboard } from './pages/dashboards/AdminDashboard';
import { BloodBankDashboard } from './pages/dashboards/BloodBankDashboard';
import { HospitalDashboard } from './pages/dashboards/HospitalDashboard';
import { DonorDashboard } from './pages/dashboards/DonorDashboard';
import { RequesterDashboard } from './pages/dashboards/RequesterDashboard';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />

          {/* 5 Login Portals */}
          <Route path="/login/donor" element={<DonorLogin />} />
          <Route path="/login/requester" element={<RequesterLogin />} />
          <Route path="/login/hospital" element={<HospitalLogin />} />
          <Route path="/login/blood-bank" element={<BloodBankLogin />} />
          <Route path="/login/admin" element={<AdminLogin />} />

          {/* Public Self-Registration */}
          <Route path="/register/donor" element={<RegisterDonor />} />
          <Route path="/register/requester" element={<RegisterRequester />} />

          {/* Role-Protected Dashboards */}
          <Route
            path="/dashboard/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/blood-bank"
            element={
              <ProtectedRoute allowedRoles={['BLOOD_BANK']}>
                <BloodBankDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/hospital"
            element={
              <ProtectedRoute allowedRoles={['HOSPITAL']}>
                <HospitalDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/donor"
            element={
              <ProtectedRoute allowedRoles={['DONOR']}>
                <DonorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/requester"
            element={
              <ProtectedRoute allowedRoles={['REQUESTER']}>
                <RequesterDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
