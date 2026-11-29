import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import AppLayout from '@/components/layout/AppLayout';
import { Analytics } from "@vercel/analytics/react";

// Pages (Lazy loaded for optimization)
const LandingPage = lazy(() => import('@/pages/LandingPage'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Practice = lazy(() => import('@/pages/Practice'));
const AIInterview = lazy(() => import('@/pages/AIInterview'));
const LiveVoiceInterview = lazy(() => import('@/pages/LiveVoiceInterview'));
const Coding = lazy(() => import('@/pages/Coding'));
const ResumeAnalyzer = lazy(() => import('@/pages/ResumeAnalyzer'));
const QuestionBank = lazy(() => import('@/pages/QuestionBank'));
const Progress = lazy(() => import('@/pages/Progress'));
const Roadmap = lazy(() => import('@/pages/Roadmap'));
const Profile = lazy(() => import('@/pages/Profile'));

// Auth (Lazy loaded)
const Login = lazy(() => import('@/pages/auth/Login'));
const Register = lazy(() => import('@/pages/auth/Register'));
const ForgotPassword = lazy(() => import('@/pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/auth/ResetPassword'));
const VerifyEmail = lazy(() => import('@/pages/auth/VerifyEmail'));

// Legal
const PrivacyPolicy = lazy(() => import('@/pages/PrivacyPolicy'));
const TermsConditions = lazy(() => import('@/pages/TermsConditions'));

// 404
const NotFound: React.FC = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center text-center">
    <h1 className="text-display artem-gradient-text mb-2">404</h1>
    <p className="text-body-lg text-text-secondary mb-6">Page not found</p>
    <a href="/" className="text-primary hover:text-primary-hover font-medium">
      Go Home
    </a>
  </div>
);

// Full-screen loading: shown while restoring session
const FullScreenLoader: React.FC = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-background">
    <div className="flex items-center gap-2.5 mb-6 select-none">
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-gradient-to-br from-cobalt to-[#0E5CE6] text-white font-display text-sm font-bold tracking-tight">
        A
      </span>
      <span className="font-syne text-xl font-bold tracking-tight text-text-primary">
        Artem<span className="text-lime-accent">.</span>
      </span>
    </div>
    <div className="animate-spin rounded-full h-7 w-7 border-2 border-transparent border-t-cobalt border-b-cyan" />
  </div>
);

// Loading fallback for Suspense (within the app shell)
const PageLoader: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
  </div>
);

// Protected route wrapper: redirects to /login if not authenticated, or guides onboarding
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const location = useLocation();

  if (isLoading) {
    return <FullScreenLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Step 1: Complete profile details
  if (!user?.isProfileCompleted && location.pathname !== '/profile') {
    return <Navigate to="/profile?onboarding=true" replace />;
  }

  // Step 2: Upload resume before accessing other sections
  if (user?.isProfileCompleted && !user?.hasUploadedResume && location.pathname !== '/resume' && location.pathname !== '/profile') {
    return <Navigate to="/resume?onboarding=true" replace />;
  }

  return <>{children}</>;
};

// Guest-only route: redirects authenticated users to their next appropriate stage
const GuestRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);

  if (isLoading) {
    return <FullScreenLoader />;
  }

  if (isAuthenticated) {
    if (!user?.isProfileCompleted) {
      return <Navigate to="/profile?onboarding=true" replace />;
    }
    if (!user?.hasUploadedResume) {
      return <Navigate to="/resume?onboarding=true" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// Auth-aware home route: landing page for guests, dashboard or onboarding redirect for users
const HomeRoute: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);

  if (isLoading) {
    return <FullScreenLoader />;
  }

  if (isAuthenticated) {
    if (!user?.isProfileCompleted) {
      return <Navigate to="/profile?onboarding=true" replace />;
    }
    if (!user?.hasUploadedResume) {
      return <Navigate to="/resume?onboarding=true" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return <LandingPage />;
};

const App: React.FC = () => {
  const checkSession = useAuthStore((s) => s.checkSession);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  return (
    <Suspense fallback={<FullScreenLoader />}>
      <Routes>
        {/* Public home: landing page or redirect to dashboard */}
        <Route path="/" element={<HomeRoute />} />

        {/* Legal pages */}
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsConditions />} />

        {/* Auth routes: only for guests */}
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
        <Route path="/reset-password" element={<GuestRoute><ResetPassword /></GuestRoute>} />
        <Route path="/verify-email" element={<VerifyEmail />} />

        {/* Dedicated Live Real-Time Voice Interview Experience */}
        <Route path="/ai-interview/live" element={<ProtectedRoute><LiveVoiceInterview /></ProtectedRoute>} />

        {/* App routes: protected */}
        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/ai-interview" element={<AIInterview />} />
          <Route path="/coding" element={<Coding />} />
          <Route path="/resume" element={<ResumeAnalyzer />} />
          <Route path="/questions" element={<QuestionBank />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/roadmap" element={<Roadmap />} />
          <Route path="/profile" element={<Profile />} />

          {/* Route aliases */}
          <Route path="/resume-analyzer" element={<Navigate to="/resume" replace />} />
          <Route path="/question-bank" element={<Navigate to="/questions" replace />} />
          <Route path="/interview" element={<Navigate to="/ai-interview" replace />} />
          <Route path="/settings" element={<Navigate to="/profile" replace />} />
          <Route path="/voice" element={<Navigate to="/ai-interview/live" replace />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

export default App;
