import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { api, extractErrorMessage } from '../services/api';
import {
  ASSISTANCE_CATEGORIES,
  INDIAN_STATES,
  type AssistanceCategory,
  type Organization,
  type UserRecord,
} from '../types';

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'foundation' ? 'foundation' : 'citizen';
  const { setSession, language } = useApp();
  const navigate = useNavigate();

  const [role, setRole] = useState<'citizen' | 'foundation'>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Telangana');

  // Foundation-specific fields
  const [orgName, setOrgName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [orgDescription, setOrgDescription] = useState('');
  const [orgAddress, setOrgAddress] = useState('');
  const [orgPhone, setOrgPhone] = useState('');
  const [orgWebsite, setOrgWebsite] = useState('');
  const [services, setServices] = useState<AssistanceCategory[]>(['emergency_shelter']);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleService = (cat: AssistanceCategory) => {
    setServices((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (role === 'foundation' && services.length === 0) {
      setError('Please select at least one support service offered by your foundation.');
      return;
    }

    setLoading(true);
    try {
      const payload =
        role === 'foundation'
          ? {
              fullName,
              email,
              password,
              phone,
              city,
              state,
              role,
              preferredLanguage: language,
              organization: {
                name: orgName,
                registrationNumber,
                description: orgDescription,
                city,
                state,
                address: orgAddress,
                contactPhone: orgPhone || phone,
                website: orgWebsite,
                services,
              },
            }
          : {
              fullName,
              email,
              password,
              phone,
              city,
              state,
              role,
              preferredLanguage: language,
            };

      const res = await api.post<{
        token: string;
        user: UserRecord;
        organization?: Organization;
      }>('/auth/register', payload);

      setSession(res.data.token, res.data.user, res.data.organization ?? null);
      navigate(role === 'foundation' ? '/foundation' : '/citizen');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-[660px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#18352D]">
          {role === 'foundation' ? 'Register Your Foundation' : 'Create a Citizen Account'}
        </h1>
        <p className="mt-2 text-sm text-[#455F56]">
          {role === 'foundation'
            ? 'New organizations remain hidden from public search until verified by an administrator.'
            : 'Submit referrals, track request milestones, and receive in-app updates.'}
        </p>
      </div>

      <div className="mb-6 p-1 bg-[#EAF3EE] border border-[#D9E6DF] rounded-lg flex max-w-md mx-auto">
        <button
          type="button"
          onClick={() => setRole('citizen')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            role === 'citizen' ? 'bg-white text-[#18352D] shadow-xs' : 'text-[#526B62]'
          }`}
        >
          Citizen / Helper
        </button>
        <button
          type="button"
          onClick={() => setRole('foundation')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            role === 'foundation' ? 'bg-white text-[#18352D] shadow-xs' : 'text-[#526B62]'
          }`}
        >
          Foundation / NGO
        </button>
      </div>

      <div className="bg-white border border-[#D9E6DF] rounded-2xl p-6 sm:p-8">
        {error && (
          <div className="mb-5 text-sm text-[#9F2D2D] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-[#18352D] mb-1.5">
                {role === 'foundation' ? 'Coordinator Full Name' : 'Full Name'}
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Password (min. 8 characters)
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="reg-phone" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Phone Number (optional)
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-city" className="block text-sm font-medium text-[#18352D] mb-1.5">
                City
              </label>
              <input
                id="reg-city"
                type="text"
                required={role === 'foundation'}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="reg-state" className="block text-sm font-medium text-[#18352D] mb-1.5">
                State
              </label>
              <select
                id="reg-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {role === 'foundation' && (
            <div className="pt-5 border-t border-[#D9E6DF] space-y-4">
              <h2 className="font-display text-base font-semibold text-[#18352D]">
                Organization Profile
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="org-name" className="block text-sm font-medium text-[#18352D] mb-1.5">
                    Organization Name
                  </label>
                  <input
                    id="org-name"
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="org-reg" className="block text-sm font-medium text-[#18352D] mb-1.5">
                    Registration Number (optional)
                  </label>
                  <input
                    id="org-reg"
                    type="text"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="org-address" className="block text-sm font-medium text-[#18352D] mb-1.5">
                  Primary Address / Office Area
                </label>
                <input
                  id="org-address"
                  type="text"
                  required
                  value={orgAddress}
                  onChange={(e) => setOrgAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="org-phone" className="block text-sm font-medium text-[#18352D] mb-1.5">
                    Organization Contact Phone
                  </label>
                  <input
                    id="org-phone"
                    type="tel"
                    required
                    value={orgPhone}
                    onChange={(e) => setOrgPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="org-web" className="block text-sm font-medium text-[#18352D] mb-1.5">
                    Website (optional)
                  </label>
                  <input
                    id="org-web"
                    type="url"
                    placeholder="https://"
                    value={orgWebsite}
                    onChange={(e) => setOrgWebsite(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="org-desc" className="block text-sm font-medium text-[#18352D] mb-1.5">
                  Brief Description of Support Services
                </label>
                <textarea
                  id="org-desc"
                  rows={3}
                  required
                  minLength={10}
                  value={orgDescription}
                  onChange={(e) => setOrgDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                />
              </div>

              <div>
                <div className="text-sm font-medium text-[#18352D] mb-2">Services Offered</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ASSISTANCE_CATEGORIES.map((cat) => (
                    <label
                      key={cat.value}
                      className="flex items-center gap-2 text-sm text-[#455F56] cursor-pointer py-1"
                    >
                      <input
                        type="checkbox"
                        checked={services.includes(cat.value)}
                        onChange={() => toggleService(cat.value)}
                        className="accent-[#16865E] w-4 h-4 rounded"
                      />
                      <span>{cat.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors disabled:opacity-60"
          >
            {loading
              ? 'Creating account…'
              : role === 'foundation'
              ? 'Submit Foundation Application'
              : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#EAF2ED] text-center text-sm text-[#455F56]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#16865E] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
