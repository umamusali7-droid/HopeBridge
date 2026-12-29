import { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { api, extractErrorMessage } from '../services/api';
import {
  CATEGORY_LABELS,
  getStatusBadgeClasses,
  type AssistanceRequest,
  type AuditLogItem,
  type ComplaintItem,
  type Organization,
  type UserRecord,
} from '../types';

interface AdminOverviewData {
  stats: {
    totalCitizens: number;
    totalFoundations: number;
    verifiedFoundations: number;
    pendingApplications: number;
    totalRequests: number;
    pendingRequests: number;
    completedReferrals: number;
    openComplaints: number;
  };
  users: UserRecord[];
  organizations: Organization[];
  requests: AssistanceRequest[];
  complaints: ComplaintItem[];
  auditLogs: AuditLogItem[];
}

type AdminTab = 'overview' | 'verification' | 'users' | 'requests' | 'complaints' | 'logs';

export function AdminDashboard() {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<AdminOverviewData>('/admin/overview');
      setData(res.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleVerifyOrg = async (orgId: string, decision: 'approved' | 'rejected' | 'suspended') => {
    setError('');
    setNotice('');
    try {
      const reason = rejectReasons[orgId] || (decision === 'rejected' ? 'Documentation incomplete or unverified.' : undefined);
      await api.patch(`/admin/organizations/${orgId}/verify`, { decision, reason });
      setNotice(`Organization updated to ${decision}.`);
      loadOverview();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleToggleSuspend = async (target: UserRecord) => {
    setError('');
    try {
      await api.patch(`/admin/users/${target.id}/suspend`, {
        isSuspended: !target.isSuspended,
        reason: !target.isSuspended ? 'Suspended during administrator review.' : undefined,
      });
      loadOverview();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleResolveComplaint = async (id: string, status: ComplaintItem['status']) => {
    setError('');
    try {
      await api.patch(`/admin/complaints/${id}`, {
        status,
        resolutionNote: `Updated to ${status} by administrator.`,
      });
      loadOverview();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      roleTitle="Platform Administrator"
      activeItem={tab}
      onSelectItem={(id) => setTab(id as AdminTab)}
      items={[
        { id: 'overview', label: 'Overview' },
        { id: 'verification', label: 'Verification Queue', badge: data?.stats.pendingApplications },
        { id: 'users', label: 'Manage Users' },
        { id: 'requests', label: 'Monitor Requests' },
        { id: 'complaints', label: 'Reported Issues', badge: data?.stats.openComplaints },
        { id: 'logs', label: 'Audit Logs' },
      ]}
    >
      {error && (
        <div className="mb-5 text-sm text-[#9F2D2D] bg-[#FDF2F2] border border-[#F5C6C6] rounded-xl px-4 py-3">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-5 text-sm text-[#126245] bg-[#EAF5EF] border border-[#C6DBD1] rounded-xl px-4 py-3">
          {notice}
        </div>
      )}

      {loading || !data ? (
        <div className="text-sm text-[#526B62]">Loading administrator console…</div>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="space-y-8">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18352D]">
                Platform Oversight
              </h1>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#D9E6DF] border border-[#D9E6DF] rounded-xl overflow-hidden">
                <div className="bg-white p-5">
                  <div className="font-mono text-2xl font-semibold text-[#18352D] tabular-nums">{data.stats.totalCitizens}</div>
                  <div className="text-xs text-[#526B62] mt-1">Registered citizens</div>
                </div>
                <div className="bg-white p-5">
                  <div className="font-mono text-2xl font-semibold text-[#16865E] tabular-nums">{data.stats.verifiedFoundations}</div>
                  <div className="text-xs text-[#526B62] mt-1">Verified foundations</div>
                </div>
                <div className="bg-white p-5">
                  <div className="font-mono text-2xl font-semibold text-[#8F5A0E] tabular-nums">{data.stats.pendingApplications}</div>
                  <div className="text-xs text-[#526B62] mt-1">Pending verifications</div>
                </div>
                <div className="bg-white p-5">
                  <div className="font-mono text-2xl font-semibold text-[#2E628D] tabular-nums">{data.stats.totalRequests}</div>
                  <div className="text-xs text-[#526B62] mt-1">Total referrals</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setTab('verification')}
                  className="text-left bg-white border border-[#D9E6DF] hover:border-[#16865E] rounded-xl p-5 transition-colors"
                >
                  <div className="font-display text-base font-semibold text-[#18352D]">
                    Review Foundation Queue
                  </div>
                  <div className="text-xs text-[#526B62] mt-1 tabular-nums">
                    {data.stats.pendingApplications} application(s) waiting
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('complaints')}
                  className="text-left bg-white border border-[#D9E6DF] hover:border-[#16865E] rounded-xl p-5 transition-colors"
                >
                  <div className="font-display text-base font-semibold text-[#18352D]">
                    Resolve Reported Issues
                  </div>
                  <div className="text-xs text-[#526B62] mt-1 tabular-nums">
                    {data.stats.openComplaints} open report(s)
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('logs')}
                  className="text-left bg-white border border-[#D9E6DF] hover:border-[#16865E] rounded-xl p-5 transition-colors"
                >
                  <div className="font-display text-base font-semibold text-[#18352D]">
                    Inspect Audit Logs
                  </div>
                  <div className="text-xs text-[#526B62] mt-1 tabular-nums">
                    {data.auditLogs.length} recent activity records
                  </div>
                </button>
              </div>
            </div>
          )}

          {tab === 'verification' && (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-[#18352D]">Foundation Verification</h1>
              <div className="space-y-4">
                {data.organizations.map((org) => (
                  <article key={org.id} className="bg-white border border-[#D9E6DF] rounded-xl p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="font-display text-lg font-semibold text-[#18352D]">{org.name}</h2>
                        <div className="text-xs text-[#526B62]">
                          {org.city}, {org.state} · Reg: {org.registrationNumber || 'Not provided'} · {org.contactEmail}
                        </div>
                      </div>
                      <span className={`text-sm ${getStatusBadgeClasses(org.verificationStatus)}`}>
                        {org.verificationStatus}
                      </span>
                    </div>
                    <p className="text-sm text-[#455F56]">{org.description}</p>
                    <div className="text-xs text-[#526B62]">
                      Services: {org.services.map((s) => CATEGORY_LABELS[s]).join(' · ')}
                    </div>

                    {(org.documents || []).length > 0 && (
                      <div className="pt-3 border-t border-[#EAF2ED] text-xs space-y-1">
                        <div className="font-medium text-[#18352D]">Submitted Documents</div>
                        {(org.documents || []).map((doc) => (
                          <div key={doc.id} className="flex items-center justify-between text-[#455F56]">
                            <span>{doc.documentType} ({doc.originalFilename})</span>
                            <span className={doc.verified ? 'text-[#16865E]' : 'text-[#8F5A0E]'}>
                              {doc.verified ? 'Verified' : 'Unverified'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-3 border-t border-[#EAF2ED] flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        placeholder="Rejection or suspension reason (if applicable)"
                        value={rejectReasons[org.id] || ''}
                        onChange={(e) => setRejectReasons((prev) => ({ ...prev, [org.id]: e.target.value }))}
                        className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                      />
                      <div className="flex flex-wrap gap-2">
                        {org.verificationStatus !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleVerifyOrg(org.id, 'approved')}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg"
                          >
                            Approve
                          </button>
                        )}
                        {org.verificationStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => handleVerifyOrg(org.id, 'rejected')}
                            className="px-4 py-2 text-xs font-semibold text-[#9F2D2D] border border-[#E5B4B4] hover:bg-[#FDF2F2] rounded-lg"
                          >
                            Reject
                          </button>
                        )}
                        {org.verificationStatus === 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleVerifyOrg(org.id, 'suspended')}
                            className="px-4 py-2 text-xs font-semibold text-[#8F5A0E] border border-[#EBD29B] hover:bg-[#FEF9EC] rounded-lg"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-[#18352D]">Registered Users</h1>
              <div className="bg-white border border-[#D9E6DF] rounded-xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5FAF7] text-xs text-[#526B62] text-left">
                    <tr>
                      <th className="px-5 py-3 font-medium">Name</th>
                      <th className="px-5 py-3 font-medium">Email</th>
                      <th className="px-5 py-3 font-medium">Role</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAF2ED]">
                    {data.users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-5 py-3 font-medium text-[#18352D]">{u.fullName}</td>
                        <td className="px-5 py-3 text-[#526B62]">{u.email}</td>
                        <td className="px-5 py-3 capitalize text-[#455F56]">{u.role}</td>
                        <td className="px-5 py-3 text-xs">
                          <span className={u.isSuspended ? 'text-[#9F2D2D] font-medium' : 'text-[#16865E] font-medium'}>
                            {u.isSuspended ? 'Suspended' : 'Active'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {u.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={() => handleToggleSuspend(u)}
                              className="text-xs font-medium text-[#18352D] hover:underline"
                            >
                              {u.isSuspended ? 'Reactivate' : 'Suspend'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'requests' && (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-[#18352D]">All Referral Requests</h1>
              <div className="bg-white border border-[#D9E6DF] rounded-xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5FAF7] text-xs text-[#526B62] text-left">
                    <tr>
                      <th className="px-5 py-3 font-medium">Code</th>
                      <th className="px-5 py-3 font-medium">Category</th>
                      <th className="px-5 py-3 font-medium">City / State</th>
                      <th className="px-5 py-3 font-medium">Matched Org</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAF2ED]">
                    {data.requests.map((r) => (
                      <tr key={r.id}>
                        <td className="px-5 py-3 font-mono text-xs">{r.requestCode}</td>
                        <td className="px-5 py-3">{CATEGORY_LABELS[r.assistanceCategory]}</td>
                        <td className="px-5 py-3 text-[#526B62]">{r.city}, {r.state}</td>
                        <td className="px-5 py-3 text-[#455F56]">{r.matchedOrganizationName || '—'}</td>
                        <td className={`px-5 py-3 text-xs ${getStatusBadgeClasses(r.status)}`}>{r.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'complaints' && (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-[#18352D]">Reported Issues</h1>
              {data.complaints.length === 0 ? (
                <div className="bg-white border border-[#D9E6DF] rounded-xl p-10 text-center text-sm text-[#526B62]">
                  No reported issues or complaints.
                </div>
              ) : (
                <div className="space-y-4">
                  {data.complaints.map((c) => (
                    <article key={c.id} className="bg-white border border-[#D9E6DF] rounded-xl p-5 space-y-2">
                      <div className="flex flex-wrap justify-between gap-2">
                        <h2 className="font-display text-base font-semibold text-[#18352D]">{c.subject}</h2>
                        <span className="text-xs font-medium text-[#455F56] capitalize">{c.status}</span>
                      </div>
                      <p className="text-sm text-[#455F56]">{c.description}</p>
                      <div className="text-xs text-[#526B62]">
                        {c.relatedRequestCode && `Request: ${c.relatedRequestCode} · `}
                        {c.targetOrganizationName && `Organization: ${c.targetOrganizationName} · `}
                        {new Date(c.createdAt).toLocaleString()}
                      </div>
                      <div className="pt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleResolveComplaint(c.id, 'reviewing')}
                          className="px-3 py-1 text-xs border border-[#C6DBD1] rounded-lg"
                        >
                          Mark Reviewing
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveComplaint(c.id, 'resolved')}
                          className="px-3 py-1 text-xs font-semibold text-white bg-[#16865E] rounded-lg"
                        >
                          Resolve
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'logs' && (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-[#18352D]">Activity & Audit Logs</h1>
              <div className="bg-white border border-[#D9E6DF] rounded-xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F5FAF7] text-[#526B62] text-left">
                    <tr>
                      <th className="px-4 py-3 font-medium">Timestamp</th>
                      <th className="px-4 py-3 font-medium">Actor</th>
                      <th className="px-4 py-3 font-medium">Action</th>
                      <th className="px-4 py-3 font-medium">Entity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAF2ED] font-mono">
                    {data.auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-4 py-3 text-[#526B62] whitespace-nowrap tabular-nums">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-[#18352D]">{log.actorRole}</td>
                        <td className="px-4 py-3 text-[#16865E]">{log.action}</td>
                        <td className="px-4 py-3 text-[#455F56]">{log.entityType}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
