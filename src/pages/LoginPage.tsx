import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { api, extractErrorMessage } from '../services/api';
import type { UserRecord } from '../types';

export function LoginPage() {
  const { setSession } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'signin' | 'admin-setup'>('signin');
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get<{ adminSetupRequired: boolean }>('/meta/stats')
      .then((res) => setAdminSetupRequired(Boolean(res.data.adminSetupRequired)))
      .catch(() => {});
  }, []);

  const redirectForRole = (role: UserRecord['role']) => {
    if (role === 'admin') navigate('/admin');
    else if (role === 'foundation') navigate('/foundation');
    else navigate('/citizen');
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{ token: string; user: UserRecord }>('/auth/login', {
        email,
        password,
      });
      setSession(res.data.token, res.data.user);
      redirectForRole(res.data.user.role);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSetup = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{ token: string; user: UserRecord }>('/auth/setup-admin', {
        fullName,
        email,
        password,
      });
      setSession(res.data.token, res.data.user);
      redirectForRole('admin');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-[460px] mx-auto px-5 py-14 sm:py-20">
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#18352D]">
          {mode === 'admin-setup' ? 'First-Run Admin Setup' : 'Sign In to HopeBridge'}
        </h1>
        <p className="mt-2 text-sm text-[#455F56]">
          {mode === 'admin-setup'
            ? 'Create the initial administrator account to review foundation applications and monitor referrals.'
            : 'Access your Citizen, Foundation, or Administrator workspace.'}
        </p>
      </div>

      {adminSetupRequired && (
        <div className="mb-5 p-1 bg-[#EAF3EE] border border-[#D9E6DF] rounded-lg flex">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
              mode === 'signin' ? 'bg-white text-[#18352D] shadow-xs' : 'text-[#526B62]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin-setup');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
              mode === 'admin-setup' ? 'bg-white text-[#18352D] shadow-xs' : 'text-[#526B62]'
            }`}
          >
            Claim Admin Account
          </button>
        </div>
      )}

      <div className="bg-white border border-[#D9E6DF] rounded-2xl p-6 sm:p-8">
        {error && (
          <div className="mb-4 text-sm text-[#9F2D2D] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        {mode === 'signin' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors disabled:opacity-60"
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminSetup} className="space-y-4">
            <div>
              <label htmlFor="admin-name" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Administrator Name
              </label>
              <input
                id="admin-name"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Choose Password (min. 8 characters)
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#18352D] hover:bg-[#112620] rounded-lg transition-colors disabled:opacity-60"
            >
              {loading ? 'Creating admin account…' : 'Create Administrator Account'}
            </button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-[#EAF2ED] text-center text-sm text-[#455F56]">
          New to HopeBridge?{' '}
          <Link to="/register" className="font-semibold text-[#16865E] hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </main>
  );
}
