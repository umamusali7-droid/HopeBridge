import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { useApp } from '../context/AppContext';
import { api, extractErrorMessage } from '../services/api';
import {
  CATEGORY_LABELS,
  INDIAN_STATES,
  getStatusBadgeClasses,
  type AssistanceRequest,
  type NotificationItem,
  type UserRecord,
} from '../types';

interface CitizenStats {
  total: number;
  pending: number;
  accepted: number;
  completed: number;
}

export function CitizenDashboard() {
  const { user, setUnreadNotifications, refreshSession } = useApp();
  const [tab, setTab] = useState<'overview' | 'requests' | 'notifications' | 'profile'>('overview');
  const [requests, setRequests] = useState<AssistanceRequest[]>([]);
  const [stats, setStats] = useState<CitizenStats>({ total: 0, pending: 0, accepted: 0, completed: 0 });
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || '');
  const [state, setState] = useState(user?.state || 'Telangana');
  const [profileSaved, setProfileSaved] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [reqRes, ntfRes] = await Promise.all([
        api.get<{ requests: AssistanceRequest[]; stats: CitizenStats }>('/citizen/requests'),
        api.get<{ notifications: NotificationItem[] }>('/notifications'),
      ]);
      setRequests(reqRes.data.requests);
      setStats(reqRes.data.stats);
      setNotifications(ntfRes.data.notifications);
      setUnreadNotifications(ntfRes.data.notifications.filter((n) => !n.isRead).length);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [setUnreadNotifications]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkAllRead = async () => {
    await api.patch('/notifications/read-all');
    loadData();
  };

  const handleRespond = async (requestId: string) => {
    if (replyText.trim().length < 3) return;
    try {
      await api.post(`/citizen/requests/${requestId}/respond`, { additionalInfo: replyText });
      setReplyingId(null);
      setReplyText('');
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileSaved('');
    try {
      await api.patch<{ user: UserRecord }>('/auth/profile', { fullName, phone, city, state });
      await refreshSession();
      setProfileSaved('Profile updated.');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DashboardLayout
      roleTitle="Citizen / Helper"
      activeItem={tab}
      onSelectItem={(id) => setTab(id as typeof tab)}
      items={[
        { id: 'overview', label: 'Dashboard' },
        { id: 'help', label: 'Help Someone', to: '/help' },
        { id: 'foundations', label: 'Find Foundations', to: '/foundations' },
        { id: 'requests', label: 'My Requests', badge: requests.length },
        { id: 'notifications', label: 'Notifications', badge: unreadCount },
        { id: 'profile', label: 'Profile' },
      ]}
    >
      {error && (
        <div className="mb-6 text-sm text-[#9F2D2D] bg-[#FDF2F2] border border-[#F5C6C6] rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18352D]">
                Welcome, {user?.fullName.split(' ')[0]}
              </h1>
              <p className="mt-1 text-sm text-[#455F56]">
                Track your submitted referrals and connect people with verified foundations.
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                to="/foundations"
                className="px-4 py-2 text-sm font-medium text-[#18352D] bg-white border border-[#C6DBD1] hover:border-[#16865E] rounded-lg"
              >
                Find Foundations
              </Link>
              <Link
                to="/help"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg"
              >
                Submit New Request
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#D9E6DF] border border-[#D9E6DF] rounded-xl overflow-hidden">
            <div className="bg-white p-5">
              <div className="font-mono text-2xl font-semibold text-[#18352D] tabular-nums">{stats.total}</div>
              <div className="text-xs text-[#526B62] mt-1">Submitted requests</div>
            </div>
            <div className="bg-white p-5">
              <div className="font-mono text-2xl font-semibold text-[#2E628D] tabular-nums">{stats.pending}</div>
              <div className="text-xs text-[#526B62] mt-1">Pending review</div>
            </div>
            <div className="bg-white p-5">
              <div className="font-mono text-2xl font-semibold text-[#16865E] tabular-nums">{stats.accepted}</div>
              <div className="text-xs text-[#526B62] mt-1">Accepted / Arranged</div>
            </div>
            <div className="bg-white p-5">
              <div className="font-mono text-2xl font-semibold text-[#18352D] tabular-nums">{stats.completed}</div>
              <div className="text-xs text-[#526B62] mt-1">Completed referrals</div>
            </div>
          </div>

          <section className="bg-white border border-[#D9E6DF] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EAF2ED] flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#18352D]">Recent Referrals</h2>
              <button
                type="button"
                onClick={() => setTab('requests')}
                className="text-xs font-medium text-[#16865E] hover:underline"
              >
                View all
              </button>
            </div>
            {loading ? (
              <div className="p-6 text-sm text-[#526B62]">Loading your referrals…</div>
            ) : requests.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-[#455F56]">
                  You have not submitted any referrals yet.
                </p>
                <Link
                  to="/help"
                  className="inline-block px-4 py-2 text-sm font-semibold text-white bg-[#16865E] rounded-lg"
                >
                  Help Someone Now
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5FAF7] text-xs text-[#526B62] text-left">
                    <tr>
                      <th className="px-5 py-3 font-medium">Request ID</th>
                      <th className="px-5 py-3 font-medium">Category</th>
                      <th className="px-5 py-3 font-medium">Location</th>
                      <th className="px-5 py-3 font-medium">Foundation</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAF2ED]">
                    {requests.slice(0, 5).map((r) => (
                      <tr key={r.id} className="hover:bg-[#F9FCFA]">
                        <td className="px-5 py-3.5 font-mono text-xs text-[#18352D]">{r.requestCode}</td>
                        <td className="px-5 py-3.5 text-[#18352D]">{CATEGORY_LABELS[r.assistanceCategory]}</td>
                        <td className="px-5 py-3.5 text-[#526B62]">{r.city}, {r.state}</td>
                        <td className="px-5 py-3.5 text-[#455F56]">{r.matchedOrganizationName || 'Pending'}</td>
                        <td className={`px-5 py-3.5 text-xs ${getStatusBadgeClasses(r.status)}`}>{r.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'requests' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h1 className="font-display text-2xl font-bold text-[#18352D]">My Referrals</h1>
            <Link to="/help" className="px-4 py-2 text-sm font-semibold text-white bg-[#16865E] rounded-lg">
              New Referral
            </Link>
          </div>
          {requests.length === 0 ? (
            <div className="bg-white border border-[#D9E6DF] rounded-xl p-10 text-center text-sm text-[#526B62]">
              No referrals submitted yet.
            </div>
          ) : (
            <div className="space-y-4">
              {requests.map((r) => (
                <article key={r.id} className="bg-white border border-[#D9E6DF] rounded-xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-mono text-xs text-[#526B62]">{r.requestCode}</div>
                      <h2 className="font-display text-lg font-semibold text-[#18352D]">
                        {CATEGORY_LABELS[r.assistanceCategory]} · {r.city}, {r.state}
                      </h2>
                      <div className="text-xs text-[#526B62] mt-0.5">
                        Matched: {r.matchedOrganizationName || 'Awaiting assignment'} · Submitted{' '}
                        {new Date(r.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <span className={`text-sm ${getStatusBadgeClasses(r.status)}`}>{r.status}</span>
                  </div>
                  <p className="text-sm text-[#455F56]">{r.description}</p>

                  {r.status === 'Additional Information Required' && (
                    <div className="pt-3 border-t border-[#EAF2ED] space-y-2">
                      {replyingId === r.id ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Share the requested follow-up information…"
                            className="w-full px-3 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleRespond(r.id)}
                              className="px-4 py-1.5 text-xs font-semibold text-white bg-[#16865E] rounded-lg"
                            >
                              Send Follow-up
                            </button>
                            <button
                              type="button"
                              onClick={() => setReplyingId(null)}
                              className="px-3 py-1.5 text-xs text-[#526B62]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setReplyingId(r.id)}
                          className="text-xs font-semibold text-[#16865E] hover:underline"
                        >
                          Provide Requested Information
                        </button>
                      )}
                    </div>
                  )}

                  {r.history && r.history.length > 0 && (
                    <div className="pt-3 border-t border-[#EAF2ED] space-y-1.5">
                      <div className="text-xs font-medium text-[#526B62]">History</div>
                      {r.history.map((h) => (
                        <div key={h.id} className="text-xs text-[#455F56] flex flex-wrap justify-between gap-2">
                          <span>
                            <strong className="font-medium text-[#18352D]">{h.status}</strong> — {h.note}
                          </span>
                          <span className="font-mono text-[#526B62] tabular-nums">
                            {new Date(h.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'notifications' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-2xl font-bold text-[#18352D]">Notifications</h1>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-semibold text-[#16865E] hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>
          <div className="bg-white border border-[#D9E6DF] rounded-xl divide-y divide-[#EAF2ED]">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#526B62]">You have no notifications yet.</div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className={`p-4 sm:p-5 ${n.isRead ? '' : 'bg-[#F5FAF7]'}`}>
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="text-sm font-semibold text-[#18352D]">{n.title}</div>
                    <span className="font-mono text-xs text-[#526B62] tabular-nums">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#455F56]">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <div className="max-w-xl space-y-5">
          <h1 className="font-display text-2xl font-bold text-[#18352D]">Profile Settings</h1>
          <form onSubmit={handleSaveProfile} className="bg-white border border-[#D9E6DF] rounded-xl p-6 space-y-4">
            {profileSaved && (
              <div className="text-sm text-[#126245] bg-[#EAF5EF] border border-[#C6DBD1] rounded-lg px-4 py-2.5">
                {profileSaved}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-[#18352D] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#18352D] mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#18352D] mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#18352D] mb-1">State</label>
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
