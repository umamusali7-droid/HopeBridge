import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { FoundationsPage } from './pages/FoundationsPage';
import { FoundationDetailPage } from './pages/FoundationDetailPage';
import { HelpSomeonePage } from './pages/HelpSomeonePage';
import { TrackRequestPage } from './pages/TrackRequestPage';
import { ReportIssuePage } from './pages/ReportIssuePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { CitizenDashboard } from './pages/CitizenDashboard';
import { FoundationDashboard } from './pages/FoundationDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import type { UserRole } from './types';

function ProtectedRoute({ allowedRoles, children }: { allowedRoles: UserRole[]; children: ReactNode }) {
  const { user } = useApp();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function AppShell() {
  const location = useLocation();
  const isDashboard =
    location.pathname.startsWith('/citizen') ||
    location.pathname.startsWith('/foundation/') === false && location.pathname === '/foundation' ||
    location.pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col bg-[#F5FAF7] text-[#18352D]">
      <Navbar />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/foundations" element={<FoundationsPage />} />
          <Route path="/foundations/:id" element={<FoundationDetailPage />} />
          <Route path="/help" element={<HelpSomeonePage />} />
          <Route path="/track" element={<TrackRequestPage />} />
          <Route path="/report-issue" element={<ReportIssuePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/citizen"
            element={
              <ProtectedRoute allowedRoles={['citizen']}>
                <CitizenDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/foundation"
            element={
              <ProtectedRoute allowedRoles={['foundation']}>
                <FoundationDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      {!isDashboard && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AppProvider>
  );
}
