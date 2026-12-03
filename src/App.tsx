import { HashRouter, BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { WorkspaceProvider } from './contexts/WorkspaceContext';
import { AppShell } from './components/layout/AppShell';
import { Spinner } from './components/ui';
import { DATA_MODE } from './shared/constants';

import LandingPage from './pages/Landing';
import LoginPage from './pages/Login';
import RegisterPage from './pages/Register';
import PublicPortfolioPage from './pages/PublicPortfolio';
import NotFoundPage from './pages/NotFound';

import StudentDashboard from './pages/student/Dashboard';
import StudentProfile from './pages/student/Profile';
import StudentAcademics from './pages/student/Academics';
import StudentAssessment from './pages/student/Assessment';
import StudentProjects from './pages/student/Projects';
import StudentCertifications from './pages/student/Certifications';
import StudentCareers from './pages/student/CareerExplorer';
import StudentCareerValidation from './pages/student/CareerValidation';
import StudentDevelopment from './pages/student/Development';
import StudentPortfolio from './pages/student/Portfolio';
import StudentSupport from './pages/student/Support';

import AdminDashboard from './pages/admin/Dashboard';
import AdminStudents from './pages/admin/Students';
import AdminAcademics from './pages/admin/Academics';
import AdminQuestionnaires from './pages/admin/Questionnaires';
import AdminCompetencies from './pages/admin/Competencies';
import AdminCareers from './pages/admin/Careers';
import AdminCertifications from './pages/admin/Certifications';
import AdminDevelopment from './pages/admin/Development';
import AdminReports from './pages/admin/Reports';
import AdminSupport from './pages/admin/Support';
import AdminLogs from './pages/admin/Logs';
import AdminSettings from './pages/admin/Settings';

function RequireRole({ role, children }: { role: 'student' | 'admin'; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner label="Restoring your session" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/app'} replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/portfolio/:slug" element={<PublicPortfolioPage />} />
      <Route path="/about/modes" element={<LandingPage />} />

      <Route
        path="/app"
        element={
          <RequireRole role="student">
            <WorkspaceProvider>
              <AppShell variant="student" />
            </WorkspaceProvider>
          </RequireRole>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="academics" element={<StudentAcademics />} />
        <Route path="assessment" element={<StudentAssessment />} />
        <Route path="projects" element={<StudentProjects />} />
        <Route path="certifications" element={<StudentCertifications />} />
        <Route path="careers" element={<StudentCareers />} />
        <Route path="career-validation" element={<StudentCareerValidation />} />
        <Route path="development" element={<StudentDevelopment />} />
        <Route path="portfolio" element={<StudentPortfolio />} />
        <Route path="support" element={<StudentSupport />} />
      </Route>

      <Route
        path="/admin"
        element={
          <RequireRole role="admin">
            <AppShell variant="admin" />
          </RequireRole>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="academics" element={<AdminAcademics />} />
        <Route path="questionnaires" element={<AdminQuestionnaires />} />
        <Route path="competencies" element={<AdminCompetencies />} />
        <Route path="careers" element={<AdminCareers />} />
        <Route path="certifications" element={<AdminCertifications />} />
        <Route path="development" element={<AdminDevelopment />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="support" element={<AdminSupport />} />
        <Route path="logs" element={<AdminLogs />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  const Router = DATA_MODE === 'static' ? HashRouter : BrowserRouter;
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <AppRoutes />
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}
