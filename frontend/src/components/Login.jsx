import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Mail, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-fin-dark">
      <div className="w-full max-w-md rounded-2xl bg-fin-card border border-fin-border p-8 shadow-xl">
        <div className="flex items-center gap-2 mb-6">
          <LogIn className="w-8 h-8 text-fin-accent" />
          <h1 className="text-2xl font-bold text-slate-100">ZeroTrust Banking</h1>
        </div>
        <p className="text-slate-400 text-sm mb-6">Sign in — we’ll snapshot your device for trust scoring.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-slate-400 mb-1">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-fin-dark border border-fin-border text-slate-200 focus:ring-2 focus:ring-fin-accent"
                placeholder="you@example.com"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-slate-400 mb-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-fin-dark border border-fin-border text-slate-200 focus:ring-2 focus:ring-fin-accent"
                placeholder="••••••••"
                required
              />
            </div>
          </div>
          {error && (
            <p className="text-fin-danger text-sm">{error}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-fin-accent hover:bg-fin-accentHover text-white font-medium transition disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <p className="mt-6 text-center text-slate-500 text-sm">
          No account?{' '}
          <Link to="/register" className="text-fin-accent hover:underline">Register</Link>
        </p>
      </div>
    </div>
  );
}
