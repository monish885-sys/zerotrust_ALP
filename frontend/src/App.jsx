import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LogProvider } from './context/LogContext';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';

function PrivateRoute({ children }) {
  const { token, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-fin-dark">
        <div className="text-slate-400">Loading...</div>
      </div>
    );
  }
  return token ? children : <Navigate to="/login" replace />;
}

function PublicRedirect({ children }) {
  const { token, loading } = useAuth();
  if (loading) return null;
  return token ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LogProvider>
          <Routes>
            <Route path="/login" element={<PublicRedirect><Login /></PublicRedirect>} />
            <Route path="/register" element={<PublicRedirect><Register /></PublicRedirect>} />
            <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </LogProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
